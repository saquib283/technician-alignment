import fs from 'fs';
import path from 'path';
import { translateTextBatch } from '../lib/ai/translator';
import * as dotenv from 'dotenv';
dotenv.config();

const newDispatchKeys = {
  // General & Stepper
  "dispatchCenter": "Dispatch Center",
  "dispatchDesc": "Map operational tickets to workforce jobs securely and efficiently.",
  "selectTicket": "Select Ticket",
  "reviewDetails": "Review Details",
  "configureAssignment": "Configure Assignment",
  "dispatch": "Dispatch",
  
  // Step 1: Locate
  "selectATicket": "Select a Ticket",
  "latestTickets": "Latest Tickets",
  "searchPlaceholder": "Search ID, title, or customer...",
  "searchDesc": "Search for a ticket number, title, or customer from the recent queue.",
  "allStatus": "All Status",
  "open": "Open",
  "closed": "Closed",
  "reOpen": "Re-open",
  "flagged": "Flagged",
  "allPriority": "All Priority",
  "high": "High",
  "medium": "Medium",
  "low": "Low",
  "urgent": "Urgent",
  "fetchingTickets": "Fetching active tickets...",
  "noTicketsFound": "No tickets found",
  "adjustSearch": "Try adjusting your search query or filters.",
  "ticketId": "Ticket ID",
  "title": "Title",
  "customer": "Customer",
  "status": "Status",
  "priority": "Priority",
  "date": "Date",
  "action": "Action",
  "showing": "Showing",
  "of": "of",
  "tickets": "tickets",
  "previous": "Previous",
  "next": "Next",
  "unknown": "Unknown",
  
  // Step 2: Review
  "fetchingDetails": "Fetching ticket details...",
  "jobAlreadyExists": "Job Already Exists",
  "jobsAlreadyExist": "Jobs Already Exist",
  "jobsAlreadyExistDesc": "The following jobs were already created for this ticket. Proceeding will create an additional job.",
  "description": "Description",
  "noDescription": "No description provided.",
  "attachments": "Attachments",
  "ticketTimeline": "Ticket Timeline",
  "customerSystem": "Customer / System",
  "noContent": "No content provided.",
  "details": "Details",
  "name": "Name",
  "email": "Email",
  "submitted": "Submitted",
  "back": "Back",
  "proceedToConfigure": "Proceed to Configure",
  "na": "N/A",
  
  // Step 3: Configure
  "jobConfiguration": "Job Configuration",
  "jobConfigDesc": "Set up the job parameters and assign a technician.",
  "targetOutlet": "Target Outlet",
  "selectOutlet": "Select an outlet",
  "required": "Required",
  "jobType": "Job Type",
  "category": "Category",
  "createNewJobType": "Create new job type...",
  "scheduledStart": "Scheduled Start",
  "scheduledEnd": "Scheduled End",
  "selectStartDate": "Select start date & time",
  "selectEndDate": "Select end date & time",
  "technicianRequiredFor": "Technician required for",
  "assignedTechnician": "Assigned Technician",
  "internalTechnician": "Internal Technician",
  "externalTechnician": "External Technician",
  "vendor": "Vendor",
  "selectTechnician": "Select a technician...",
  "conflict": "Conflict",
  "noRating": "No rating",
  "doneThisWeek": "done this week",
  "activeToday": "active today",
  "overlapScheduleConflicts": "Overlap Schedule Conflicts:",
  "at": "at",
  "noInternalTechAvailable": "No internal technician is currently available.",
  "toBeDetermined": "To Be Determined",
  "toBeDeterminedDesc": "You do not need to assign an external technician right now. Once the job is created, an onboarding link will be generated for the technician to self-register and accept the job.",
  "selectVendor": "Select a vendor organization...",
  "registerNewVendor": "Register new vendor organization...",
  "noVendorsRegistered": "No vendors are currently registered.",
  "registerVendor": "Register Vendor",
  "vendorOrganization": "Vendor Organization",
  "techMustBeSelected": "A technician must be selected to proceed.",
  "jobInstructions": "Job Instructions",
  "provideClearInstructions": "Provide clear instructions for the technician.",
  "analyzing": "Analyzing...",
  "autoFillAi": "Auto-fill with AI",
  "describeProblem": "Describe the problem or tasks...",
  "taskListOptional": "Task List (Optional)",
  "configureSpecificTasks": "Configure specific tasks for the technician to complete on-site.",
  "addTask": "Add Task",
  "taskTitle": "Task Title",
  "taskTitlePlaceholder": "e.g. Check compressor pressure",
  "taskDescription": "Task Description",
  "taskDescPlaceholder": "Any additional details...",
  "mandatoryTask": "Mandatory Task",
  "requiredMedia": "Required Media:",
  "none": "None",
  "imagePhoto": "Image / Photo",
  "video": "Video",
  "audio": "Audio",
  "anyMedia": "Any Media",
  "noTasksConfigured": "No tasks configured. The technician will rely solely on the Job Instructions.",
  "reviewDispatch": "Review & Dispatch",
  
  // Step 4: Dispatch
  "jobDispatched": "Job Dispatched",
  "jobDispatchedDesc": "The ticket was successfully mapped and the assignee has been notified.",
  "alignAnotherTicket": "Align Another Ticket",
  "confirmDispatch": "Confirm Dispatch",
  "confirmDispatchDesc": "Please review the job parameters before finalizing the dispatch.",
  "targetTicket": "Target Ticket",
  "destination": "Destination",
  "locationDetails": "Location Details",
  "configuredTasks": "configured tasks",
  "configuredTask": "configured task",
  "assignee": "Assignee",
  "schedule": "Schedule",
  "asSoonAsPossible": "As soon as possible",
  "until": "Until",
  "processing": "Processing...",
  "dispatchJob": "Dispatch Job"
};

async function run() {
  const messagesDir = path.join(process.cwd(), 'messages');
  
  // Read existing files
  const enPath = path.join(messagesDir, 'en.json');
  const hiPath = path.join(messagesDir, 'hi.json');
  const urPath = path.join(messagesDir, 'ur.json');

  const en = JSON.parse(fs.readFileSync(enPath, 'utf-8'));
  const hi = JSON.parse(fs.readFileSync(hiPath, 'utf-8'));
  const ur = JSON.parse(fs.readFileSync(urPath, 'utf-8'));

  // Update English
  en.DispatchCenter = { ...en.DispatchCenter, ...newDispatchKeys };
  
  fs.writeFileSync(enPath, JSON.stringify(en, null, 2));

  // Translate to Hindi
  console.log('Translating to Hindi...');
  const hiTrans = await translateTextBatch(newDispatchKeys, 'hi');
  
  hi.DispatchCenter = { ...hi.DispatchCenter, ...hiTrans };
  fs.writeFileSync(hiPath, JSON.stringify(hi, null, 2));

  // Translate to Urdu
  console.log('Translating to Urdu...');
  const urTrans = await translateTextBatch(newDispatchKeys, 'ur');

  ur.DispatchCenter = { ...ur.DispatchCenter, ...urTrans };
  fs.writeFileSync(urPath, JSON.stringify(ur, null, 2));

  console.log('Done!');
}

run();
