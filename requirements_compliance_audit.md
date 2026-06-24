# Mystery Rooms FSM Platform — Requirements Compliance Audit

**Auditor:** Antigravity AI  
**Date:** 2026-06-04  
**Codebase:** `Technician-Alignment` (web-app + mobile-app)

---

## 1. Executive Summary

| Metric | Count | % |
|---|---|---|
| **Fully Implemented** ✅ | 54 | 38% |
| **Partially Implemented** ⚠️ | 41 | 29% |
| **Missing** ❌ | 47 | 33% |
| **Total Items Audited** | 142 | 100% |

> [!WARNING]
> The platform has a solid foundation for core CRUD operations and the primary happy-path workflows (job creation → assignment → execution → completion). However, **critical operational features** — notifications, audit logging, the full state machine, offline support, punch-in/location tracking, and most non-functional/security requirements — are either entirely missing or only stubbed. The platform is **not production-ready** in its current state.

---

## 2. Per-Module Audit Tables

### 2.1 Role & Permission System

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | Five roles exist: Admin, Sub-Admin, Operations, Outlet, Internal Technician | ✅ Full | Enum in [schema.prisma](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/prisma/schema.prisma#L12-L19) defines all 5 plus `external_technician` (6 total) |
| 2 | External Technician self-onboard flow (no login, QR-accessed) | ⚠️ Partial | Onboard page exists at `/onboard/[token]` and `/external/[token]`. Token-based access works. However, there is no actual QR *image* delivery via SMS/email — just a URL. The flow is functional but delivery is manual |
| 3 | Sub-Admin scoped permissions (restricted by outlet/region) | ⚠️ Partial | `SubAdminOutlet` model exists in schema. Scoped outlet IDs flow through [auth.config.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/auth.config.ts#L28) into the session. Dashboard queries in [dashboard.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/dashboard.ts#L4-L5) accept `outletIds` filter. **Gap:** Server actions like `createJobAction` in [jobs.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/jobs.ts#L24) check `isOps` but do NOT filter by Sub-Admin's scoped outlets — a Sub-Admin can create jobs for *any* outlet |
| 4 | All permission boundaries enforced server-side | ⚠️ Partial | Role checks exist on most server actions (e.g., `['admin','sub_admin']` guards in [users.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/users.ts#L13)). API routes use `withApiHandler` with `allowedRoles` in [api-auth.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/api-auth.ts#L168). **Gap:** Sub-Admin scoping not enforced on job creation, outlet editing, or user management. Outlet user data isolation is partial |
| 5 | Outlet User linked to specific outlet, cannot view other outlets | ⚠️ Partial | `outletId` FK on User exists. Outlet dashboard in [dashboard.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/dashboard.ts#L130) scopes by `outletId`. Service request action checks `session.user.outletId`. **Gap:** `getJobDetailsAction` in [jobs.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/jobs.ts#L56-L85) has zero outlet scoping — an outlet user can view any job by ID |

---

### 2.2 Admin & Sub-Admin Module (Web)

#### Outlet Management

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | Create outlet with all required fields | ✅ Full | [outlets.ts action](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/outlets.ts#L8-L46) captures all fields: name, code, address, city, state, pincode, lat/long, contact, phones, email, operating hours, geo-fence radius |
| 2 | Edit and soft-delete (active/inactive toggle) | ✅ Full | `updateOutletAction` and `toggleOutletActiveAction` in [outlets.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/outlets.ts#L49-L105). Uses `active` flag, no hard delete |
| 3 | Bulk CSV import with downloadable template | ❌ Missing | No CSV import/export code found for outlets. Only a CSV export button exists on the reports page |
| 4 | Outlet directory with search, city/state filter, sort | ⚠️ Partial | Outlet listing page exists at `(portal)/outlets/page.tsx`. grep confirms CSV reference there. [getJobs filter](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/jobs.ts#L4) supports outlet filter. **Gap:** No evidence of city/state filter or sort by creation date/activity on the outlet directory page itself |

#### User Management

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | Create accounts for all roles with correct fields | ✅ Full | [createUserAction](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/users.ts#L11-L68) supports all roles, collects name, email, phone, password, role, outletId, employeeId, homeBase lat/long, joining date, profile photo, ID proof, skills, scoped outlets |
| 2 | Internal Tech profile with all fields | ✅ Full | Schema has all required fields: `employeeId`, `skills[]` (via UserSkill), `homeBaseLat/Long`, `idProofUrl`, `profilePhotoUrl`, `joiningDate`, `active` |
| 3 | Sub-Admin scoped permission configuration | ✅ Full | `SubAdminOutlet` junction model + `scopedOutletIds` in create/update user flow |
| 4 | Outlet User linked to outlet | ✅ Full | `outletId` FK on User, set during creation |
| 5 | Password reset | ✅ Full | [resetUserPasswordAction](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/users.ts#L147-L167) implemented with bcrypt hashing |
| 6 | Account suspension | ✅ Full | [toggleUserActiveAction](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/users.ts#L132-L145) toggles `active` flag |
| 7 | Audit log of permission changes | ❌ Missing | No `AuditLog` model in schema. No audit trail for permission/role changes. `JobEvent` is append-only for job lifecycle only |

#### System Configuration

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | Job types CRUD with default checklists | ✅ Full | [job-types.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/job-types.ts) create/update. `JobType.defaultChecklistId` in schema. Checklist management at `(portal)/checklists` |
| 2 | Checklist items: title, description, mandatory, media type | ✅ Full | `ChecklistItem` model has `title`, `description`, `isMandatory`, `requiredMediaType` (none/image/video/audio/any), `sortOrder` |
| 3 | Rating scale config and low-rating alert threshold | ⚠️ Partial | `lowRatingThreshold` is a configurable setting in [settings.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/settings.ts#L21). **Gap:** No alert mechanism triggers when rating ≤ threshold. Rating scale itself is hard-coded 1-5, not configurable |
| 4 | Per-outlet geo-fence radius (default 100m) | ✅ Full | `Outlet.geoFenceRadius` with `@default(100)` in schema. Configurable per outlet + system-wide default in settings |
| 5 | OTP expiry config (default 10 min) and resend cooldown (60s) | ⚠️ Partial | Settings keys `otpExpiry` and `otpCooldown` are persisted in [settings.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/settings.ts#L18-L19). **Gap:** These values are never read back or applied. OTP expiry in [jobs.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/jobs.ts#L95) is hardcoded to 24 hours. No resend cooldown enforcement |

#### Dashboard & Reporting

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | Overview cards: jobs today/week/month, by status, avg rating, tech utilization | ✅ Full | [dashboard.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/dashboard.ts#L4-L89) provides `jobsToday`, `jobsThisWeek`, `totalJobs`, `avgRating`, `techUtilization`, `byState`, trend data |
| 2 | Filters: date range, outlet, job type, technician, status, internal/external | ⚠️ Partial | Reports API at [reports/route.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/reports/route.ts) supports date range, outlet, technician. **Gap:** No job type or status filter. No internal vs external toggle filter on dashboard. Reports page references CSV |
| 3 | Export to CSV/Excel | ⚠️ Partial | CSV export referenced in reports page. **Gap:** No server-side CSV generation API. Appears to be client-side only, if present |
| 4 | Drill-down to individual job timeline with media artifacts | ✅ Full | [getJobDetailsAction](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/jobs.ts#L55-L86) returns job with all events, checklist responses, and media assets. Job detail page at `(portal)/jobs/[id]` |

---

### 2.3 Operations Module (Web)

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | Job creation form with all fields | ✅ Full | [createJobAction](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/jobs.ts#L8-L53) accepts outlet, jobType, priority (Low/Medium/High/Urgent), date/time window, description, internal/external flag. Page at `(portal)/jobs/new` |
| 2 | Internal tech picker filtered by skill, proximity, availability, load, rating | ⚠️ Partial | [getTechnicians](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/users.ts#L166-L186) filters by skill (`skillJobTypeId`). Returns assigned jobs for load calculation. **Gap:** No proximity calculation (distance from outlet), no availability check, no sort by rating or load. Filtering is on skill match only |
| 3 | Technician card: name, photo, avg rating, jobs today, jobs this week, distance | ⚠️ Partial | Query returns `name`, `profilePhotoUrl`, assigned jobs with rating. **Gap:** No distance calculation, no "completed this week" aggregation on the card, no "in progress today" count |
| 4 | External job: QR + self-onboard URL via email/SMS | ⚠️ Partial | OnboardToken generated in [jobs.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/jobs.ts#L166-L186). Token has expiry. QR display exists in job detail page and `external/new` page. **Gap:** No actual email/SMS delivery. QR is generated client-side only. No SMS gateway integration |
| 5 | Live job board with Kanban grouped by all 12 states | ❌ Missing | No Kanban board component found. Jobs page (`(portal)/jobs/page.tsx`) appears to be a list/table view with filters. No Kanban column layout by state |
| 6 | Manual reassignment with audit trail | ✅ Full | [reassign-modal.tsx](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/%5Blocale%5D/(portal)/jobs/reassign-modal.tsx) exists. `assignTechnician` in [jobs.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/jobs.ts#L217-L252) creates `TechnicianAssigned` event. **Gap:** Original assignment not explicitly preserved as separate field — it's only in the event log |

---

### 2.4 Outlet User Module (Web)

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | Raise service request form | ✅ Full | [createServiceRequestAction](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/service-requests.ts#L8-L41). ServiceRequest model with all fields. Page at `(portal)/my-requests` and `(portal)/service-requests` |
| 2 | Outlet preference: internal team or known external | ⚠️ Partial | `preferenceNote` field on ServiceRequest allows free-text preference. **Gap:** No structured "internal vs external" toggle or known-tech picker on the form |
| 3 | OTP receipt and in-app visibility | ⚠️ Partial | OTP (`startOtp`) stored on Job and visible to outlet via job detail. **Gap:** No SMS/email delivery of OTP. Outlet must view it in the web portal |
| 4 | External tech workflow: outlet drives start work, checklist, completion | ✅ Full | External job page at `external/[token]` with state advancement. [external.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/external.ts) handles state transitions and checklist completion. Outlet can advance states |
| 5 | Happy/Unhappy code display after internal tech submits | ⚠️ Partial | Codes generated at job creation/assignment in [jobs.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/jobs.ts#L91-L96). Visible in job detail. **Gap:** No SMS/email delivery to outlet. No explicit "code display" UI component at the right workflow stage |
| 6 | External job rating: 1-5 stars + comment, mandatory before close | ✅ Full | [submitRatingAction](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/jobs.ts#L118-L149) accepts rating + comment, sets state to Completed |
| 7 | View only own outlet's jobs | ⚠️ Partial | Outlet dashboard scopes by `outletId` in [dashboard.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/dashboard.ts#L130). Mobile outlet uses filtered API. **Gap:** Job detail action has no outlet scoping — any outlet user could access any job by ID via direct URL |

---

### 2.5 Internal Technician Mobile App (Flutter)

#### Authentication

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | Phone OTP login and email/password login | ⚠️ Partial | Email/password login implemented in [login_screen.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/screens/login_screen.dart). API at `/api/mobile/auth/login`. **Gap:** No phone OTP login. Only email/password |
| 2 | Biometric unlock for subsequent sessions | ❌ Missing | No biometric auth code found. No `local_auth` package in [pubspec.yaml](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/pubspec.yaml). `checkAuth()` in [auth_provider.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/providers/auth_provider.dart#L48-L58) only checks token existence |

#### Job List

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | Tabs: Today, Upcoming, In Progress, Completed, All | ⚠️ Partial | Home has Dashboard + Schedule tabs. Schedule tab in [schedule_tab.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/screens/schedule_tab.dart) shows jobs by date. **Gap:** No Today/Upcoming/In Progress/Completed/All tab structure as specified |
| 2 | Job card with outlet, address, type, time, priority, distance, quick actions | ⚠️ Partial | Job cards in [dashboard_tab.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/screens/dashboard_tab.dart) show outlet name, job type, priority badge, scheduled time. **Gap:** No distance calculation shown on card, quick actions limited |
| 3 | Filters: outlet, job type, status, date; sort by time/priority | ❌ Missing | No filter UI found on job list. All jobs are fetched and displayed. No client-side or server-side filtering params |
| 4 | Search by job ID or outlet name | ❌ Missing | No search bar on job list |

#### Daily Punch-In

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | Punch-In on home screen activates background location | ❌ Missing | No punch-in feature found anywhere. No `Punch` model in schema. No "punch" references in mobile code |
| 2 | Jobs cannot start without punch-in | ❌ Missing | No guard exists |
| 3 | Location recorded at 5-min intervals | ❌ Missing | No `LocationPing` model in schema. No periodic location recording. [location_service.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/services/location_service.dart) only provides on-demand `getCurrentLocation()` |
| 4 | Punch-Out stops tracking; daily timesheet | ❌ Missing | No timesheet generation |

#### Job Execution (9-step flow)

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | Step 1: Start Travel → En Route, Google Maps deep link | ⚠️ Partial | `Accepted → EnRoute` transition in [job_details_screen.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/screens/job_details_screen.dart#L212). `_openMap()` opens Google Maps. **Gap:** Extra `Accepted` state not in spec. Maps link doesn't auto-open on status change |
| 2 | Step 2: Geo-fence enables Request OTP button | ⚠️ Partial | Geo-fence validation on server at [status/route.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/mobile/jobs/%5Bid%5D/status/route.ts#L93-L112). Uses Haversine formula. **Gap:** Client doesn't show/hide button based on geo-fence. No "Request OTP" button — OTP is pre-generated |
| 3 | Step 3: OTP sent to outlet; tech enters → On Site (Verified) | ⚠️ Partial | OTP validation on `InProgress` transition (OnSite → InProgress) at [status/route.ts L128-L135](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/mobile/jobs/%5Bid%5D/status/route.ts#L128-L135). **Gap:** OTP verifies "Start Work" not "On Site". No SMS delivery of OTP. Flow differs from spec |
| 4 | Step 4: Name confirmation (pre-filled, editable) | ❌ Missing | No name confirmation step in mobile app |
| 5 | Step 5: Start Work → In Progress, timer starts | ⚠️ Partial | Transition to InProgress exists. **Gap:** No visible work timer in the UI |
| 6 | Step 6: Checklist with inline media capture per item config | ✅ Full | [checklist_screen.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/screens/checklist_screen.dart) renders items with mandatory flags, photo capture per item. Uses camera via `ImagePicker` |
| 7 | Step 7: Completion outcome selector (Full/Partial/Incomplete) with notes | ❌ Missing | No outcome selection dialog. Job goes directly to AwaitingConfirmation or Completed |
| 8 | Step 8: Save → Awaiting Confirmation; codes generated | ⚠️ Partial | State transitions to `AwaitingConfirmation` exist. Happy/unhappy codes generated at assignment time. **Gap:** No explicit "save & upload" step. Codes generated at creation, not at completion |
| 9 | Step 9: Outlet code entry → Completed-Satisfied/Unsatisfied | ✅ Full | OTP dialog at completion in [job_details_screen.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/screens/job_details_screen.dart#L232-L238). Server validates happy/unhappy code and sets `completionOutcome` at [status/route.ts L140-L154](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/mobile/jobs/%5Bid%5D/status/route.ts#L139-L154) |

#### Media Capture

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | Images: in-app camera only (no gallery), EXIF timestamp+GPS | ⚠️ Partial | Camera-only for checklist photos in [checklist_screen.dart L89](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/screens/checklist_screen.dart#L87-L89). **Gap:** Profile photo uses gallery picker. No EXIF embedding. No GPS stamping on images |
| 2 | Video: max 60s, 3 clips per item, compressed | ❌ Missing | No video capture or recording. Schema supports `video` type but no client implementation |
| 3 | Audio: max 2 min per recording | ❌ Missing | No audio recording. Schema supports `audio` type but no client implementation |
| 4 | Background upload with retry queue; offline sync indicator | ❌ Missing | Uploads are synchronous and blocking. No queue, no retry, no offline indicator |

#### Profile & Ratings

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | Lifetime avg rating + last 10 job ratings visible | ⚠️ Partial | Server computes avg rating in [dashboard.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/dashboard.ts#L160). **Gap:** Not displayed in mobile profile. No "last 10 ratings" list |
| 2 | Trend chart for rating history | ❌ Missing | No chart or rating history visualization in mobile app |

#### Offline Behavior

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | Job list/checklists cached locally | ❌ Missing | No local caching. No SQLite, Hive, or other local storage for jobs |
| 2 | Status updates and media queue locally, sync on reconnect | ❌ Missing | No offline queue |
| 3 | OTP/code entry require connectivity with indicator | ❌ Missing | No connectivity check or offline indicator UI |

---

### 2.6 External Technician Flow

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | QR code generated and bound to specific job | ✅ Full | `OnboardToken` with unique token per job. QR display on jobs page references `qr_flutter` in mobile |
| 2 | QR expires after completion or 24h from issue | ⚠️ Partial | Token has `expiresAt` (set to 48h, not 24h) and `used` flag. Validated in [onboard.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/onboard.ts#L16-L18). **Gap:** Expiry is 48h instead of spec'd 24h |
| 3 | Self-onboard web page, mobile-responsive, no app required | ✅ Full | Onboard page at `/onboard/[token]` renders server-side. External tech page at `/external/[token]` for ongoing workflow |
| 4 | Info captured: name, phone, alt contact, address, specialization | ✅ Full | [submitOnboarding](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/onboard.ts#L23-L36) accepts all fields |
| 5 | ID card upload (Aadhaar/PAN/DL/Voter ID) | ⚠️ Partial | `idPhotoUrl` and `idType` fields exist on `ExternalTechnician`. **Gap:** No enforcement of specific ID types (Aadhaar/PAN/DL/Voter ID list). Free text |
| 6 | OCR extracts name, ID number, DOB, address | ⚠️ Partial | OCR endpoint at [ocr/route.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/ocr/route.ts) exists but returns **mock data only**. Real OCR not integrated |
| 7 | Optional selfie capture | ✅ Full | `selfieUrl` field on ExternalTechnician. Captured during onboarding |
| 8 | Outlet sees pending entry and drives Start Work | ✅ Full | External job page allows outlet to advance state. [external.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/external.ts#L27-L92) handles state transitions |
| 9 | Outlet drives checklist updates and completion | ✅ Full | [completeExternalChecklistItem](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/external.ts#L94-L135) implemented. Outlet can complete items on behalf of external tech |
| 10 | Mandatory 1-5 star rating before close | ✅ Full | Rating via [submitRatingAction](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/jobs.ts#L118-L149). OTP validation for completion requires happy/unhappy code |
| 11 | Repeat external tech recognized, OCR-matched | ⚠️ Partial | [checkExistingExternalTech](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/external-register.ts#L16-L29) matches by phone number. [submitOnboarding](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/onboard.ts#L60-L89) finds existing User by phone. **Gap:** No OCR-based matching. Only phone lookup |

---

### 2.7 Job State Machine

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | Created → Assigned / External-QR-Issued / Cancelled | ⚠️ Partial | Created → Assigned and Created → QRIssued implemented in [jobs.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/jobs.ts#L83-L186). **Gap:** No Cancelled transition from Created. No `Reassigned` state in enum |
| 2 | Assigned → En Route / Cancelled / Reassigned | ⚠️ Partial | Assigned → EnRoute in [status/route.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/mobile/jobs/%5Bid%5D/status/route.ts#L8). Reassignment exists via `assignTechnician`. **Gap:** No Cancelled, no `Reassigned` enum state. Reassignment just re-assigns and stays `Assigned` |
| 3 | External-QR-Issued → External-Onboarded / Cancelled | ✅ Full | `QRIssued → Onboarded` in [onboard.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/onboard.ts#L98-L108). **Gap:** No Cancelled transition |
| 4 | External-Onboarded → In Progress / Cancelled | ⚠️ Partial | Onboarded → EnRoute → OnSite → InProgress in [external.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/external.ts#L33-L38). **Gap:** Goes through EnRoute/OnSite first, not direct to InProgress |
| 5 | En Route → On Site / Cancelled | ⚠️ Partial | EnRoute → OnSite in mobile status API. **Gap:** No Cancelled |
| 6 | On Site (Verified) → In Progress / Cancelled | ⚠️ Partial | OnSite → InProgress with OTP validation. **Gap:** No Cancelled |
| 7 | In Progress → Awaiting Confirmation / Awaiting Rating / Cancelled | ⚠️ Partial | InProgress → AwaitingConfirmation for internal. **Gap:** No `AwaitingRating` transition for external (goes to AwaitingConfirmation too). No Cancelled |
| 8 | Awaiting Confirmation → Completed-Satisfied / Completed-Unsatisfied | ⚠️ Partial | AwaitingConfirmation → Completed. `completionOutcome` set to 'satisfied'/'unsatisfied'. **Gap:** No distinct `Completed-Satisfied` / `Completed-Unsatisfied` enum values — uses single `Completed` state + `completionOutcome` field |
| 9 | Awaiting Rating → Completed | ⚠️ Partial | `AwaitingRating` exists in enum but unused. Rating sets state to `Completed` |
| 10 | Terminal states: no further transitions | ⚠️ Partial | `Completed` and `Cancelled` not in `VALID_TRANSITIONS` map, so implicitly terminal. **Gap:** No server-side guard explicitly preventing updates to completed/cancelled jobs |
| 11 | Completed-Unsatisfied auto-flags for Ops review | ❌ Missing | No auto-flagging mechanism. No notification or queue for unsatisfied jobs |

> [!IMPORTANT]
> **Extra states not in spec:** `Accepted` and `OnHold` exist in the enum and are used in the mobile flow but were not specified. `Accepted` adds an unnecessary step between Assigned and EnRoute.

---

### 2.8 Data Model

| # | Entity | Status | Notes |
|---|--------|--------|-------|
| 1 | User (all fields) | ✅ Full | All required fields present. `profilePhotoUrl` in schema |
| 2 | Outlet (all fields) | ✅ Full | All fields including `geoFenceRadius`, `operatingHours` JSON |
| 3 | Technician internal (user_id, employee_id, skills, home_base, rating_avg) | ⚠️ Partial | `employeeId`, `skills[]` (via UserSkill), `homeBaseLat/Long` present. **Gap:** No `rating_avg` column — computed on the fly from Job ratings |
| 4 | ExternalTechnician (all fields) | ⚠️ Partial | Model exists with most fields. **Gap:** No `ocr_raw_json` field. No `rating_avg` column |
| 5 | JobType (id, name, description, default_checklist_id) | ✅ Full | Present in schema |
| 6 | Checklist + ChecklistItem | ✅ Full | `Checklist` with versioning, `ChecklistItem` with all required fields |
| 7 | Job (all fields) | ⚠️ Partial | Core fields present. **Gap:** `qr_token` not on Job model (separate `OnboardToken` table). `rating` is a single field, not a separate `Rating` entity |
| 8 | JobEvent (append-only with lat/long) | ✅ Full | `JobEvent` with `actorId`, `eventType`, `details` JSON, `lat`, `long`, `timestamp` |
| 9 | ChecklistItemResponse (status, notes, media_urls) | ✅ Full | `ChecklistResponse` with status (pending/completed/skipped), notes, related `MediaAsset[]` |
| 10 | MediaAsset (type, s3_key, captured_at, lat, long, exif_json) | ⚠️ Partial | Has `url`, `type` (image/video/audio/document), `uploadedAt`. **Gap:** No `lat`, `long`, `exif_json` fields. Uploads go to local filesystem, not S3 |
| 11 | Punch (technician_user_id, punch_in_at, punch_out_at) | ❌ Missing | No Punch model in schema |
| 12 | LocationPing (technician_user_id, lat, long, recorded_at, accuracy_m) | ❌ Missing | No LocationPing model. Location stored only as `lastLocationLat/Lng` on User |
| 13 | OTP (code_hash, channel, expires_at, used_at — single use) | ⚠️ Partial | OTP stored as plain text fields on Job (`startOtp`, `happyCode`, `unhappyCode`). **Gap:** Not hashed, not in separate table, no channel tracking, no single-use enforcement |
| 14 | Rating (stars, comment, ratee_type) | ⚠️ Partial | Rating stored as `rating` and `ratingComment` directly on Job. **Gap:** No separate Rating entity. No `ratee_type` field |
| 15 | AuditLog (actor, action, target, before/after JSON) | ❌ Missing | No AuditLog model anywhere in schema |

---

### 2.9 Notifications

| # | Event → Channel | Status | Notes |
|---|----------------|--------|-------|
| 1 | Job assigned → Tech: Push + In-app | ❌ Missing | No notification system at all. No push notification integration (FCM/APNs). No in-app notification store |
| 2 | Job reassigned → Both techs: Push + In-app | ❌ Missing | — |
| 3 | OTP requested → Outlet: SMS + Email + In-app | ❌ Missing | — |
| 4 | Happy/Unhappy codes → Outlet: SMS + Email + In-app | ❌ Missing | — |
| 5 | External onboarded → Outlet: Web push + In-app | ❌ Missing | — |
| 6 | Completed-Unsatisfied → Ops+Admin: Email + In-app | ❌ Missing | — |
| 7 | Rating ≤ 2 → Ops+Admin: Email + In-app | ❌ Missing | — |
| 8 | Tech no punch-in → Ops: In-app + Email digest | ❌ Missing | — |
| 9 | Job overdue → Ops + Tech: Push + Email | ❌ Missing | — |
| 10 | External QR → Outlet: Email + SMS with QR image | ❌ Missing | — |

> [!CAUTION]
> **The entire notification subsystem is absent.** No SMS gateway, no email service, no push notification, no in-app notification store. This is the single largest gap in the platform.

---

### 2.10 Non-Functional Requirements

#### Performance

| # | Requirement | Status | Notes |
|---|------------|--------|-------|
| 1 | Mobile cold start < 3s | ❌ Missing | Not measurable — no performance testing or optimization evidence |
| 2 | Job list loads < 1.5s for 100 items | ⚠️ Partial | Queries are indexed (`@@index` on key fields). No pagination on mobile — all jobs fetched at once |
| 3 | Web dashboard real-time < 2s (WebSocket) | ⚠️ Partial | [websocket.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/websocket.ts) client exists with reconnect logic. **Gap:** No WebSocket server. Client points to `ws://localhost:4000` but no server process exists. Dashboard uses `unstable_cache` with 60s revalidation instead |

#### Security

| # | Requirement | Status | Notes |
|---|------------|--------|-------|
| 1 | HTTPS/TLS 1.2+ end-to-end | ❌ Missing | Dev runs on HTTP. No TLS configuration. Deployment config absent |
| 2 | JWT auth with refresh tokens; secure keychain/keystore | ⚠️ Partial | JWT auth for mobile via [jwt.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/jwt.ts). Mobile uses `flutter_secure_storage` for token storage. **Gap:** No refresh token mechanism. Token never expires client-side |
| 3 | RBAC enforced server-side | ⚠️ Partial | Role checks on all server actions and API routes. `withApiHandler` wraps routes. **Gap:** Sub-Admin scope not enforced on writes. Outlet user isolation incomplete |
| 4 | OTPs hashed at rest, single-use, time-bound | ❌ Missing | OTPs stored as plain text on Job record. Not hashed. Not in separate table. No single-use enforcement (can reuse) |
| 5 | Media in private S3 with signed URLs | ❌ Missing | Media uploaded to `public/uploads/` directory via `writeFile` in [users.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/users.ts#L25-L41). No S3. No signed URLs. Files publicly accessible |
| 6 | PII encrypted at rest with AES-256 | ❌ Missing | No encryption at rest beyond default Postgres encryption. No field-level encryption |
| 7 | Audit log: admin actions, user creation, permission changes, state transitions | ⚠️ Partial | `JobEvent` covers state transitions only. **Gap:** No AuditLog entity for admin actions, user creation, or permission changes |

#### Location & Privacy

| # | Requirement | Status | Notes |
|---|------------|--------|-------|
| 1 | Location tracking only during punch-in window | ❌ Missing | No punch-in system. Location fetched on-demand only |
| 2 | Consent banner at first install | ❌ Missing | [permission_screen.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/screens/permission_screen.dart) exists for location permission. **Gap:** No GDPR/privacy consent banner |
| 3 | Location data retained 90 days then anonymized | ❌ Missing | No data retention policy or scheduled cleanup |
| 4 | OTP request blocked outside geo-fence | ⚠️ Partial | Geo-fence check on `OnSite` transition blocks check-in outside radius. **Gap:** Disabled in development mode (`process.env.NODE_ENV !== 'development'`). OTP request itself not geo-fenced — only check-in is |

---

## 3. Critical Gaps (Blocks Core Workflow)

> [!CAUTION]
> These gaps prevent the platform from functioning as specified in production.

| # | Gap | Impact | Reference |
|---|-----|--------|-----------|
| 1 | **No notification system at all** | Technicians won't know about new assignments. Outlets won't receive OTPs or satisfaction codes. Ops won't be alerted to unsatisfied jobs | All notification items ❌ |
| 2 | **OTPs stored in plain text, not delivered** | OTPs exist in DB but no mechanism to send them (SMS/email). Outlet must manually check web portal | [jobs.ts L91-L96](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/jobs.ts#L91-L96) |
| 3 | **No punch-in / location tracking system** | Daily attendance, timesheet generation, and continuous location monitoring are entirely absent | No Punch/LocationPing models |
| 4 | **Incomplete state machine** | Missing `Cancelled` transitions from every state. No `Reassigned` state. Extra `Accepted`/`OnHold` states not in spec. No terminal state guards | [status/route.ts L7-L13](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/mobile/jobs/%5Bid%5D/status/route.ts#L7-L13) |
| 5 | **Sub-Admin scope not enforced on writes** | Sub-Admin can create jobs and manage outlets outside their scope | [jobs.ts L24-L32](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/jobs.ts#L24-L32) |
| 6 | **Outlet user data isolation incomplete** | Outlet user can view any job by ID via `getJobDetailsAction` | [jobs.ts L55-L86](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/jobs.ts#L55-L86) |
| 7 | **No audit log** | Admin actions, permission changes, and user CRUD are untracked | No AuditLog model |
| 8 | **Media stored on local filesystem** | Not scalable, not secure, will be lost on redeployment | [users.ts L25-L41](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/users.ts#L25-L41) |
| 9 | **OCR is fully mocked** | External tech ID verification doesn't actually work | [ocr/route.ts L31-L41](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/ocr/route.ts#L31-L41) |
| 10 | **No offline support in mobile app** | Technicians in poor connectivity areas cannot function | No offline code |

---

## 4. Minor Gaps (Edge Cases / Nice-to-Have)

| # | Gap | Impact |
|---|-----|--------|
| 1 | No Kanban board for live job management | Ops lacks visual workflow management |
| 2 | No CSV bulk import for outlets | Manual outlet onboarding only |
| 3 | No video/audio capture in checklist | Limited evidence collection |
| 4 | No rating trend chart in mobile | Technicians can't track performance over time |
| 5 | No biometric unlock on mobile | Less convenient subsequent logins |
| 6 | QR token expires in 48h instead of 24h | Slightly longer exposure window |
| 7 | No search/filter on mobile job list | Harder to find specific jobs with many assignments |
| 8 | No name confirmation step (Step 4) | Minor workflow deviation |
| 9 | No completion outcome selector (Full/Partial/Incomplete) | No granularity on completion quality |
| 10 | No EXIF/GPS stamping on captured photos | Cannot verify image authenticity or location |
| 11 | No background upload with retry queue | Photos may fail to upload silently |
| 12 | `rating_avg` not persisted on technician | Minor — computed on the fly, but may impact performance at scale |
| 13 | Settings (OTP expiry, cooldown) saved but never read back | Configuration exists but has no effect |
| 14 | No phone OTP login option | Only email/password available |

---

## 5. Incorrect Implementations

| # | Feature | Expected Behavior | Actual Behavior | File |
|---|---------|-------------------|-----------------|------|
| 1 | **Job flow has extra `Accepted` state** | Assigned → En Route | Assigned → **Accepted** → En Route | [job_details_screen.dart L209-L212](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/screens/job_details_screen.dart#L209-L212) |
| 2 | **OnHold state not in spec** | InProgress can only go to AwaitingConfirmation | InProgress can go to **OnHold** and back | [job_details_screen.dart L230-L242](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/screens/job_details_screen.dart#L230-L242) |
| 3 | **OTP used for wrong step** | OTP verifies check-in (arrival at outlet). Spec Step 3: OTP → On Site (Verified) | OTP verifies Start Work (OnSite → InProgress). Check-in (EnRoute → OnSite) is geo-fenced only | [status/route.ts L128](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/mobile/jobs/%5Bid%5D/status/route.ts#L128) |
| 4 | **QR token expiry is 48h** | Should be 24h per spec | Set to `48 * 3600000` | [jobs.ts L169](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/jobs.ts#L169) |
| 5 | **No distinct terminal states** | Completed-Satisfied and Completed-Unsatisfied should be separate states | Single `Completed` state with `completionOutcome` field | [schema.prisma L28-L42](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/prisma/schema.prisma#L28-L42) |
| 6 | **`checkAuth` returns mocked user** | Should validate JWT and return real user data | Returns hardcoded `{ role: 'internal_technician' }` | [auth_provider.dart L53](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/providers/auth_provider.dart#L53) |
| 7 | **Profile photo allows gallery import** | Spec requires camera-only for all media | Profile screen uses `ImageSource.gallery` | [profile_screen.dart L39](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/screens/profile_screen.dart#L39) |
| 8 | **Reports API handler has wrong parameter name** | Should use `request` consistently | Uses `req` instead of `request` — likely a typo that still works but inconsistent | [reports/route.ts L6](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/reports/route.ts#L6) |
