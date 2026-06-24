# Ticketing System API Reference

## GET `/tickets`
Fetch list of tickets. Results return all live tickets in the system (master/global access).

**Query Parameters (Optional):**
* `status` (string / int): Filter by status: 1 (Open), 2 (Closed), 3 (Re-open), 4 (Flagged) or names: open, closed.
* `priority` (string / int): Filter by priority: 1 (High), 2 (Medium), 3 (Low) or names: high, medium, low.
* `search` (string): Keyword search on ticket number and title. *(Note: Does not search by database ID).*
* `per_page` (int): Number of results per page (Default: 15).

**cURL Example:**
```bash
curl -X GET "https://tickets.mysteryrooms.work/api/v1/tickets?status=open" \
  -H "Authorization: Bearer YOUR_API_TOKEN" \
  -H "Accept: application/json"
```

---

## GET `/tickets/{id}`
Get full details of a specific ticket, including replies, comment files/attachments, and assignees.

**Path Parameters:**
* `id` (integer): The unique ticket database ID (e.g. 14).

**cURL Example:**
```bash
curl -X GET "https://tickets.mysteryrooms.work/api/v1/tickets/14" \
  -H "Authorization: Bearer YOUR_API_TOKEN" \
  -H "Accept: application/json"
```

---

## POST `/tickets/{ticketId}/technician-update`
Submit an update from the Technician App for a specific ticket. Supports text, images, videos, files, and custom metadata. The update will appear in the "Technician App" sub-tab on the ticket details page.

**Path Parameters:**
* `ticketId` (integer): The ticket database ID (Master Ticket ID).

**Body Fields (multipart/form-data):**
* `title` (string, Optional*): Short title or summary of the update.
* `content` (string, Optional*): Detailed text content, notes, or description from the technician.
* `files[]` (file, multiple, Optional*): One or more file uploads — images, videos, PDFs, documents, etc.
* `technician_name` (string, Optional): Name of the technician submitting the update.
* `technician_id` (string, Optional): External technician ID from the calling app.
* `source_app` (string, Optional): Name/identifier of the calling application (e.g. "Technician Mobile App").
* `metadata` (JSON string, Optional): Any extra metadata as a JSON string, e.g. `{"location": "Floor 2", "equipment": "AC Unit"}`

*\* At least one of title, content, or files[] must be provided.*

**cURL Example (Text only):**
```bash
curl -X POST "https://tickets.mysteryrooms.work/api/v1/tickets/415/technician-update" \
  -H "Authorization: Bearer YOUR_API_TOKEN" \
  -H "Accept: application/json" \
  -F "title=AC Unit Repaired" \
  -F "content=Replaced the compressor and recharged the refrigerant. Unit is now cooling properly." \
  -F "technician_name=Rajesh Kumar" \
  -F "technician_id=TECH-042" \
  -F "source_app=Technician Mobile App"
```

---

## GET `/departments`
Fetch the list of active support departments configured in the system. Use the returned department id when creating new support tickets.

**cURL Example:**
```bash
curl -X GET "https://tickets.mysteryrooms.work/api/v1/departments" \
  -H "Authorization: Bearer YOUR_API_TOKEN" \
  -H "Accept: application/json"
```
