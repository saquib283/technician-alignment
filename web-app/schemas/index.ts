import { z } from 'zod';

export const RoleSchema = z.enum(['admin', 'sub_admin', 'operations', 'outlet', 'internal_technician']);

export const UserSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Phone must be at least 10 digits'),
  role: RoleSchema,
  active: z.boolean().default(true),

  outletId: z.string().optional().nullable(),
  scopedOutletIds: z.array(z.string()).optional().nullable(),
  
  employeeId: z.string().optional().nullable(),
  skills: z.array(z.string()).optional().nullable(),
  homeBaseLat: z.number().optional().nullable(),
  homeBaseLong: z.number().optional().nullable(),
  idProofUrl: z.string().optional().or(z.literal('')).nullable(),
  profilePhotoUrl: z.string().optional().or(z.literal('')).nullable(),
  joiningDate: z.string().optional().nullable(),
});

export const OperatingHoursSchema = z.object({
  start: z.string().regex(/^([01]\d|2[0-3]):?([0-5]\d)$/, 'Invalid time format'),
  end: z.string().regex(/^([01]\d|2[0-3]):?([0-5]\d)$/, 'Invalid time format'),
  closed: z.boolean(),
});

export const WeekDaysSchema = z.enum(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']);

export const OutletSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Name is required'),
  code: z.string().min(1, 'Code is required'),
  address: z.string().min(1, 'Address is required'),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  pincode: z.string().min(1, 'Pincode is required'),
  lat: z.coerce.number().min(-90).max(90),
  long: z.coerce.number().min(-180).max(180),
  contactPerson: z.string().min(1, 'Contact person is required'),
  primaryPhone: z.string().min(10, 'Primary phone must be at least 10 digits'),
  secondaryPhone: z.string().optional(),
  email: z.string().email('Invalid email address'),
  operatingHours: z.record(WeekDaysSchema, OperatingHoursSchema),
  geoFenceRadius: z.coerce.number().min(1).default(100),
  active: z.boolean().default(true),
});

export const MediaTypeSchema = z.enum(['none', 'image', 'video', 'audio', 'any']);

export const TaskItemSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  isMandatory: z.boolean().default(false),
  requiredMedia: MediaTypeSchema.default('none'),
  sortOrder: z.number().default(0),
});

export const JobTypeSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Name is required'),
  description: z.string().min(1, 'Description is required'),
  allowedRoles: z.array(RoleSchema),
});

export const JobPrioritySchema = z.enum(['Low', 'Medium', 'High', 'Urgent']);
export const JobStateSchema = z.enum([
  'Created', 'Assigned', 'EnRoute', 'OnSite', 'InProgress', 
  'AwaitingConfirmation', 'Completed', 'QRIssued', 'Onboarded', 'AwaitingRating'
]);

export const ExternalTechnicianSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  phone: z.string().min(10, 'Phone must be at least 10 digits'),
  alternateContact: z.string().optional(),
  address: z.string().optional(),
  companyName: z.string().optional(),
  workSpecialization: z.string().min(1, 'Specialization is required'),
  idType: z.string().optional(),
  idNumber: z.string().min(1, 'ID Number is required'),
  selfieUrl: z.string().optional(),
  idPhotoUrl: z.string().optional(),
});

export const JobSchema = z.object({
  id: z.string().optional(),
  outletId: z.string().min(1, 'Outlet is required'),
  jobTypeId: z.string().min(1, 'Job Type is required'),
  priority: JobPrioritySchema,
  scheduledStart: z.string().min(1, 'Scheduled start time is required'),
  scheduledEnd: z.string().min(1, 'Scheduled end time is required'),
  description: z.string().min(1, 'Description is required'),
  state: JobStateSchema.default('Created'),
  isExternal: z.boolean().default(false),
  
  technicianId: z.string().optional(),
  externalTechnician: ExternalTechnicianSchema.optional(),
  amcContractId: z.string().optional(),
  vendorId: z.string().optional(),
  
  mediaIds: z.array(z.string()).optional(),
}).refine(data => {
  if (data.scheduledStart && data.scheduledEnd) {
    return new Date(data.scheduledEnd) > new Date(data.scheduledStart);
  }
  return true;
}, {
  message: "Scheduled end time must be after start time",
  path: ["scheduledEnd"]
});

export const ServiceRequestStatusSchema = z.enum(['PendingApproval', 'accepted', 'Rejected']);

export const ServiceRequestSchema = z.object({
  id: z.string().optional(),
  outletId: z.string().min(1, 'Outlet is required'),
  jobTypeId: z.string().min(1, 'Job Type is required'),
  description: z.string().min(1, 'Description is required'),
  urgency: JobPrioritySchema,
  preferredStart: z.string().optional(),
  preferredEnd: z.string().optional(),
  preferenceNote: z.string().optional(),
  status: ServiceRequestStatusSchema.default('PendingApproval'),
  rejectionReason: z.string().optional(),
  attachmentIds: z.array(z.string()).optional(),
});

export const LoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const AMCSchema = z.object({
  id: z.string().optional(),
  outletId: z.string().min(1, 'Outlet is required'),
  vendorId: z.string().optional().nullable(),
  contractName: z.string().optional(),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  contractValue: z.coerce.number().optional().nullable(),
  totalServices: z.coerce.number().min(1, 'Total services must be at least 1'),
  terms: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(['Active', 'Expired', 'Suspended', 'Cancelled']).default('Active'),
}).refine(data => {
  if (data.startDate && data.endDate) {
    return new Date(data.endDate) > new Date(data.startDate);
  }
  return true;
}, {
  message: "End date must be after start date",
  path: ["endDate"]
});

export const VendorSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Vendor name is required'),
  contactPerson: z.string().optional().nullable(),
  email: z.string().email('Invalid email').optional().or(z.literal('')).nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  gstNumber: z.string().optional().nullable(),
  active: z.boolean().default(true),
});

export const PaymentSchema = z.object({
  amount: z.coerce.number().min(0.01, 'Amount must be greater than 0'),
  paymentMethod: z.enum(['Cash', 'BankTransfer', 'UPI', 'Cheque', 'Other']),
  paidBy: z.string().optional(),
  referenceNumber: z.string().optional(),
  paymentDate: z.string().optional(),
  remarks: z.string().optional(),
});

export const InvoiceTypeSchema = z.enum([
  'ServiceInvoice', 'AMCInvoice', 'MaterialInvoice',
  'WorkCompletionBill', 'ExpenseReceipt', 'PaymentProof',
  'VendorInvoice', 'Other'
]);

