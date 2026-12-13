export type UserRole = 'client' | 'professional' | 'business' | 'admin';
export type AccountStatus = 'active' | 'pending' | 'suspended';
export type ProfessionCategory = 'lawyer' | 'notary' | 'bailiff';
export type VerificationStatus =
  | 'not_submitted'
  | 'pending'
  | 'under_review'
  | 'more_info_required'
  | 'approved'
  | 'rejected'
  | 'suspended'
  | 'expired';

export type RequestStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'awaiting_professional'
  | 'accepted'
  | 'declined'
  | 'appointment_requested'
  | 'appointment_confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'closed';

export type AppointmentStatus =
  | 'requested'
  | 'confirmed'
  | 'rescheduled'
  | 'cancelled'
  | 'completed'
  | 'no_show';

export type DocumentStatus =
  | 'uploaded'
  | 'awaiting_review'
  | 'reviewed'
  | 'revision_requested'
  | 'final'
  | 'archived';

export type BusinessMemberRole = 'owner' | 'admin' | 'employee' | 'read_only';

export interface UserAccount {
  uid: string;
  displayName: string;
  role: UserRole;
  accountStatus: AccountStatus;
  preferredLanguage: 'fr' | 'ar' | 'en';
  businessId?: string;
  theme?: 'light' | 'dark';
  createdAt: unknown;
  updatedAt: unknown;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  phone?: string;
  wilayaCode?: string;
  city?: string;
  notifyEmail?: boolean;
  notifyInApp?: boolean;
  updatedAt: unknown;
}

export interface Wilaya {
  code: string;
  nameFr: string;
  nameAr: string;
  nameEn: string;
  lat: number;
  lng: number;
  cities: string[];
}

export interface SpecialtyItem {
  id: string;
  code: string;
  profession: ProfessionCategory;
  labelFr: string;
  labelAr: string;
  labelEn: string;
  isActive: boolean;
  updatedAt?: unknown;
}

export interface ProfessionalProfile {
  id: string;
  userId: string;
  category: ProfessionCategory;
  fullName: string;
  officeName: string;
  wilayaCode: string;
  city: string;
  lat?: number;
  lng?: number;
  specialties: string[];
  languages: ('fr' | 'ar' | 'en')[];
  bio?: string;
  portfolioSummary?: string;
  avatarUrl?: string;
  originalLang?: 'fr' | 'ar' | 'en';
  officeAddress?: string;
  officePhone?: string;
  whatsappNumber?: string;
  consultationFee?: string;
  workingHours?: string;
  experienceYears?: number;
  casesWon?: number;
  socialLinks?: {
    linkedin?: string;
    facebook?: string;
    website?: string;
  };
  remoteAvailable?: boolean;
  inPersonAvailable?: boolean;
  registrationNumber?: string;
  chamberOrBarName?: string;
  evidenceSummary?: string;
  reviewReason?: string;
  verificationStatus: VerificationStatus;
  verifiedAt?: string;
  isPublished: boolean;
  isDemoExample?: boolean;
  availabilitySlots?: string[];
  isAvailable?: boolean;
  subscriptionStatus?: 'active' | 'pending' | 'expired';
  subscriptionPaidAmount?: number; // e.g. 7900 DA yearly
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReviewItem {
  id: string;
  professionalId?: string;
  clientUserId?: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: unknown;
}

export interface ProfessionalVerification {
  id: string;
  userId: string;
  profId: string;
  category: ProfessionCategory;
  registrationNumber: string;
  chamberOrBarName: string;
  evidenceSummary?: string;
  identityConfirmed?: boolean;
  officeProofRef?: string;
  checklistCompleted?: boolean;
  status: VerificationStatus;
  reviewerId?: string;
  reviewDate?: string;
  reviewReason?: string;
  auditHistory?: string[];
  submittedAt?: unknown;
  updatedAt?: unknown;
}

export interface LegalRequest {
  id: string;
  clientUid: string;
  clientName?: string;
  businessId?: string;
  department?: string;
  category: ProfessionCategory;
  specialty: string;
  wilayaCode: string;
  city?: string;
  title: string;
  description: string;
  originalLang?: 'fr' | 'ar' | 'en';
  preferredContactMethod?: 'messaging' | 'appointment' | 'phone';
  mode: 'remote' | 'in_person';
  assignedProfessionalUid?: string;
  assignedProfessionalId?: string;
  assignedProfessionalName?: string;
  status: RequestStatus;
  statusHistory?: string[];
  expiresAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Appointment {
  id: string;
  requestId: string;
  clientUid: string;
  professionalUid: string;
  clientName?: string;
  professionalName?: string;
  businessId?: string;
  scheduledAt: string;
  timezone: string;
  mode: 'remote' | 'in_person';
  locationOrLink?: string;
  notes?: string;
  status: AppointmentStatus;
  confirmedByClient?: boolean;
  confirmedByProfessional?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Conversation {
  id: string;
  requestId: string;
  clientUid: string;
  professionalUid: string;
  clientName?: string;
  professionalName?: string;
  subject?: string;
  archivedByClient?: boolean;
  archivedByProfessional?: boolean;
  lastMessagePreview?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Message {
  id: string;
  senderUid: string;
  senderName: string;
  body: string;
  attachmentDocId?: string;
  attachmentName?: string;
  readByClient?: boolean;
  readByProfessional?: boolean;
  createdAt?: unknown;
}

export interface DocumentRecord {
  id: string;
  ownerUid: string;
  ownerName?: string;
  requestId?: string;
  businessId?: string;
  folder?: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256?: string;
  status: DocumentStatus;
  sharedWithUids: string[];
  revokedUids: string[];
  version?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DocumentAccessLog {
  id: string;
  actorUid: string;
  actorName: string;
  action: 'upload' | 'view' | 'download' | 'permission_change' | 'revoke' | 'status_change';
  createdAt?: unknown;
}

export interface BusinessWorkspace {
  id: string;
  ownerUid: string;
  companyName: string;
  legalForm?: string;
  rcNumber?: string;
  nifNumber?: string;
  wilayaCode: string;
  city?: string;
  industry?: string;
  subscriptionPlan?: string;
  subscriptionStatus?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BusinessMember {
  id: string;
  businessId: string;
  userUid: string;
  email: string;
  displayName: string;
  role: BusinessMemberRole;
  assignedRequestIds?: string[];
  status: 'invited' | 'active' | 'revoked';
  invitedBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationItem {
  id: string;
  recipientUid: string;
  type: string;
  title: string;
  body: string;
  linkPath?: string;
  isRead: boolean;
  createdAt?: unknown;
}

export interface FeatureFlag {
  id: string;
  key: string;
  enabled: boolean;
  requiresLegalReview: boolean;
  legalReviewApproved: boolean;
  approvedBy?: string;
  description?: string;
  updatedAt?: unknown;
}

export interface Complaint {
  id: string;
  authorUid: string;
  targetUid?: string;
  targetType?: string;
  subject: string;
  details: string;
  status: 'open' | 'under_review' | 'resolved' | 'dismissed';
  resolutionNote?: string;
  assignedAdminUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail?: string;
  action: string;
  targetCollection: string;
  targetId?: string;
  details?: string;
  createdAt?: unknown;
}
