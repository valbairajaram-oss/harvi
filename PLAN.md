# HARVI Investment and Insurance — Visitor Management System (VMS)
**Project Plan & Architecture Specification (LIC & Mutual Fund)**

---

## 1. Project Overview

### 1.0 Brand & App Identity
- **App / Brand Name:** **HARVI — Investment and Insurance**
- **Logo & Theme:** Official HARVI shield-tree-growth logo (Navy Blue & Gold palette) used for App/PWA/APK icon (`public/logo.png` / `public/logo.jpg`) and UI branding.
- **Distribution:** Direct-Link installable PWA (and optional Capacitor Android `.apk` build) — no Play Store listing required.

### 1.1 Background & Problem Statement
Based on the requirements discussion ([WhatsApp Audio 2026-12-08 at 9.27.42 AM.mp4](./WhatsApp%20Audio%202026-12-08%20at%209.27.42%20AM.mp4)), the advisor currently manages multiple financial verticals manually using **village-wise (`ગામ વાઈઝ`) physical files** and a generic CRM that does not match day-to-day field workflows. Key pain points include:
- Forgetting past conversations and commitments made to customers months or years earlier.
- Tracking monthly **LIC premium calls**, **Mutual Fund SIP / SIP Top-Up** schedules, and **follow-up commitments** (e.g., *"Follow up after 10 days / next month"*).
- Manually typing policy details and payment instructions repeatedly on WhatsApp.
- Privacy concerns with public apps/Play Store listings where client data could be exposed.

### 1.2 Vision & Scope
Build a **private, mobile-first Visitor Management System (VMS)** tailored for **LIC & Mutual Fund** operations (with modular support for **Vehicle Insurance** as a third vertical):
- **"Doctor's Case Paper" (`ડોક્ટરના કેસ પેપર`) History:** Instant lookup by customer name or mobile number to view every past meeting, date, time, discussion summary, and commitment on a single timeline.
- **Automated Daily Action List:** Highlight today's pending calls, due premiums/SIPs, scheduled follow-ups, and **Birthdays & Marriage Anniversaries**.
- **Customer Document Vault (`ડોક્યુમેન્ટ્સ સ્ટોર`):** Store **PAN details and multiple documents** (images/PDFs like PAN, Aadhaar, KYC, Policy copies) linked directly to each customer's name and unique mobile number.
- **One-Click WhatsApp Reminders:** Send pre-filled policy/SIP details, **Birthday/Anniversary wishes**, and step-by-step payment instructions directly from the customer card.
- **Bulk Excel/CSV Import:** Import 50–500+ existing village-wise records without manual re-entry.
- **Bilingual Support:** Full **Gujarati (`ગુજરાતી`) and English** support for UI, notes, and message templates.
- **Direct-Link Private Distribution & Multi-User Access:** Installable directly via a private link (PWA) without publishing on the Google Play Store. Supports **User Login** and a **Main Admin** role with full access to manage all users and all system data.

---

## 2. Recommended Tech Stack (`E:\react\vms`)

| Layer | Recommended Choice | Why It Fits |
| :--- | :--- | :--- |
| **Frontend** | **React + TypeScript + Vite** | Fast, maintainable, matches `E:\react\vms` with Navy Blue & Gold HARVI branding. |
| **Styling & UI** | **Tailwind CSS + Lucide Icons** | Mobile-first responsive design with clean typography (`Noto Sans Gujarati` + `Inter`). |
| **Mobile / APK Install** | **PWA (`vite-plugin-pwa`) + Optional Capacitor APK** | Installs directly on Android/iOS via **Direct Link** (PWA) and can be packaged into a private `.apk` using the HARVI logo — no Play Store needed. |
| **Backend API** | **Node.js + Express (TypeScript) + JWT + bcrypt** | Required secure bridge between React frontend and TiDB Cloud (browsers cannot connect directly to MySQL TCP port 4000). Handles **Main Admin vs User RBAC**. |
| **Database** | **TiDB Cloud (MySQL-compatible, TLS Port `4000`)** | Serverless/cloud MySQL database on `tidbcloud.com`. Credentials stored strictly in `.env` (never committed to code or docs). |
| **Document Storage** | **Private Authenticated File Storage (`server/uploads/` or Object Storage)** | Stores unlimited customer images/PDFs (`customer_documents`) accessible only through authenticated API routes. |
| **Excel Import / Export** | **SheetJS (`xlsx`)** | Parse `.xlsx` / `.csv` files directly in browser for bulk import and full backup export. |
| **Localization (i18n)** | **`react-i18next`** (or lightweight JSON dictionary) | Instant switching between **Gujarati** and **English**. |
| **WhatsApp Integration** | **WhatsApp Deep Link (`https://wa.me/91...`)** | One-click launch with URL-encoded Gujarati/English message; zero per-message API cost. |

> **Security & Data Strategy:** All TiDB Cloud connection details (`TIDB_HOST`, `TIDB_PORT`, `TIDB_USER`, `TIDB_PASSWORD`, `TIDB_DATABASE`) live strictly in `.env` (gitignored). Automated `.xlsx`/`.json` backup export ensures full data ownership.

---

## 3. Core Data Model (TiDB Cloud / MySQL Schema)

> **MySQL / TiDB Compatibility:** Uses `CHAR(36)` UUID primary keys, `VARCHAR` indexed columns, `DATETIME` for timestamps, `DATE` for calendar dates, `JSON` for flexible tags/permissions, and `UNIQUE` constraint on `customers.mobile`.

### 3.0 `users` (Multi-User Accounts & Main Admin Control)
| Field | Type | Notes |
| :--- | :--- | :--- |
| `id` | UUID (PK) | Unique user ID |
| `name` | Text | User display name |
| `login_id` | Text (**UNIQUE**) | Email or 10-digit Mobile number for login |
| `role` | Enum | `admin` (**Main Admin — full access to all users & data**) \| `user` (**Standard User**) |
| `permissions` | JSON | Granular user permissions (e.g., `can_view_all_customers`, `can_export`, `can_delete`) |
| `is_active` | Boolean | `true` \| `false` (Main Admin can enable/disable any user) |
| `created_at` | Timestamp | Account creation time |

### 3.1 `customers`
| Field | Type | Notes |
| :--- | :--- | :--- |
| `id` | UUID (PK) | Unique customer ID |
| `owner_user_id` | UUID (FK -> `users.id`) | User who created/manages this customer (Main Admin sees all) |
| `name` | Text (Indexed) | Full name (supports Gujarati & English; searchable) |
| `mobile` | Text (**UNIQUE**, Indexed) | Normalized 10-digit primary mobile number — **strictly unique** at model & DB level to prevent duplicate customer records |
| `alternate_mobile` | Text (Nullable) | Optional secondary contact |
| `village` | Text (Indexed) | Village / Area name (`ગામ વાઈઝ` filtering) |
| `birth_date` | Date (Nullable, Indexed) | Customer **Birth Date (`જન્મ તારીખ`)** for birthday wishes & reminders |
| `anniversary_date` | Date (Nullable, Indexed) | **Marriage Anniversary Date (`મેરેજ એનિવર્સરી`)** for anniversary wishes |
| `pan_number` | Text (Nullable, Indexed) | Customer **PAN Number** (uppercase, searchable) |
| `business_tags` | Array / JSON | e.g., `["LIC", "Mutual Fund", "Vehicle Insurance"]` |
| `notes` | Text | General profile remarks |
| `created_at` | Timestamp | Record creation time |
| `updated_at` | Timestamp | Last modified time |

> **Unique Mobile & Unified History Rule:** Because `mobile` is unique in the `customers` model, if an advisor searches or tries to add a customer with an existing mobile number, the system automatically resolves to that existing customer profile and appends new visit/note entries directly into their single unified history.

### 3.2 `visits` ("Case Paper" Unified Notes & History Logs)
| Field | Type | Notes |
| :--- | :--- | :--- |
| `id` | UUID (PK) | Unique visit/call/note log ID |
| `customer_id` | UUID (FK -> `customers.id`) | Linked customer (all history entries append here) |
| `business_type` | Enum | `LIC` \| `Mutual Fund` \| `Vehicle Insurance` \| `General` |
| `interaction_type` | Enum | `In-Person Visit` \| `Phone Call` \| `WhatsApp` \| `Note` |
| `visited_at` | Timestamp (Indexed DESC) | Exact date & time of meeting/call — **sorted `DESC` so latest history appears first** |
| `discussion_notes` | Text | Meeting/call notes appended to history (Gujarati / English; never overwrites prior entries) |
| `reminder_at` | Timestamp (Nullable, Indexed) | Scheduled **Call / Reminder Date & Time** (`તારીખ અને સમય` — when to call or remember) |
| `reminder_type` | Enum | `Call` \| `Follow-Up` \| `Remember` |
| `followup_note` | Text (Nullable) | What to call about or remember on reminder |
| `followup_status` | Enum | `pending` \| `completed` \| `rescheduled` |
| `alarm_status` | Enum | `pending` \| `confirmed` \| `snoozed` — stays `pending` until user clicks **OK / Confirm** to stop the tone |
| `alarm_confirmed_at` | Timestamp (Nullable) | Exact timestamp when user clicked **OK / Confirm** on the alarm popup |

### 3.3 `portfolios` (LIC Policies, Mutual Fund SIPs & Vehicle Insurance)
| Field | Type | Notes |
| :--- | :--- | :--- |
| `id` | UUID (PK) | Unique policy/SIP ID |
| `customer_id` | UUID (FK -> `customers.id`) | Linked head customer (by unique Mobile Number) |
| `holder_name` | Text (Nullable) | **Policy Holder / Family Member Name** (e.g., spouse/child under same family mobile) |
| `business_type` | Enum | `LIC` \| `Mutual Fund` \| `Vehicle Insurance` |
| `reference_number` | Text | LIC Policy No. / MF Folio No. / Vehicle Reg. No. |
| `plan_or_fund_name` | Text | LIC Plan Name / MF Scheme / Vehicle Insurer & Model |
| `amount` | Numeric | Premium / SIP installment amount |
| `sum_assured` | Numeric (Nullable) | LIC Sum Assured (`વીમા રકમ`) or Vehicle IDV |
| `nominee_name` | Text (Nullable) | Nominee Name & Relation (`વારસદાર`) |
| `frequency` | Enum | `monthly` \| `quarterly` \| `half_yearly` \| `yearly` \| `one_time` |
| `start_date` | Date (Nullable) | Policy DOC / commencement date (e.g., `2017-07-10`) |
| `paid_upto_date` | Date (Nullable) | **Paid Up To Date** (e.g., `2025-12-31` — shows payments completed through 2025) |
| `due_date` | Date | Next **pending** due (FUP) / SIP / renewal date (e.g., `2026` or `2028`) |
| `expiry_date` | Date (Nullable) | Policy maturity / vehicle expiry date |
| `is_sip_topup_eligible` | Boolean | Flag for Mutual Fund SIP Top-Up tracking |
| `meta_details` | JSON (Nullable) | Module-specific fields: LIC (`term`, `ppt`, `grace_days`), Vehicle (`insurer`, `cover_type`, `vehicle_type`, `ncb`), MF (`investment_type`, `kyc_status`, `nominee_updated`) |
| `status` | Enum | `paid` \| `due_soon` \| `in_grace` \| `overdue` \| `lapsed` \| `matured` \| `closed` |
| `last_paid_date` | Date (Nullable) | Last confirmed payment date |

### 3.4 `payment_logs`
| Field | Type | Notes |
| :--- | :--- | :--- |
| `id` | UUID (PK) | Payment record ID |
| `portfolio_id` | UUID (FK -> `portfolios.id`) | Linked policy/SIP |
| `paid_date` | Date | Date payment was completed |
| `amount` | Numeric | Amount paid |
| `remarks` | Text | Optional note (mode, receipt ref) |

### 3.5 `message_templates`
| Field | Type | Notes |
| :--- | :--- | :--- |
| `id` | UUID (PK) | Template ID |
| `business_type` | Enum | `LIC` \| `Mutual Fund` \| `Vehicle Insurance` \| `Birthday` \| `Anniversary` |
| `language` | Enum | `gu` \| `en` |
| `title` | Text | Template label (e.g., "LIC Premium Due + Steps", "Birthday Wish") |
| `body_template` | Text | Supports `{name}`, `{policy_no}`, `{amount}`, `{due_date}`, `{expiry_date}` |
| `payment_steps` | Text (Nullable) | Configurable 4–10 step payment instructions |

### 3.6 `customer_documents` (Multi-Document Store linked to Customer Name & Mobile)
| Field | Type | Notes |
| :--- | :--- | :--- |
| `id` | UUID (PK) | Unique document ID |
| `customer_id` | UUID (FK -> `customers.id`) | Linked to customer profile (Name + Unique Mobile) — **supports unlimited multiple documents per customer** |
| `document_type` | Enum | `PAN Card` \| `Aadhaar Card` \| `Photo` \| `Policy Copy` \| `KYC / Cheque` \| `RC / Vehicle` \| `Other` |
| `document_title` | Text | Custom label (e.g., "PAN Card", "Aadhaar Front/Back", "LIC Policy Bond") |
| `document_number` | Text (Nullable) | Document ID/number (e.g., PAN / Aadhaar / Policy ref) |
| `file_name` | Text | Original uploaded file name |
| `file_type` | Text | MIME type (JPG/PNG image, PDF, etc.) |
| `file_size` | Numeric | File size in bytes |
| `storage_path` | Text | Private authenticated storage path (or local IndexedDB blob key) |
| `notes` | Text (Nullable) | Optional remarks about the document |
| `uploaded_at` | Timestamp (Indexed DESC) | Upload timestamp (newest documents displayed first) |

### 3.7 `app_settings` (Configurable Reminder & System Settings)
| Field | Type | Notes |
| :--- | :--- | :--- |
| `id` | UUID (PK) | Settings record ID |
| `call_reminder_advance_days` | Integer (Default: `1`) | **Configurable lead days** (`0`, `1`, `2`, `3`, `7`, etc.) for **Call / Follow-Up / Remember** alerts on Dashboard |
| `birthday_advance_days` | Integer (Default: `1`) | Lead days to show upcoming Birthdays & Anniversaries |
| `due_alert_days_lic` | Integer (Default: `30`) | Lead days for LIC / Vehicle due alerts |
| `due_alert_days_sip` | Integer (Default: `5`) | Lead days for Mutual Fund SIP alerts |
| `default_language` | Enum | `gu` \| `en` |
| `alarm_tone` | Text | Selected reminder alarm sound |
| `updated_by` | UUID (FK -> `users.id`) | Last updated by user/admin |

---

## 4. Screen-by-Screen UI/UX Flow

### Screen 1: Multi-User Login & Role Session
- Clean mobile login (Email/Mobile + Password or PIN) for both **Main Admin** and **Standard Users**.
- Inactive/blocked users are denied access; **Main Admin** logs in with full privileges across all users and records.
- Language selector (`ગુજરાતી` / `English`) accessible right on login and in header.

### Screen 2: Daily Action Dashboard (Home)
Designed so the advisor immediately knows **who to call/visit today (and ahead based on Settings)**:
- **Summary Cards:**
  - Today's & Overdue Call/Follow-Up Reminders (`આજના કોલ / ફોલોઅપ`)
  - **Upcoming Advance Reminders (`આગામી કોલ / રિમાઇન્ડર — N દિવસ પહેલા`)** — automatically surfaces scheduled Call / Follow-Up / Remember entries **`N` days before** (`call_reminder_advance_days` from Settings, **default: `1` day**, changeable anytime in Settings).
  - **Birthdays & Marriage Anniversaries (`આજના / આવતીકાલના જન્મ દિવસ અને મેરેજ એનિવર્સરી`)** — highlights today's and upcoming customer birthdays/anniversaries with a **1-Click WhatsApp Wish** button.
  - Pending Monthly Payments / SIP Top-Ups (`બાકી પ્રીમિયમ / SIP`)
  - Upcoming Renewals (Next 30 Days — 1-month advance alert)
- **Quick Business Filter:** `All` | `LIC` | `Mutual Fund` | `Vehicle Insurance`
- **Global Instant Search Bar:** Type any Name, Mobile Number, PAN Number, or Village (`ગામ`).
- **Action Rows:** Each row shows Customer Name, Village, Scheduled Call Date & Time / Due Reason, Amount, and 3 quick buttons:
  1. **Call** (`tel:...`)
  2. **WhatsApp** (1-click pre-filled reminder)
  3. **Open Note / Mark Done** (jumps directly to the customer's note or marks completed)

### Screen 3: Customer Directory & History Search (Village-Wise View)
- **Instant History Search:** Search customers, their case paper history, and documents directly by **Name**, **Mobile Number**, or **PAN Number** (plus Village filter).
- Filter by **Village (`ગામ વાઈઝ`)**, **Business Type**, or **Pending Dues**.
- **"+ Add Customer"**: Enforces **unique mobile number** — if the mobile number already exists, prompts and opens the existing customer's profile instead of creating a duplicate. Includes optional **Birth Date**, **Marriage Anniversary Date**, and **PAN Number** fields.

### Screen 4: Customer "Case Paper" Screen (Core Feature)
Works like a doctor's case paper (`ડોક્ટરનું કેસ પેપર`):
- **Top Sticky Card:** Name, Village, Mobile (Unique ID), PAN Number (if added), Birth Date & Anniversary badges, 1-tap Call, 1-tap WhatsApp, Business Badges.
- **Tab A — Unified Notes & Visit History (ટાઈમલાઈન — Latest First):**
  - **Latest-First Ordering (`visited_at DESC`):** The newest meeting/note entry always appears at the **top** of the history list, with older entries chronologically below it.
  - **Append-Only Notes & History:** Every interaction, call, or quick note is **appended** to the same customer's unified history log (previous notes are always preserved).
  - **"+ Add New Visit / Note"** button:
    - Select Business (`LIC` / `Mutual Fund` / `Vehicle` / `General`)
    - Enter notes (supports voice-to-text typing on mobile keyboard in Gujarati/English)
    - Toggle **"Set Call / Reminder Date & Time"** (`તારીખ અને સમય` — quick chips: `+7 Days`, `+10 Days`, `+1 Month`, or custom **Date + Time** picker) + Reminder Type (`Call` / `Remember`) + Reminder Note.
  - **Direct Note Deep-Linking:** Navigating from a reminder popup or dashboard opens this tab and automatically scrolls to & highlights the exact target note (`?visitId=...`).
- **Tab B — Policies & SIPs:**
  - List of all LIC Policies / Mutual Fund SIPs for this customer with **Status Badge** (`Paid` / `Due Soon` / `Overdue` / `Closed`), **Paid Up To Date**, and **Pending Installment Breakdown** (e.g., *"Paid up to 2025 • Pending: 2026, 2027 (2 installments = ₹34,400)"*).
  - **Edit Policy / SIP (`✏️ Edit`)** button -> edit Business Type, Policy/Folio No., Plan Name, Amount, Frequency, Start Date, **Paid Up To Date**, Next Due Date, Expiry Date, and Status anytime.
  - **"Mark Paid"** button -> logs payment (`payment_logs`), updates status (`paid` / `active`), updates `paid_upto_date` & `last_paid_date`, and auto-advances `due_date` (or bulk-pay multiple pending periods up to a selected date).
  - **Installment & Payment History Drawer:** View year/period-wise Paid vs Pending schedule and past `payment_logs`.
  - **"Send WhatsApp Reminder"** button -> opens WhatsApp with pre-filled details (including pending period/total pending amount) + payment steps.
- **Tab C — Customer Documents (`ડોક્યુમેન્ટ્સ સ્ટોર`):**
  - Displays all stored documents linked to this customer (with Name & Mobile shown for clarity).
  - **Upload Multiple Documents:** Select or capture **multiple files at once** (Camera photo, Gallery image, or PDF).
  - Tag each document with **Type** (`PAN Card`, `Aadhaar Card`, `Photo`, `Policy Copy`, `KYC / Cheque`, `Other`), **Title**, and optional **Document Number** (e.g., auto-syncs `PAN Number` to customer profile).
  - **Actions per Document:** Full-screen Image/PDF **Preview**, **Download**, **Share on WhatsApp**, or **Delete**.

### Screen 5: Bulk Excel Import & Backup
- **Import Wizard:**
  1. Upload `.xlsx` or `.csv` file (including existing village-wise sheets).
  2. Map spreadsheet columns to VMS fields (`Name`, `Mobile`, `Village`, `Birth Date`, `Anniversary Date`, `PAN Number`, `Business`, `Policy No`, `Amount`, `Due Date`).
  3. Preview & deduplicate by Mobile Number / Policy Number.
  4. One-click **Import All** (handles 50–500+ records smoothly).
- **Backup Export:** Download all customers, visits, and policies as `.xlsx` or `.json` anytime.

### Screen 6: Settings & WhatsApp Templates
- Switch UI Language (`ગુજરાતી` / `English`).
- **Configurable Reminder Advance Days (`રિમાઇન્ડર એડવાન્સ દિવસ સેટિંગ`):**
  - Change how many days in advance **Call / Follow-Up / Remember** alerts appear on Dashboard (Default: **1 day before**, editable to `0`, `1`, `2`, `3`, `7`, or custom days).
  - Configure advance alert days for LIC/Vehicle (`30` days), SIP (`5` days), and Birthdays/Anniversaries (`1` day).
- Customize **WhatsApp Message Templates** and **Payment Procedure Steps (4–10 steps)** per business type.
- Test/select **Reminder Alarm Tone** (`રિમાઇન્ડર ટોન`).

### Screen 7: User Management (Main Admin Only)
Accessible strictly to the **Main Admin (`admin` role)** with full system control:
- View **all users** (Name, Login ID, Role, Active/Blocked status, assigned customer count).
- **Add / Edit Users:** Create new user logins, reset credentials, and toggle account status (`Active` / `Disable`).
- **Role & Permission Control:** Set whether a standard user sees only their own customers or shared customers, and control delete/export permissions.
- **Main Admin Full Access View:** Filter Dashboard, Customer History, Documents, and Reports by **"All Users"** or any specific user.

### Global Overlay: Ringing Reminder Alarm Popup (`રિમાઇન્ડર એલાર્મ પોપઅપ`)
Triggered automatically whenever a scheduled Call / Remember reminder reaches its exact **Date & Time** (`NOW >= reminder_at` and `alarm_status = 'pending'`):
- **Ringing Alarm Tone:** Plays a continuous/looping alert tone inside the app until acknowledged.
- **Clear Context Displayed:** Shows **whose note/reminder it is** (Customer Name, Mobile Number, Village), **Scheduled Date & Time**, and the **Note / Call Reason** preview.
- **Popup Action Buttons:**
  1. **"OK / Confirm" (`ઓકે / કન્ફર્મ`)**: Immediately **stops the alarm tone**, updates `alarm_status = 'confirmed'`, and closes the popup.
  2. **"Go to Note" (`નોટ પર જાઓ` — Direct Jump Button)**: Stops the alarm tone (marks confirmed) and **navigates directly to that exact customer's "Case Paper" note** (scrolling & highlighting that specific history entry so the advisor can read full context or call immediately).
  3. *(Optional)* **"Call Now" (`tel:...`)** shortcut right from the popup.

---

## 5. WhatsApp Deep-Link & Reminder Engine

### 5.1 One-Click WhatsApp Format Example (Gujarati)
```text
નમસ્તે {name} ભાઈ/બેન,
તમારી {business_type} ની વિગત નીચે મુજબ છે:

• પોલિસી / ફોલિયો નંબર: {policy_no}
• રકમ (Amount): ₹{amount}
• છેલ્લી તારીખ (Due / Expiry Date): {due_date}

પેમેન્ટ ભરવા માટેના સ્ટેપ્સ:
{payment_steps}

કોઈ પણ મદદ માટે મને કોલ કરજો.
- રાજેશભાઈ
```

### 5.2 Reminder & Alarm Scheduling Logic
- **Configurable Advance Dashboard Alert:** Automatically displays scheduled Call / Follow-Up / Remember entries **`N` days before** `reminder_at` (`DATE(reminder_at) <= TODAY + call_reminder_advance_days`), where `call_reminder_advance_days` defaults to **`1` day** and can be changed anytime in **Settings**.
- **Birthday & Marriage Anniversary Alerts:** Daily check matching month & day for `birth_date` and `anniversary_date` (showing **Today** + **1-Day Advance / Tomorrow**) with 1-Click WhatsApp Birthday/Anniversary greeting templates (`જન્મ દિવસ` / `મેરેજ એનિવર્સરી` શુભેચ્છા).
- **Exact Date-Time Alarm Tone & Popup:** A background scheduler inside the app checks `reminder_at <= NOW` where `alarm_status = 'pending'`. When due, it plays the **alarm tone** in a loop and opens the **Reminder Popup** showing the customer's name, note preview, **"OK / Confirm"** button (to stop the alarm), and **"Go to Note"** direct button. *(Note: On mobile PWAs, in-app ringing works reliably while the app/tab is active after initial audio unlock; Service Worker / browser push notifications act as a fallback when the app is minimized.)*
- **Advance Due Alert:** Automatically surfaces policies/SIPs where `due_date` is within the configured lead window (default: 30 days for LIC/Vehicle, 5 days for monthly SIPs).
- **Optional Daily Summary (Future / Phase 2):** Edge function or scheduled cron job sending a daily morning email digest of pending follow-ups and due premiums.

---

## 6. Phased Implementation Roadmap

### Phase 1: Foundation, TiDB Cloud Database, Auth & Brand Setup
- Initialize React + TypeScript + Vite + Tailwind CSS (`E:\react\vms`) with **HARVI Investment and Insurance** logo, Navy/Gold theme, `vite-plugin-pwa` (and APK icon assets), and Gujarati/English i18n (`Noto Sans Gujarati` font).
- Initialize `server/` (Node.js + Express + TypeScript + `mysql2` with TLS) connected to **TiDB Cloud** using `.env` credentials, create a dedicated database (`vmsharvi` instead of `sys`), and run the SQL schema migration (`users`, `customers`, `visits`, `portfolios`, `payment_logs`, `message_templates`, `customer_documents`, `app_settings`).
- Implement **Multi-User JWT Auth & Main Admin RBAC** + seed default `app_settings` (`call_reminder_advance_days = 1`).

### Phase 2: Customer Directory, "Case Paper" Timeline, Documents & Alarm Reminders (MVP Core)
- Build Customer CRUD with **unique mobile number validation** (auto-resolve/redirect if mobile exists), Village (`ગામ વાઈઝ`) grouping, **Birth Date, Marriage Anniversary Date, PAN Number**, and instant search by **Name**, **Mobile Number**, or **PAN**.
- Build unified Notes & Visit/Call History screen (**sorted latest-first**, append-only) with Date/Time logging, Gujarati/English notes, and **Call / Reminder Date + Time** picker.
- Build **Customer Document Store (`Tab C`)** supporting **multiple image/PDF uploads** per customer (PAN Card, Aadhaar, Policy copies, KYC, etc.) with preview & download.
- Build **Configurable Advance (`N` days, default 1 day)**, Today's Call/Follow-Up, and **Birthday / Marriage Anniversary** alerts on the Home Dashboard.
- Build **Global Alarm Reminder Engine & Popup**: looping reminder tone at scheduled date/time, **"OK / Confirm"** button to stop the alarm, customer + note details in popup, and **"Go to Note"** button jumping straight to the target history note.
- Build **Settings** (editable advance reminder days + language + alarm tone) and **Main Admin User Management** screen.

### Phase 3: LIC & Mutual Fund Portfolio + Due Alerts
- Build Policy & SIP management under each customer (LIC Policy No., MF SIP Amount & Top-Up flag, Frequency, Due/Expiry Dates).
- Implement "Mark Paid" workflow (records `payment_logs` and auto-calculates next due date).
- Connect Pending Dues & 30-Day Advance Alerts to the Home Dashboard.

### Phase 4: One-Click WhatsApp & Excel Bulk Import
- Build WhatsApp template editor (with 4–10 step payment instructions) and 1-click `wa.me` launcher.
- Build `.xlsx`/`.csv` Bulk Import Wizard with column mapping and validation + full Excel/JSON Backup Export.

### Phase 5: Testing, Direct-Link Deployment & Future Enhancements
- End-to-end mobile testing (Android Chrome PWA install via direct link, Gujarati text rendering, 500+ row search performance, WhatsApp deep-link behavior).
- Deploy privately over HTTPS with direct shareable link (no Play Store listing).
- **Future Phase 2 Extensions (Modular):**
  - Dedicated **Vehicle Insurance** renewal workflows.
  - Optional **Customer Portal** (read-only login where clients see their own policies & payment alarms).
  - Optional **Daily Automated Email Digest**.
  - Separate **1-Page Business Website** and/or **Agriculture (`ખેતીવાડી`) Expense App**.

---

## 7. Verification & Acceptance Checklist
- [ ] Advisor can search any customer, their history, and documents by **Name**, **Mobile Number**, or **PAN Number** in under 1 second.
- [ ] **Mobile Number is strictly unique** in the `customers` model — entering an existing mobile number opens that customer's profile instead of creating a duplicate.
- [ ] Customer profiles support **Birth Date (`જન્મ દિવસ`)** and **Marriage Anniversary (`મેરેજ એનિવર્સરી`)**, and upcoming/today's celebrations appear on the Dashboard with 1-click WhatsApp wishes.
- [ ] Advisor can store **PAN details and upload multiple documents** (images/PDFs) per customer linked to their Name & Mobile Number, with preview and download support.
- [ ] All notes and interactions append into the customer's single **"Case Paper"** history, with the **latest history entry displayed first (newest on top)**.
- [ ] Setting a **Call / Reminder Date & Time** in history shows the reminder on the **Daily Dashboard `N` days before** (default: **1 day before**, editable in **Settings**) and on the scheduled day.
- [ ] **Main Admin** can log in with full access to create, manage, enable/disable **all users** and view/manage all data across users, while regular users log in with their assigned access.
- [ ] At the exact scheduled **Date & Time**, the app plays a **reminder alarm tone** and opens a popup showing **whose note it is**, a **"OK / Confirm"** button that stops the alarm, and a **"Go to Note"** button that jumps directly to that exact note.
- [ ] Monthly LIC premiums and Mutual Fund SIP / Top-Up dues appear automatically before due date and clear when marked paid.
- [ ] Clicking **WhatsApp** opens chat with pre-filled Policy/SIP number, amount, expiry/due date, and step-by-step payment instructions.
- [ ] Existing Excel sheet with 50–500+ village-wise customer records imports cleanly without manual re-entry.
- [ ] App installs via **direct link** on mobile, works in **Gujarati & English**, and restricts data by authenticated user/admin role.

---

## 8. Token-Efficient Modular Structure (IDE Build Guide)
To keep AI/IDE coding fast and minimize token usage during implementation, organize `E:\react\vms` into small, focused files (under ~150–200 lines each) and build one phase at a time:

```text
E:\react\vms\
  public/       -> logo.jpg (HARVI logo), PWA/APK icons
  server/       -> index.ts, db.ts (TiDB TLS pool), schema.sql, middleware/auth.ts, routes/
  src/
    types/      -> domain.ts (Customer, Visit, Portfolio, Document, User, Settings)
    i18n/       -> gu.json, en.json (all UI labels in one place)
    api/        -> client.ts, customers.ts, visits.ts, portfolios.ts, documents.ts, users.ts, settings.ts
    hooks/      -> useAuth.ts, useAlarmScheduler.ts, useCustomerSearch.ts
    utils/      -> whatsapp.ts, excelImport.ts, dateHelpers.ts
    components/ -> AlarmPopup.tsx, VisitForm.tsx, DocumentVault.tsx, WhatsAppButton.tsx
    pages/      -> Login.tsx, Dashboard.tsx, Customers.tsx, CasePaper.tsx, Import.tsx, Settings.tsx, AdminUsers.tsx
```

- **Low-Token Workflow:** Implement & test 1 module/phase at a time; store TiDB credentials strictly in `.env` (gitignored), and fill in static business inputs (Excel headers, Gujarati WhatsApp templates, Main Admin/User accounts) once via a single confirmation block.

---

## 9. Backend-Only Complete API Specification (`server/`)
All business logic, TiDB (`vmsharvi`) persistence, RBAC permissions, alarm scheduling queries, multi-document file storage, WhatsApp link formatting, and Excel bulk import/export are exposed via authenticated REST APIs under `/api/*` so any client (React PWA or mobile APK) can consume them directly:

| Module | Endpoint Prefix | Capabilities |
| :--- | :--- | :--- |
| **Health** | `GET /api/health` | TiDB Cloud connection status |
| **Auth** | `/api/auth` | Multi-user JWT Login (`POST /login`), Session (`GET /me`), Password change (`POST /change-password`) |
| **Users (Admin)** | `/api/users` | Main Admin full control: list all users + customer counts, create user, toggle active/disable, edit roles/permissions |
| **Settings** | `/api/settings` | Read & update `call_reminder_advance_days` (default `1`), birthday/LIC/SIP alert days, language, alarm tone |
| **Customers** | `/api/customers` | Search by **Name, Mobile, PAN, Village**; village list; **unique mobile enforcement** (`409` returns existing customer); Case Paper full detail (`visits` DESC + `portfolios` + `documents` DESC); Birth Date & Anniversary |
| **Visits & Alarms** | `/api/visits` | Append-only Case Paper notes (latest-first); Call/Follow-Up/Remember `Date + Time`; Dashboard alerts (`N` days advance + today + birthdays/anniversaries + due ringing alarms); Alarm Confirm (`OK / Confirm`) & Snooze |
| **Portfolios** | `/api/portfolios` | LIC, Mutual Fund (SIP & Top-Up), Vehicle Insurance CRUD; due/upcoming alerts; `POST /:id/mark-paid` (logs payment & auto-advances next due date) |
| **Documents** | `/api/documents` | Multi-file upload (`multipart/form-data`, images/PDFs) linked to customer Name & Mobile; PAN number auto-sync; authenticated preview/download stream; delete |
| **Templates & WhatsApp** | `/api/templates` | Gujarati/English templates CRUD (LIC, Mutual Fund, Vehicle, Birthday, Anniversary) + WhatsApp `wa.me` deep-link generator |
| **Excel Import / Backup** | `/api/import`, `/api/export` | Direct `.xlsx`/`.csv` upload or JSON bulk import (deduplicates by Mobile & Policy No.); full `.xlsx` or `.json` backup export |

---

## 10. Policy Pending Premium, Status Lifecycle, Edit & 10-Record Seed Plan

### 10.1 Why This Upgrade Is Needed (Real-World Policy Case)
When an older policy (e.g., started in `2017` or `2018`, Yearly / Half-Yearly / Quarterly) is entered, payments up to **2025** may already be completed while **2026 / 2027 / 2028** premiums are pending. Clicking "Mark Paid" one by one from 2017 is slow, and without an **Edit** button or **Paid Up To** field, it is unclear *which exact premium is pending*.

### 10.2 Pending Installment & Status Logic (Across All Modules)
1. **Schedule Dates:** Each policy tracks `start_date`, `paid_upto_date` (e.g., `2025`), `due_date` (next unpaid installment), and `expiry_date`.
2. **Exact Pending Installment List (`pendingInstallments`):**
   - Starting from `due_date`, step by `frequency` (`monthly` / `quarterly` / `half_yearly` / `yearly`) up to `TODAY` (and optionally preview upcoming installments up to `expiry_date` or `2028`).
   - Show clearly on the policy card:
     - **Paid Up To:** `2025` ✅
     - **Pending Now:** list every unpaid period up to today (e.g., `10/07/2026` — `₹17,200`) and total pending count & ₹ amount.
     - **Upcoming Schedule:** e.g., `2027`, `2028` (`Upcoming`).
3. **Clear Status System (Auto + Manual Override):**
   - `paid` (Green — **ભરાઈ ગયું**): Paid for current cycle (`due_date` is beyond alert window).
   - `due_soon` (Amber — **નજીકમાં ભરવાનું**): `due_date` is within `due_alert_days_lic` (30d) or `due_alert_days_sip` (5d).
   - `in_grace` (Orange — **ગ્રેસ પિરિયડમાં**): LIC due date passed within Grace Period (30 days for YLY/HLY/QLY, 15 days for Monthly — payable without revival).
   - `overdue` (Red — **બાકી / મુદત વીતી**): Past due / past grace period (shows exact pending installments & total ₹).
   - `lapsed` (Dark Red — **લેપ્સ / રિવાઈવલ બાકી**): LIC unpaid > 6 months (needs Revival) or Vehicle policy expired (needs Inspection / Break-in).
   - `matured` / `closed` (Gray — **પૂર્ણ / બંધ**): Policy matured/surrendered/closed — stops alerts.
4. **Policy Edit & Status Update Everywhere:**
   - **Edit Button (`✏️`)** on every policy card in **Case Paper (Tab B)** and **Dashboard Pending Dues**.
   - Inside Edit Modal: edit Holder Name (Family Member), Amount, Sum Assured/IDV, Nominee, Frequency, Start Date (DOC), **Paid Up To Date** (choosing e.g. `2025` auto-computes next `due_date` in `2026`), Due Date (FUP), Expiry/Maturity Date, Module-specific details (`meta_details`), and Status.
   - **Mark Paid Options:**
     - **Pay Next 1 Installment** -> advances `due_date` by 1 cycle, updates `paid_upto_date`, sets status (`paid`/`due_soon`/`overdue`), and logs into `payment_logs`.
     - **Mark Paid Up To Date** -> mark multiple missed cycles paid at once (e.g., paid up to `2025`, next due `2026` or `2028`) in 1 click!
5. **Cross-Module Visibility:**
   - **Dashboard:** Filterable by Status (`All` | `Overdue / Lapsed` | `In Grace` | `Due Soon` | `Paid`) + Edit & Mark Paid directly on due rows.
   - **Customers List:** Shows summary pill per customer (e.g. `1 Overdue` / `Paid`).
   - **Case Paper (Tab B):** Full pending breakdown + past `payment_logs` history + Edit + Status badge.

### 10.3 Real-World Business Rules (LIC, Vehicle Insurance & Mutual Fund)
- **LIC (Life Insurance):** Tracks DOC (`start_date`), FUP (`due_date`), Term/PPT, Sum Assured (`વીમા રકમ`), Nominee (`વારસદાર`), 15/30-day **Grace Period (`in_grace`)**, **Revival (`lapsed`)** alerts, and **Maturity (`expiry_date`)** alerts for reinvestment.
- **Vehicle Insurance (Motor):** Annual renewal only — **never accumulates multi-year back arrears** like LIC! Tracks Vehicle Reg. No., Insurer Company, Cover Type (`Comprehensive` / `Third Party` / `OD`), Vehicle Type (`Two Wheeler` / `Car` / `Commercial`), and NCB %. Expired motor policies flag **"Expired — Inspection / Break-in Required"**.
- **Mutual Fund (MFD):** Tracks Investment Type (`SIP` / `Lumpsum` / `STP` / `SWP`), Folio No., Scheme Name, SIP Date, **SIP Top-Up**, plus **KYC Status** (`Validated` / `Pending`) and **Nominee Updated** flag (linking to PAN/KYC docs in Document Vault).
- **Family Policy Holder Support (`holder_name`):** Multiple family members' policies (e.g., spouse/children) can live under one head customer's unique Mobile Number while clearly showing each policy's actual holder name.

### 10.4 10-Record Realistic Test Seed Plan (`server/seedDemo.ts`)
Add 10 realistic Gujarati customer records (preserving existing `satish` data) covering every module & scenario for immediate testing:
- **Today's Alarms & Call Reminders (2–3 records):** Including 1 alarm due **right now / today** so the **Ringing Alarm Popup** (`OK / Confirm` + `Go to Note`) can be tested immediately, plus 1–2 today's scheduled calls.
- **Advance Reminders (2 records):** Scheduled for **tomorrow** (testing the `1 દિવસ પહેલા` Dashboard card).
- **Birthday & Marriage Anniversary (2 records):** 1 customer with **today's Birthday**, 1 with **today/tomorrow Marriage Anniversary** (testing 1-Click WhatsApp Wish).
- **LIC, Mutual Fund SIP (with Top-Up) & Vehicle Insurance Policies (across the 10 records):**
  - Example Yearly LIC policy **Paid up to 2025**, **2026 Overdue**, **2027–2028 Upcoming**
  - Half-Yearly & Quarterly LIC policies (`Due Soon` & `Overdue`)
  - Monthly Mutual Fund SIP (`Top-Up Eligible`, `Due Soon`)
  - Yearly Vehicle Insurance (`Paid` up to current year / `Due Soon`)
- **Case Paper Notes & Document Records:** Multiple chronological notes (Latest-First) across customers.

---

## 11. Personal Finance, Agriculture (Bhagiya & Upad) & Relatives / Kankotri Modules

### 11.1 Role Access Matrix (Updated)
| Module / Menu | `super_admin` | `admin` (Main Admin) | `user` (Staff) |
| :--- | :---: | :---: | :---: |
| Dashboard, Customers, Case Paper, Settings | ✅ | ✅ | ✅ (Assigned/Permitted) |
| **Income & Expense (`આવક-જાવક`)** | ✅ | ✅ | ❌ |
| **Agriculture & Bhagiya (`ખેતી & ભાગીયા`)** | ✅ | ✅ | ❌ |
| **Relatives & Kankotri (`સગા-સંબંધી / કંકોત્રી`)** | ✅ | ✅ | ❌ |
| User Management & Excel Import/Backup | ✅ | ❌ | ❌ |

> Backend routes for all 3 new menus use `authenticate` + `requireAdmin` (allowing both `super_admin` and `admin`, returning `403` for `user`), and appear in both Desktop Tabs & Mobile Side Drawer.

---

### 11.2 Menu 1: Income & Expense Ledger (`ledger_entries` — `આવક-જાવક અને ખર્ચ`)
- **Database Table (`ledger_entries`):**
  - `id` (UUID PK), `created_by_user_id` (FK -> `users.id`), `entry_type` (`income` | `expense`), `category` (e.g., `ઓફિસ ખર્ચ (Office)`, `ઘર ખર્ચ (Home)`, `એજ્યુકેશન (Education)`, `પેટ્રોલ/મુસાફરી (Travel)`, `દવા/મેડિકલ (Medical)`, `બિઝનેસ આવક (Commission)`, `અન્ય (Other)` + custom categories), `title`, `amount` (DECIMAL 12,2), `payment_mode` (`Cash` | `UPI` | `Bank`), `entry_date` (DATE), `notes` (TEXT), `created_at`.
- **Features:**
  - Monthly & Custom Date-Range **Summary Cards**: **કુલ આવક (Total Income)**, **કુલ જાવક (Total Expense)**, **ચોખ્ખું બેલેન્સ (Net Balance)**, plus **Category-wise Breakdown** (how much spent on Office vs Home vs Education).
  - Quick Add / Edit / Delete entry + Filter by Type (`All` / `આવક` / `જાવક`), Category, Payment Mode, and Month.
  - Export filtered ledger to `.xlsx` for CA/personal accounting.

---

### 11.3 Menu 2: Agriculture, Bhagiya & Upad (`farm_seasons` + `farm_entries` — `ખેતીવાડી અને ભાગીયા હિસાબ`)
- **Database Tables:**
  1. **`farm_seasons`:** `id` (UUID PK), `created_by_user_id`, `season_name` (e.g., `ચોમાસુ 2026`), `farm_name` (`સીમ ખેતર` / `વાડી`), `crop_name` (`કપાસ`, `મગફળી`, `ઘઉં`), `bhagiya_name`, `bhagiya_mobile`, `bhagiya_share_percent` (DECIMAL 5,2 — e.g., `25.00`, `33.33`, `50.00`), `status` (`active` | `settled`), `notes`, `created_at`.
  2. **`farm_entries`:** `id` (UUID PK), `season_id` (FK -> `farm_seasons.id` CASCADE), `entry_type` (`expense` | `income` | `upad`), `category` (`બિયારણ`, `ખાતર`, `દવા`, `ખેડ/ટ્રેક્ટર`, `મજૂરી`, `પાણી/લાઈટ`, `પાક વેચાણ`, `ભાગીયા ઉપાડ`, `અન્ય`), `paid_by` (`owner` | `bhagiya` | `shared`), `quantity_note` (e.g., `40 મણ × ₹1,450`), `amount` (DECIMAL 12,2), `entry_date` (DATE), `notes`, `created_at`.
- **Auto Settlement Calculation (`ભાગીયા હિસાબ`):**
  - **Total Crop Income (`કુલ પાક આવક`)** − **Total Farm Expense (`કુલ ખેતી ખર્ચ`)** = **Net Farm Profit (`ચોખ્ખો નફો`)**.
  - **Bhagiya Share (`ભાગીયાનો ભાગ`):** `Net Profit × (bhagiya_share_percent / 100)` (+ reimbursement if Bhagiya paid any shared/owner expense).
  - **Total Upad (`ભાગીયા ઉપાડ`):** Sum of all `entry_type = 'upad'` advances given to Bhagiya.
  - **Final Settlement Balance (`આપવાના / લેવાના બાકી`):** `Bhagiya Share − Total Upad` (clearly shows whether Owner owes Bhagiya or Bhagiya owes Owner!).
  - **1-Click WhatsApp Hisab:** Sends the complete season income, expense, share, total upad, and final balance to `bhagiya_mobile` on WhatsApp!

---

### 11.4 Menu 3: Relatives & Kankotri Directory (`relatives` — `સગા-સંબંધી અને કંકોત્રી લિસ્ટ`)
- **Database Table (`relatives`):**
  - `id` (UUID PK), `created_by_user_id`, `name` (Indexed), `mobile` (Nullable, Indexed), `relation` (`મોસાળ`, `કાકા-બાપા`, `સાસરી`, `ફઈ-ફુઆ`, `મામા-માસી`, `મિત્રો`, `ગામના`, `અન્ય`), `village` (Indexed), `address` (TEXT — full postal/courier address), `family_members_count` (INT DEFAULT 1 — for event/meal headcount), `invite_mode` (`કંકોત્રી રૂબરૂ` | `પોસ્ટ / કુરિયર` | `WhatsApp Only` | `Both`), `group_tag` (`VIP` | `Regular`), `is_invited` (BOOLEAN DEFAULT FALSE), `notes`, `created_at`.
- **Features:**
  - **Instant Filters & Headcount Bar:** Search by Name/Mobile/Village/Address; filter by `Village (ગામ વાઈઝ)`, `Relation (સંબંધ)`, `Invite Mode`, and `Pending vs Sent` — with live counters for **Total Families (`કુલ પરિવાર`)** & **Total Persons (`કુલ સભ્યો`)**.
  - **Kankotri Checklist Mode:** One-tap toggle **`Sent / મોકલી` ✅** per family while distributing invitations + **"Reset All for New Event"** button when planning the next function!
  - **1-Click WhatsApp Invitation:** Send editable Gujarati Kankotri / Event invitation message (with optional link/text) directly to any relative's WhatsApp.
  - **Print / Excel Export:** Download filtered Kankotri address list as `.xlsx` (or clean printable address list) for printing envelopes/stickers.

---

### 11.5 Modular Build Order (Low-Token Implementation)
1. **Step A (DB + Backend):** Add `ledger_entries`, `farm_seasons`, `farm_entries`, `relatives` tables to `server/schema.sql` & `server/initDb.ts`, plus 3 clean Express route modules (`server/routes/ledger.ts`, `server/routes/agriculture.ts`, `server/routes/relatives.ts`) protected by `authenticate` + `requireAdmin`.
2. **Step B (Frontend Types, API & Nav):** Update `src/types/domain.ts`, `src/i18n/gu.json` & `en.json`, `src/api/`, and add the 3 menu items in `src/App.tsx` (visible to both `super_admin` and `admin`).
3. **Step C (3 UI Pages):** Build `src/pages/Ledger.tsx`, `src/pages/Agriculture.tsx`, and `src/pages/Relatives.tsx`, then build (`build:server` + `build`) and verify live endpoints!
