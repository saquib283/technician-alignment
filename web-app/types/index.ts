export type Role = 'admin' | 'hr' | 'sub_admin' | 'operations' | 'outlet' | 'internal_technician' | 'external_technician' | 'vendor';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  active: boolean;
  
  // Role-specific fields
  outletId?: string; // For role = 'outlet'
  scopedOutletIds?: string[]; // For role = 'sub_admin'
  
  // Technician specific fields
  employeeId?: string;
  skills?: string[]; // Array of JobType IDs
  homeBaseLat?: number;
  homeBaseLong?: number;
  idProofUrl?: string;
  profilePhotoUrl?: string;
  joiningDate?: string; // ISO date string

  // Vendor specific fields
  vendorId?: string;
}

export interface OperatingHours {
  start: string; // "HH:mm"
  end: string;   // "HH:mm"
  closed: boolean;
}

export type WeekDays = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

export interface Outlet {
  id: string;
  name: string;
  code: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  lat: number;
  long: number;
  contactPerson: string;
  primaryPhone: string;
  secondaryPhone?: string;
  email: string;
  operatingHours: Record<WeekDays, OperatingHours>;
  geoFenceRadius: number; // default 100m
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface JobType {
  id: string;
  name: string;
  description: string;
}

export type MediaType = 'none' | 'image' | 'video' | 'audio' | 'any';

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  isMandatory: boolean;
  requiredMedia: MediaType;
  sortOrder?: number;
  status: 'pending' | 'completed' | 'skipped';
  notes?: string;
  completedAt?: string;
  completedBy?: string;
}

export type JobPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type JobState = 
  | 'Created' 
  | 'Assigned' 
  | 'EnRoute' 
  | 'OnSite' 
  | 'InProgress' 
  | 'OnHold'
  | 'AwaitingConfirmation' 
  | 'Completed'
  | 'Cancelled'
  // External paths
  | 'QRIssued'
  | 'Onboarded'
  | 'AwaitingRating';

export interface JobEvent {
  id: string;
  jobId: string;
  timestamp: string;
  actorId: string; // User ID
  eventType: string; // e.g., 'state_changed', 'media_uploaded', 'otp_requested'
  lat?: number;
  long?: number;
}


export interface ExternalTechnician {
  name: string;
  phone: string;
  alternateContact?: string;
  address?: string;
  workSpecialization?: string;
  idType?: string;
  idNumber?: string;
  selfieUrl?: string;
}

export interface Job {
  id: string;
  outletId: string;
  jobTypeId: string;
  priority: JobPriority;
  scheduledStart: string; // ISO DateTime
  scheduledEnd: string;   // ISO DateTime
  description: string;
  state: JobState;
  isExternal: boolean;
  isOverdue?: boolean;
  actualDuration?: number;
  estimatedTravelTimeMins?: number;
  
  technicianId?: string; // Internal technician ID
  
  // Relations
  outlet?: { id: string; name: string; code: string; address?: string; city?: string };
  jobType?: { id: string; name: string };
  technician?: { id: string; name: string; profilePhotoUrl?: string | null };
  externalTechnician?: ExternalTechnician;
  
  mediaIds?: string[];
  tasks?: TaskItem[];
  
  rating?: number;
  ratingComment?: string;
  vendorId?: string | null;
  completionOutcome?: string;
  completionNotes?: string;
  
  externalTicketId?: number | null;
  externalTicketNo?: string | null;

  startOtp?: string;
  happyCode?: string;
  unhappyCode?: string;
  onboardToken?: string;
  
  createdAt: string;
  createdBy: string;
  createdByUser?: { role: string };
  updatedAt: string;
  events?: JobEvent[];
}

export type ServiceRequestStatus = 'PendingApproval' | 'Approved' | 'Rejected';

export interface ServiceRequest {
  id: string;
  outletId: string;
  jobTypeId: string;
  description: string;
  urgency: JobPriority;
  preferredStart: string;
  preferredEnd: string;
  preferenceNote?: string;
  status: ServiceRequestStatus;
  rejectionReason?: string;
  attachmentIds?: string[];
  createdAt: string;
}

export interface MediaAsset {
  id: string;
  url: string;
  type: 'image' | 'video' | 'audio' | 'document';
  uploadedAt: string;
  uploadedBy: string; // User ID
}
