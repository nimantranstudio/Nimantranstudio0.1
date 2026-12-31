# 03 — System Architecture Document: Sane Hospital

**Architectural Style:** Modular Domain Monolith with Two-Tier UI Shell, Hybrid Local-LAN Authority + Cloud Event-Sourced Sync, and Hardware Print/Barcode Bridge  
**Target Latency:** `< 15ms` local LAN read/write, `< 120ms` cloud RPC, `0` downtime during ISP outages

---

## 1. High-Level System Topology

Sane Hospital is engineered so the **exact same application binary / web bundle** operates seamlessly in both **Multi-Tenant Cloud SaaS** mode and **On-Premise Hospital LAN + Cloud Sync** mode.

```mermaid
flowchart TD
    subgraph HospitalLAN["Hospital Local Network (Works 100% Offline)"]
        WS1["Reception & Billing PCs (Web / Desktop)"]
        WS2["Doctor & Nursing Terminals (Web / Tablet)"]
        WS3["Pharmacy POS + 80mm/A5 Printer"]
        WS4["Lab Bench + Code-128 Barcode + Analyzers"]
        LANNode["Local Hospital Authority Node (Embedded API + SQLite/Postgres + Print/ASTM Daemon)"]
        NAS["Local Encrypted Snapshot Store (.sane.bak)"]

        WS1 <-->|"REST / WebSocket (<10ms)"| LANNode
        WS2 <-->|"REST / WebSocket (<10ms)"| LANNode
        WS3 <-->|"REST / WebSocket + ESC/POS"| LANNode
        WS4 <-->|"REST / WebSocket + ASTM/Barcode"| LANNode
        LANNode --> NAS
    end

    subgraph CloudInfra["Multi-Tenant Cloud Control & Sync Plane"]
        CloudAPI["Sync & SaaS Gateway API"]
        CloudDB[("Primary Multi-Tenant PostgreSQL 16 (RLS Enforced)")]
        ObjStore[("Encrypted Backup & PDF Object Store")]
        OwnerWeb["Remote Owner / Doctor Web Access"]

        CloudAPI <--> CloudDB
        CloudAPI --> ObjStore
        OwnerWeb <-->|"HTTPS / WSS"| CloudAPI
    end

    LANNode <-->|"TLS 1.3 Outbox/Inbox Delta Sync (Resilient to ISP Drops)"| CloudAPI
```

### Why a Single Local LAN Authority Node Beats Pure Browser-Only IndexedDB
In a multi-counter hospital, caching data only inside each browser's `IndexedDB` fails when the internet drops: Reception PC cannot pass an OPD token to Doctor PC, and two Pharmacy counters can double-sell the last medicine batch.
- **In Cloud SaaS Mode (1–5 user clinic with reliable internet):** Workstations connect directly to `CloudAPI` while keeping a local read cache for instant UI navigation.
- **In Hospital LAN Mode (10–150 bed hospital):** One designated Reception/Server PC runs the lightweight **Local Hospital Authority Node** service. Every PC/tablet on hospital Wi-Fi/Ethernet points to `https://sanehospital.local:8443`. All token queues, bed locks, FEFO batch deductions, and sequential bill numbers (`BL2026-00001`) remain 100% atomic across all hospital departments even if external internet is severed for days.

---

## 2. Two-Tier Application Shell & State Architecture

The frontend separates **low-frequency clinical workflows** from **high-frequency keyboard POS workflows** while sharing a single authentication context, RBAC guard, `Ctrl+K` index, and live WebSocket notification stream.

```mermaid
flowchart LR
    Auth["Tenant & Auth Guard (Session + 15m Idle Timer)"] --> CoreBus["Shared Client Core (RBAC Cache, Ctrl+K Search Index, 15-Queue Alert Stream, Sync Status)"]
    CoreBus --> MainShell["Tier 1: Main Hospital Shell (Sidebar: Dashboard, Reception, Doctor, IPD, Reports, Setup)"]
    CoreBus --> LabApp["Tier 2A: Laboratory Sub-App (Collect/Receive Bar, LIMS Shortcuts, Barcode Listener)"]
    CoreBus --> PharmApp["Tier 2B: Medical / Pharmacy Sub-App (F2-F9 POS Engine, FEFO Batch Picker, Short Book)"]
    CoreBus --> BillApp["Tier 2C: Billing & Accounts Sub-App (Cash Desk, Split Tender, Ledger/GST Workspace)"]
```

### Shell Transition Lifecycle
1. Launching `Billing & Accounts`, `Medical / Pharmacy`, or `Laboratory` mounts an isolated keyboard-trap scope (`FocusScope` / `ShortcutContext`) after a `< 150ms` transition splash (`"Opening..."`), ensuring `F2`–`F9` and barcode wedge bursts never accidentally trigger browser/main-shell shortcuts.
2. Unsaved draft bills (`New bill`, `New sale`, `New lab bill`) are persisted in local session draft state (`draft_vouchers`) so accidental navigation or `Esc` prompts confirmation before discarding line items.
3. Clicking `← Back to hospital` or `Close` tears down the POS keyboard trap and restores the last visited Main Shell route.

---

## 3. Offline-First Sync, Sequence Allocation & Conflict Resolution

### 3.1 Deterministic Document Numbering Without Collisions
Human-readable numbers (`SH000087`, `BL2026-00001`, `PH2026-00009`, `LB2026-00005`, `RC2026-00001`, `IPD2026-00001`, `JV2026-00001`) carry legal and GST audit significance—gaps or duplicates are unacceptable.
- **Rule:** Every tenant designates **one sequence authority** per numbering series:
  - In **Cloud Mode**, `CloudDB` issues numbers inside `SELECT ... FOR UPDATE` on `number_sequences`.
  - In **Hybrid LAN Mode**, `LANNode` owns the active sequence lease (or uses series prefix scoping, e.g., `BL2026-` for LAN counter vs `BLW2026-` if online portal booking is enabled) so LAN counters issue sequential numbers instantaneously offline and replicate finalized immutable vouchers upward via `sync_outbox`.

### 3.2 Transactional Outbox / Inbox Sync Protocol
1. Every write transaction on `LANNode` commits domain rows **plus** an ordered `sync_outbox` record (`seq_id`, `tenant_id`, `entity_type`, `entity_id`, `operation`, `payload_json`, `hlc_timestamp`, `checksum`) in the **same local ACID transaction**.
2. A background sync worker pushes batches of `100` outbox events over TLS to `CloudAPI /v1/sync/push` using idempotency keys (`event_uuid`).
3. `CloudAPI` applies events idempotently inside tenant-scoped transactions, acknowledges `last_acked_seq_id`, and returns cloud-originated changes via `/v1/sync/pull`.
4. **Conflict Resolution Policy by Entity Class:**
   - **Financial Vouchers, Journal Entries, Stock Ledger Movements, Audit Logs:** **Strictly Append-Only / Immutable**—never updated in place, so update conflicts are impossible by construction.
   - **Bed Occupancy & Pharmacy Batch Quantities:** Governed by the single active `LANNode` transactional lock on-premise.
   - **Patient Demographics & Master Configurations:** Field-level **Hybrid Logical Clock (HLC) Last-Writer-Wins**, recording the superseded field values in `audit_logs`.

---

## 4. Multi-Tenant Isolation & Defense-in-Depth Security

### 4.1 Three Layers of Tenant Isolation
1. **Transport & Session Layer:** JWT access token (`15-min` sliding expiry tied to user activity) embeds signed `{ sub: user_id, tid: tenant_id, hcode: "sane", role_id, perms_bitmap }`.
2. **Service / Repository Middleware:** Repository base class injects `WHERE tenant_id = :ctx.tid` automatically; raw unscoped queries fail static lint rules.
3. **Database Row-Level Security (PostgreSQL RLS):**
   ```sql
   ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
   CREATE POLICY tenant_isolation_policy ON patients
     USING (tenant_id = current_setting('app.current_tenant_id')::uuid)
     WITH CHECK (tenant_id = current_setting('app.current_tenant_id')::uuid);
   ```

### 4.2 Authentication, Idle Timeout & Hash-Chained Audit Trail
- **Password Storage:** `Argon2id` (`m=65536, t=3, p=4`) with per-user cryptographic salt.
- **15-Minute Idle Lock (`Hospital Settings -> Security`):** Frontend tracks pointer/keyboard events; after `15 minutes` (configurable) of inactivity on a shared nursing or reception PC, session tokens revoke/lock and write `SESSION_TIMEOUT` to `audit_logs`.
- **Tamper-Evident Audit Chain:** Every `audit_logs` row stores `prev_hash` + `row_hash = SHA256(prev_hash || tenant_id || actor_id || action || entity_id || payload_json || created_at)`, allowing hospital owners or statutory inspectors to prove no historical bill, lab result, or Schedule H1 entry was silently altered in the database.

---

## 5. Hardware, Printing & Barcode Subsystem Architecture

```mermaid
flowchart LR
    App["UI Print / Scan Trigger (Ctrl+S / Barcode Input)"] --> Router{"Output / Input Type"}
    Router -->|"80mm Thermal Receipt / Token"| EscPos["ESC/POS Byte Generator (Direct USB/LAN Socket :9100 or Browser Print Fallback)"]
    Router -->|"A5 Pharmacy / OPD Rx"| PdfA5["Vector PDF Engine (148 x 210mm, Header/Footer + GST Table)"]
    Router -->|"A4 Lab Report / IPD Discharge / GST"| PdfA4["Vector PDF Engine (210 x 297mm, Pathologist Sign + QR Verify)"]
    Router -->|"Code-128 Vacutainer Label"| ZplTspl["TSPL / ZPL 50x25mm Label Generator (Sample ID + UHID + Test Codes)"]
    Router -->|"USB HID Barcode Scanner"| Wedge["Global Rapid-Keystroke Interceptor (<35ms inter-key -> Barcode Event)"]
```

### Key Hardware Engineering Decisions
1. **Zero-Config USB Barcode Scanners:** Standard hospital handheld barcode scanners operate in USB HID keyboard-wedge mode. A dedicated keystroke timing detector distinguishes rapid scanner bursts (`< 35ms` per character terminated by `Enter`) from human typing, routing scanned `LB...` sample barcodes or medicine EAN/batch barcodes directly to the handler even when no input box is focused.
2. **Dual-Path Thermal Printing:**
   - On **Desktop / LAN Node**, raw `ESC/POS` bytes stream straight to network (`TCP :9100`) or USB receipt printers in `< 200ms` with auto paper-cut and cash-drawer kick—zero browser print dialog.
   - On **Pure Web Browser without LAN Bridge**, falls back cleanly to exact `80mm` `@page { size: 80mm auto; margin: 0; }` CSS/PDF silent print preview.

---

## 6. Real-Time Operational Queue Engine (`15-Queue` Bell & `Today Board`)

Instead of polling 15 expensive `COUNT(*)` queries every few seconds:
- The backend maintains an in-memory per-tenant **Operational Counter Projection** updated incrementally on domain events (`OPD_VISIT_CREATED`, `LAB_SAMPLE_OVERDUE`, `VITALS_SPO2_CRITICAL`, `PHARMACY_RX_ORDERED`, `BILL_CREATED`, `REFUND_REQUESTED`).
- Changes broadcast over a tenant-scoped WebSocket channel (`/ws/tenant/:tid/ops-counters`), updating the top-bar notification badge (`66`), `Today board`, Reception OPD Queue, Doctor `My Queue`, Pharmacy `Today`, and Lab `Today` within `< 100ms` across all open hospital screens.
