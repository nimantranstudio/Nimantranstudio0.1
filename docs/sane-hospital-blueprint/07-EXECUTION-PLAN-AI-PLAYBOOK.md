# 07 — AI-Assisted Execution Plan & Prompt Playbook: Sane Hospital

**Target Execution Mode:** 1–2 Senior Engineers Orchestrating AI Coding Agents (Antigravity, Claude Code, Cursor, Codex)  
**Estimated Velocity:** ~5–6 Weeks to Full Functional V1 Parity | ~10–12 Weeks to LAN-Synced, Hardware-Verified Commercial Release

---

## 1. Golden Rules for Building This System with AI Agents

1. **Never Prompt "Build the Whole Hospital App":** Large multi-module prompts cause AI agents to output shallow mock screens without real double-entry journals or RBAC guards. Build strictly in **10 vertical slices (`Phase 0` → `Phase 9`)** where each slice ships database migrations + domain logic + unit tests + UI + keyboard bindings + audit logs end-to-end.
2. **Build the Accounting & Sequence Core BEFORE Clinical Billing (`Phase 2` before `Phase 3–7`):** Because OPD consultations, Lab bills, Pharmacy POS sales, and IPD discharges all post to `journal_entries` and `bills`, building the double-entry ledger kernel early means zero refactoring later.
3. **Parallelize Independent Sub-Apps Only After `Phase 3`:** Once `Core`, `Auth/RBAC`, `Ledgers`, and `Patient/UHID` are merged, three parallel AI worktrees/subagents can build **IPD (`Phase 5`)**, **Laboratory (`Phase 6`)**, and **Pharmacy POS (`Phase 7`)** simultaneously without merge conflicts!
4. **Enforce Automated Gate Checks Between Phases:** Never start `Phase N+1` until `typecheck`, `lint`, and all unit/integration tests for `Phase 0..N` are 100% green.

---

## 2. Phase Dependency Graph (DAG)

```mermaid
flowchart TD
    P0["Phase 0 (Days 1-3): Monorepo, DB Schema, Paisa/GST Math & Design System Tokens"]
    P1["Phase 1 (Days 4-6): Multi-Tenant Onboarding, Split Auth, 9x25 RBAC & Audit Chain"]
    P2["Phase 2 (Days 7-10): Double-Entry Ledger Engine, Masters Setup & Main Shell + Ctrl+K"]
    P3["Phase 3 (Days 11-14): Reception, UHID, 15m Appointments, OPD Queue & Patient 360"]
    P4["Phase 4 (Days 15-18): Doctor Consultation EMR, Templates, Rx/Lab Orders & Ward Rounds"]
    P5["Phase 5 (Days 19-22): IPD Bed Board, Transfers, Nursing Station Vitals & Duty Roster"]
    P6["Phase 6 (Days 19-24): Laboratory LIMS Sub-App (Barcodes, Results, Verify, Bilingual Setup)"]
    P7["Phase 7 (Days 23-28): Pharmacy POS Sub-App (FEFO Batches, F2-F9 POS, Purchases, Returns)"]
    P8["Phase 8 (Days 29-33): Billing Cash Desk Sub-App, Split Receipts, Counter Close & GST Filing"]
    P9["Phase 9 (Days 34-40): 84 Reports Engine, Thermal/A5/A4 Print, Offline LAN Sync & E2E Hardening"]

    P0 --> P1 --> P2 --> P3 --> P4
    P4 --> P5
    P4 --> P6
    P4 --> P7
    P5 --> P8
    P6 --> P8
    P7 --> P8
    P8 --> P9
```

---

## 3. Step-by-Step Phases & Ready-to-Run AI Agent Prompts

Copy and paste each prompt into a fresh AI agent session at the start of each phase.

---

### Phase 0 — Foundation, Schema, Paisa Math & Design Tokens *(Days 1–3)*
- **Deliverables:** Initialized repo (Stack A Flutter or Stack B Next.js/Tauri), complete database migrations (`04-DATABASE-SCHEMA-AND-DATA-MODELS.md`), `MoneyPaisa` & `computeInclusiveGst` utilities (`05-TRD.md`), `ShortcutRegistry`, and full theme/component primitives (`06-DESIGN-DOCUMENT.md` including all 6 theme presets).
- **Copy-Paste Prompt:**
  ```text
  Read AGENTS.md, docs/blueprint/04-DATABASE-SCHEMA-AND-DATA-MODELS.md, docs/blueprint/05-TRD.md (Sections 1, 2.1, 2.5, 4), and docs/blueprint/06-DESIGN-DOCUMENT.md (Sections 1–5).

  Execute Phase 0 completely with zero placeholders:
  1. Initialize the monorepo directory structure defined in AGENTS.md Section 4.
  2. Create complete database schema & migrations for all 7 domains in 04-DATABASE-SCHEMA-AND-DATA-MODELS.md, enforcing BIGINT paisa columns, foreign keys, CHECK constraints, and composite indexes.
  3. Implement core domain utilities: UUIDv7 generator, atomic sequence allocator (SH, BL, RC, LB, PH, PU, IPD, JV), Indian en-IN currency formatter, and inclusive/exclusive GST paisa split functions with exhaustive unit tests.
  4. Implement the Design System primitives: all 6 Appearance theme presets, Poppins + Noto Sans Devanagari + tabular-nums typography, KPI tile, status pill, filter chip group, virtualized DataGrid, modal/drawer, and centralized ShortcutRegistry.
  Verify compilation, lint, and 100% passing unit tests before finishing.
  ```

---

### Phase 1 — Multi-Tenant Onboarding, Split Auth, 9×25 RBAC & Hash-Chained Audit *(Days 4–6)*
- **Deliverables:** Split-screen Sign-in (with clickable 3-slide carousel), `Switch` hospital modal, `Forgot password` modal, 3-step `Register your hospital` wizard + `seedTenantMasters()`, Argon2id auth, 15-min idle session lock, 9×25 RBAC middleware + Assign/Matrix UI, and SHA-256 hash-chained `Audit Log` with CSV export.
- **Copy-Paste Prompt:**
  ```text
  Read AGENTS.md, docs/blueprint/02-PRD.md (Sections 1, 2, 7.6), docs/blueprint/03-ARCHITECTURE-DOCUMENT.md (Section 4), and docs/blueprint/04-DATABASE-SCHEMA-AND-DATA-MODELS.md (Section 4).

  Execute Phase 1 end-to-end:
  1. Build the Split-Screen Sign-In view (clickable + swipeable + auto-advancing 3-slide showcase, hospital code header with Switch modal, Forgot password modal, environment-gated Demo Accounts card).
  2. Build the 3-step Register Your Hospital wizard with live right-hand workspace preview and wire it atomically to seedTenantMasters(tenantId) (seeding 6 departments, 4 ward tiers/25 beds, 6 charge heads, 4 payment methods, 9 roles x 25 permissions, and 22 system ledgers) plus optional seedDemoHospital().
  3. Implement Argon2id login, 15-minute configurable idle session timeout (logging SESSION_TIMEOUT), and backend/service RBAC guard enforcing all 25 permission keys.
  4. Build Setup -> Administration -> Users, Roles & Permissions (both Assign toggle view and 9-column Matrix view), and Audit Log screen (with SHA-256 hash-chain verification and Copy as CSV).
  Write integration tests proving unauthorized roles are rejected on protected mutations.
  ```

---

### Phase 2 — Double-Entry Ledger Kernel, Main Shell, `Ctrl+K` & Setup Masters *(Days 7–10)*
- **Deliverables:** Immutable `postJournalEntry()` engine enforcing `SUM(Dr) == SUM(Cr)`, Main Hospital Shell (collapsible navy sidebar, breadcrumbs, sync badge, `15-queue` notification bell infrastructure, `Ctrl+K` command palette), `Dashboard` (`Summary` + `12/12` checklist + `Today board`), and all `Setup` master CRUD screens (`Departments`, `Doctors` with user login provisioning & CSV export, `Wards & Beds`, `Services`, `Charge Heads`, `Hospital Settings` 6 tabs, `Backup & Restore`).
- **Copy-Paste Prompt:**
  ```text
  Read AGENTS.md, docs/blueprint/02-PRD.md (Sections 3, 4.1, 7), docs/blueprint/04-DATABASE-SCHEMA-AND-DATA-MODELS.md (Section 3), and docs/blueprint/06-DESIGN-DOCUMENT.md (Section 4.2).

  Execute Phase 2 end-to-end:
  1. Build the Double-Entry Accounting Kernel (Account groups, Ledgers, JournalEntry/JournalLine transactional poster enforcing strict Dr == Cr balance and immutability).
  2. Build the Tier-1 Main Hospital Shell, Global Ctrl+K Command Search, 15-Queue Operational Notification Popover, and Dashboard (Summary with 12/12 setup checklist, 7-day collection & IPD occupancy charts + Today board).
  3. Build all Setup master management screens: Clinical (Departments, Doctors with login provisioning & CSV export, Clinical/Rx Templates), Wards & Beds, Billing (Services, Prices, OPD Charges, Charge Heads, Payment Methods, Discount Rules), Hospital Settings (all 6 tabs including live Appearance switcher & Numbering config), and Backup & Restore (encrypted snapshot + Clear demo data).
  Write unit and integration tests for unbalanced journal rejection and master CRUD RBAC.
  ```

---

### Phase 3 — Reception, UHID, 15-Minute Scheduler, OPD Queue & Patient 360 *(Days 11–14)*
- **Deliverables:** Reception `Desk` (live OPD doctor status cards, quick lookup), `Register New Patient` modal (with 13+ quick symptom chips + immediate OPD token & consultation bill option), `Appointments` (all 7 sub-tabs + 15-min slot collision engine), `OPD Queue`, and `Patients` directory + **Patient 360** unified timeline.
- **Copy-Paste Prompt:**
  ```text
  Read AGENTS.md and docs/blueprint/02-PRD.md (Section 4.2).

  Execute Phase 3 end-to-end:
  1. Build Reception -> Desk (live doctor OPD status cards, quick patient search, KPI pills) and Register New Patient modal (SH... UHID allocation, family phone warning without blocking, 13+ symptom chips, optional immediate OPD token + consultation fee bill).
  2. Build Reception -> Appointments across all 7 sub-tabs (15-min Schedule grid with slot-collision guard, List, Follow-ups, Waiting list, Doctor schedules, History, Settings).
  3. Build Reception -> OPD Queue (real-time per-doctor token status transitions and wait-time counter).
  4. Build Reception -> Patients directory (with Admitted / Pending Dues filters) and Patient 360 (Account Summary + unified chronological timeline of OPD visits, receipts, lab reports, pharmacy bills, and IPD stays).
  Verify with integration tests for UHID uniqueness, 15-min slot double-booking prevention, and OPD bill journal posting.
  ```

---

### Phase 4 — Doctor Consultation EMR, e-Prescription, Lab Orders & Ward Rounds *(Days 15–18)*
- **Deliverables:** `Viewing doctor` switcher, `My Queue`, split-screen Active Consultation EMR (past history + 1-click repeat Rx, vitals + BMI, clinical note templates, e-Rx builder showing live pharmacy stock counts + English/Marathi timing instructions, lab test ordering, follow-up & IPD admission recommendation), `A5/A4` Rx print, and `Ward Rounds` tracker.
- **Copy-Paste Prompt:**
  ```text
  Read AGENTS.md, docs/blueprint/02-PRD.md (Section 4.3), and docs/blueprint/05-TRD.md (Section 5).

  Execute Phase 4 end-to-end:
  1. Build Doctor -> My Queue with Viewing doctor switcher (restricted appropriately by RBAC) and live status counters.
  2. Build the split-screen Consultation EMR workspace: past visits & lab summary on left (with Repeat Last Rx), vitals strip with auto-BMI, template-assisted clinical notes, e-Prescription builder (displaying real-time in-house pharmacy stock badges and bilingual English/Marathi dosage timing), Lab/Radiology order picker, and follow-up scheduler.
  3. Ensure completing a consultation atomically routes pending prescriptions to Pharmacy -> Today, routes lab orders to Laboratory -> Today, updates OPD queue status, and generates printable A5/A4 prescriptions.
  4. Build Doctor -> Ward Rounds (To see today / Seen today bed cards, Open chart drawer, Mark visited logging DOCTOR_ROUND in audit_logs).
  ```

---

### Phase 5 — IPD Admissions, 4-Tier Bed Transfers, Nursing Station & Duty Roster *(Days 19–22)*
- **Deliverables:** Live 4-tier `In-patients` Bed Board, Admission & Advance Deposit flow, mid-stay Bed Transfer with ward-tier rate accrual (`05-TRD.md` Section 2.3), `Nursing Station` (shift banner, 4-hr vitals charting, `SpO2`/temp/BP threshold alerts, MAR notes, `Send indent` to Pharmacy, `Discharge summary` marking `Ready for discharge`), and weekly `Duty Roster`.
- **Copy-Paste Prompt:**
  ```text
  Read AGENTS.md, docs/blueprint/02-PRD.md (Section 4.4), and docs/blueprint/05-TRD.md (Section 2.3).

  Execute Phase 5 end-to-end:
  1. Build IPD -> In-patients visual bed board across General, Semi-Private, Private, and ICU wards; implement Admission (IPD2026-...), Advance Receipt option, and Mid-Stay Bed Transfer with exact daily tariff segment tracking.
  2. Build IPD -> Nursing Station: active Day/Night shift banner (highlighting patients without an assigned nurse), filter chips, patient bed cards, Vitals & Visit drawer (vitals trend chart + automatic SpO2/Temp/BP critical alert flags pushing to Notification Bell), Pharmacy Ward Indent creator, and structured Discharge Summary builder.
  3. Build IPD -> Duty Roster weekly shift planner feeding live nurse shift counts.
  Write unit & integration tests for same-day vs multi-day ward transfer tariff proration and vitals alert triggers.
  ```

---

### Phase 6 — Laboratory LIMS Sub-Application *(Days 19–24 — Parallelizable)*
- **Deliverables:** Full-screen Laboratory Sub-App, `Collect` & `Receive` barcode top modals + USB barcode wedge interceptor, `Dashboard` & `Today` worklist, keyboard-first `New lab bill` (`LB2026-...`, `F3`/`F4`/`F8`/`Ctrl+S`, `<=10%` discount rule, Code-128 label print), `Results` (`Enter results`, age/sex reference range & derived formulas, `L`/`H`/`CRITICAL` flags with mandatory critical read-back log, `Reject/Recollect`, Pathologist `Approval` & `Verified` A4 PDF with QR code), bilingual **English/Marathi** `Laboratory settings`, and `More` specialty workflows (Cultures, Histopathology, Home collection, Send-out, QC).
- **Copy-Paste Prompt:**
  ```text
  Read AGENTS.md, docs/blueprint/02-PRD.md (Section 5.1), docs/blueprint/05-TRD.md (Sections 2.4, 4, 5), and docs/blueprint/06-DESIGN-DOCUMENT.md (Sections 4.3, 6.3).

  Execute Phase 6 end-to-end:
  1. Build the Tier-2 Full-Screen Laboratory Sub-Application shell with Find a screen... filter, Collect/Receive barcode modals, USB HID rapid-keystroke barcode scanner listener, and Back to hospital navigation.
  2. Build Lab Dashboard, Today worklist, and keyboard-driven New Lab Bill (F3 Patient, F4 Tests/Packages, <=10% unapproved discount cap, F8 Payment/Pay later, Ctrl+S Save + Code-128 barcode generation + balanced journal entry).
  3. Build Results lifecycle (Enter results with age/gender reference range auto-flagging & derived formulas, Reject/Recollect, Critical result read-back log, Pathologist Approval, and Verified A4 PDF report with digital signature & QR code surfaced immediately in Patient 360).
  4. Build Lab Setup (including bilingual English/Marathi feature toggles) and More screens (Cultures antibiogram, Histopathology narrative, Home collection, Send-out labs, Daily QC).
  ```

---

### Phase 7 — Medical / Pharmacy POS & FEFO Inventory Sub-Application *(Days 23–28 — Parallelizable)*
- **Deliverables:** Full-screen Medical/Pharmacy Sub-App, `Dashboard`, `Today` (1-click load Doctor e-Rx & IPD ward indents + near-expiry alerts), zero-mouse `New sale` POS (`PH2026-...`, `F2`–`F9`, `L` Short Book, `Ctrl+B` barcode, `Ctrl+S` `A5` GST invoice, atomic FEFO batch deduction, Schedule H1 validation, inclusive GST + COGS journals), `Returns` (Sale, IPD, Expiry write-off), `Purchase` (7 sub-tabs + `PU...` ITC journals), and `Stock` (5 sub-tabs).
- **Copy-Paste Prompt:**
  ```text
  Read AGENTS.md, docs/blueprint/02-PRD.md (Section 5.2), docs/blueprint/05-TRD.md (Sections 2.1, 2.2, 4, 5), and docs/blueprint/06-DESIGN-DOCUMENT.md (Sections 4.3, 6.2).

  Execute Phase 7 end-to-end:
  1. Build the Tier-2 Full-Screen Medical / Pharmacy Sub-Application shell.
  2. Build Pharmacy Dashboard and Today queues (1-click load pending Doctor e-Prescription or IPD Ward Indent into POS).
  3. Build the zero-mouse New Sale POS (F2-F9, L Short Book, Ctrl+B, Ctrl+S) backed by the atomic FEFO batch lock & deduction algorithm, Schedule H/H1 prescriber check, inclusive MRP GST split, COGS journal posting, and A5 GST print layout.
  4. Build Returns (Sale return restocking batch, IPD ward return crediting IPD bill, Expiry write-off), Purchase (all 7 tabs including Supplier Purchase Invoice PU... with free-qty scheme & Input GST ITC journal), Stock (all 5 tabs), and Pharmacy Masters.
  Write concurrency & unit tests for multi-batch FEFO splits, expired batch blocking, and exact paisa GST/COGS journals.
  ```

---

### Phase 8 — Billing Cash Desk, Final IPD Settlement & GST Accounting Sub-App *(Days 29–33)*
- **Deliverables:** Full-screen Billing & Accounts Sub-App, executive accounting `Dashboard`, `Today` Cash Desk (pending OPD/Lab bills + itemized `IPD final bill / discharge` reconciling bed transfers, indents, lab orders, and advance deposits), keyboard-driven `New bill` (`BL2026-...`), `Money in / out` (`Receipt`, `Payment`, `Expense`, `Advance`, `Journal/Contra`), `Day close` cash drawer reconciliation, ledger/book browsers, and `GSTR-1`, `GSTR-3B`, `HSN/SAC` filing engines.
- **Copy-Paste Prompt:**
  ```text
  Read AGENTS.md, docs/blueprint/02-PRD.md (Section 5.3), and docs/blueprint/04-DATABASE-SCHEMA-AND-DATA-MODELS.md (Section 3).

  Execute Phase 8 end-to-end:
  1. Build the Tier-2 Full-Screen Billing & Accounts Sub-Application shell and executive Accounting Dashboard.
  2. Build Today (Cash Desk) including pending bill collection (split tender Cash/Card/UPI/Cheque -> RC...), Counter Session Day Close reconciliation, and comprehensive IPD Final Bill & Discharge Settlement (aggregating bed stay segments, nursing, doctor rounds, lab bills, pharmacy indents minus IPD returns & advance deposits).
  3. Build keyboard-driven New Bill (F9, F8, Alt+D, Alt+R, Ctrl+S) and Money In / Out vouchers (Receipt, Supplier Payment, Hospital Expense, Patient Advance, Contra/Journal).
  4. Build Account Groups, Ledgers, Trial Balance verifier, and Indian GST return generators (GSTR-1 B2B/B2C JSON/CSV, GSTR-3B table, HSN/SAC summary).
  ```

---

### Phase 9 — 84-Report Catalog, Hardware Print Bridge, Offline LAN Sync & E2E Hardening *(Days 34–40)*
- **Deliverables:** Complete **84-report engine** across all 14 category chips (`02-PRD.md` Section 6) with print/CSV export, `80mm ESC/POS` raw thermal + `A5`/`A4` live document print preview (`Setup -> Hospital Settings -> Print`), Local LAN Authority <-> Cloud Outbox/Inbox sync worker (`03-ARCHITECTURE-DOCUMENT.md` Section 3), and full Playwright/Patrol E2E regression suite (`08-QA-TESTING-AND-ACCEPTANCE-MATRIX.md`).
- **Copy-Paste Prompt:**
  ```text
  Read AGENTS.md, docs/blueprint/02-PRD.md (Section 6), docs/blueprint/03-ARCHITECTURE-DOCUMENT.md (Sections 3, 5), and docs/blueprint/08-QA-TESTING-AND-ACCEPTANCE-MATRIX.md.

  Execute Phase 9 end-to-end:
  1. Implement the Unified Reports Engine rendering all 84 reports across the 14 category chips with parameterized date/doctor/department/mode filters, summary footer totals, A4 print, and CSV export.
  2. Wire the dual-path Print Engine (raw ESC/POS 80mm thermal byte generator + A5/A4 vector PDF + live interactive print preview in Hospital Settings).
  3. Implement and test the Outbox/Inbox LAN-to-Cloud delta sync worker with idempotency keys and offline reconnection recovery.
  4. Implement and run the complete automated QA & E2E test suite in 08-QA-TESTING-AND-ACCEPTANCE-MATRIX.md until 100% green.
  ```
