# Sane Hospital — Complete AI-Assisted Recreation Blueprint & `AGENTS.md`

> **Purpose of This File:** This document serves simultaneously as the **Master Documentation Index** for humans and the **Root Operating Manual (`AGENTS.md` / `CLAUDE.md`)** for AI coding agents (Antigravity, Claude Code, Cursor, Codex). Drop this entire folder into the root `/docs/blueprint/` directory of your new repository and copy or symlink this file to `/AGENTS.md` and `/CLAUDE.md` before running your first build prompt.

---

## 1. Suite Map & Reading Order for AI Agents

Every aspect of **Sane Hospital (Hospital Management, EMR, LIMS, Pharmacy POS & Double-Entry GST ERP)** is decomposed into nine standalone, cross-referenced specifications. Before implementing any task, an AI agent **must** load the relevant specification sections listed below:

| File | Document Title | When Humans / AI Agents Must Read It |
| :--- | :--- | :--- |
| `00-MASTER-INDEX-AND-AGENTS.md` | **Master Index & AI Agent Rules** *(this file)* | Read **first** on every session. Contains non-negotiable engineering invariants and repository laws. |
| `01-CONCEPT-DOCUMENT.md` | **Concept & Product Vision Document** | Read to understand target hospital personas, domain context, product boundaries, and business model. |
| `02-PRD.md` | **Product Requirements Document (PRD)** | Read before building any feature, screen, modal, role permission, workflow, or report. |
| `03-ARCHITECTURE-DOCUMENT.md` | **System Architecture Document** | Read before writing app shells, state stores, offline-first LAN/cloud sync, multi-tenancy, or hardware bridges. |
| `04-DATABASE-SCHEMA-AND-DATA-MODELS.md` | **Database Schema, Ledger Rules & Seed Data** | Read before creating migrations, ORM models, double-entry accounting logic, GST calculations, or seeders. |
| `05-TRD.md` | **Technical Requirements Document (TRD)** | Read before implementing APIs, RPCs, concurrency locks, sequence generators, keyboard engines, or print renderers. |
| `06-DESIGN-DOCUMENT.md` | **UI/UX Design System & Print Specification** | Read before writing any UI widget/component, CSS/theme token, responsive breakpoint, or thermal/A5/A4 layout. |
| `07-EXECUTION-PLAN-AI-PLAYBOOK.md` | **AI-Assisted Execution Plan & Prompt Playbook** | Read to execute the build in ordered vertical slices (`Phase 0` → `Phase 9`) with ready-to-run prompts. |
| `08-QA-TESTING-AND-ACCEPTANCE-MATRIX.md` | **QA Test Matrix, Edge Cases & Go-Live Checklist** | Read while writing unit, integration, and E2E tests and before marking any phase complete. |

---

## 2. Non-Negotiable Engineering Invariants (AI Guardrails)

AI coding agents **must never violate** the following ten invariants. Any pull request or generated file violating an invariant is automatically rejected:

### Invariant 1 — Zero Floating-Point Money
- Store and compute **all** monetary amounts in **integer paisa** (`BIGINT` / `int64`, where `₹1.00 = 100 paisa`).
- Store tax rates, discounts, and commissions in **integer basis points** (`1% = 100 bps`, `18% GST = 1800 bps`).
- Convert to formatted `₹` decimal strings (`₹53,14,644.00` using Indian numbering `en-IN` lakh/crore grouping) **strictly in the presentation/print layer**.

### Invariant 2 — Balanced Double-Entry Accounting on Every Financial Event
- Every bill (`BL...`), receipt (`RC...`), pharmacy sale (`PH...`), lab bill (`LB...`), purchase (`PU...`), expense, advance, or refund **must** generate an immutable `journal_entries` header and two or more `journal_lines` in the **same atomic database transaction**.
- Every journal entry must satisfy `SUM(debit_paisa) == SUM(credit_paisa)` before commit. Unbalanced journals must throw a hard transaction rollback error.
- Never `UPDATE` or `DELETE` posted financial vouchers or journal entries. Corrections happen exclusively via reversing credit/debit notes or adjustment vouchers (`JV...`).

### Invariant 3 — Multi-Tenant Isolation (`tenant_id` Everywhere)
- Every operational table carries a mandatory `tenant_id` (`UUID` mapped to immutable `hospital_code`, e.g., `sane`).
- Every query, index, unique constraint, background job, cache key, and security rule **must** scope by `tenant_id`. Cross-tenant reads or writes are strictly forbidden.

### Invariant 4 — Action-Level RBAC Enforcement (Not UI Hiding)
- All **25 granular permissions** across the **9 built-in roles** (`Super Admin`, `Admin`, `Receptionist`, `Doctor`, `Lab`, `Medical`, `IPD`, `Accountant`, `Billing`) must be checked inside the **service/mutation layer and database security policy** on every call.
- Hiding a button or sidebar item in the UI does **not** satisfy RBAC.

### Invariant 5 — Offline-First Determinism & Conflict Safety
- All entities use client-generated `UUIDv7` (time-ordered) primary keys so records created offline on hospital LAN workstations never collide on primary key.
- Human-readable sequential document numbers (`SH000087`, `BL2026-00001`, `PH2026-00009`, `LB2026-00005`, `RC2026-00001`, `IPD2026-00001`, `JV2026-00001`) are issued exclusively by the **Local Authority Node (LAN Server)** or **Cloud Sequence Lease**—never guessed via `MAX(id) + 1` on an un-synced client.

### Invariant 6 — Strict FEFO & Batch-Locked Pharmacy Inventory
- Medicine stock exists at the `(tenant_id, store_id, product_id, batch_no)` level, never as a flat count on `products`.
- POS sales (`PH...`) and IPD ward indents deduct stock in **First-Expiry-First-Out (FEFO)** order by default, block expired batch dispensing unless explicitly written off via `Expiry write-off`, and forbid negative batch quantities.

### Invariant 7 — Single Permanent UHID & Immutable Clinical Audit Trail
- One patient receives one permanent `uhid` (`SH000001` format) linking every OPD visit, prescription, lab report, IPD admission, vitals log, and receipt in **Patient 360**.
- Signed clinical notes, verified lab reports, and discharge summaries are append-only/versioned; any amendment records `amended_by`, `amended_at`, and `amendment_reason`, and writes an entry to `audit_logs`.

### Invariant 8 — Keyboard-First Counter Ergonomics
- Reception, Billing Cash Desk, Pharmacy POS, and Laboratory Billing screens **must** be operable at full counter speed without touching a mouse (`Ctrl+K` global command palette, `F2`–`F9` field/payment jumps, `Ctrl+S` save & print, `Esc` dismiss, arrow-key row navigation, visible focus rings).

### Invariant 9 — Two-Tier Workspace Shell Architecture
- Maintain clear separation between:
  1. **Main Hospital Shell:** Persistent dark-navy sidebar (`Dashboard`, `Reception`, `Doctor`, `IPD`, `Reports`, `Setup`) + global top bar.
  2. **Dedicated Full-Screen Sub-Applications:** `Billing & Accounts`, `Medical / Pharmacy`, and `Laboratory` launch into dedicated high-density workspaces with their own department sidebars, `Find a screen...` quick filter, POS shortcut bars, and `← Back to hospital` / `Close` return action.

### Invariant 10 — Zero Truncation, Zero Dead Buttons, Zero Mock Persistence
- Every screen built in a slice must wire to real local/database persistence, real validation messages, real empty/loading/error states, and real audit log hooks. Never leave `TODO` stubs, `console.log` click handlers, or hardcoded static arrays where master/transactional queries belong.

---

## 3. Recommended Tech Stack Selection Guide

This blueprint supports two first-class implementation stacks depending on your team's primary expertise. **Lock one stack in `Phase 0` before generating code** (see `05-TRD.md` for full specifications of both):

### Stack Option A — Faithful Cross-Platform Replica (Matches Reference App 1:1)
- **Frontend & Desktop UI:** **Flutter 3.27+** (Web CanvasKit/Wasm + native Windows `.exe` & macOS builds from a single Dart codebase)
- **State Management & Routing:** `Riverpod 2.x` (code-generated providers) + `GoRouter`
- **Local Offline Database & LAN Node:** `Drift` (typed SQLite3 / SQLCipher on desktop & IndexedDB/Wasm SQLite on web) + lightweight Dart `Shelf` LAN sync server for multi-PC hospital networks
- **Cloud Sync & Auth Backend:** **PostgreSQL 16 (Supabase)** or **Firebase Auth + Firestore/Cloud Run Sync Engine**
- **Print & Barcode Engine:** `pdf` + `printing` packages (`A4`, `A5`, `80mm` roll) + `esc_pos_utils_plus` (raw USB/TCP thermal printing) + `barcode` (`Code 128`)

### Stack Option B — Web + Desktop TypeScript Monorepo (Fastest AI Code Generation Velocity)
- **Frontend & Desktop Shell:** **Next.js 15 / React 19 + TypeScript 5.7 + Tailwind CSS + Radix UI** packaged via **Tauri v2** (or Electron) for offline Windows hospital PCs & direct USB printer access
- **State & Local-First Sync:** `TanStack Query` + **PowerSync / ElectricSQL / RxDB (SQLite)** synced to **PostgreSQL 16**
- **Backend & ORM:** **Node.js / Fastify (or Hono)** + **Drizzle ORM** (strict TypeScript types, ACID transactions for ledgers/stock)
- **Print & Barcode Engine:** `@react-pdf/renderer` / dedicated print-CSS templates (`A4`, `A5`, `80mm`) + Tauri Rust raw ESC/POS USB/TCP bridge + `bwip-js` (`Code 128` & verification QR codes)

---

## 4. Standard Repository Folder Structure

Regardless of whether Stack A or Stack B is chosen, enforce strict domain modularity so an AI coding agent can work inside a single bounded module without polluting unrelated files:

```text
sane-hospital/
├── AGENTS.md                           # Symlink/copy of 00-MASTER-INDEX-AND-AGENTS.md
├── CLAUDE.md                           # Symlink/copy of 00-MASTER-INDEX-AND-AGENTS.md
├── docs/
│   └── blueprint/                      # All 00–08 markdown specification files
├── packages/ (or lib/src/)
│   ├── core/                           # Money(paisa), Date/IST utils, UUIDv7, Sequence generator, Errors
│   ├── db/                             # Schema, migrations, transactional unit-of-work, seed masters
│   ├── sync/                           # Outbox event log, LAN sync node, Cloud sync worker
│   ├── auth-rbac/                      # Tenant resolver, Session manager, 9x25 Permission guard, Audit logger
│   ├── design-system/                  # Theme tokens (6 presets), Typography, DataGrid, ShortcutManager, Modals
│   ├── print-hardware/                 # 80mm ESC/POS, A5, A4 renderers, Code-128 barcode, ASTM lab listener
│   ├── modules/
│   │   ├── onboarding-auth/            # Split sign-in, Switch hospital, Forgot password, 3-step Register wizard
│   │   ├── dashboard/                  # Summary & Today board, Notification bell (15 queues), Ctrl+K search
│   │   ├── reception-opd/              # Desk, Register UHID, 15-min Appointments, OPD Queue, Patient 360
│   │   ├── doctor-emr/                 # Viewing doctor switcher, My Queue, Consultation EMR, Ward Rounds
│   │   ├── ipd-nursing/                # Nursing Station, Vitals/Alerts, Ward Indents, Bed Board, Duty Roster
│   │   ├── lab-lims/                   # Standalone Sub-App: Lab Bill, Barcode Collect/Receive/Result/Verify, QC
│   │   ├── pharmacy-pos/               # Standalone Sub-App: Rx/Indent queues, F2-F9 POS, Returns, Purchase, FEFO Stock
│   │   ├── billing-accounts/           # Standalone Sub-App: Cash Desk, New Bill, Double-Entry Books, GSTR-1/3B
│   │   ├── reports/                    # Unified 84-report engine across 14 categories + CSV/PDF export
│   │   └── setup-admin/                # Clinical/Ward/Lab/Medical/Billing masters, Settings (6 tabs), Backup/Restore
└── tests/
    ├── unit/                           # Ledger balancing, GST slabs, FEFO deduction, bed-tier proration
    ├── integration/                    # RBAC 9x25 matrix, offline outbox sync, sequence uniqueness
    └── e2e/                            # Full UHID -> OPD -> EMR -> Lab/Pharmacy -> IPD -> Discharge -> GST flows
```

---

## 5. AI Session Workflow Protocol

Whenever an AI agent is invoked to build or modify a feature in this repository:

1. **Read Specs Before Writing Code:** Open the exact section of `02-PRD.md`, `04-DATABASE-SCHEMA-AND-DATA-MODELS.md`, `05-TRD.md`, and `06-DESIGN-DOCUMENT.md` for the target module.
2. **Schema & Domain Tests First:** Write/verify database schema, TypeScript/Dart domain types, RBAC permission checks, and unit tests for financial/stock calculations *before* building UI screens.
3. **Wire Keyboard Shortcuts & Audit Hooks:** Register shortcut bindings (`Ctrl+K`, `F2`–`F9`, `Ctrl+S`) and `audit_logs` events as part of the component—never as an afterthought.
4. **Verify Against Acceptance Matrix:** Run the module's test checklist from `08-QA-TESTING-AND-ACCEPTANCE-MATRIX.md` before marking the slice done.
