# 06 — UI/UX Design System & Print Layout Document: Sane Hospital

**Design Aesthetic:** Calm Clinical Precision Meets High-Velocity Counter Ergonomics  
**Reference Visual DNA:** Deep-Navy Command Sidebar (`#0F1E36`), Cool Alabaster Canvas (`#F4F7FB`), Pure White Elevated Surfaces (`#FFFFFF`), Primary Clinical Cobalt (`#2563EB`), Semantic Tinted Status Pills, and `Poppins` Geometric Sans-Serif with Strict Tabular Numerals (`font-variant-numeric: tabular-nums`)

---

## 1. Design Principles

1. **Zero Visual Fatigue Across 12-Hour Shifts:** Nursing stations and pharmacy counters stay open 12–24 hours a day. Avoid harsh pure-black text on blinding backgrounds or neon gradients in working screens; use `#0F172A` ink on `#FFFFFF` cards over a soft `#F4F7FB` app canvas with crisp `1px solid #E2E8F0` hairlines.
2. **Two Ergonomic Densities:**
   - **Comfortable Clinical Density (`Main Hospital Shell`):** `16px–24px` card padding, `44px` touch/click row height for Doctors on tablets and Nurses on ward stations.
   - **Compact Counter Density (`Lab / Pharmacy / Billing Sub-Apps`):** `34px–38px` table row height, sticky shortcut footer bar, high-contrast focus outlines (`2px solid #2563EB`), zero unnecessary scrolling during `F2`–`F9` entry.
3. **Color Means Status, Never Decoration:** Green always means *Active / Verified / Paid / Available*; Amber means *Waiting / Near-Expiry / Ready for Discharge / Approval Needed*; Crimson means *Critical Lab / Low SpO2 / Overdue TAT / Unpaid Due*.
4. **Tabular Numbers Everywhere Money or Vitals Appear:** Every `₹` column, GST slab, UHID, token number, and vital reading uses `tabular-nums` so decimal points and digits align vertically down tables.

---

## 2. Color System & The 6 Appearance Theme Presets

### 2.1 Core Semantic Token Palette (Default Preset: `Clinical Blue`)

```css
:root {
  /* Shell & Surfaces */
  --bg-sidebar:           #0D1B2A; /* Deep Navy Sidebar */
  --bg-sidebar-hover:     #162942;
  --bg-sidebar-active:    #1E3A5F;
  --text-sidebar-muted:   #94A3B8;
  --text-sidebar-active:  #FFFFFF;

  --bg-canvas:            #F4F7FB; /* Cool Clinical Canvas */
  --bg-surface:           #FFFFFF; /* Primary Card / Table Surface */
  --bg-surface-subtle:    #F8FAFC; /* Table Header / Input Fill */
  --border-subtle:        #E2E8F0;
  --border-strong:        #CBD5E1;

  /* Brand & Interactive Accent (Overridden by 6 Theme Presets) */
  --brand-primary:        #2563EB; /* Clinical Cobalt CTA */
  --brand-primary-hover:  #1D4ED8;
  --brand-primary-soft:   #EFF6FF;
  --brand-gradient-auth:  linear-gradient(135deg, #2563EB 0%, #1E6091 55%, #168AAD 100%);

  /* Typography */
  --text-primary:         #0F172A;
  --text-secondary:       #475569;
  --text-muted:           #94A3B8;

  /* Semantic Clinical & Financial Status */
  --status-success-fg:    #15803D;
  --status-success-bg:    #DCFCE7;
  --status-warning-fg:    #B45309;
  --status-warning-bg:    #FEF3C7;
  --status-danger-fg:     #B91C1C;
  --status-danger-bg:     #FEE2E2;
  --status-info-fg:       #1D4ED8;
  --status-info-bg:       #DBEAFE;
  --status-purple-fg:     #6D28D9;
  --status-purple-bg:     #EDE9FE;
}
```

### 2.2 The 6 Selectable Theme Presets (`Setup -> Hospital Settings -> Appearance`)

| Preset Key | Display Name | `--brand-primary` | `--bg-sidebar` | `--brand-primary-soft` |
| :--- | :--- | :--- | :--- | :--- |
| `clinical_blue` | **Clinical Blue (Default)** | `#2563EB` | `#0D1B2A` | `#EFF6FF` |
| `emerald_teal` | **Emerald Care** | `#0D9488` | `#082F2C` | `#F0FDFA` |
| `royal_indigo` | **Royal Indigo** | `#4F46E5` | `#161638` | `#EEF2FF` |
| `slate_graphite` | **Slate Graphite** | `#334155` | `#090D16` | `#F1F5F9` |
| `warm_coral` | **Maternity Coral** | `#E11D48` | `#23121B` | `#FFF1F2` |
| `high_contrast` | **High-Contrast Daylight** | `#0052CC` | `#0A192F` | `#E6F0FF` |

---

## 3. Typography & Bilingual Font Stack

- **Primary UI Font:** `'Poppins', -apple-system, BlinkMacSystemFont, sans-serif`
- **Devanagari Fallback (Marathi / Hindi Rx & Lab Toggles):** `'Noto Sans Devanagari', sans-serif`
- **Monospace (UHIDs, Bill Nos, Barcodes, Keyboard Shortcut KBD Caps):** `'JetBrains Mono', ui-monospace, monospace`

| Token | Size / Line-Height | Weight | Usage |
| :--- | :--- | :--- | :--- |
| `display-auth` | `28px / 36px` | `700 (Bold)` | Sign-in carousel headline, Onboarding hero |
| `page-title` | `22px / 30px` | `700 (Bold)` | Module header (`Doctors`, `Nursing Station`, `New sale`) |
| `section-title` | `16px / 24px` | `600 (SemiBold)` | Card headers, modal titles, drawer sections |
| `kpi-metric` | `24px / 30px` | `700 (Bold)` + `tabular-nums` | Summary KPI numbers (`₹53,14,644`, `87`, `16%`) |
| `body-default` | `14px / 20px` | `400 / 500` | Standard form inputs, clinical notes, patient rows |
| `table-compact` | `13px / 18px` | `500` + `tabular-nums` | POS line items, ledger tables, 84-report grids |
| `caption-label` | `12px / 16px` | `500 / 600` | Table column headers, helper text, `Ctrl K` keycaps |
| `badge-micro` | `11px / 14px` | `600` | Notification counter (`66`), status pills (`ACTIVE`, `SPO2 LOW`) |

---

## 4. Layout Shells & Responsive Breakpoints

### 4.1 Split-Screen Auth & Onboarding Layout
- **Desktop (`>= 900px`):** `50%` Left Showcase Panel (`--brand-gradient-auth` with translucent orbital vector rings, white floating medical badges, centered feature headline/subtext, and clickable 3-pill pagination bar) + `50%` Right White Form Panel (`max-width: 440px` centered inner column, `12px` input border-radius, `44px` input height).
- **Tablet / Mobile (`< 900px`):** Hides Left Showcase Panel; centers Right White Form Panel at `100%` width (`padding: 24px 16px`) with vertical scroll.

### 4.2 Tier-1 Main Hospital Shell (`Dashboard`, `Reception`, `Doctor`, `IPD`, `Reports`, `Setup`)
```text
+-----------------------+-----------------------------------------------------------------------+
| [+] Sane Hospital     | [=] <- Doctors    [ Q Search patients, bills... Ctrl K ] [5 Dec 2026] |
|                       |        Home / Setup      [Cloud-OK] [?] [Bell:66] [SA System Admin v] |
+-----------------------+-----------------------------------------------------------------------+
| :: Dashboard          | Doctors                                   [ Export CSV ] [+ Add Doc ] |
| --------------------- | Doctor profiles, department mapping and consultation fees.            |
| @  Reception          | +-------------+  +-------------+  +-------------+                     |
| +  Doctor             | | [i] 7 Total |  | [v] 7 Active|  | [||] 0 Inact|                     |
| H  IPD                | +-------------+  +-------------+  +-------------+                     |
| --------------------- | +-------------------------------------------------------------------+ |
| $  Billing & Accounts | | [ Q Search doctors...       ]  ( All ) ( Active ) ( Inactive )    | |
| Rx Medical / Pharmacy | +-------------------------------------------------------------------+ |
| Lb Laboratory         | | # | Doctor name      | Department       | Qual.     | Reg   | Fee | |
| --------------------- | |---|------------------|------------------|-----------|-------|-----| |
| || Reports            | | 1 | Dr. Anil Mehta   | General Medicine | MBBS, MD  | MMC.. | ₹600| |
| %= Setup  [ACTIVE]    | | 2 | Dr. Priya K...   | Pediatrics       | MBBS, DCH | MMC.. | ₹500| |
|                       | +-------------------------------------------------------------------+ |
| [SA] System Admin [->] |                                                                       |
+-----------------------+-----------------------------------------------------------------------+
```
- **Sidebar Width:** `240px` expanded, `68px` icon-only collapsed (`>= 900px`), slide-over modal drawer (`< 900px`).
- **Top Header Height:** `64px` sticky (`border-bottom: 1px solid #E2E8F0`, `#FFFFFF`).
- **Main Content Container:** `padding: 24px`, fluid width up to `1600px`.

### 4.3 Tier-2 Dedicated Sub-Application Shell (`Laboratory`, `Medical / Pharmacy`, `Billing & Accounts`)
- Replaces the Tier-1 sidebar with a **Department-Specific Dark Sidebar (`220px`)** featuring:
  - Department Badge (`Laboratory` / `Medical / Pharmacy` / `Billing & Accounts`) + `Find a screen...` instant filter input at top of sidebar.
  - Primary high-frequency links (`Dashboard`, `Today`, `New bill / New sale / New lab bill`, `Results / Returns / Money in-out`, `Purchase`, `Stock`, `Reports`, `Setup`, `More ▾`).
  - Bottom/Top persistent `← Back to hospital` / `Close` button.
- **Sticky POS Keyboard Shortcut Bar (Bottom of `New sale` / `New bill` / `New lab bill`):**
  - `36px` slate strip displaying clickable `<kbd>` pills: `[F2 New] [F3 Patient] [F4 Item] [F6 Batch] [F8 Payment] [L Short Book] [Ctrl+S Save & Print]`.

---

## 5. Core Reusable UI Component Specifications

1. **KPI Summary Tile:**
   - White card (`border-radius: 14px`, `border: 1px solid #E2E8F0`, `padding: 14px 18px`), `40×40px` rounded-10px tinted icon square on left, bold `kpi-metric` count on top-right, muted `12px` label underneath.
2. **Filter Pill Group:**
   - Pill buttons (`border-radius: 9999px`, `height: 34px`, `padding: 0 16px`). Selected pill uses `#DBEAFE` soft blue fill + `#1D4ED8` text (or solid primary); unselected uses `#FFFFFF` with `#E2E8F0` border.
3. **Patient 360 Timeline Node:**
   - Vertical left connector rail (`2px solid #E2E8F0`) with color-coded circular event icons (Blue stethoscope = `OPD Visit`, Purple vial = `Verified Lab Report`, Emerald rupee = `Receipt`, Teal pill = `Pharmacy`, Indigo bed = `IPD`), expandable inline preview of abnormal lab parameters (`Hb 8.2 g/dL [L]`) and 1-click PDF reprint.
4. **IPD Nursing Bed Card:**
   - White card with left `4px` status accent border (`#EF4444` if critical vitals/SpO2 low, `#F59E0B` if vitals overdue, `#3B82F6` if stable), header showing `Bed 401-A · ICU · Day 37`, latest vitals mini-grid (`BP`, `Pulse`, `Temp`, `SpO2`), alert pills, and footer buttons (`Details`, `Vitals & visit`).
5. **Global Command Palette (`Ctrl+K`):**
   - Centered modal (`width: 620px`, `top: 12vh`, backdrop blur `4px`), instant grouped results with keyboard `↑`/`↓` selection, `Enter` to open, and entity type badges (`PATIENT`, `BILL`, `DOCTOR`, `MEDICINE`, `SCREEN`).
6. **Notification Queue Popover (`Bell`):**
   - `380px` dropdown anchored to top-right bell; groups active non-zero operational queues with severity dot, count pill, and direct click-through navigation to the filtered queue view.

---

## 6. Print & Thermal Document Wireframe Specifications

### 6.1 `80mm` Thermal Receipt / OPD Token (`72mm` Printable Width)
```text
        SANE HOSPITAL
  Pune, Maharashtra · Ph: 9822000000
      GSTIN: 27AABCS1234F1Z5
------------------------------------------
RECEIPT: RC2026-00042   05-Dec-2026 09:15
UHID   : SH000087       TOKEN : #14
PATIENT: Mahesh Kulkarni (42Y / M)
DOCTOR : Dr. Anil Mehta (Gen. Medicine)
------------------------------------------
PARTICULARS                        AMOUNT
------------------------------------------
OPD Consultation                    600.00
------------------------------------------
NET PAID (UPI - Ref 433910)      ₹ 600.00
------------------------------------------
Cashier: Reception      Get Well Soon!
```

### 6.2 `A5 Landscape` Pharmacy GST Invoice (`210mm × 148mm`)
- **Top Band:** Hospital & Pharmacy Name, Address, **DL No: MH-PZ3-123456 / 123457**, **GSTIN**, Invoice No (`PH2026-00009`), Date/Time, Patient Name & UHID, Prescribing Doctor & Reg. No.
- **Columns:** `# | Medicine Name & Pack | Sch | HSN | Batch | Exp | Qty | MRP | Disc | Taxable | GST% | CGST | SGST | Total`
- **Bottom Band:** Tax-slab summary box (`5%`, `12%`, `18%` taxable + CGST + SGST totals), Net Rounded Amount in words (*Rupees Three Hundred Twenty-Eight Only*), Payment Mode, and Authorized Pharmacist Signature box.

### 6.3 `A4 Portrait` Verified Laboratory Report (`210mm × 297mm`)
- **Header (`40mm`, hideable for pre-printed hospital letterhead):** Hospital Logo & Details + Code-128 Barcode graphic.
- **Patient & Sample Box:** Rounded border box with 2 columns: `Patient Name, Age/Sex, UHID, Ref. By Doctor` | `Lab No (LB2026-00005), Sample Type, Collected At, Received At, Verified At`.
- **Department Heading:** Centered bold band (e.g., `HEMATOLOGY — COMPLETE BLOOD COUNT (CBC)`).
- **Result Grid:** `Investigation | Result | Flag | Unit | Biological Reference Interval` — abnormal rows rendered in **bold** with `L` / `H` / `CRITICAL` marker.
- **Footer:** `*** End of Report ***`, Verification QR Code on bottom-left, Digital Signature image + Pathologist Name, Degree (`MD Pathology`), and State Council Reg. No. on bottom-right.
