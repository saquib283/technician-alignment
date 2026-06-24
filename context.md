# Technician Alignment App - Full Context for Design Agents

This document provides comprehensive architectural, functional, and design context for the Technician Alignment application. It is intended to be used by AI agents to ensure consistency and adherence to established UX patterns when proposing or implementing new features.

## 1. System Overview
A modern Field Service Management (FSM) system comprising a **Next.js (React) Web App** for administration, dispatching, and reporting, and a **Flutter Mobile App** built specifically for field technicians.

The primary goal of the mobile app is to minimize cognitive load, allowing technicians to focus on physical work rather than fighting a digital interface. It emphasizes "Thumb Zone" usability, high-contrast outdoor readability, and proactive context surfacing.

## 2. Core Backend Entities (Prisma Schema)
The backend architecture revolves around several key relational entities:
- **User (Technician):** Has role-based access, location tracking (`homeBaseLat`, `lastLocationLat`), skills mapping, and tracks employment metrics like `hourlyRate`.
- **Job:** The central work order. Tracks `state` (Created, Assigned, EnRoute, OnSite, InProgress, Completed), `priority`, scheduled times, and SLA status (`isOverdue`).
- **Outlet:** The physical location of a job, featuring strict geo-fencing capabilities (`geoFenceRadius`, `geoFencePolygon`) to verify a technician's physical presence on-site.
- **TaskItem:** Checklist items associated with a job that the technician must complete. These can enforce mandatory photo/video evidence (`requiredMedia`).
- **JobTimeEntry & Punch:** `Punch` handles daily timesheet clock-ins, while `JobTimeEntry` tracks specific time spent working on an individual job.
- **ExternalTechnician & Vendor:** Infrastructure for subcontracting work outside the internal workforce.

## 3. Mobile App (Flutter) Structure
- **State Management:** `Provider` (e.g., `AuthProvider` for session management).
- **Navigation:** Main shell uses an `IndexedStack` with a custom bottom navigation bar (`TechnicianBottomNavBar`).
- **Theming:** Centralized in `utils/theme_constants.dart`. The app strictly supports both Light and Dark modes. 

## 4. Key Mobile Screens & Flows
### The Dashboard (`dashboard_tab.dart`)
The dashboard is the central hub and follows a highly curated layout:
1. **Duty Status Header:** A glassmorphic/elevated surface showing if the technician is "On Duty" or "Off Duty," alongside quick-action buttons (Attendance, Reports).
2. **Performance Metrics Grid:** A horizontal layout of "Stat Chips" (Completion Rate, Weekly Hours, Overdue Count) driven by a dedicated backend analytics API.
3. **Urgent Action Banners:** Proactive UI elements (e.g., a light-red warning box) that *only* appear when immediate attention is required (e.g., SLA breaches/Overdue jobs).
4. **Job Feed:** 
   - **New Jobs First:** Unacknowledged or recently assigned jobs are always pinned to the top of the feed.
   - **Active Jobs Second:** Jobs currently in progress follow.
   - **Completed Jobs:** Recently completed jobs have been removed from the home screen entirely to reduce clutter.

### Execution Screens
- **Job Details (`job_details_screen.dart`):** The operational core where technicians progress the job state (EnRoute -> OnSite -> InProgress -> Completed). It integrates the checklist (`checklist_screen.dart`), expense logging, and media uploads.
- **Attendance (`punch_screen.dart`):** Dedicated screen for daily timesheets.

## 5. UI/UX Design Directives for Agents
When designing or modifying the UI, adhere to these strict visual guidelines:

1. **Elevated Card Strategy:** Do not use harsh, full-outline borders for primary cards. Use clean white (or dark grey in dark mode) surfaces with soft `BoxShadow` (e.g., `blurRadius: 10, offset: Offset(0, 4)`).
2. **Left-Edge Status Indicators:** To reduce text clutter, use a thick (6px) solid color bar on the left edge of cards to indicate status instantly:
   - **Blue:** New / Assigned
   - **Orange/Amber:** Active / In Progress
   - **Green:** Completed
3. **Rich Badges over Plain Text:** Do not use plain text for warnings or statuses. Enclose alerts (like "OVERDUE") in a lightly tinted background with a matching bold icon.
4. **Contextual Disclosure:** Hide complex information (like full job descriptions or sub-tasks) until the user taps into the specific `JobDetailsScreen`. The dashboard should only show Location, Time, Title, and urgent alerts.
5. **Modern Iconography:** Pair text data with subtle icons (e.g., `Icons.location_on_rounded`, `Icons.schedule_rounded`) using muted grey colors (`Colors.grey.shade500`) to create visual anchors.
