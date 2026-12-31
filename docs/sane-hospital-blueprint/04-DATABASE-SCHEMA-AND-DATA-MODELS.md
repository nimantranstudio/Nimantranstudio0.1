# 04 — Database Schema, Double-Entry Ledger Rules & Seed Data Specification

**Database Compatibility:** PostgreSQL 16 (Cloud / Server) & SQLite 3.45+ (Offline LAN / Desktop via Drift or PowerSync)  
**Monetary Convention:** All currency columns (`*_paisa`) are `BIGINT` (`₹1.00 = 100 paisa`). All percentages/rates (`*_bps`) are `INTEGER` (`1.00% = 100 bps`). All timestamps are `TIMESTAMPTZ` (UTC stored, rendered in `Asia/Kolkata` IST or tenant timezone).

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    TENANTS ||--o{ USERS : owns
    TENANTS ||--o{ PATIENTS : registers
    PATIENTS ||--o{ APPOINTMENTS : books
    PATIENTS ||--o{ OPD_VISITS : attends
    OPD_VISITS ||--o| CONSULTATIONS : records
    CONSULTATIONS ||--o| PRESCRIPTIONS : issues
    PATIENTS ||--o{ IPD_ADMISSIONS : admitted_in
    IPD_ADMISSIONS ||--o{ IPD_BED_TRANSFERS : moves_beds
    IPD_ADMISSIONS ||--o{ IPD_VITALS : logs
    PATIENTS ||--o{ LAB_ORDERS : undergoes
    LAB_ORDERS ||--o{ LAB_SAMPLES : collects
    LAB_SAMPLES ||--o{ LAB_RESULTS : produces
    PATIENTS ||--o{ PHARMACY_SALES : buys
    PRODUCTS ||--o{ PRODUCT_BATCHES : stocked_as
    PATIENTS ||--o{ BILLS : billed_via
    BILLS ||--o{ RECEIPT_ALLOCATIONS : settled_by
    RECEIPTS ||--o{ RECEIPT_ALLOCATIONS : allocates
    TENANTS ||--o{ LEDGERS : maintains
    JOURNAL_ENTRIES ||--|{ JOURNAL_LINES : balances
    LEDGERS ||--o{ JOURNAL_LINES : posts_to
```

---

## 2. Complete Relational Schema (DDL)

### 2.1 Domain 1: Tenancy, Auth, RBAC, Sequences & Sync

```sql
CREATE TABLE tenants (
    id UUID PRIMARY KEY,
    hospital_code VARCHAR(24) NOT NULL UNIQUE CHECK (hospital_code ~ '^[a-z0-9-]{3,24}$'),
    hospital_name VARCHAR(150) NOT NULL,
    logo_url TEXT,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(150) NOT NULL,
    address TEXT,
    city VARCHAR(80) NOT NULL,
    state_code VARCHAR(2) NOT NULL DEFAULT '27', -- '27' = Maharashtra (GST state code)
    state_name VARCHAR(80) NOT NULL DEFAULT 'Maharashtra',
    gstin VARCHAR(15),
    drug_license_no VARCHAR(60),
    clinical_reg_no VARCHAR(60),
    theme_preset VARCHAR(32) NOT NULL DEFAULT 'clinical_blue',
    idle_timeout_minutes INTEGER NOT NULL DEFAULT 15,
    min_password_length INTEGER NOT NULL DEFAULT 8,
    lab_settings_json JSONB NOT NULL DEFAULT '{"counter_billing":true,"cultures":true,"histopathology":true,"home_collection":true,"qc_equipment":true,"send_out":true,"referral_doctors":true}'::jsonb,
    print_settings_json JSONB NOT NULL DEFAULT '{"opd_rx":"A5","pharmacy_bill":"A5","opd_receipt":"80MM","lab_report":"A4","ipd_discharge":"A4"}'::jsonb,
    setup_checklist_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE roles (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    role_key VARCHAR(32) NOT NULL, -- super_admin, admin, receptionist, doctor, lab, medical, ipd, accountant, billing
    role_name VARCHAR(64) NOT NULL,
    is_system_role BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (tenant_id, role_key)
);

CREATE TABLE role_permissions (
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_key VARCHAR(64) NOT NULL, -- 25 canonical keys from PRD Section 2
    is_allowed BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (tenant_id, role_id, permission_key)
);

CREATE TABLE users (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    role_id UUID NOT NULL REFERENCES roles(id),
    email VARCHAR(150) NOT NULL,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    phone VARCHAR(20),
    must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, email)
);

CREATE TABLE number_sequences (
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    series_key VARCHAR(24) NOT NULL, -- UHID, BILL, RECEIPT, LAB_BILL, PHARM_SALE, PURCHASE, IPD, JOURNAL
    prefix VARCHAR(12) NOT NULL,     -- SH, BL, RC, LB, PH, PU, IPD, JV
    include_year BOOLEAN NOT NULL DEFAULT TRUE,
    pad_length INTEGER NOT NULL DEFAULT 5,
    current_value BIGINT NOT NULL DEFAULT 0,
    PRIMARY KEY (tenant_id, series_key)
);

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    actor_user_id UUID REFERENCES users(id),
    actor_name VARCHAR(120) NOT NULL,
    module VARCHAR(40) NOT NULL,     -- AUTH, RECEPTION, EMR, IPD, LAB, PHARMACY, BILLING, ACCOUNTS, ADMIN
    action VARCHAR(64) NOT NULL,     -- LOGIN, SESSION_TIMEOUT, RECEIPT_REPRINT, DOCTOR_ROUND, DISCOUNT_OVERRIDE, etc.
    entity_type VARCHAR(64),
    entity_id UUID,
    summary TEXT NOT NULL,
    metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    prev_hash CHAR(64) NOT NULL,
    row_hash CHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_audit_tenant_created ON audit_logs(tenant_id, created_at DESC);

CREATE TABLE sync_outbox (
    seq_id BIGSERIAL PRIMARY KEY,
    event_uuid UUID NOT NULL UNIQUE,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    entity_type VARCHAR(64) NOT NULL,
    entity_id UUID NOT NULL,
    operation VARCHAR(16) NOT NULL,  -- INSERT, UPDATE
    payload_json JSONB NOT NULL,
    hlc_timestamp VARCHAR(48) NOT NULL,
    synced_at TIMESTAMPTZ
);
```

### 2.2 Domain 2: Clinical Masters, Wards & Beds

```sql
CREATE TABLE departments (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    code VARCHAR(12) NOT NULL,       -- MED, PED, SUR, ORT, OBG, ENT
    name VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (tenant_id, code)
);

CREATE TABLE doctors (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    user_id UUID UNIQUE REFERENCES users(id),
    department_id UUID NOT NULL REFERENCES departments(id),
    full_name VARCHAR(120) NOT NULL,
    qualification VARCHAR(120),
    medical_reg_no VARCHAR(50),      -- e.g. MMC-20410
    phone VARCHAR(20),
    consultation_fee_paisa BIGINT NOT NULL DEFAULT 50000,
    followup_fee_paisa BIGINT NOT NULL DEFAULT 30000,
    followup_valid_days INTEGER NOT NULL DEFAULT 7,
    is_on_opd_today BOOLEAN NOT NULL DEFAULT FALSE,
    signature_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE clinical_templates (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    department_id UUID REFERENCES departments(id),
    doctor_id UUID REFERENCES doctors(id),
    template_type VARCHAR(24) NOT NULL, -- CLINICAL_NOTE, PRESCRIPTION
    title VARCHAR(120) NOT NULL,
    content_json JSONB NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE wards (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    name VARCHAR(80) NOT NULL,       -- General Ward, Semi-Private Ward, Private Room, ICU
    tier_code VARCHAR(24) NOT NULL,  -- GENERAL, SEMI_PRIVATE, PRIVATE, ICU
    floor_wing VARCHAR(60),
    bed_charge_per_day_paisa BIGINT NOT NULL,
    nursing_charge_per_day_paisa BIGINT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE beds (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    ward_id UUID NOT NULL REFERENCES wards(id),
    bed_code VARCHAR(24) NOT NULL,   -- 101-A, 201-A, 401-A, 401-B
    status VARCHAR(24) NOT NULL DEFAULT 'AVAILABLE', -- AVAILABLE, OCCUPIED, READY_DISCHARGE, CLEANING, MAINTENANCE
    current_admission_id UUID,
    UNIQUE (tenant_id, bed_code)
);
```

### 2.3 Domain 3: Patients, Appointments & OPD Visits

```sql
CREATE TABLE patients (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    uhid VARCHAR(24) NOT NULL,       -- SH000001
    salutation VARCHAR(12),
    full_name VARCHAR(140) NOT NULL,
    gender VARCHAR(16) NOT NULL,     -- MALE, FEMALE, OTHER
    date_of_birth DATE,
    age_years INTEGER NOT NULL,
    age_months INTEGER NOT NULL DEFAULT 0,
    phone VARCHAR(20) NOT NULL,
    blood_group VARCHAR(8),
    city VARCHAR(80),
    address TEXT,
    emergency_contact_name VARCHAR(120),
    emergency_contact_phone VARCHAR(20),
    allergies_text TEXT,
    chronic_conditions_text TEXT,
    ledger_id UUID,                  -- Individual patient sub-ledger / receivable tracking
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, uhid)
);
CREATE INDEX idx_patients_search ON patients(tenant_id, phone, full_name);

CREATE TABLE doctor_schedules (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    doctor_id UUID NOT NULL REFERENCES doctors(id),
    day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    slot_duration_mins SMALLINT NOT NULL DEFAULT 15,
    max_walkin_tokens SMALLINT NOT NULL DEFAULT 30,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE appointments (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    patient_id UUID NOT NULL REFERENCES patients(id),
    doctor_id UUID NOT NULL REFERENCES doctors(id),
    appointment_date DATE NOT NULL,
    slot_start_time TIME NOT NULL,
    slot_end_time TIME NOT NULL,
    visit_reason TEXT,
    status VARCHAR(24) NOT NULL DEFAULT 'BOOKED', -- BOOKED, CONFIRMED, ARRIVED, IN_OPD, COMPLETED, CANCELLED, NO_SHOW, WAITLISTED
    is_followup BOOLEAN NOT NULL DEFAULT FALSE,
    opd_visit_id UUID,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE opd_visits (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    patient_id UUID NOT NULL REFERENCES patients(id),
    doctor_id UUID NOT NULL REFERENCES doctors(id),
    department_id UUID NOT NULL REFERENCES departments(id),
    visit_date DATE NOT NULL,
    token_number INTEGER NOT NULL,
    visit_type VARCHAR(20) NOT NULL DEFAULT 'NEW', -- NEW, FOLLOWUP, EMERGENCY
    reason_for_visit TEXT,
    symptom_tags TEXT[] NOT NULL DEFAULT '{}',
    queue_status VARCHAR(24) NOT NULL DEFAULT 'WAITING', -- WAITING, VITALS_DONE, IN_CONSULTATION, COMPLETED, CANCELLED
    bill_id UUID,
    checked_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    consultation_started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ
);
CREATE INDEX idx_opd_queue ON opd_visits(tenant_id, visit_date, doctor_id, queue_status);
```

### 2.4 Domain 4: Doctor EMR & IPD / Nursing Station

```sql
CREATE TABLE consultations (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    opd_visit_id UUID NOT NULL UNIQUE REFERENCES opd_visits(id),
    patient_id UUID NOT NULL REFERENCES patients(id),
    doctor_id UUID NOT NULL REFERENCES doctors(id),
    vitals_json JSONB NOT NULL DEFAULT '{}'::jsonb, -- bp_sys, bp_dia, pulse, temp_f, spo2, rr, weight_kg, height_cm, bmi, rbs
    chief_complaints TEXT,
    history_notes TEXT,
    examination_notes TEXT,
    diagnosis_codes TEXT[] NOT NULL DEFAULT '{}',
    diagnosis_text TEXT,
    advice_notes TEXT,
    followup_after_days INTEGER,
    followup_date DATE,
    recommend_ipd_admission BOOLEAN NOT NULL DEFAULT FALSE,
    signed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE prescriptions (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    consultation_id UUID REFERENCES consultations(id),
    ipd_admission_id UUID,
    patient_id UUID NOT NULL REFERENCES patients(id),
    doctor_id UUID NOT NULL REFERENCES doctors(id),
    fulfillment_status VARCHAR(24) NOT NULL DEFAULT 'PENDING', -- PENDING, PARTIAL, DISPENSED, CANCELLED
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE prescription_items (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    prescription_id UUID NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
    product_id UUID,
    medicine_name VARCHAR(160) NOT NULL,
    dosage_pattern VARCHAR(40) NOT NULL, -- 1-0-1, 0-0-1, SOS
    timing_instruction VARCHAR(80),      -- After food / जेवणानंतर
    duration_days INTEGER NOT NULL,
    ordered_qty NUMERIC(10,2) NOT NULL,
    dispensed_qty NUMERIC(10,2) NOT NULL DEFAULT 0
);

CREATE TABLE ipd_admissions (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    admission_no VARCHAR(28) NOT NULL,   -- IPD2026-00001
    patient_id UUID NOT NULL REFERENCES patients(id),
    admitting_doctor_id UUID NOT NULL REFERENCES doctors(id),
    department_id UUID NOT NULL REFERENCES departments(id),
    current_ward_id UUID NOT NULL REFERENCES wards(id),
    current_bed_id UUID NOT NULL REFERENCES beds(id),
    assigned_nurse_user_id UUID REFERENCES users(id),
    admission_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    provisional_diagnosis TEXT,
    status VARCHAR(24) NOT NULL DEFAULT 'ADMITTED', -- ADMITTED, READY_FOR_DISCHARGE, DISCHARGED
    ready_for_discharge_at TIMESTAMPTZ,
    discharged_at TIMESTAMPTZ,
    final_bill_id UUID,
    UNIQUE (tenant_id, admission_no)
);

CREATE TABLE ipd_bed_transfers (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    admission_id UUID NOT NULL REFERENCES ipd_admissions(id),
    from_ward_id UUID REFERENCES wards(id),
    from_bed_id UUID REFERENCES beds(id),
    to_ward_id UUID NOT NULL REFERENCES wards(id),
    to_bed_id UUID NOT NULL REFERENCES beds(id),
    daily_rate_paisa BIGINT NOT NULL,
    transferred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    transferred_by UUID NOT NULL REFERENCES users(id),
    reason TEXT
);

CREATE TABLE ipd_vitals (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    admission_id UUID NOT NULL REFERENCES ipd_admissions(id),
    recorded_by UUID NOT NULL REFERENCES users(id),
    bp_systolic SMALLINT,
    bp_diastolic SMALLINT,
    pulse_bpm SMALLINT,
    temp_fahrenheit NUMERIC(4,1),
    spo2_percent SMALLINT,
    resp_rate SMALLINT,
    urine_output_ml INTEGER,
    nursing_note TEXT,
    has_critical_alert BOOLEAN NOT NULL DEFAULT FALSE,
    alert_flags TEXT[] NOT NULL DEFAULT '{}', -- SPO2_LOW, FEVER, HYPOTHERMIA, BP_CRITICAL
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ipd_ward_rounds (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    admission_id UUID NOT NULL REFERENCES ipd_admissions(id),
    doctor_id UUID NOT NULL REFERENCES doctors(id),
    round_date DATE NOT NULL,
    progress_note TEXT NOT NULL,
    orders_note TEXT,
    visited_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ipd_discharge_summaries (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    admission_id UUID NOT NULL UNIQUE REFERENCES ipd_admissions(id),
    admission_diagnosis TEXT NOT NULL,
    final_diagnosis TEXT NOT NULL,
    hospital_course TEXT NOT NULL,
    procedures_performed TEXT,
    investigations_summary TEXT,
    condition_on_discharge VARCHAR(80) NOT NULL,
    discharge_medications_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    followup_instructions TEXT,
    approved_by_doctor_id UUID REFERENCES doctors(id),
    approved_at TIMESTAMPTZ
);

CREATE TABLE nurse_duty_rosters (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    nurse_user_id UUID NOT NULL REFERENCES users(id),
    ward_id UUID NOT NULL REFERENCES wards(id),
    roster_date DATE NOT NULL,
    shift_type VARCHAR(16) NOT NULL, -- DAY_8_20, NIGHT_20_8, OFF
    UNIQUE (tenant_id, nurse_user_id, roster_date)
);
```

### 2.5 Domain 5: Laboratory (LIMS)

```sql
CREATE TABLE lab_tests (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    code VARCHAR(24) NOT NULL,       -- CBC, DENGUE_NS1, CXR_PA
    name VARCHAR(160) NOT NULL,
    category VARCHAR(60) NOT NULL,   -- Hematology, Biochemistry, Serology, Microbiology, Histopathology, Radiology
    sample_type VARCHAR(60) NOT NULL,-- EDTA Whole Blood, Serum, Urine, Swab, Biopsy, Imaging
    tat_minutes INTEGER NOT NULL DEFAULT 180,
    price_paisa BIGINT NOT NULL,
    gst_rate_bps INTEGER NOT NULL DEFAULT 0, -- Healthcare diagnostics generally 0% GST exempt
    hsn_sac_code VARCHAR(12) DEFAULT '9993',
    is_culture BOOLEAN NOT NULL DEFAULT FALSE,
    is_histopath BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (tenant_id, code)
);

CREATE TABLE lab_test_parameters (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    lab_test_id UUID NOT NULL REFERENCES lab_tests(id) ON DELETE CASCADE,
    sort_order SMALLINT NOT NULL,
    param_name VARCHAR(120) NOT NULL,
    unit VARCHAR(32),
    ref_ranges_json JSONB NOT NULL,  -- [{gender:'ANY',min_age_days:0,max_age_days:36500,low:12.0,high:16.0,crit_low:7.0,crit_high:20.0}]
    formula_expr VARCHAR(120)        -- Optional derived formula e.g. 'total_protein - albumin'
);

CREATE TABLE lab_orders (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    lab_bill_no VARCHAR(28) NOT NULL,-- LB2026-00005
    patient_id UUID NOT NULL REFERENCES patients(id),
    opd_visit_id UUID REFERENCES opd_visits(id),
    ipd_admission_id UUID REFERENCES ipd_admissions(id),
    referred_by_type VARCHAR(24) NOT NULL, -- SELF, HOSPITAL_DOCTOR, EXTERNAL_DOCTOR
    doctor_id UUID REFERENCES doctors(id),
    external_doctor_name VARCHAR(120),
    priority VARCHAR(16) NOT NULL DEFAULT 'ROUTINE', -- ROUTINE, URGENT, STAT
    is_home_collection BOOLEAN NOT NULL DEFAULT FALSE,
    bill_id UUID,
    ordered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    due_at TIMESTAMPTZ NOT NULL,
    UNIQUE (tenant_id, lab_bill_no)
);

CREATE TABLE lab_samples (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    lab_order_id UUID NOT NULL REFERENCES lab_orders(id),
    barcode_value VARCHAR(32) NOT NULL, -- Code-128 unique sample barcode
    sample_type VARCHAR(60) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'ORDERED', -- ORDERED, COLLECTED, RECEIVED, RESULT_ENTERED, VERIFIED, REJECTED
    collected_at TIMESTAMPTZ,
    collected_by UUID REFERENCES users(id),
    received_at TIMESTAMPTZ,
    received_by UUID REFERENCES users(id),
    rejection_reason TEXT,
    UNIQUE (tenant_id, barcode_value)
);

CREATE TABLE lab_results (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    lab_order_id UUID NOT NULL REFERENCES lab_orders(id),
    lab_sample_id UUID NOT NULL REFERENCES lab_samples(id),
    lab_test_id UUID NOT NULL REFERENCES lab_tests(id),
    parameter_values_json JSONB NOT NULL, -- [{param_id, name, value, unit, ref_text, flag: 'NORMAL'|'LOW'|'HIGH'|'CRITICAL'}]
    narrative_html TEXT,                  -- Used for Histopathology / Culture antibiogram / Radiology
    has_abnormal BOOLEAN NOT NULL DEFAULT FALSE,
    has_critical BOOLEAN NOT NULL DEFAULT FALSE,
    critical_notified_to VARCHAR(120),
    critical_notified_at TIMESTAMPTZ,
    entered_by UUID REFERENCES users(id),
    entered_at TIMESTAMPTZ,
    verified_by UUID REFERENCES users(id),
    verified_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ
);
```

### 2.6 Domain 6: Medical / Pharmacy POS & Inventory

```sql
CREATE TABLE stores (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    name VARCHAR(80) NOT NULL,       -- Main Pharmacy Counter, Central Medical Store, IPD/OT Sub-Store
    is_pos_counter BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE suppliers (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    name VARCHAR(150) NOT NULL,
    gstin VARCHAR(15),
    drug_license_no VARCHAR(60),
    phone VARCHAR(20),
    credit_days INTEGER NOT NULL DEFAULT 30,
    ledger_id UUID NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE products (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    name VARCHAR(160) NOT NULL,
    generic_salt VARCHAR(200),
    manufacturer VARCHAR(120),
    category VARCHAR(60) NOT NULL,   -- Tablet, Capsule, Syrup, Injection, Surgical, Consumable
    drug_schedule VARCHAR(16) NOT NULL DEFAULT 'OTC', -- OTC, H, H1, NDPS_X
    hsn_code VARCHAR(12) NOT NULL DEFAULT '3004',
    gst_rate_bps INTEGER NOT NULL DEFAULT 1200,       -- 0, 500 (5%), 1200 (12%), 1800 (18%)
    units_per_pack SMALLINT NOT NULL DEFAULT 10,      -- e.g. 10 tablets per strip
    reorder_level_units INTEGER NOT NULL DEFAULT 50,
    rack_location VARCHAR(32),
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE product_batches (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    store_id UUID NOT NULL REFERENCES stores(id),
    product_id UUID NOT NULL REFERENCES products(id),
    batch_no VARCHAR(40) NOT NULL,
    expiry_date DATE NOT NULL,       -- Last day of expiry month
    purchase_rate_paisa BIGINT NOT NULL, -- PTR per base unit
    mrp_paisa BIGINT NOT NULL,           -- MRP per base unit (inclusive of GST)
    qty_on_hand NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (qty_on_hand >= 0),
    UNIQUE (tenant_id, store_id, product_id, batch_no)
);
CREATE INDEX idx_fefo_batches ON product_batches(tenant_id, store_id, product_id, expiry_date ASC) WHERE qty_on_hand > 0;

CREATE TABLE pharmacy_indents (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    admission_id UUID NOT NULL REFERENCES ipd_admissions(id),
    requested_by UUID NOT NULL REFERENCES users(id),
    status VARCHAR(24) NOT NULL DEFAULT 'PENDING', -- PENDING, ISSUED, PARTIAL, RETURNED
    items_json JSONB NOT NULL,
    pharmacy_sale_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE pharmacy_sales (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    sale_bill_no VARCHAR(28) NOT NULL,-- PH2026-00009
    store_id UUID NOT NULL REFERENCES stores(id),
    patient_id UUID REFERENCES patients(id),
    customer_name VARCHAR(140) NOT NULL,
    doctor_id UUID REFERENCES doctors(id),
    doctor_name VARCHAR(120),
    prescription_id UUID REFERENCES prescriptions(id),
    ipd_admission_id UUID REFERENCES ipd_admissions(id),
    taxable_paisa BIGINT NOT NULL,
    cgst_paisa BIGINT NOT NULL,
    sgst_paisa BIGINT NOT NULL,
    igst_paisa BIGINT NOT NULL DEFAULT 0,
    discount_paisa BIGINT NOT NULL DEFAULT 0,
    net_total_paisa BIGINT NOT NULL,
    payment_mode VARCHAR(24) NOT NULL,-- CASH, CARD, UPI, CHEQUE, IPD_CREDIT
    journal_entry_id UUID NOT NULL,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, sale_bill_no)
);

CREATE TABLE pharmacy_sale_items (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    pharmacy_sale_id UUID NOT NULL REFERENCES pharmacy_sales(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id),
    batch_id UUID NOT NULL REFERENCES product_batches(id),
    batch_no VARCHAR(40) NOT NULL,
    expiry_date DATE NOT NULL,
    qty NUMERIC(10,2) NOT NULL,
    unit_mrp_paisa BIGINT NOT NULL,
    gst_rate_bps INTEGER NOT NULL,
    taxable_paisa BIGINT NOT NULL,
    cgst_paisa BIGINT NOT NULL,
    sgst_paisa BIGINT NOT NULL,
    line_total_paisa BIGINT NOT NULL
);

CREATE TABLE short_book_items (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    product_id UUID REFERENCES products(id),
    requested_item_name VARCHAR(160) NOT NULL,
    requested_qty INTEGER NOT NULL DEFAULT 1,
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN', -- OPEN, ORDERED, RECEIVED
    logged_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 2.7 Domain 7: Billing, Cash Desk & Double-Entry GST ERP

```sql
CREATE TABLE account_groups (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    code VARCHAR(24) NOT NULL,
    name VARCHAR(100) NOT NULL,
    nature VARCHAR(16) NOT NULL CHECK (nature IN ('ASSET','LIABILITY','INCOME','EXPENSE','EQUITY')),
    parent_group_id UUID REFERENCES account_groups(id),
    UNIQUE (tenant_id, code)
);

CREATE TABLE ledgers (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    account_group_id UUID NOT NULL REFERENCES account_groups(id),
    code VARCHAR(32) NOT NULL,
    name VARCHAR(140) NOT NULL,
    opening_balance_paisa BIGINT NOT NULL DEFAULT 0, -- Positive = Normal side, signed or Dr/Cr flag
    opening_side CHAR(2) NOT NULL DEFAULT 'DR' CHECK (opening_side IN ('DR','CR')),
    is_system_ledger BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (tenant_id, code)
);

CREATE TABLE journal_entries (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    voucher_no VARCHAR(28) NOT NULL, -- JV2026-00001 or mirrors BL/RC/PH/PU
    voucher_type VARCHAR(24) NOT NULL, -- BILL, RECEIPT, PAYMENT, EXPENSE, ADVANCE, PHARM_SALE, PURCHASE, CONTRA, JOURNAL, REFUND
    entry_date DATE NOT NULL,
    source_entity_type VARCHAR(40),
    source_entity_id UUID,
    narration TEXT NOT NULL,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, voucher_no)
);

CREATE TABLE journal_lines (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    journal_entry_id UUID NOT NULL REFERENCES journal_entries(id) ON DELETE RESTRICT,
    ledger_id UUID NOT NULL REFERENCES ledgers(id),
    debit_paisa BIGINT NOT NULL DEFAULT 0 CHECK (debit_paisa >= 0),
    credit_paisa BIGINT NOT NULL DEFAULT 0 CHECK (credit_paisa >= 0),
    CHECK ((debit_paisa > 0 AND credit_paisa = 0) OR (credit_paisa > 0 AND debit_paisa = 0))
);
CREATE INDEX idx_journal_ledger ON journal_lines(tenant_id, ledger_id);

CREATE TABLE charge_heads (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    name VARCHAR(80) NOT NULL,       -- Consultation, Bed charges, Nursing charges, Investigation, Medicines, Minor procedure
    income_ledger_id UUID NOT NULL REFERENCES ledgers(id),
    hsn_sac_code VARCHAR(12) NOT NULL DEFAULT '9993',
    default_gst_bps INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE hospital_services (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    charge_head_id UUID NOT NULL REFERENCES charge_heads(id),
    code VARCHAR(24) NOT NULL,
    name VARCHAR(150) NOT NULL,
    base_price_paisa BIGINT NOT NULL,
    gst_rate_bps INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE bills (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    bill_no VARCHAR(28) NOT NULL,    -- BL2026-00001
    bill_category VARCHAR(16) NOT NULL, -- OPD, LAB, IPD_INTERIM, IPD_FINAL, PROCEDURE
    patient_id UUID NOT NULL REFERENCES patients(id),
    opd_visit_id UUID REFERENCES opd_visits(id),
    ipd_admission_id UUID REFERENCES ipd_admissions(id),
    gross_paisa BIGINT NOT NULL,
    discount_paisa BIGINT NOT NULL DEFAULT 0,
    discount_reason TEXT,
    discount_approved_by UUID REFERENCES users(id),
    cgst_paisa BIGINT NOT NULL DEFAULT 0,
    sgst_paisa BIGINT NOT NULL DEFAULT 0,
    igst_paisa BIGINT NOT NULL DEFAULT 0,
    net_payable_paisa BIGINT NOT NULL,
    paid_paisa BIGINT NOT NULL DEFAULT 0,
    balance_due_paisa BIGINT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'UNPAID', -- UNPAID, PARTIAL, PAID, CANCELLED
    journal_entry_id UUID NOT NULL REFERENCES journal_entries(id),
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, bill_no)
);

CREATE TABLE bill_items (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    bill_id UUID NOT NULL REFERENCES bills(id) ON DELETE RESTRICT,
    charge_head_id UUID NOT NULL REFERENCES charge_heads(id),
    service_id UUID REFERENCES hospital_services(id),
    description VARCHAR(200) NOT NULL,
    qty NUMERIC(10,2) NOT NULL DEFAULT 1,
    unit_price_paisa BIGINT NOT NULL,
    discount_paisa BIGINT NOT NULL DEFAULT 0,
    gst_rate_bps INTEGER NOT NULL DEFAULT 0,
    cgst_paisa BIGINT NOT NULL DEFAULT 0,
    sgst_paisa BIGINT NOT NULL DEFAULT 0,
    line_total_paisa BIGINT NOT NULL
);

CREATE TABLE receipts (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    receipt_no VARCHAR(28) NOT NULL, -- RC2026-00001
    patient_id UUID NOT NULL REFERENCES patients(id),
    receipt_type VARCHAR(20) NOT NULL, -- BILL_COLLECTION, IPD_ADVANCE, REFUND
    amount_paisa BIGINT NOT NULL,
    payment_splits_json JSONB NOT NULL, -- [{mode:'CASH',paisa:50000},{mode:'UPI',paisa:65000,ref:'UTR...'}]
    journal_entry_id UUID NOT NULL REFERENCES journal_entries(id),
    counter_session_id UUID,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, receipt_no)
);

CREATE TABLE receipt_allocations (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    receipt_id UUID NOT NULL REFERENCES receipts(id),
    bill_id UUID NOT NULL REFERENCES bills(id),
    allocated_paisa BIGINT NOT NULL CHECK (allocated_paisa > 0)
);

CREATE TABLE counter_sessions (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    cashier_user_id UUID NOT NULL REFERENCES users(id),
    opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    opening_cash_paisa BIGINT NOT NULL DEFAULT 0,
    expected_closing_cash_paisa BIGINT,
    counted_closing_cash_paisa BIGINT,
    variance_paisa BIGINT,
    status VARCHAR(16) NOT NULL DEFAULT 'OPEN', -- OPEN, CLOSED
    closed_at TIMESTAMPTZ
);
```

---

## 3. Canonical Double-Entry Journal Posting Matrix

Every financial service function **must** generate `journal_lines` following these exact rules:

| Event | Debit (`DR`) Ledger(s) | Credit (`CR`) Ledger(s) |
| :--- | :--- | :--- |
| **1. OPD / Lab / IPD Bill Generated (`BL...` / `LB...`)** | `Patient Accounts Receivable` (`net_payable_paisa`) + `Discount Allowed` (`discount_paisa` if shown gross) | Respective `Charge Head Income Ledgers` (`Consultation Income`, `Lab Income`, `IPD Bed Income`) + `Output CGST` + `Output SGST` *(Note: Non-ICU hospital beds `<= ₹5,000/day` & clinical consults are `0%` GST; non-ICU rooms `> ₹5,000/day` attract `5%` GST without ITC as per Indian GST notifications—configurable per ward/service)* |
| **2. Split Payment Receipt Collected (`RC...`)** | `Cash in Hand` (`cash_paisa`) + `HDFC/Bank UPI Ledger` (`upi_paisa`) + `Card Acquiring Ledger` (`card_paisa`) | `Patient Accounts Receivable` (`total_paisa`) |
| **3. IPD Advance Deposit Collected (`AD...`)** | `Cash in Hand` / `Bank Ledger` | `Patient Advance Deposits` *(Current Liability)* |
| **4. IPD Final Bill Advance Adjustment** | `Patient Advance Deposits` (`adjusted_paisa`) | `Patient Accounts Receivable` (`adjusted_paisa`) |
| **5. Pharmacy Counter POS Cash/UPI Sale (`PH...`)** | `Cash in Hand` / `Bank UPI` (`net_total_paisa`) | `Pharmacy Retail Sales` (`taxable_paisa`) + `Output CGST Payable` (`cgst_paisa`) + `Output SGST Payable` (`sgst_paisa`) *(plus parallel COGS entry: DR `Cost of Medicines Sold`, CR `Pharmacy Inventory Asset` at batch PTR)* |
| **6. Pharmacy Credit Supplier Purchase (`PU...`)** | `Pharmacy Inventory Asset` (`taxable_paisa`) + `Input CGST ITC` (`cgst_paisa`) + `Input SGST ITC` (`sgst_paisa`) | `Supplier Sub-Ledger` (`invoice_total_paisa`) |
| **7. Pharmacy Expiry Write-Off** | `Expired Stock Loss Expense` (`qty * ptr_paisa`) | `Pharmacy Inventory Asset` (`qty * ptr_paisa`) |
| **8. Approved Patient Refund** | `Patient Advance Deposits` or `Sales Return / Fee Refund` | `Cash in Hand` / `Bank Ledger` |

---

## 4. Baseline Tenant Master Seeder (`seedTenantMasters(tenantId)`)

When a new hospital completes the 3-step registration wizard (or initializes the reference `sane` demo workspace), the seeder populates:

1. **6 Clinical Departments:** `MED` (*General Medicine*), `PED` (*Pediatrics*), `SUR` (*General Surgery*), `ORT` (*Orthopedics*), `OBG` (*Obstetrics & Gynecology*), `ENT` (*ENT*).
2. **4 Ward Tiers & 25 Beds:**
   - `General Ward` (`₹1,200/day`, 10 beds: `101-A` to `101-J`)
   - `Semi-Private Ward` (`₹2,500/day`, 6 beds: `201-A` to `201-F`)
   - `Private Room` (`₹4,000/day`, 5 beds: `301` to `305`)
   - `ICU` (`₹8,000/day`, 4 beds: `401-A` to `401-D`)
3. **6 Default Charge Heads:** *Consultation*, *Bed charges*, *Nursing charges*, *Investigation*, *Medicines*, *Minor procedure*.
4. **4 Active Payment Methods:** *Cash*, *Card*, *UPI*, *Cheque*.
5. **9 Roles & 25 Default Permission Mappings:** Exact matrix from `02-PRD.md` Section 2.
6. **Standard Hospital Chart of Accounts:** 5 root groups (`Assets`, `Liabilities`, `Equity`, `Income`, `Expenses`), 14 sub-groups, and 22 system ledgers (`Cash in Hand`, `Primary Bank / UPI`, `Patient Receivable`, `Patient Advance Deposits`, `Pharmacy Inventory`, `Output CGST`, `Output SGST`, `Output IGST`, `Input CGST ITC`, `Input SGST ITC`, `Input IGST ITC`, 6 Charge Head Income Ledgers, `Pharmacy Sales`, `Discount Allowed`, `Expired Stock Loss`, `General Hospital Expenses`).
7. **Demo Dataset Option (`seedDemoHospital()`):** Optionally populates the 7 reference doctors (*Dr. Anil Mehta `MMC-20410` ₹600, Dr. Priya Kulkarni `MMC-20447` ₹500, Dr. Rahul Deshmukh `MMC-20484` ₹700, Dr. Sneha Patil `MMC-20521` ₹700, Dr. Kavita Joshi `MMC-20558` ₹600, Dr. Sameer Shah `MMC-20595` ₹500, Narendra ENT ₹600*), 7 staff users, sample lab panels (*CBC, LFT, RFT, Lipid Profile, Dengue NS1, Chest X-Ray PA*), 46 pharmacy stock batches, and sample patients/visits—cleanly wipeable anytime via `Setup -> Backup & Restore -> Clear demo data`.
