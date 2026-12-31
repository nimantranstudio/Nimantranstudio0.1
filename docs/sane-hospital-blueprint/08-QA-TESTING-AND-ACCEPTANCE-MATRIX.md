# 08 — QA Testing Strategy, Edge-Case Matrix & Hospital Go-Live Checklist

**Quality Gate Standard:** Zero Unbalanced Ledgers, Zero Negative Stock Batches, Zero Duplicate Document Numbers, 100% `9×25` RBAC Enforcement, Full Keyboard-Only POS Operability

---

## 1. Automated Test Pyramid Targets

| Test Layer | Coverage Target | Mandatory Scope |
| :--- | :--- | :--- |
| **1. Domain Unit Tests** | **100% of Financial, Stock & Clinical Math** | Paisa GST inclusive/exclusive splits, odd-paisa `CGST/SGST` rounding, FEFO multi-batch splits, IPD mid-stay bed-tier upgrade proration, Lab age/sex critical range evaluator, derived lab formulas. |
| **2. Transactional Integration Tests** | **100% of RPC / API Mutations & RBAC** | Every `9×25` role-permission pair (positive & negative `403` assertions), cross-tenant RLS isolation (`Tenant A` token attempting `Tenant B` UHID/bill read), unbalanced `journal_lines` rollback, hash-chained `audit_logs` tamper detection, offline `sync_outbox` idempotent replay. |
| **3. End-to-End (E2E) Workflow Tests** | **All Core Hospital Journeys** | Full keyboard-only POS checkout (`F3` → `F4` → `F8` → `Ctrl+S`), complete Patient Day (`Register UHID` → `OPD Visit` → `Doctor EMR Rx + Lab` → `Lab Barcode Collect/Result/Verify` → `Pharmacy POS Dispense` → `IPD Admit/Transfer/Vitals/Indent/Discharge` → `Final Cash/UPI Split Settlement` → `Trial Balance & GSTR-1 Verification`). |

---

## 2. Critical Financial, Clinical & Concurrency Edge-Case Matrix (24 Must-Pass Scenarios)

Every scenario below **must** exist as an automated test before production sign-off:

| ID | Domain | Scenario / Edge Case | Expected Deterministic Outcome |
| :- | :--- | :--- | :--- |
| `TC-01` | **GST Math** | Pharmacy MRP sale of `₹99.00` inclusive of `12%` GST (`1200 bps`) | `taxable = 8839p (₹88.39)`, `total_tax = 1061p`, `cgst = 530p (₹5.30)`, `sgst = 531p (₹5.31)`; `8839 + 530 + 531 === 9900p` exact; `journal_entry` balances to `0` paisa variance. |
| `TC-02` | **Ledger Integrity** | Forced software bug attempts to commit a `journal_entry` with `DR = 60000p`, `CR = 59999p` | Database transaction rolls back completely; no `bills` or `journal_entries` row persisted; error logged. |
| `TC-03` | **FEFO Split** | Patient needs `15` tablets; `Batch A` (exp next month, MRP `₹10`) has `6` left; `Batch B` (exp in 6 months, MRP `₹12`) has `20` | POS allocates `6` from `Batch A` at `₹10` + `9` from `Batch B` at `₹12` (`₹60 + ₹108 = ₹168`), prints 2 batch lines on `A5` invoice, sets `Batch A qty = 0`. |
| `TC-04` | **Expired Stock** | `Batch X` expired yesterday (`qty = 50`); cashier tries to bill or issue to IPD indent | Hard block: `Batch X` excluded from FEFO & blocked in `F6` manual picker; surfaces in `Near expiry & expired` for formal `Expiry write-off`. |
| `TC-05` | **POS Concurrency** | Two pharmacy counters hit `Ctrl+S` at the exact same millisecond for the last `10` tablets of `Batch Z` | `FOR UPDATE` row lock serializes transactions: Counter 1 succeeds (`PH2026-00010`, `qty -> 0`); Counter 2 receives clean `INSUFFICIENT_STOCK` toast with 1-click `Short Book (L)`. |
| `TC-06` | **Schedule H1** | Pharmacist bills a `Schedule H1` antibiotic for walk-in `"Cash Customer"` with blank Doctor Name | Validation blocks `Ctrl+S` until `Patient Name`, `Phone/Address`, and `Prescribing Doctor Name` are populated; auto-appears in Report `#64` (Schedule H1 Register). |
| `TC-07` | **Discount Cap** | `Receptionist` or `Lab` user enters `15%` discount on `New bill` / `New lab bill` (role cap = `10%`) | Blocked inline: requires either lowering `<= 10%` or entering reason + supervisor override (`billing.approve_discounts_refunds`), logging `DISCOUNT_OVERRIDE` in `audit_logs`. |
| `TC-08` | **Split Tender** | Bill of `₹1,150` paid `₹500 Cash` + `₹650 UPI (UTR 998811)` | Single `RC...` receipt generated; `journal_lines` debits `Cash in Hand ₹500` and `Bank UPI ₹650`, credits `Patient Receivable ₹1,150`; Counter `Day close` expects only `₹500` physical cash increase. |
| `TC-09` | **IPD Bed Upgrade** | Patient admitted in `General Ward (₹1,200/d)` at `9:00 AM`, transferred same day at `4:00 PM` to `ICU (₹8,000/d)` | Old bed `101-A` freed (`CLEANING`/`AVAILABLE`), `401-A` marked `OCCUPIED`; day's bed tariff applies higher tier (`₹8,000`) with full segment audit in `ipd_bed_transfers`. |
| `TC-10` | **IPD Advance > Final Bill** | Patient deposits `₹25,000` IPD advance; final accrued IPD + Pharmacy - IPD Return bill is `₹21,400` | Final settlement adjusts `₹21,400` from `Patient Advance Deposits` liability and flags `₹3,600` refundable credit balance requiring `REFUND` voucher to zero out liability. |
| `TC-11` | **IPD Ward Return** | Nurse indents `10` vials to ICU patient; `4` unused vials returned before discharge | `IPD return` increments exact original `product_batches` by `4` and posts credit reduction on patient's running IPD bill + reverses pharmacy inventory/income journal. |
| `TC-12` | **Critical Lab Value** | Lab tech enters `SpO2 / Potassium = 6.8 mmol/L` or `Hemoglobin = 5.4 g/dL` (crosses `crit_high`/`crit_low`) | Flagged `CRITICAL (!!)` in crimson; increments top-bar Notification Queue `#13`; requires mandatory `Notified to Dr./Sister <Name>` read-back log. |
| `TC-13` | **Neonatal vs Adult Lab Range** | `CBC` run for a `5-day-old newborn` (`Hb 17.5 g/dL`) vs `35-year-old adult female` (`Hb 17.5 g/dL`) | Newborn evaluates `NORMAL` against neonatal range (`14.5–22.5`); adult female evaluates `HIGH (H)` against adult female range (`12.0–15.5`). |
| `TC-14` | **Unverified Lab Gate** | Lab tech enters `CBC` result (`RESULT_ENTERED`) when mandatory Pathologist sign-off is enabled | Patient 360 & Reception show status `"In Lab — Pending Pathologist Verification"`; PDF download/print remains watermarked/locked until `lab.verify_approve` signs off. |
| `TC-15` | **Vitals Anomaly Guard** | Nurse accidentally types `Temp = 23°F` or `SpO2 = 230%` (like the raw demo data anomaly observed in reference app) | Hard physiological bounds validator rejects impossible values (`SpO2 > 100%` or `< 30%`, `Temp < 80°F` or `> 112°F`) while allowing genuine clinical extremes (`SpO2 = 78%`, `Temp = 104.5°F`) with critical alerts! |
| `TC-16` | **15-Min Slot Collision** | Two receptionists attempt to book `Dr. Anil Mehta` at `10:15 AM` on `5 Dec 2026` | Unique partial index / slot lock allows first booking and rejects second with instant suggestion of `10:30 AM` or `Add to Waiting list`. |
| `TC-17` | **Tenant Isolation** | Authenticated `Super Admin` of `hospital_code: citycare` crafts raw API request with `patient_id` belonging to `hospital_code: sane` | Returns `404 Not Found` (both application guard and PostgreSQL RLS filter out foreign `tenant_id`). |
| `TC-18` | **RBAC Bypass Attempt** | `Receptionist` role invokes `POST /v1/admin/demo-data/clear` or `POST /v1/lab/samples/:bc/verify` directly via HTTP | Rejected with `403 FORBIDDEN` (`MISSING_PERMISSION`); attempt logged in `audit_logs`. |
| `TC-19` | **15-Min Idle Lock** | Nursing Station PC left untouched for `15m 01s` | Session auto-locks to re-authentication prompt, preserving unsaved draft context locally after same user unlocks, and writes `SESSION_TIMEOUT` to `audit_logs`. |
| `TC-20` | **Offline LAN Fiber Cut** | Unplug WAN router during peak OPD; execute `20` OPD tokens, `15` Pharmacy POS sales, `10` Lab barcodes across 4 LAN PCs; reconnect WAN 3 hours later | Zero LAN interruption, sequential `SH`/`BL`/`PH`/`LB` numbers gap-free, `sync_outbox` drains all events idempotently to Cloud within `< 60s` of reconnect, Sync badge turns green. |
| `TC-21` | **Audit Tamper Check** | Attacker runs manual SQL `UPDATE bills SET net_payable_paisa = 100` or edits an `audit_logs` row | Audit Chain Verifier (`Setup -> Audit Log -> Verify Integrity`) detects broken `SHA-256` hash link at exact tampered row timestamp. |
| `TC-22` | **Clear Demo Data Safety** | Admin runs `Clear demo data` after inspecting seeded hospital | All demo patients, visits, bills, journals, and stock transactions wipe cleanly; `number_sequences` reset to `0`; all configured Doctors, Wards/Beds, Tariffs, Print headers, and Roles remain 100% intact. |
| `TC-23` | **Backup & Restore** | Take `.sane.bak` snapshot -> delete data -> restore `.sane.bak` | Exact row counts, `Trial Balance (Dr == Cr)`, `Patient 360` timelines, and `product_batches` match pre-snapshot SHA-256 state bit-for-bit. |
| `TC-24` | **Zero-Mouse POS Flow** | Unplug mouse; complete 5 consecutive Pharmacy POS bills + 3 New Lab Bills using keyboard + USB barcode scanner only | Every field reachable via `F2`–`F9` / `Tab` / `Enter` / `Ctrl+S` with visible focus indicators and `< 20s` per bill checkout time. |

---

## 3. Hospital Floor Pre-Go-Live Verification Checklist

Before switching a real hospital over to Sane Hospital on Day 1:

- [ ] **Statutory & Profile Check:** `GSTIN`, `Drug License Nos (20B/21B)`, `Clinical Establishment Reg. No.`, and all Doctor `MMC / State Medical Council Reg. Nos.` verified on printed `A4`, `A5`, and `80mm` outputs.
- [ ] **Demo Credentials Disabled:** `SHOW_DEMO_CREDENTIALS=false` verified; all default `@*.local` passwords rotated (`must_change_password = false` confirmed for real staff).
- [ ] **Hardware Burn-In Test:**
  - [ ] `80mm` USB/LAN thermal printer cuts cleanly without clipping right-hand `₹` decimals.
  - [ ] `50×25mm` Code-128 vacutainer labels scan cleanly on curved EDTA/Serum tubes at the Lab reception bench.
  - [ ] `A4` Lab Report respects hospital pre-printed letterhead top/bottom margins when header toggle is off.
- [ ] **CA / Accounting Sign-Off:** Run sample day (`OPD + IPD + Pharmacy + Lab + Supplier Purchase + Return + Refund`) and have hospital Chartered Accountant verify `Trial Balance`, `GSTR-1`, `GSTR-3B`, and `HSN/SAC` totals.
- [ ] **Offline Drill:** Physically disconnect hospital internet router for 30 minutes with Reception, Doctor, Lab, and Pharmacy staff transacting simultaneously on LAN, then reconnect and verify green Cloud Sync.
- [ ] **Backup Drill:** Verify automated local encrypted snapshot directory is writing to a secondary drive/NAS and test a full restore on a spare laptop.
