# Implementation Plan: Close All Audit Gaps

## Goal

Systematically implement all 88 missing/partial features and fix 8 incorrect implementations identified in the compliance audit, organized into 7 dependency-ordered phases.

---

## User Review Required

> [!IMPORTANT]
> **State Machine Alignment:** The current schema has `Accepted` and `OnHold` states not in the spec. This plan **removes `Accepted`** (making `Assigned → EnRoute` direct) and **keeps `OnHold`** as a useful operational state. If you want to keep `Accepted`, let me know.

> [!IMPORTANT]
> **Media Storage:** The plan implements a local `private-uploads/` directory with signed URL middleware (Phase 6). A full S3 migration is NOT in scope since it requires AWS credentials and infra config. The signed-URL pattern is S3-compatible — a later swap to S3 only changes the upload/download functions.

> [!WARNING]
> **SMS/Email Services:** Phase 3 implements a pluggable notification service with a **console/log provider** as default and **Nodemailer (SMTP)** for email. Real SMS (Twilio/MSG91) is stubbed with interfaces ready for API key injection. This is production-ready for email but SMS requires a vendor account.

---

## Open Questions

> [!IMPORTANT]
> 1. **Push Notifications:** Do you have a Firebase project set up for FCM (mobile push)? If yes, provide the `google-services.json` / `GoogleService-Info.plist`. If not, I'll stub the push provider.
> 2. **OCR Provider:** The current OCR endpoint is mocked. Do you have a preferred OCR service (Google Vision, AWS Textract, or a self-hosted API)? I'll integrate whichever you choose. Default: stub with structure ready.
> 3. **SMTP Credentials:** Do you have an SMTP server (SendGrid, SES, etc.) for email delivery? I'll configure Nodemailer with env vars.

---

## Proposed Changes

### Phase 1: Data Model Foundation (Schema + Migration)

All schema changes in a single migration to avoid cascading issues.

---

#### [MODIFY] [schema.prisma](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/prisma/schema.prisma)

**Changes:**
1. **Remove `Accepted` from `JobState` enum** — not in spec, adds unnecessary step
2. **Add 4 new models:** `AuditLog`, `Punch`, `LocationPing`, `Notification`
3. **Add fields to `MediaAsset`:** `lat`, `long`, `exifJson`, `capturedAt`
4. **Add fields to `ExternalTechnician`:** `ocrRawJson`
5. **Add fields to `User`:** `ratingAvg` (Float, default 0), `consentGivenAt` (DateTime?)
6. **Add fields to `Job`:** `completionType` (enum: Full/Partial/Incomplete)
7. **Add `CompletionType` enum**
8. **Add `NotificationType` enum**
9. **Modify `OnboardToken.expiresAt`** default logic (24h, not 48h — in code, not schema)

**New Models:**

```prisma
model AuditLog {
  id         String   @id @default(cuid())
  actorId    String
  action     String   // 'UserCreated', 'PermissionChanged', 'OutletUpdated', etc.
  targetType String   // 'User', 'Outlet', 'Job', 'SystemSetting'
  targetId   String
  before     Json?
  after      Json?
  ipAddress  String?
  actor      User     @relation(fields: [actorId], references: [id])
  createdAt  DateTime @default(now())

  @@index([actorId])
  @@index([targetType, targetId])
  @@index([createdAt])
}

model Punch {
  id           String    @id @default(cuid())
  userId       String
  punchInAt    DateTime  @default(now())
  punchOutAt   DateTime?
  punchInLat   Float
  punchInLong  Float
  punchOutLat  Float?
  punchOutLong Float?
  user         User      @relation(fields: [userId], references: [id])

  @@index([userId])
  @@index([punchInAt])
}

model LocationPing {
  id         String   @id @default(cuid())
  userId     String
  lat        Float
  long       Float
  accuracy   Float?   // meters
  recordedAt DateTime @default(now())
  user       User     @relation(fields: [userId], references: [id])

  @@index([userId])
  @@index([recordedAt])
}

model Notification {
  id        String   @id @default(cuid())
  userId    String
  type      NotificationType
  title     String
  body      String
  data      Json?    // { jobId, outletId, etc. }
  read      Boolean  @default(false)
  channel   String   @default("in_app") // 'in_app', 'push', 'email', 'sms'
  user      User     @relation(fields: [userId], references: [id])
  createdAt DateTime @default(now())

  @@index([userId, read])
  @@index([createdAt])
}
```

---

### Phase 2: State Machine + Security + Data Isolation

Fixes all critical security and workflow correctness issues.

---

#### [MODIFY] [jobs.ts (db)](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/jobs.ts)

- Fix QR token expiry from 48h → 24h (line 169)
- Remove `Accepted` references
- Add `cancelJob()` function with valid-source-state validation
- Add guard preventing updates to terminal states (`Completed`, `Cancelled`)

#### [MODIFY] [status/route.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/mobile/jobs/%5Bid%5D/status/route.ts)

- Remove `Accepted` from transitions
- Add `Cancelled` as valid target from `Assigned`, `EnRoute`, `OnSite`, `InProgress`
- Add terminal state guard (reject updates to `Completed`/`Cancelled`)
- Move OTP validation from `InProgress` → to `OnSite` (fix Step 3 per spec)
- Keep geo-fence on `OnSite` transition

#### [MODIFY] [external.ts (db)](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/external.ts)

- Update `validTransitions` to match spec
- Add `Cancelled` from any non-terminal state
- Add terminal state guard

#### [MODIFY] [jobs.ts (actions)](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/jobs.ts)

- **Sub-Admin scope enforcement on `createJobAction`:** If role is `sub_admin`, verify `data.outletId` is in `session.user.scopedOutletIds`
- **Outlet data isolation on `getJobDetailsAction`:** If role is `outlet`, verify `job.outletId === session.user.outletId`
- Add `cancelJobAction` with role + state validation

#### [NEW] [lib/audit.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/audit.ts)

- `createAuditLog(actorId, action, targetType, targetId, before?, after?)` helper
- Used in all admin actions: user CRUD, outlet CRUD, permission changes, settings changes

#### [MODIFY] [users.ts (actions)](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/users.ts)

- Add Sub-Admin scope enforcement on user management (can only manage users in scoped outlets)
- Add audit logging on create, update, toggle active, reset password
- Hash OTPs at rest using bcrypt before storing (or use SHA-256 for fast lookup)

#### [MODIFY] [outlets.ts (actions)](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/outlets.ts)

- Add Sub-Admin scope enforcement on outlet edit/toggle
- Add audit logging on create, update, toggle active

#### [MODIFY] [settings.ts (actions)](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/settings.ts)

- Read back `otpExpiry` and `otpCooldown` settings in job creation and OTP generation
- Add audit logging on settings changes

#### [MODIFY] [jwt.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/jwt.ts)

- Add refresh token support: `signRefreshToken()`, `verifyRefreshToken()`
- Reduce access token TTL from 7d → 1h
- Add `/api/mobile/auth/refresh` route

#### [NEW] [api/mobile/auth/refresh/route.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/mobile/auth/refresh/route.ts)

- Accept refresh token, validate, issue new access + refresh tokens

---

### Phase 3: Notification System

The largest single gap — builds a pluggable notification infrastructure.

---

#### [NEW] [lib/notifications/index.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/notifications/index.ts)

- Central `NotificationService` class
- `send(userId, type, title, body, data?, channels?)` method
- Persists in-app notification to DB
- Dispatches to channel providers (email, SMS, push)

#### [NEW] [lib/notifications/providers/email.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/notifications/providers/email.ts)

- Nodemailer-based email provider
- Configurable via `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` env vars
- HTML email templates for each notification type

#### [NEW] [lib/notifications/providers/sms.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/notifications/providers/sms.ts)

- Pluggable SMS provider interface
- Console-log implementation by default (safe for dev)
- Ready for Twilio/MSG91 integration via `SMS_PROVIDER`, `SMS_API_KEY` env vars

#### [NEW] [lib/notifications/providers/push.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/notifications/providers/push.ts)

- FCM push notification provider (stubbed if no Firebase config)
- Requires `FIREBASE_SERVICE_ACCOUNT` env var
- Stores device tokens in new `DeviceToken` model (added to schema)

#### [NEW] [lib/notifications/triggers.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/notifications/triggers.ts)

- Event-driven notification triggers:
  - `onJobAssigned(job)` → Tech: Push + In-app
  - `onJobReassigned(job, oldTechId, newTechId)` → Both techs
  - `onOtpGenerated(job)` → Outlet: SMS + Email + In-app
  - `onCodesGenerated(job)` → Outlet: SMS + Email + In-app
  - `onExternalOnboarded(job)` → Outlet: In-app
  - `onJobCompleted(job)` → if unsatisfied → Ops+Admin: Email + In-app
  - `onLowRating(job)` → Ops+Admin: Email + In-app
  - `onJobOverdue(job)` → Ops + Tech: Push + Email

#### [NEW] [api/notifications/route.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/notifications/route.ts)

- GET: Fetch user's notifications (paginated, with read/unread filter)
- PATCH: Mark notification(s) as read

#### [NEW] [api/mobile/notifications/route.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/mobile/notifications/route.ts)

- Same as above but for mobile API with JWT auth

#### **Integrate triggers into existing flows:**

- [MODIFY] [lib/db/jobs.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/jobs.ts) — Call `onJobAssigned()`, `onOtpGenerated()`, `onCodesGenerated()` after job creation/assignment
- [MODIFY] [actions/jobs.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/jobs.ts) — Call `onJobCompleted()`, `onLowRating()` after rating submission
- [MODIFY] [lib/db/external.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/db/external.ts) — Call `onExternalOnboarded()` after state change

---

### Phase 4: Mobile App Enhancements (Flutter)

Addresses all mobile-specific gaps.

---

#### [MODIFY] [pubspec.yaml](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/pubspec.yaml)

- Add `local_auth` (biometric), `sqflite`/`hive` (offline cache), `connectivity_plus`, `workmanager` (background tasks), `record` (audio)

#### [NEW] [services/punch_service.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/services/punch_service.dart)

- `punchIn()` — POST to `/api/mobile/punch` with lat/lng
- `punchOut()` — PATCH to `/api/mobile/punch` with lat/lng
- `getPunchStatus()` — GET current punch state

#### [NEW] [services/notification_service.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/services/notification_service.dart)

- Fetch notifications from `/api/mobile/notifications`
- Mark as read
- Badge count provider

#### [MODIFY] [home_screen.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/screens/home_screen.dart)

- Add Punch-In/Out FAB on home screen
- Add notification badge on bell icon
- Guard job start: check punch-in status before allowing EnRoute

#### [MODIFY] [screens/dashboard_tab.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/screens/dashboard_tab.dart)

- Add tab bar: Today, Upcoming, In Progress, Completed, All
- Add search bar for job ID / outlet name
- Add filter bottom sheet: outlet, job type, status, date

#### [MODIFY] [job_details_screen.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/screens/job_details_screen.dart)

- Remove `Accepted` state handling (direct Assigned → EnRoute)
- Remove `OnHold` button (or keep but align with server)
- Add completion outcome selector (Full/Partial/Incomplete dialog before AwaitingConfirmation)
- Add work timer display during InProgress state
- Add name confirmation step (pre-filled, editable text field before Start Work)
- Auto-open Google Maps on EnRoute transition

#### [MODIFY] [auth_provider.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/providers/auth_provider.dart)

- Fix `checkAuth()` — call `/api/mobile/auth/me` to get real user data instead of mocked
- Add refresh token support
- Add biometric auth on subsequent logins

#### [NEW] [services/offline_service.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/services/offline_service.dart)

- Cache jobs list, checklists to local storage (Hive)
- Queue status updates and media uploads when offline
- Sync on reconnect with retry logic
- Connectivity indicator widget

#### [NEW] [services/background_location_service.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/services/background_location_service.dart)

- Start 5-minute interval location pings after punch-in
- POST to `/api/mobile/location/ping`
- Stop on punch-out

#### [NEW] [screens/notifications_screen.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/screens/notifications_screen.dart)

- List of notifications with read/unread styling
- Tap to navigate to relevant job
- Pull to refresh

#### [MODIFY] [profile_screen.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/screens/profile_screen.dart)

- Change photo picker from gallery → camera only (`ImageSource.camera`)
- Add lifetime avg rating display
- Add last 10 job ratings list
- Add rating trend mini chart

#### [MODIFY] [checklist_screen.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/screens/checklist_screen.dart)

- Remove debug info (line 237-239)
- Add video capture support (max 60s, 3 clips) when `requiredMediaType == 'video'`
- Add audio recording support (max 2 min) when `requiredMediaType == 'audio'`

---

### Phase 5: Web Portal Enhancements

---

#### [NEW] [components/jobs/kanban-board.tsx](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/components/jobs/kanban-board.tsx)

- Kanban board component grouped by all `JobState` values
- Drag-and-drop between columns (state transitions)
- Job cards with outlet, tech, priority badge

#### [MODIFY] [(portal)/jobs/page.tsx](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/%5Blocale%5D/(portal)/jobs/page.tsx)

- Add Kanban/List view toggle
- Add job type and status filter dropdowns
- Add internal/external toggle

#### [NEW] [api/outlets/import/route.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/outlets/import/route.ts)

- POST: Accept CSV file, parse, validate, bulk-create outlets
- Downloadable CSV template endpoint

#### [NEW] [api/reports/export/route.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/reports/export/route.ts)

- GET: Generate CSV/Excel from reports data with all current filters

#### [MODIFY] [(portal)/reports/page.tsx](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/%5Blocale%5D/(portal)/reports/page.tsx)

- Add job type and status filter dropdowns
- Wire CSV download button to new export API

#### [NEW] [components/shared/notification-bell.tsx](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/components/shared/notification-bell.tsx)

- Bell icon with unread badge
- Dropdown with notification list
- Mark as read on click
- "View All" link

---

### Phase 6: Media Storage + OCR

---

#### [NEW] [lib/storage.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/lib/storage.ts)

- `uploadFile(file, path)` → saves to `private-uploads/` (or S3 when configured)
- `getSignedUrl(path)` → returns time-limited URL (crypto-signed query param)
- `deleteFile(path)`

#### [NEW] [api/media/[...path]/route.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/media/%5B...path%5D/route.ts)

- Serves files from `private-uploads/` with signature validation
- Replaces direct `public/uploads` access

#### [MODIFY] [users.ts (actions)](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/actions/users.ts)

- Replace `writeFile` to `public/uploads` with `uploadFile` to `private-uploads/`
- Return signed URLs instead of direct paths

#### [MODIFY] [ocr/route.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/ocr/route.ts)

- Replace mock with pluggable provider interface
- Add `OCR_PROVIDER` env var (`google_vision` | `aws_textract` | `mock`)
- Store raw OCR JSON in `ExternalTechnician.ocrRawJson`

---

### Phase 7: Non-Functional + Remaining

---

#### [NEW] [api/mobile/punch/route.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/mobile/punch/route.ts)

- POST: Punch in (create Punch record, start location tracking)
- PATCH: Punch out (update punchOutAt, stop tracking)
- GET: Current punch status for today

#### [NEW] [api/mobile/location/ping/route.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/mobile/location/ping/route.ts)

- POST: Record location ping (only accepted if user is punched in)

#### [NEW] [api/mobile/auth/me/route.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/app/api/mobile/auth/me/route.ts)

- GET: Return real user data (fixes mocked `checkAuth()`)
- Include role, name, email, profilePhotoUrl, outletId, ratingAvg

#### [MODIFY] [login_screen.dart](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/mobile-app/lib/screens/login_screen.dart)

- No phone OTP login changes (would need SMS provider first) — stub UI with "Coming Soon"

#### Data retention policy:
- [NEW] [scripts/data-retention.ts](file:///c:/PROJECTS/CURRENT_DEVELOPMENT/Technician-Alignment/web-app/scripts/data-retention.ts)
  - Cron-compatible script: delete `LocationPing` > 90 days, anonymize `ExternalTechnician` after job completion + 90 days

---

## Verification Plan

### Automated Tests

After each phase:
```bash
cd web-app && npx prisma migrate dev --name phase_N  # Schema migration
cd web-app && npx prisma generate                     # Client regeneration
cd web-app && npm run build                           # Type-check + build
cd mobile-app && flutter analyze                      # Dart static analysis
```

### Manual Verification
- **Phase 1:** Verify migration applies cleanly, check Prisma Studio for new tables
- **Phase 2:** Test state transitions via mobile API (curl/Postman), verify Sub-Admin cannot access out-of-scope outlets
- **Phase 3:** Test notification triggers by creating a job and checking the `Notification` table + console output
- **Phase 4:** Build and run Flutter app, verify new screens render, test offline caching
- **Phase 5:** Test Kanban board in browser, test CSV import/export
- **Phase 6:** Test file upload → signed URL → file serve cycle
- **Phase 7:** Test punch-in/out API, verify location pings stored

### Browser Testing
- Test Kanban drag-and-drop
- Test notification bell component
- Test CSV import flow
- Test reports export
