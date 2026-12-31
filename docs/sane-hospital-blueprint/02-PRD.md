# 02 — Product Requirements Document (PRD): Sane Hospital

**Document Status:** Baseline V1.0 (100% Feature Parity + Production Hardening Specification)  
**Target Audience:** Product Engineers, AI Coding Agents, QA Engineers, Clinical Domain Reviewers

---

## 1. Authentication, Tenant Context & Self-Serve Onboarding

### 1.1 Sign-In Screen (`/`)
- **Desktop Layout (`>= 900px`):** Two-column split-screen:
  - **Left Showcase Carousel (3 Auto-Advancing & Swipeable Slides):**
    1. *One UHID, complete history* — *"Every visit, report, prescription and admission linked to one permanent patient identity."*
    2. *Every department, connected* — *"Reception, Doctor EMR, Lab, Pharmacy, IPD and Billing — each in its own panel."*
    3. *Secure on your own network* — *"Role-based access, full audit trail and local backups. No internet required."*
    - **Requirement Fix over Reference App:** Clicking pagination dots at the bottom **must** jump directly to Slide 1, 2, or 3 in addition to timer auto-advance (every 5s) and swipe/drag gestures.
  - **Right Authentication Panel:**
    - **Hospital Context Header:** Hospital logo badge, active hospital display name (`Sane Hospital`), active `Hospital code: <code>` chip, and interactive **Switch** link.
    - **Credentials Form:**
      - `Email address` input (`@ Enter email`, required; inline validation: *"Email is required"*, *"Enter a valid email address"*).
      - `Password` input (lock icon, eye visibility toggle, required; inline validation: *"Password is required"*).
      - `Remember me` checkbox (persists refresh token across browser restarts while still honoring idle lock).
      - `Sign in` primary CTA button.
      - `Continue with Google` OAuth button (maps verified Google account email to active tenant user record).
      - `New hospital? Register your hospital` navigation link.
    - **Demo / Seed Accounts Reference Card (Environment-Flagged):**
      - Controlled strictly by `SHOW_DEMO_CREDENTIALS=true` (enabled only in demo/sandbox environments; hidden in production deployments).
      - Displays role, email, and initial password with banner *"Default accounts — change after first login"*.
    - **Footer:** `© 2026 <Hospital Name> · Hospital Management & EMR`.

### 1.2 Switch Hospital Modal
- Triggered via **Switch** next to `Hospital code`.
- Displays prompt: *"Enter the hospital code given when your hospital registered."*
- Pre-fills current `Hospital code` in lowercase alphanumeric slug format (`^[a-z0-9-]{3,24}$`), with `Cancel` and `Open` buttons.
- On `Open`, resolves tenant metadata (`hospital_name`, logo, theme preset, auth mode) and reloads Sign-in context or shows inline error *"Hospital code not found"*.

### 1.3 Forgot Password Modal
- In **Offline / Hybrid LAN Mode**, displays informational modal: *"This system runs offline on the hospital network, so passwords are reset by your administrator from Admin -> Users."* with `OK` CTA.
- In **Cloud-Only SaaS Mode** (configurable in `Hospital Settings -> Security`), optionally enables email OTP reset link while retaining admin reset capability.

### 1.4 Register Your Hospital Wizard (3-Step Tenant Provisioning)
- Split layout: **Left 3-Step Form Stepper** (`1. Hospital` → `2. Contact` → `3. Admin`) + **Right Live Workspace Preview Card** (`Your hospital`, `Hospital code: <live-slug>`, module badges `Reception`, `OPD`, `IPD`, `Billing`, and 4 value bullets: *Separate workspace*, *Ready-made masters*, *Your team, your roles*, *Billing to books*).
- **Step 1 — Hospital (Name, code and location):**
  - Optional `Sign up with Google` fast-track.
  - `Hospital name *` (2–120 chars; inline error: *"Hospital name is required"*).
  - `Hospital code *` (3–24 chars lowercase slug; uniqueness checked live; helper: *"Staff enter this code to sign in. It cannot be changed later."*).
  - `City *` (required; inline error: *"City is required"*).
  - `Address` (optional multiline).
- **Step 2 — Contact (Phone, email, GSTIN & registration):**
  - `Primary phone *` (10-digit Indian mobile / STD landline validation).
  - `Official email *`.
  - `State *` (defaults to `Maharashtra` or selected state for intra-state `CGST+SGST` vs inter-state `IGST` calculation).
  - `GSTIN` (optional 15-character Indian GST format validation) & `Hospital Registration / Clinical Establishment No.`.
- **Step 3 — Admin (Super Admin credentials & workspace launch):**
  - `Admin full name *`, `Admin login email *`, `Password *` (min 8 chars), `Confirm password *`.
  - On submit: atomically creates tenant, provisions `Super Admin` user, seeds baseline masters (departments, ward tiers, charge heads, standard lab panels, drug categories, default chart of accounts, numbering series), logs `TENANT_CREATED`, and signs straight into `Dashboard -> Summary`.

---

## 2. Role-Based Access Control (RBAC): 9 Roles × 25 Permissions

Permissions are enforced on **every backend/local-DB mutation and query** ("Checked on every action, not just hidden in menus") and editable in `Setup -> Administration -> Roles & Permissions` via both **Assign View** (per-role toggle list) and **Matrix View** (9-column comparison grid). `Super Admin` holds all `25/25` permissions locked on.

| # | Permission Key | Human Label | Super Admin | Admin | Receptionist | Doctor | Lab | Medical | IPD | Accountant | Billing |
| :- | :--- | :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| 1 | `dashboard.view_executive` | View executive dashboard & KPIs | Yes | Yes | No | No | No | No | No | Yes | No |
| 2 | `dashboard.view_today_board` | View operational Today board | Yes | Yes | Yes | Yes | Yes | Yes | Yes | No | Yes |
| 3 | `patient.register_edit` | Register patients & edit demographics | Yes | Yes | Yes | No | No | No | No | No | No |
| 4 | `patient.view_360` | View Patient 360 history & timeline | Yes | Yes | Yes | Yes | Yes | No | Yes | No | Yes |
| 5 | `opd.manage_appointments` | Manage appointments, schedules & waitlist | Yes | Yes | Yes | No | No | No | No | No | No |
| 6 | `opd.manage_queue` | Create OPD visits & manage token queue | Yes | Yes | Yes | Yes | No | No | No | No | No |
| 7 | `emr.consult_write` | Write clinical notes, vitals, Rx & lab orders | Yes | No | No | Yes | No | No | No | No | No |
| 8 | `emr.ward_rounds` | Record doctor IPD ward rounds | Yes | No | No | Yes | No | No | No | No | No |
| 9 | `ipd.admit_transfer_discharge` | Admit, transfer beds & prepare discharge | Yes | Yes | Yes | Yes | No | No | Yes | No | No |
| 10 | `ipd.nursing_station` | Record nursing vitals, notes & ward indents | Yes | No | No | Yes | No | No | Yes | No | No |
| 11 | `ipd.manage_roster` | Manage nurse shift & duty roster | Yes | Yes | No | No | No | No | Yes | No | No |
| 12 | `lab.billing_collect` | Create lab bills, collect & receive samples | Yes | No | No | No | Yes | No | No | No | Yes |
| 13 | `lab.enter_results` | Enter laboratory test results & QC | Yes | No | No | No | Yes | No | No | No | No |
| 14 | `lab.verify_approve` | Approve & sign verified lab reports | Yes | No | No | Yes | Yes | No | No | No | No |
| 15 | `pharmacy.pos_dispense` | Pharmacy POS billing, Rx & indent dispensing | Yes | No | No | No | No | Yes | No | No | No |
| 16 | `pharmacy.purchase_stock` | Manage purchases, returns, batches & stock | Yes | Yes | No | No | No | Yes | No | Yes | No |
| 17 | `billing.create_collect` | Create OPD/IPD bills, collect receipts & close counter | Yes | Yes | Yes | No | No | No | No | Yes | Yes |
| 18 | `billing.approve_discounts_refunds` | Approve above-limit discounts & refunds | Yes | Yes | No | No | No | No | No | Yes | No |
| 19 | `accounts.vouchers_ledgers` | Manage expenses, payments, ledgers & books | Yes | No | No | No | No | No | No | Yes | No |
| 20 | `accounts.gst_filing` | View & export GST returns (`GSTR-1`, `3B`, `HSN`) | Yes | Yes | No | No | No | No | No | Yes | No |
| 21 | `reports.view_clinical_ops` | View clinical, OPD, IPD, Lab & Pharmacy reports | Yes | Yes | No | Yes | Yes | Yes | Yes | No | No |
| 22 | `reports.view_financial` | View billing, collection, stock & accounting reports | Yes | Yes | No | No | No | No | No | Yes | Yes |
| 23 | `setup.manage_masters` | Manage clinical, ward, lab, medicine & tariff masters | Yes | Yes | No | No | No | No | No | No | No |
| 24 | `admin.manage_users_roles` | Create users, reset passwords & edit role permissions | Yes | Yes | No | No | No | No | No | No | No |
| 25 | `admin.settings_audit_backup` | Configure hospital settings, audit logs & backups | Yes | No | No | No | No | No | No | No | No |

---

## 3. Global Shell, Command Search & Operational Notification Center

### 3.1 Main Hospital Navigation Shell
- **Left Collapsible Sidebar:**
  - Hospital Brand Header (`Sane Hospital`).
  - Group 1: `Dashboard`.
  - Group 2 (Clinical): `Reception`, `Doctor`, `IPD`.
  - Group 3 (Full-Screen Sub-App Launchers): `Billing & Accounts`, `Medical / Pharmacy`, `Laboratory`.
  - Group 4 (Governance): `Reports`, `Setup`.
  - Sticky Bottom User Footer: Avatar initials, display name, role subtitle, quick `Sign out` icon button.
- **Global Top Bar:**
  - Sidebar collapse hamburger toggle + Back button + contextual breadcrumb (`Home / Setup · Clinical / Doctors`).
  - **Global Command Palette (`Ctrl+K` / `Cmd+K`):** Instant unified search across **5 entity groups**:
    1. `Patients` (by name, mobile, UHID `SH...`)
    2. `Bills & Receipts` (`BL...`, `RC...`, `PH...`, `LB...`)
    3. `Doctors` (name, specialty, MMC no.)
    4. `Medicines & Lab Tests` (brand, salt, test code)
    5. `Screens & Reports` (fuzzy jump to any screen or any of the 84 reports)
  - Current operational date pill (`5 Dec 2026`).
  - **Sync Health Indicator:** Green cloud-check (`Synced`), amber spinning (`Syncing N changes`), or slate LAN-shield (`Local LAN Offline — Safe`).
  - Contextual Help (`?`) drawer showing keyboard shortcuts for the current module.
  - **Operational Notification Bell (15 Live Queues):** Aggregates actionable bottlenecks with one-click deep links:
    1. `OPD patients waiting`
    2. `Appointments yet to arrive`
    3. `IPD patients without assigned nurse`
    4. `IPD vitals overdue`
    5. `IPD abnormal vitals / SpO2 low alerts`
    6. `Doctor ward rounds pending today`
    7. `Patients ready for discharge`
    8. `Bills waiting for cash collection`
    9. `Refund requests awaiting approval`
    10. `Lab samples to receive`
    11. `Lab results pending entry`
    12. `Lab TAT overdue`
    13. `Critical lab results unacknowledged`
    14. `Pharmacy prescriptions & IPD indents waiting`
    15. `Pharmacy low-stock & near-expiry items`
  - **User Menu:** `Change password`, `Sign out`.

---

## 4. Module Requirements — Main Hospital Shell

### 4.1 Dashboard (`Summary` & `Today board`)
- **Tab 1 — `Summary`:**
  - **6 Top KPI Cards:** `OPD Visits Today`, `Today's Collection (₹)`, `Outstanding Dues (₹)`, `IPD Occupancy (Admitted / Total Beds)`, `Pending Lab Orders`, `Pharmacy Sales Today (₹)`.
  - **Setup Progress Banner (`12/12` Checklist):** Tracks initial hospital readiness (Profile, Departments, Doctors, Wards/Beds, Services/Prices, Lab Tests, Medicines, Suppliers, Payment Methods, Print Header, Users, First Backup); collapsible once `12/12` complete.
  - **Charts:** `Collection – last 7 days` (stacked bar/area by Cash/UPI/Card) and `IPD occupancy` (donut chart across General, Semi-Private, Private, ICU).
  - **Operational Widgets:** `Doctor / department queue` live table, `Low-stock alerts` list, and `Recent activity` stream.
- **Tab 2 — `Today board`:**
  - Real-time shift command center with actionable cards: `OPD waiting`, `In-patients & beds`, `Ready for discharge`, `Refund approvals`, `Critical lab results`, `Low stock & near expiry`, and `Today's collection` (with live `Counter open` / `Counter closed` badge and `Day close` reconciliation modal).

### 4.2 Reception (`Desk`, `Appointments`, `OPD Queue`, `Patients`)
- **Sub-Tab 1 — `Desk`:**
  - Live OPD Doctor Roster cards showing each doctor's status (`On OPD today` vs `Not in OPD now`), current waiting token count, consultation fee, and 1-click `Book / Token` CTA.
  - Instant `Find patient` omnibox + `+ Register Patient` CTA.
  - 6 daily Reception KPI pills (`Registered today`, `OPD tokens`, `Waiting`, `In consultation`, `Completed`, `Appointments today`).
- **Register New Patient Modal:**
  - Fields: `Salutation`, `Full name *`, `Gender *`, `Age (Years/Months/Days) or DOB *`, `Mobile number *` (10 digits; warns if existing family/UHID shares phone without blocking family members), `Blood group`, `City / Area`, `Address`, `Emergency contact`, `Allergies / Chronic flags`.
  - **Reason for visit** text field + **13+ clickable quick symptom chips** (*Fever, Cough & Cold, Body Pain, Headache, Stomach Pain, BP Check, Diabetes Follow-up, Injury / Trauma, Skin Issue, ENT / Throat Pain, Antenatal Checkup, Pediatric Checkup, General Weakness*).
  - Optional immediate checkbox: `Create OPD token & collect consultation fee now`.
  - Generates sequential `UHID` (`SH000001`).
- **Sub-Tab 2 — `Appointments` (7 Nested Views):**
  - 10 status summary KPIs (`Total`, `Booked`, `Confirmed`, `Arrived`, `In OPD`, `Completed`, `Cancelled`, `No-show`, `Follow-ups due`, `Waitlisted`).
  - **7 Views:**
    1. `Schedule`: Interactive 15-minute time-slot grid per doctor/room with drag/click booking and slot conflict prevention.
    2. `List`: Filterable tabular appointment register with status transitions (`Confirm`, `Check-in -> Generate Token`, `Reschedule`, `Cancel`, `No-Show`).
    3. `Follow-ups`: Auto-populated list from Doctor EMR *"Follow-up after N days"* instructions with reminder status.
    4. `Waiting list`: Priority queue when a doctor's slots are full; auto-surfaces slot openings on cancellation.
    5. `Doctor schedules`: Weekly OPD session timings, slot duration (`10/15/20/30 min`), max walk-in tokens, and leave/holiday blocks.
    6. `History`: Past appointment audit log & conversion metrics.
    7. `Settings`: Grace period, overbooking rules, token numbering mode (per-doctor vs hospital-wide daily reset).
- **Sub-Tab 3 — `OPD Queue`:**
  - Per-doctor tabs + `All doctors` view; displays Token `#`, UHID, Patient Name, Age/Sex, Visit Type (`New` / `Follow-up` / `Emergency`), Wait Time (`mins`), Fee Status (`Paid` / `Unpaid`), and status transitions (`Waiting` → `Vitals Done` → `Inside` → `Completed`).
- **Sub-Tab 4 — `Patients` & `Patient 360`:**
  - Master patient directory with filter chips (`All`, `Admitted now`, `Has pending dues`, `Visited today`).
  - Clicking any row opens **Patient 360**:
    - Header card: UHID, demographics, allergies/chronic red banner, quick actions (`+ New OPD Visit`, `+ New Bill`, `Admit to IPD`, `Edit Profile`).
    - **Account Summary Card:** `Total Billed (₹)`, `Total Paid (₹)`, `Advance Balance (₹)`, `Net Due (₹)`.
    - **Unified Chronological Timeline:** Interleaves OPD consultations (diagnosis + Rx PDF preview), Payment Receipts (`RC...`), Verified Lab Reports (`LB...` with inline abnormal/critical value highlights), Pharmacy Dispenses (`PH...`), and IPD Admissions/Discharge Summaries.

### 4.3 Doctor (`My Queue` & `Ward Rounds`)
- **Header Context:** `Viewing doctor` selector (`Super Admin` can view `All doctors` or impersonate-view any active doctor; standard `Doctor` role locks to their own profile unless granted cross-department coverage).
- **Tab 1 — `My Queue` & Active Consultation EMR:**
  - 5 live counters: `Waiting`, `In consultation`, `Completed`, `Total today`, `Appointments to come`.
  - Filter pills (`Pending`, `Completed`, `All`) + upcoming appointments panel (`Today` / `Tomorrow`).
  - **Active Consultation Workspace** (opened on clicking a patient token):
    - Left split: Compact **Patient 360 past visits & recent lab results** (1-click *"Repeat last Rx"*).
    - Right split:
      - **Vitals Strip:** `BP (mmHg)`, `Pulse (bpm)`, `Temp (°F/°C)`, `SpO2 (%)`, `Resp Rate`, `Weight (kg)`, `Height (cm)`, auto-calculated `BMI`, `RBS (mg/dL)`.
      - **Clinical Notes:** `Chief Complaints`, `History of Present Illness`, `Examination Findings`, `Provisional / Final Diagnosis` (ICD-10 searchable + free text), pre-fillable via **Clinical Note Templates** (`Setup -> Clinical`).
      - **e-Prescription Builder:** Search medicine master (shows live in-house pharmacy stock count badge so doctors know what's in stock!), `Dosage` (`1-0-1`, `0-0-1`, `SOS`, custom), `Timing` (*After food / Before food / Empty stomach* — supports English & Marathi print output), `Duration` (`days/weeks`), `Qty` auto-calculation, or apply **Prescription Template**.
      - **Investigation Orders:** Multi-select Lab Tests & Radiology panels → routes directly to Laboratory & Reception/Billing queue.
      - **Disposition & Follow-up:** `Next follow-up date / after N days`, `Admit to IPD recommendation`, `Save & Complete Consultation` + `Print A4/A5 Prescription`.
- **Tab 2 — `Ward Rounds`:**
  - Progress banner (`X of Y seen today` + active vitals alerts count).
  - Sections: `To see today` and `Seen today` bed cards showing Bed code (`401-B`), Ward (`ICU`), Admission Day (`Day 37`), latest vitals + warning badges, `Open chart` (full IPD clinical drawer), and `Mark visited` (records timestamped `DOCTOR_ROUND` note & optional round orders).

### 4.4 IPD (`Nursing Station`, `In-patients`, `Duty Roster`)
- **Tab 1 — `Nursing Station`:**
  - **Shift Banner:** Active shift (`Day shift · 8 AM – 8 PM` or `Night shift · 8 PM – 8 AM`), count of nurses on duty, total in-patients, and warning count of `in-patients without an assigned nurse`.
  - Filter chips: `All in-patients`, `Vitals due`, `Abnormal vitals`, `Rounds today`, `Ward indents`, `Ready for discharge`.
  - **In-Patient Bed Cards:** Displays Bed (`401-A`), Patient Name & UHID, Ward Tier, Day of Stay (`Day 37`), Treating Doctor, Assigned Nurse, and real-time clinical alert chips (`SpO2 low`, `Fever`, `Tachycardia`, `Vitals overdue > 4h`).
  - **Card Actions (`Details` & `Vitals & visit` Drawer):**
    - `Save vitals`: Logs timestamped BP, Pulse, Temp, SpO2, RR, Urine output, Pain score, GCS; plots vitals trend chart and triggers threshold alerts (`SpO2 < 92%`, `Temp > 100.4°F` or `< 95°F`, `Systolic > 160` or `< 90`).
    - `Nursing notes & Medication Administration (MAR)`: Shift handover notes and scheduled dose administration checkboxes.
    - `Send indent`: Requests ward medicines/consumables from Pharmacy (`IPD indent`), linked to patient's running IPD bill.
    - `Discharge summary`: Structured builder (Admission diagnosis, Final diagnosis, Course in hospital, Procedures, Investigations summary, Condition on discharge, Discharge medications, Follow-up advice) → marks patient `Ready for discharge` for final IPD billing clearance.
- **Tab 2 — `In-patients` (Live Bed Board & Admissions):**
  - Top occupancy strip: `Admitted`, `Free / Total Beds`, `Occupancy %`, `Discharges today`.
  - Visual bed grid grouped by **4 Ward Tiers** (configurable in Setup):
    1. `General Ward` (default `₹1,200/day`)
    2. `Semi-Private Ward` (default `₹2,500/day`)
    3. `Private Room` (default `₹4,000/day`)
    4. `ICU` (default `₹8,000/day`)
  - Bed states: `Available` (green), `Occupied` (blue), `Ready for Discharge` (amber), `Housekeeping / Cleaning` (purple), `Under Maintenance` (slate).
  - Supports **New Admission (`IPD2026-...`)**, **Initial Advance Receipt**, and **Mid-Stay Bed Transfer** (automatically prorating/closing daily bed & nursing charges on the old ward tier and starting the new tier rate).
- **Tab 3 — `Duty Roster`:**
  - Weekly calendar matrix (`Mon–Sun`) assigning Ward Nurses to `Day (8 AM–8 PM)`, `Night (8 PM–8 AM)`, or `Off` per ward, directly feeding the Nursing Station shift banner.

---

## 5. Module Requirements — Dedicated Full-Screen Sub-Applications

Clicking any of the three department launchers transitions smoothly into a dedicated full-screen operational workspace featuring a compact dark sidebar, `Find a screen...` instant filter, keyboard shortcut hints, and `← Back to hospital` / `Close`.

### 5.1 Laboratory Sub-Application (LIMS)
- **Top Persistent Action Bar:** Quick barcode modals for `Collect` (scan/mark vacutainers collected) and `Receive` (accession samples at lab bench), `?` Help, User Profile, `Close`.
- **Dashboard:** KPIs for `Overdue TAT`, `To receive`, `Enter results`, `Pending approval`, `Critical today`, and recent sample worklist.
- **Today:** Unified daily lab queue filterable by priority (`STAT`, `Urgent`, `Routine`) and stage.
- **New Lab Bill (`LB2026-...`):**
  - Keyboard-first form: `Patient F3` (lookup or quick walk-in registration), `Referred by` (`Self` / `Hospital doctor` / `External referral doctor`), `Priority` (`Routine` / `Urgent` / `STAT`).
  - `Tests & packages F4`: Searchable table adding individual tests (*CBC, Dengue NS1, Chest X-Ray PA*) or bundled health checkup packages.
  - **Discount Guardrail:** Supports `₹` or `%` discount; up to `10%` allowed directly with no reason; `> 10%` requires mandatory reason + `billing.approve_discounts_refunds` permission or approval request.
  - `Payment F8`: `Cash`, `Card`, `UPI`, `Cheque`, or `Pay later` (posts to patient receivable / running IPD bill).
  - `Save & collect samples Ctrl+S` + optional `Print bill after save (A4)` + `Print Code-128 Barcode Labels`.
- **Results (`Enter results`, `Approval`, `Verified`):**
  - Barcode scanner input jumps straight to sample entry.
  - Parameter grid displays `Observed Value`, `Unit`, `Biological Reference Interval` (auto-selected by patient Age & Gender), auto-calculates derived parameters (e.g., Globulin, A/G ratio, Indirect Bilirubin, LDL via Friedewald), and auto-flags `Low (L)`, `High (H)`, or `Critical (!!)` values.
  - `Reject / Recollect` workflow records hemolyzed/clotted sample reason and notifies collection desk.
  - `Approval` tab allows Pathologist/Authorized Signatory to verify & apply digital signature footer, unlocking `Verified` A4 print/PDF and pushing immediately to **Patient 360** & Doctor EMR.
- **Setup & `More` Menu:**
  - `Lab tests & panels`, `Packages`, `Report design & signatures`.
  - **Bilingual `Laboratory settings` (English + Marathi labels):** Feature toggles for *Lab counter billing*, *Microbiology Cultures*, *Histopathology*, *Home collection*, *QC & equipment*, *Send out (outsourced labs)*, and *Referral doctors*.
  - `More` workflows: `Histopathology`, `Home collection`, `My visits today`, `Rejected / recollect`, `Critical results` (with mandatory doctor/nurse read-back log), `Verify a report`, `Report delivery`.

### 5.2 Medical / Pharmacy Sub-Application (POS & Inventory)
- **Dashboard:** `Sales today (₹)`, `Prescriptions waiting`, `IPD indents waiting`, `Total stock value (₹)`, `Supplier dues (₹)`, `Low stock items`, `Short book items`.
- **Today:** Action queues for pending Doctor e-Prescriptions (`1-click Load into POS`), `IPD ward indents` (`Issue to ward / patient bill`), and `Near expiry (< 90 days)` batch alerts.
- **New Sale POS (`PH2026-...`):**
  - Full function-key speed (`F2` New/Clear, `F3` Patient/Customer, `F4` Product search, `F6` Batch selector override, `F7` Discount, `F8` Payment mode, `F9` Hold/Recall bill, `L` Add out-of-stock request directly to **Short Book**, `Ctrl+B` Barcode scan mode, `Ctrl+S` Save & Print `A5` / `80mm`).
  - Auto-selects earliest-expiring valid batch (**FEFO**), displays `MRP`, `Rack/Shelf location`, `Expiry MM/YY`, `Available Qty`, `HSN`, `GST %` (`0%`, `5%`, `12%`, `18%`), and Schedule `H`/`H1` warning badge (requires Doctor Name + Patient Name when Schedule H1/NDPS).
- **Returns:** `Sale return` (credit note / cash refund restocking exact batch), `IPD returns` (unused ward medicines credited back to IPD bill before final discharge), and `Expiry write-off` (posts inventory loss journal).
- **Purchase (7 Sub-Tabs):** `New purchase invoice (PU...)` (with free-quantity scheme calculation, trade discount, PTR/PTS/MRP validation, batch/expiry creation), `Purchase orders`, `GRN / Challan`, `Purchase return (Debit note)`, `Supplier payments`, `Short book` (auto-converts to PO), and `Purchase register`.
- **Stock (5 Sub-Tabs):** `Current stock` (batch-wise & consolidated), `Stock adjustment / Physical audit`, `Inter-store transfer` (Main Store → OPD Counter / OT Store), `Near expiry & expired`, `Non-moving / slow-moving`.
- **Setup:** `Products` (Medicine master with salt/generic composition, manufacturer, schedule, HSN, GST %, reorder level), `Product categories`, `Product groups`, `Stores`, `Suppliers`, `Counter settings`.

### 5.3 Billing & Accounts Sub-Application (Cash Desk & Double-Entry GST ERP)
- **Dashboard:** Executive accounting strip (`Billed`, `Collected`, `Due`, `Income`, `Net Profit`), live balance tiles (`Cash in hand`, `Bank accounts`, `Patient Receivable`, `Patient Advances`, `Supplier Payable`, `Closing Stock`, `Net GST Payable`, `Pending Refunds`), and 7-day collection trend.
- **Today (Cash Desk):**
  - `Bills to collect`: Pending OPD/Lab/Procedure bills awaiting payment (`Collect -> Receipt RC...`).
  - `IPD final bill / discharge`: Admitted patients marked `Ready for discharge` showing itemized accrued charges (daily bed charges + nursing + doctor visits + lab + pharmacy indents) minus `Advance receipts` = `Net Balance to Collect / Refund`.
- **New Bill (`BL2026-...`):**
  - Keyboard shortcuts (`F9` Add service, `F8` Payment split, `Alt+D` Discount, `Alt+R` Referral/Doctor, `Ctrl+S` Save & Print).
  - Line-item grid pulling from `Hospital Services` / `OPD Charges` grouped by `Charge Heads` (*Consultation, Bed charges, Nursing charges, Investigation, Medicines, Minor procedure*), GST slab calculation, and split-tender collection (`Cash`, `Card`, `UPI` with UTR ref, `Cheque`).
- **Money In / Out (Accounting Vouchers):**
  - `Receipt` (`RC...` — customer/patient due collection or general income).
  - `Payment` (`PY...` — supplier invoice settlement or general ledger payment).
  - `Expense` (`EX...` — electricity, housekeeping, oxygen cylinders, salaries, petty cash).
  - `Advance` (`AD...` — IPD/OPD patient deposit liability; adjustable against future bills or refundable with approval).
  - `Journal / Contra` (`JV...` — cash-to-bank deposit, bank withdrawal, CA ledger adjustments).
- **Setup & `More` Menu:**
  - Double-Entry Masters: `Account groups` (Assets, Liabilities, Income, Expenses), `Ledgers`, `Cash & bank`, `Customers`, `Suppliers`, `Products`, `Stores`, `Expense categories`.
  - `More`: `Bills` (`All bills`, `IPD Billing`, `Outstanding receivables`), `Sales & purchase` registers, `Stock` valuation & movement.

---

## 6. Unified Reports Catalog: All 84 Reports Across 14 Categories

Accessible under `Main Sidebar -> Reports` (with category filter chips, date-range picker, doctor/department/payment-mode filters, on-screen totals row, `Print A4`, and `Export CSV`):

1. **Patients & OPD (9 Reports):**
   - (1) Daily OPD Visit Register, (2) New vs Follow-up Patient Summary, (3) Doctor-wise OPD Consultation Summary, (4) Department-wise OPD Footfall, (5) Appointment Conversion & No-Show Report, (6) OPD Waiting Time & Turnaround Report, (7) Diagnosis / Morbidity Disease Register, (8) Patient Demographics & Area Distribution, (9) Follow-up Due List.
2. **Billing & Collections (11 Reports):**
   - (10) Daily Cash Counter Collection Summary (`Day Close`), (11) Payment Mode-wise Collection (`Cash / Card / UPI / Cheque`), (12) Cashier / User-wise Collection Register, (13) All Bills Register (`BL...`), (14) Receipt Voucher Register (`RC...`), (15) Charge-Head-wise Revenue Breakdown, (16) Doctor-wise Revenue & Payout Statement, (17) Discount & Concession Audit Report, (18) Cancelled Bills & Receipts Register, (19) Refund Register & Approval Trail, (20) Patient Outstanding Dues Aging (`0–30 / 31–60 / 61–90 / 90+ days`).
3. **IPD & Beds (3 Reports):**
   - (21) Daily IPD Census & Ward Occupancy Report, (22) Admissions & Discharges Register (`IPD...`), (23) IPD Running Bills vs Advance Deposit Coverage Report (flags patients whose unbilled/accrued stay exceeds advance deposit).
4. **IPD Clinical & Nursing (3 Reports):**
   - (24) Doctor Ward Rounds Compliance Log, (25) Nursing Vitals Escalation & Critical Events Log, (26) Nurse Shift Roster & Ward Coverage Summary.
5. **Laboratory Operations (10 Reports):**
   - (27) Daily Lab Billing & Accession Register (`LB...`), (28) Test-wise & Department-wise Workload Summary, (29) Sample Turnaround Time (TAT) Compliance & Overdue Report, (30) Rejected / Recollected Samples Log, (31) Critical Value Notification & Read-Back Register, (32) Pending Results & Unverified Reports Worklist, (33) Home Collection Visits & Phlebotomist Log, (34) Outsourced / Send-Out Lab Register & Margin Report, (35) Analyzer Daily QC Summary, (36) Pathologist Sign-off Summary.
6. **Laboratory Financials & Referrals (10 Reports):**
   - (37) Lab Daily Collection Summary, (38) Package-wise Health Checkup Sales, (39) Hospital Doctor Lab Referral Summary, (40) External Referral Doctor Commission Statement, (41) Lab Discount & Credit Bill Register, (42) Pending Lab Dues Register, (43) Lab Reagent / Consumable Usage Summary, (44) Cultures Positive/Organism Isolation Summary, (45) Histopathology Biopsy Register, (46) Report Delivery Status Log.
7. **Pharmacy Sales & Operations (10 Reports):**
   - (47) Daily Pharmacy POS Sales Register (`PH...`), (48) Counter/User-wise Pharmacy Cash Summary, (49) Doctor-wise Prescription Conversion Report, (50) IPD Ward Indent Issue & Return Summary, (51) Sale Returns & Credit Note Register, (52) Product-wise Sales & Gross Margin Report, (53) Manufacturer / Company-wise Sales Analysis, (54) Fast-Moving vs Non-Moving Medicines, (55) Short Book Missed-Demand Log, (56) Hourly Peak Counter Load Report.
8. **Pharmacy Stock & Purchases (6 Reports):**
   - (57) Batch-wise Closing Stock & Valuation Report (`PTR` / `MRP`), (58) Low Stock / Below Reorder Level Report, (59) Near-Expiry (`30 / 60 / 90 days`) & Expired Batch Report, (60) Expiry Write-Off Loss Register, (61) Supplier Purchase Register (`PU...`), (62) Supplier Ledger & Payable Aging.
9. **Pharmacy Statutory Registers (6 Reports):**
   - (63) Schedule H Prescription Drug Register, (64) Schedule H1 Mandatory Audit Register (Patient, Prescriber, Drug, Batch, Qty), (65) Narcotic / NDPS Psychotropic Register, (66) Drug Recall Batch Traceability Report (lists every patient dispensed a specific batch number), (67) Physical Stock Audit Variance Report, (68) Inter-Store Stock Transfer Register.
10. **GST Compliance (7 Reports):**
    - (69) GST Tax Summary (Output GST vs Input ITC), (70) `GSTR-1` B2B & B2C Outward Supplies (JSON/CSV ready), (71) `GSTR-3B` Monthly Return Summary Table, (72) `HSN / SAC` Summary (Outward & Inward), (73) Tax-Slab-wise Sales Breakup (`Exempt 0% / 5% / 12% / 18%`), (74) Tax-Slab-wise Purchase ITC Register, (75) Credit / Debit Note GST Adjustment Register.
11. **Accounts & Financial Books (7 Reports):**
    - (76) Cash Book (Daily Opening, Receipts, Payments, Closing), (77) Bank Book & UPI Settlement Reconciliation, (78) General Ledger Statement (any ledger + running Dr/Cr balance), (79) Day Book (all vouchers chronological), (80) Expense Category Breakdown, (81) Trial Balance ( ensures `Total Dr == Total Cr`), (82) Profit & Loss + Balance Sheet Summary.
12. **Patient Advances & Deposits (included across Accounts/Billing views + dedicated reconciliation):**
    - Unadjusted Patient Advance Liability Schedule (integrated in Trial Balance & Receivables).
13. **Administration & Security (2 Reports):**
    - (83) User Login, Session Timeout & Password Reset Security Report, (84) Master Audit Trail Export (all sensitive clinical, financial, and setup mutations).

*(Note: The 14 filter chips on `Main Sidebar -> Reports` include `All (84)` + `Starred / Recent` alongside the 12 domain chips above.)*

---

## 7. Setup & Administration Requirements (`Main Sidebar -> Setup`)

1. **Clinical Masters:**
   - `Departments`: Code (`MED`, `PED`, `SUR`, `ORT`, `OBG`, `ENT`), Name, Floor/Wing, Active toggle.
   - `Doctors`: Name, Department, Qualification (`MBBS, MD`), Medical Council Reg. No. (`MMC-20410`), Phone, Consultation Fee (`₹`), Follow-up Fee & Validity Days, Login Email & Password provisioning, Digital Signature upload, `Export CSV`.
   - `Prescription Templates` & `Clinical Note Templates`: Specialty-tagged reusable blocks.
2. **Wards & Beds:** Ward tiers, Room numbers, Bed codes (`401-A`), daily Bed Tariff + daily Nursing Charge, Active/Maintenance toggle.
3. **Laboratory Masters:** `Lab Tests` (parameters, units, age/sex reference ranges, critical lows/highs, sample type, TAT minutes, price).
4. **Medical Masters:** `Medicines`, `Suppliers` (with GSTIN, Drug License No. `20B/21B`, credit days), `Product Groups`, `Product Categories`, `Stores`.
5. **Billing Masters:** `Hospital Services`, `Service Prices` (with optional ward-tier multiplier), `OPD Charges`, `Charge Heads` (6 default + custom), `Payment Methods` (`Cash`, `Card`, `UPI`, `Cheque` + target bank ledger mapping), `Discount Rules` (max `%` per role without approval).
6. **Administration:**
   - `Users` & `Roles & Permissions` (Assign + Matrix views).
   - `Hospital Settings` (6 Tabs):
     1. `Hospital profile` (Name, Logo, Address, Phones, GSTIN, Drug License No., Clinical Reg. No.)
     2. `Appearance` (**6 Theme Presets**: *Clinical Blue [Default], Emerald Teal, Royal Indigo, Slate Graphite, Warm Coral, High-Contrast Light*)
     3. `Print & documents` (`80mm Thermal`, `A5`, `A4` page defaults per document type, header/footer text, logo toggle, live instant print preview)
     4. `Numbering` (Configurable prefixes `SH`, `BL`, `RC`, `LB`, `PH`, `PU`, `IPD`, `JV`, padding digits, and `Include financial/calendar year` toggle)
     5. `Security` (Idle session timeout default `15 mins`, min password length `8 chars`, demo-credentials visibility off, IP/LAN restriction)
     6. `Laboratory` (Default TAT alerts, Code-128 barcode format, mandatory pathologist sign-off toggle)
   - `Audit Log`: Searchable, module-filterable immutable log (`LOGIN`, `SESSION_TIMEOUT`, `BILL_CREATED`, `DISCOUNT_OVERRIDE`, `RECEIPT_REPRINT`, `LAB_CRITICAL_ACK`, `DOCTOR_ROUND`, `ROLE_PERMISSION_CHANGED`) with 1-click `Copy as CSV`.
   - `Backup & Restore`: Manual/scheduled encrypted snapshot creation (`.sane.bak`), checksum verification, point-in-time restore, and `Clear demo data` (resets transactional tables to zero while preserving hospital masters, roles, and chart of accounts—protected by typing `CLEAR DEMO` confirmation).
