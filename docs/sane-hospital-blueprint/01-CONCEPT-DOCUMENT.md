# 01 — Concept & Product Vision Document: Sane Hospital

**Product Name:** Sane Hospital — Hospital Management & EMR  
**Category:** Multi-Tenant, Offline-First Hospital Information System (HIS), Electronic Medical Records (EMR), Laboratory Information Management System (LIMS), Pharmacy POS, and Double-Entry GST Accounting ERP  
**Primary Market:** 10-to-150 Bed Multi-Specialty Hospitals, Nursing Homes, Polyclinics, and Diagnostic-Cum-IPD Centers (India-first localization with GST, Indian numbering, MMC/state medical council registration, and English/Marathi bilingual capabilities)

---

## 1. Executive Summary

Small and mid-sized hospitals (10–150 beds) operate in a high-pressure, low-margin clinical environment where five departments—**Reception/OPD, Consultant Doctors, In-Patient Nursing Wards (IPD), Diagnostic Laboratory, Pharmacy, and Billing/Accounts**—must coordinate in real time.

Historically, these hospitals have been forced to choose between two broken options:
1. **Fragmented Legacy Desktop Tools:** Separate FoxPro/VB6 tools for Reception, standalone pharmacy POS software, Excel templates for lab reports, and Tally for accounting—resulting in duplicate patient entries, leaked unbilled IPD consumables, lost lab turnaround times (TAT), and manual end-of-month GST reconciliation.
2. **Fragile Pure-Cloud SaaS Clinic Apps:** Lightweight web tools designed for single-doctor OPD clinics that grind to a halt the moment hospital broadband drops at 10:30 AM peak OPD hour, lack keyboard-driven POS speed, cannot handle multi-tier IPD bed transfers, and lack real double-entry accounting.

**Sane Hospital** solves this by unifying the entire clinical, diagnostic, retail pharmacy, and financial lifecycle into **one cohesive, local-network-capable + cloud-synced workspace** anchored around **one permanent patient identity (UHID)**. A new hospital can self-onboard in under 60 seconds with ready-made clinical, tariff, ward, lab, medicine, and ledger masters, and begin registering patients, printing barcodes, dispensing medicines, and generating balanced GST books from Day 1.

---

## 2. Core Product Pillars

### Pillar 1: "One UHID, Complete History"
Every patient receives a single permanent Unique Hospital Identification (`SH000001` series). Every OPD consultation, vital reading, prescription, lab investigation (including abnormal/critical flags), pharmacy bill, IPD admission, nursing note, and payment receipt rolls up chronologically into **Patient 360**—eliminating fragmented files and repeat history-taking.

### Pillar 2: "Every Department Connected—Yet Purpose-Built"
Different hospital roles work at vastly different rhythms:
- **Doctors and Nurses** need calm, uncluttered, card-and-template clinical views (`Main Hospital Shell`).
- **Billing Cashiers, Pharmacists, and Lab Counter Staff** process hundreds of rapid transactions per shift and require dense, zero-mouse, function-key (`F2`–`F9`, `Ctrl+S`) Point-of-Sale terminals (`Dedicated Full-Screen Sub-Applications`).
Sane Hospital bridges both worlds: one shared database and live notification bus (`66` real-time queue alerts across 15 operational bottlenecks), delivered through role-tailored interfaces.

### Pillar 3: "Secure on Your Own Network + Cloud-Ready"
Hospital operations cannot stop when an ISP fiber cuts. Sane Hospital runs seamlessly on the hospital's local LAN with automatic local snapshots, strict 15-minute idle session locks, role-based access control (25 action-level permissions), and a tamper-evident CSV-exportable audit trail—while continuously syncing encrypted deltas to the cloud when connectivity is available.

### Pillar 4: "Billing to Double-Entry Books from Day One"
Unlike clinical tools that treat billing as flat invoice lists, every financial event in Sane Hospital—OPD consultation fee, IPD bed charge, pharmacy batch sale, supplier purchase invoice, patient advance, expense voucher, or refund—posts automatically into a **Double-Entry General Ledger** (`Account groups`, `Ledgers`, `Cash & bank`) and Indian **GST compliance schedules** (`GSTR-1`, `GSTR-3B`, `HSN/SAC` summaries).

---

## 3. Target User Personas & Daily Goals

| Persona | Role in System | Primary Workspace | Core Success Metric |
| :--- | :--- | :--- | :--- |
| **Hospital Owner / Medical Director** | `Super Admin` | Dashboard (`Summary` & `Today board`), Reports, Audit Log | Instant visibility into daily cash/UPI collections, IPD bed occupancy %, low-stock/leakage alerts, and staff audit trail. |
| **Practice Manager / IT Admin** | `Admin` | Setup Masters, Users, Roles & Permissions, Hospital Settings | Configure new doctors, tariffs, wards/beds, print headers (`80mm`/`A5`/`A4`), and reset staff passwords in under 2 minutes. |
| **Front-Desk Receptionist** | `Receptionist` | Reception (`Desk`, `Appointments`, `OPD Queue`, `Patients`) | Register a walk-in patient with UHID + token in `< 30 seconds`; manage 15-minute slot queues across 6+ doctors simultaneously. |
| **Consultant Physician / Surgeon** | `Doctor` | Doctor (`My Queue`, Consultation EMR, `Ward Rounds`) | Complete an OPD note + e-prescription + lab order in `< 90 seconds` using specialty templates; track daily IPD ward rounds. |
| **Ward Sister / Duty Nurse** | `IPD` | IPD (`Nursing Station`, `In-patients`, `Duty Roster`) | Zero missed 4-hour vitals or SpO2 drops; send ward medicine indents to pharmacy in 2 clicks; clear shift handovers (8 AM / 8 PM). |
| **Lab Technician & Pathologist** | `Lab` | Laboratory Sub-App (`Collect`, `Receive`, `Results`, `Verify`) | Scan Code-128 vacutainer barcodes, eliminate overdue TAT (`18` alerts), flag critical values immediately, and sign verified A4 reports. |
| **Retail / Hospital Pharmacist** | `Medical` | Medical / Pharmacy Sub-App (`Today` Rx/Indents, `New sale` POS, `Stock`) | Pull doctor e-prescriptions directly into POS (`F2`–`F9`), auto-pick earliest-expiring batch (FEFO), track short-book items, print `A5` bills. |
| **Cash Counter Operator** | `Billing` | Billing Sub-App (`Today` Cash Desk, `New bill`, `IPD Billing`) | Settle pending OPD/Lab/IPD bills across split modes (`Cash`, `Card`, `UPI`, `Cheque`) and close daily cash counter cleanly (`Day close`). |
| **Hospital Accountant / CA** | `Accountant` | Billing & Accounts (`Money in/out`, `Ledgers`, `GST`, `Reports`) | Reconcile cash/bank books, supplier payables (`₹59L+`), stock valuation, and export monthly `GSTR-1` / `GSTR-3B` without manual re-entry. |

---

## 4. End-to-End Value Stream (Patient & Revenue Lifecycle)

```mermaid
flowchart LR
    A["Walk-in / Scheduled Patient"] --> B["Reception: UHID (SH...) + 15m Slot / OPD Token"]
    B --> C["Doctor EMR: Vitals, Note, Rx & Lab Order"]
    C --> D["Lab Sub-App: Barcode Collect -> Result -> Pathologist Verify"]
    C --> E["Pharmacy Sub-App: Pull e-Rx -> FEFO Batch Sale (PH...)"]
    C --> F["IPD Admission (IPD...): 4-Tier Bed Allocation"]
    F --> G["Nursing Station: 4-hr Vitals, Ward Indents & Doctor Rounds"]
    G --> H["Discharge Summary & Final IPD Bill Settlement"]
    D --> I["Patient 360 Unified Timeline"]
    E --> J["Billing & Accounts: Cash Desk, Double-Entry Ledgers & GSTR-1/3B"]
    H --> J
    B --> J
```

---

## 5. Multi-Tenant & Deployment Model

Sane Hospital supports **three commercial deployment topologies** from the exact same codebase:

1. **Cloud Multi-Tenant SaaS (`Register your hospital`):**
   - Self-serve 3-step onboarding (`1. Hospital` → `2. Contact` → `3. Admin`).
   - Assigns an immutable `hospital_code` (e.g., `sane`) used by staff at sign-in (`Switch` modal).
   - Seeds isolated tenant masters (6 core departments, ward tiers, standard lab panels, drug categories, charge heads, chart of accounts) in under 60 seconds.
2. **Hybrid On-Premise LAN + Cloud Backup (Recommended for 25–150 Bed Hospitals):**
   - A compact local server (Windows Mini-PC or Linux NUC on the hospital LAN) runs the local database authority so all hospital workstations operate at `< 10ms` LAN latency with zero internet dependency.
   - Encrypted background sync replicates encrypted tenant snapshots and live dashboards to the cloud for remote owner viewing and disaster recovery.
3. **Pure Air-Gapped On-Premise LAN:**
   - Cloud sync disabled; relies on local network authentication, administrator-managed password resets (`Admin -> Users`), and automated local disk/NAS snapshots (`Setup -> Backup & Restore`).

---

## 6. Scope Definition: V1 Parity vs. V2 Enterprise Expansion

To keep AI-assisted execution laser-focused and prevent scope creep, the product roadmap is strictly partitioned:

### V1 Scope (100% Parity with Reference Application — Covered Fully in Specs `02`–`08`)
- Multi-tenant workspace switching + 3-step hospital registration + master seeding + `12/12` setup progress tracker.
- 9 built-in roles × 25 granular action-level permissions (Assign & Matrix views) + tamper-evident Audit Log + 15-minute idle lock.
- Executive `Summary` & operational `Today board` dashboards + `Ctrl+K` global search + `15-queue` live notification bell.
- Reception Desk, UHID registration with quick symptom chips, 15-minute slot Appointment Scheduler (7 tabs), OPD Queue, and Patient 360.
- Doctor Queue (`Viewing doctor` switcher), specialty consultation EMR (notes, vitals, Rx & clinical templates, lab/Rx routing), and IPD Ward Rounds.
- IPD Nursing Station (Day/Night shifts, vitals trend & SpO2/temp alerts, ward medicine indents, discharge summary), 4-tier Bed Board, and Nurse Duty Roster.
- Standalone **Laboratory LIMS** (`LB...` billing, Code-128 barcode Collect/Receive/Result/Approval/Verified, TAT & critical alerts, bilingual English/Marathi workflow toggles, cultures/histopathology/home collection/send-out/QC).
- Standalone **Medical / Pharmacy POS** (`PH...` keyboard POS, Rx & IPD indent fulfillment, FEFO batch/expiry stock, short book, purchases, sale/IPD/expiry returns).
- Standalone **Billing & Double-Entry GST ERP** (`BL...`/`RC...` cash desk, split payments, advances/refunds/expenses, ledgers/account groups, `GSTR-1`/`GSTR-3B`/`HSN-SAC`).
- Unified **84-Report Catalog** across 14 categories + `80mm Thermal`, `A5`, and `A4` live document print engine + 6 UI appearance themes.

### V2 Expansion Hooks (Architected in Schema/Interfaces, Deferred Past V1 Launch)
- **TPA / Cashless Insurance & Corporate Rate Cards:** Payer-specific tariff matrices, surgery/maternity package inclusions/exclusions, pre-auth claim tracking, MJPJAY/PMJAY workflows.
- **Operation Theatre (OT), Casualty & MLC:** OT room scheduling, anesthesia logs, surgeon/anesthetist payout splits, Medico-Legal Case register, mother-baby linked IPD charts.
- **ASTM / HL7 Analyzer Hardware Daemon:** RS-232 / TCP listener auto-populating CBC/Biochemistry parameters from vacutainer barcode scans.
- **ABDM (ABHA M1–M3) & WhatsApp/DLT Notifications:** NHA FHIR health record linking and automated WhatsApp PDF delivery with QR report verification.
