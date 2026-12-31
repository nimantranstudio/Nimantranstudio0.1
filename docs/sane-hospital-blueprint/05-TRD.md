# 05 — Technical Requirements Document (TRD): Sane Hospital

**Document Scope:** Concrete Stack Specifications, Domain Algorithms, Internal Service / API Contracts, Keyboard Engine Bindings, Print/Barcode Specs, and Non-Functional SLAs

---

## 1. Stack Specification & Package Matrix

Choose **one** stack in `Phase 0` and hold all dependencies pinned across the monorepo:

| Capability | Option A: Flutter Cross-Platform (1:1 Reference Stack) | Option B: TypeScript + Next.js + Tauri Desktop |
| :--- | :--- | :--- |
| **Language & Compiler** | Dart `3.6+` (strict null-safety, `very_good_analysis`) | TypeScript `5.7+` (`strict: true`, `noUncheckedIndexedAccess: true`) |
| **UI Framework** | Flutter `3.27+` (Web Wasm/CanvasKit + Windows/macOS Desktop) | React `19` + Next.js `15` (App Router) + Tailwind CSS `4` + Radix UI |
| **Desktop / LAN Wrapper** | Native Flutter Windows `.exe` + embedded `shelf` HTTP/WS LAN server | Tauri `2.x` (Rust core + local Fastify/SQLite LAN authority process) |
| **Client State & Cache** | `flutter_riverpod` + `riverpod_annotation` | `TanStack Query v5` + `Zustand` (POS draft & shortcut scopes) |
| **Database & ORM** | `Drift` (SQLite3 / SQLCipher local) + PostgreSQL `16` cloud | `Drizzle ORM` + `better-sqlite3` (LAN) + PostgreSQL `16` cloud |
| **PDF & Print Engine** | `pdf` + `printing` + `esc_pos_utils_plus` | `@react-pdf/renderer` + Tauri Rust `escpos` raw USB/TCP `:9100` |
| **Barcode Generation** | `barcode` (`Barcode.code128()`, `Barcode.qrCode()`) | `bwip-js` (`code128`, `qrcode`) |
| **Automated Testing** | `flutter_test` + `integration_test` + `patrol` | `Vitest` (unit/integration) + `Playwright` (E2E keyboard & UI flows) |

---

## 2. Core Domain Algorithms (Exact Mathematical Specifications)

### 2.1 Integer-Paisa GST & MRP Reverse-Tax Calculation (Pharmacy POS)
Indian retail medicines are sold on **MRP (inclusive of GST)**, whereas hospital services/purchases are often **exclusive of GST**. All math uses integer paisa (`BIGINT`) and basis points (`12% = 1200 bps`) with half-even rounding:

```typescript
export interface GstSplit {
  grossPaisa: bigint;
  discountPaisa: bigint;
  taxablePaisa: bigint;
  cgstPaisa: bigint;
  sgstPaisa: bigint;
  igstPaisa: bigint;
  netTotalPaisa: bigint;
}

/**
 * Inclusive GST split (Pharmacy MRP sales):
 * Net Inclusive = (qty * unitMrpPaisa) - discountPaisa
 * Taxable = round(NetInclusive * 10000 / (10000 + gstRateBps))
 * TotalTax = NetInclusive - Taxable (guarantees Taxable + Tax === NetInclusive to the exact paisa!)
 */
export function computeInclusiveGst(
  lineInclusivePaisa: bigint,
  discountPaisa: bigint,
  gstRateBps: number,
  isInterState: boolean
): GstSplit {
  const netTotalPaisa = lineInclusivePaisa - discountPaisa;
  if (gstRateBps === 0) {
    return {
      grossPaisa: lineInclusivePaisa,
      discountPaisa,
      taxablePaisa: netTotalPaisa,
      cgstPaisa: 0n,
      sgstPaisa: 0n,
      igstPaisa: 0n,
      netTotalPaisa,
    };
  }
  const denominator = BigInt(10000 + gstRateBps);
  const taxablePaisa = (netTotalPaisa * 10000n + denominator / 2n) / denominator;
  const totalTaxPaisa = netTotalPaisa - taxablePaisa;

  if (isInterState) {
    return {
      grossPaisa: lineInclusivePaisa,
      discountPaisa,
      taxablePaisa,
      cgstPaisa: 0n,
      sgstPaisa: 0n,
      igstPaisa: totalTaxPaisa,
      netTotalPaisa,
    };
  }
  const cgstPaisa = totalTaxPaisa / 2n;
  const sgstPaisa = totalTaxPaisa - cgstPaisa; // Absorbs odd-paisa remainder cleanly
  return {
    grossPaisa: lineInclusivePaisa,
    discountPaisa,
    taxablePaisa,
    cgstPaisa,
    sgstPaisa,
    igstPaisa: 0n,
    netTotalPaisa,
  };
}
```

### 2.2 Atomic FEFO Batch Allocation Algorithm (Pharmacy POS & IPD Indents)
When dispensing `requestedQty` of `productId` from `storeId`:
1. Begin database transaction with `SERIALIZABLE` / row-level `FOR UPDATE` lock on `product_batches`.
2. Query candidate batches:
   ```sql
   SELECT id, batch_no, expiry_date, qty_on_hand, mrp_paisa, purchase_rate_paisa
   FROM product_batches
   WHERE tenant_id = :tid
     AND store_id = :storeId
     AND product_id = :productId
     AND expiry_date >= CURRENT_DATE
     AND qty_on_hand > 0
   ORDER BY expiry_date ASC, batch_no ASC
   FOR UPDATE;
   ```
3. Iterate candidates greedily:
   - Allocate `take = MIN(remainingQty, batch.qty_on_hand)`.
   - Decrement `batch.qty_on_hand -= take` and emit one `pharmacy_sale_items` row per distinct batch consumed (since two batches may have different `MRP` or `expiry_date`).
4. If `remainingQty > 0` after exhausting valid batches, abort transaction with `INSUFFICIENT_UNEXPIRED_STOCK` and offer 1-click `Add to Short Book (L)`.

### 2.3 IPD Bed Charge & Mid-Stay Ward Transfer Accrual Engine
Hospitals calculate bed & nursing charges on a **24-hour cycle or calendar check-out cutoff** (default `12:00 PM Noon` configurable in `Hospital Settings`):
- **Initial Admission:** Opens an active segment `(ward_id, bed_id, start_at = admission_at, end_at = NULL)`.
- **Mid-Stay Transfer (e.g., `General ₹1,200/d` → `ICU ₹8,000/d` at 3:00 PM):**
  - Closes old segment `end_at = transfer_at`, opens new segment `start_at = transfer_at`.
  - **Same-Day Upgrade Rule (Indian Hospital Standard):** If a patient transfers across ward tiers within the same billing day, charge the **higher ward tier rate** for that day unless manually overridden by `billing.approve_discounts_refunds`.
- **Daily Midnight / Pre-Discharge Accrual:** Computes accrued unbilled days from `ipd_bed_transfers` segments so **IPD Running Bill vs Advance Deposit** stays accurate in real time.

### 2.4 Lab Reference Range & Critical Alert Evaluator
On entering `observedValue` for a `lab_test_parameter`:
1. Compute patient age in exact days at `sample.collected_at` (`ageDays`) and match `patient.gender` (`MALE` / `FEMALE` or `ANY` fallback) against `ref_ranges_json`.
2. Classify flag:
   - `observedValue <= range.crit_low || observedValue >= range.crit_high` → `CRITICAL` (triggers persistent top-bar alert #13 + requires mandatory `critical_notified_to` read-back entry before closing alert).
   - `observedValue < range.low` → `LOW`.
   - `observedValue > range.high` → `HIGH`.
   - Otherwise → `NORMAL`.

### 2.5 Atomic Document Sequence Generator
```sql
UPDATE number_sequences
SET current_value = current_value + 1
WHERE tenant_id = :tid AND series_key = :seriesKey
RETURNING prefix, include_year, pad_length, current_value;
```
- Format rule:
  - When `include_year = false` (e.g. `UHID`): `SH` + `LPAD(87, 6, '0')` → `SH000087`.
  - When `include_year = true` (e.g. `PHARM_SALE` in 2026): `PH2026-` + `LPAD(9, 5, '0')` → `PH2026-00009`.

---

## 3. Canonical API / Internal Service Contracts

Whether invoked over local IPC (Desktop/Drift) or HTTPS JSON (`/api/v1/*`), every command enforces `{ tenantId, actorUserId, idempotencyKey }` and returns typed `{ ok: true, data }` or `{ ok: false, error: { code, message, fieldErrors } }`:

| Domain | Endpoint / RPC Command | Required Permission | Transactional Side Effects |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /v1/tenants/register` | Public | Creates `tenants`, `roles`, `role_permissions`, `Super Admin`, `number_sequences`, default `ledgers` & masters; returns JWT. |
| **Auth** | `POST /v1/auth/login` | Public | Verifies `hospital_code` + `email` + `Argon2id` hash; logs `LOGIN` in `audit_logs`; starts session. |
| **Global** | `GET /v1/search?q=<term>` | Authenticated | Prefix + trigram search across Patients, Bills, Doctors, Products, Lab Tests, and 84 Report routes (`< 40ms`). |
| **Reception** | `POST /v1/patients` | `patient.register_edit` | Allocates `SH...` UHID, creates patient sub-ledger, optionally creates `opd_visits` + consultation `bills`. |
| **Reception** | `POST /v1/appointments` | `opd.manage_appointments` | Checks doctor schedule + 15-min slot collision; creates `BOOKED` or `WAITLISTED` appointment. |
| **EMR** | `POST /v1/consultations/:visitId/complete` | `emr.consult_write` | Saves vitals, notes, `prescriptions` (pushes to Pharmacy `Today`), `lab_orders` (pushes to Lab `Today`), marks OPD visit `COMPLETED`. |
| **IPD** | `POST /v1/ipd/admissions` | `ipd.admit_transfer_discharge` | Locks target bed (`OCCUPIED`), allocates `IPD2026-...`, records initial transfer segment, optionally collects `IPD_ADVANCE` receipt. |
| **IPD** | `POST /v1/ipd/:id/vitals` | `ipd.nursing_station` | Saves `ipd_vitals`, evaluates `SpO2`/`Temp`/`BP` thresholds, broadcasts live Nursing Station alert if abnormal. |
| **Lab** | `POST /v1/lab/orders` | `lab.billing_collect` | Allocates `LB2026-...`, creates `lab_samples` with unique `Code-128` barcodes, creates `bills` + balanced `journal_entries`. |
| **Lab** | `POST /v1/lab/samples/:barcode/transition` | `lab.billing_collect` / `lab.enter_results` / `lab.verify_approve` | Transitions `ORDERED -> COLLECTED -> RECEIVED -> RESULT_ENTERED -> VERIFIED`; pushes verified report to Patient 360. |
| **Pharmacy** | `POST /v1/pharmacy/sales` | `pharmacy.pos_dispense` | Executes FEFO batch lock & deduction, allocates `PH2026-...`, enforces Schedule H1 fields, posts sales + GST + COGS `journal_entries`. |
| **Pharmacy** | `POST /v1/pharmacy/purchases` | `pharmacy.purchase_stock` | Allocates `PU2026-...`, upserts `product_batches` quantities/MRP/PTR, posts inventory + Input GST ITC + Supplier payable journal. |
| **Billing** | `POST /v1/billing/bills` | `billing.create_collect` | Enforces discount limit (`<= 10%` or `billing.approve_discounts_refunds`), allocates `BL2026-...`, posts receivable + income + GST journal. |
| **Billing** | `POST /v1/billing/receipts` | `billing.create_collect` | Allocates `RC2026-...`, links `receipt_allocations`, updates bill `paid_paisa`/`status`, posts Cash/UPI/Card receipt journal. |
| **Billing** | `POST /v1/billing/counter-close` | `billing.create_collect` | Reconciles `counter_sessions` opening cash + cash receipts - cash refunds/expenses vs physical cash count; logs variance. |
| **Admin** | `POST /v1/admin/backups/create` | `admin.settings_audit_backup` | Exports AES-256-GCM encrypted `.sane.bak` snapshot with SHA-256 manifest checksum. |
| **Admin** | `POST /v1/admin/demo-data/clear` | `admin.settings_audit_backup` | Truncates tenant transactional rows (`patients`, `bills`, `sales`, `journal_entries`, etc.), resets `number_sequences` to `0`, keeps masters intact, logs `DEMO_DATA_CLEARED`. |

---

## 4. Global & POS Keyboard Shortcut Registry

Every shortcut below must be bound via a centralized `ShortcutRegistry` that suppresses browser defaults (`e.preventDefault()`) when inside POS workspaces:

| Scope | Key Combination | Bound Action |
| :--- | :--- | :--- |
| **Global (Everywhere)** | `Ctrl+K` / `Cmd+K` | Open Global Command Search Palette |
| **Global (Everywhere)** | `?` *(when not typing in input)* | Toggle Contextual Module Help & Shortcut Cheat-Sheet |
| **Global (Modals/Drawers)** | `Esc` | Close topmost modal/drawer (prompts if dirty POS form) |
| **Pharmacy POS (`New sale`)** | `F2` | Clear / Start New POS Sale (prompts if current cart non-empty) |
| **Pharmacy / Lab / Billing** | `F3` | Focus Patient / Customer Search Lookup |
| **Pharmacy / Lab** | `F4` | Focus Medicine / Lab Test & Package Search Table |
| **Pharmacy POS** | `F6` | Open Manual Batch Override Picker for active row |
| **Pharmacy / Billing** | `F7` / `Alt+D` | Focus Bill Discount Input (`₹` / `%`) |
| **Pharmacy / Lab / Billing** | `F8` | Jump to Payment Mode / Split Tender Selector (`Cash / Card / UPI / Cheque`) |
| **Billing / Pharmacy** | `F9` | Add Service Row (`New bill`) / Hold or Recall Parked Bill (`Pharmacy POS`) |
| **Billing (`New bill`)** | `Alt+R` | Focus Referring / Consulting Doctor Selector |
| **Pharmacy POS** | `L` *(when search has 0 stock)* | Quick-log searched medicine into **Short Book** |
| **Pharmacy POS** | `Ctrl+B` | Toggle Dedicated Barcode Continuous Scan Mode |
| **All Entry Forms & POS** | `Ctrl+S` / `Cmd+S` | Validate, Save Transaction & Trigger Configured Print (`80mm` / `A5` / `A4`) |

---

## 5. Print & Document Layout Specifications

| Document Type | Default Format | Dimensions | Mandatory Header / Body / Footer Elements |
| :--- | :--- | :--- | :--- |
| **OPD Token / Cash Receipt (`RC...`)** | `80mm Thermal` | `80mm` roll (`72mm` printable, `42/48` chars/line) | Hospital name, phone, GSTIN, UHID, Token `#` (24pt bold), Doctor & Dept, Amount, Payment Mode/UTR, Cashier initials, timestamp. |
| **Pharmacy Retail Invoice (`PH...`)** | `A5 Landscape` *(or `80mm`)* | `210mm × 148mm` | Hospital/Pharmacy name, **Drug License `20B/21B`**, **GSTIN**, Patient & Doctor name, HSN, Batch `#`, Exp `MM/YY`, Qty, MRP, Taxable, CGST/SGST breakup, Pharmacist sign line. |
| **OPD e-Prescription** | `A5` or `A4` | Configurable | Hospital letterhead, Doctor name, Qualification & **MMC Reg. No.**, Patient UHID/Age/Sex/Weight/Vitals, Diagnosis, `Rx` table (Medicine, Dosage `1-0-1`, English/Marathi timing, Duration), Lab advice, Follow-up date, Doctor signature. |
| **Verified Lab Report (`LB...`)** | `A4 Portrait` | `210mm × 297mm` | Letterhead toggle (for pre-printed stationery), Code-128 barcode, Collected/Received/Reported timestamps, Parameter, Bold Abnormal Result (`H`/`L`/`!!`), Unit, Age/Sex Reference Range, Method, Pathologist digital signature, **Verification QR Code**. |
| **IPD Final Bill & Discharge Summary** | `A4 Portrait` | `210mm × 297mm` | Admission/Discharge timestamps, Ward/Bed stay breakdown, Charge-Head summary + itemized annexure, Advance receipts deducted, Net settlement, Authorized signatory. |

---

## 6. Non-Functional Requirements & SLAs

1. **Performance:**
   - Local LAN / cached view switch: `< 50ms` frame-to-interactive (`60fps` scroll on 10,000-row tables via virtualized lists).
   - POS medicine/test autocomplete (`F4`): `< 25ms` keystroke-to-dropdown over `25,000` local SKUs.
   - Atomic Bill/POS save (`Ctrl+S` to print trigger): `< 180ms` on LAN, `< 400ms` on Cloud.
2. **Offline Resilience & RPO/RTO:**
   - **Zero-downtime local operation** during complete internet blackouts on Hospital LAN deployments.
   - Automated local rolling encrypted backup every `4 hours` + daily cloud snapshot (`RPO <= 15 mins` when online; local restore `RTO < 5 mins`).
3. **Accessibility & Localization:**
   - Full semantic DOM / ARIA tree exposed by default (fixing the reference Flutter canvas offscreen accessibility limitation so screen readers and Playwright E2E selectors work out-of-the-box).
   - Indian currency (`en-IN`, `₹1,23,456.00`), `DD MMM YYYY` date formatting (`5 Dec 2026`), and UTF-8 Devanagari font embedding (`Noto Sans Devanagari` paired with `Poppins`) so Marathi toggles and prescription instructions render and print cleanly without tofu boxes.
