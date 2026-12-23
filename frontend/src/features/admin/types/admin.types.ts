import { DoctorStatus } from '../../doctor/types/doctor.types';

export interface AdminLoginRequest {
    email: string;
    password: string;
}


export interface IUserMappedData {
    _id: string;
    userId: string;
    name: string;
    email: string;
    role: string;
    isBlocked: boolean;
    isDeleted: boolean;
    isVerified: boolean;
    imageUrl?: string;
    mobileNumber?: string;
    createdAt?: Date;
}


export interface getMappedUsersResponse {
    users: IUserMappedData[];
    totalUsers: number;
    totalPages: number;
}

export interface IDoctorMappedData {
      _id:    string;
  userId: string;

  name:       string;
  email:      string;
  phone?:     string;
  imageUrl?:  string;
  isBlocked:  boolean;
  isDeleted:  boolean;
  isVerified: boolean;

  fullName:           string;
  specialization:     string;
  qualification:      string;
  experience:         number;
  registrationNumber: string;
  consultationFee:    number;
  clinicName:         string;
  clinicAddress:      string;
  availability: {
    days:      string[];
    startTime: string;
    endTime:   string;
  };
  profileImage: string,
  status:               DoctorStatus;
  rejectionReason?:     string;
  verificationRemarks?: string;
  verifiedBy?:          string;
  verifiedAt?:          Date;
  createdAt?:           Date;

  // ← S3 keys (not presigned URLs)
  degreeCertificateKey?:       string;
  registrationCertificateKey?: string;
  governmentIdKey?:            string;

  // ← existence flags
  hasDegreeCertificate:       boolean;
  hasRegistrationCertificate: boolean;
  hasGovernmentId:            boolean;

}
export interface GetMappedDoctorsResponse {
  doctors:      IDoctorMappedData[];
  totalDoctors: number;
  totalPages:   number;
}
export interface IAdmin {
  id: string;
  name: string;
  email: string;
  role: string;
  isBlocked: boolean;
  isVerified: boolean;
}


export interface AdminAuthResponse {
  user: IAdmin;
  token: string;
  name: string;
}

export interface AdminLoginResponse {
  user:  AdminAuthResponse;
  token: string;
}

export interface DocumentPresignedUrl {
  url: string;
  expiresIn: number;
  storageMode?: 'signed' | 'stream';
}

export type DocumentType =
  | 'degreeCertificate'
  | 'registrationCertificate'
  | 'governmentId';


export interface AdminDashboardStats {
  totalUsers: number;
  totalDoctors: number;
  pendingDoctors: number;
  approvedDoctors: number;
}

export type AdminTestRequestStatus =
  | 'REQUESTED'
  | 'CANCELLED'
  | 'AWAITING_REPORT'
  | 'REPORT_SUBMITTED'
  | 'ADDITIONAL_INFO_REQUIRED'
  | 'REVIEWED';

export type AdminTestRequestCategory =
  | 'blood_test'
  | 'ultrasound_scan'
  | 'urine_test'
  | 'other';

export type AdminTestRequestPriority = 'routine' | 'urgent';

export type AdminTestRequestReviewStatus =
  | 'reviewed'
  | 'additional_info_required';

export type AdminTestRequestReportFilter =
  | 'uploaded'
  | 'not_uploaded'
  | 'awaiting_review'
  | 'reviewed'
  | 'additional_info_required';

export interface AdminTestRequestQuery {
  page: number;
  limit: number;
  search?: string;
  status?: AdminTestRequestStatus;
  reportStatus?: AdminTestRequestReportFilter;
  sort: 'newest' | 'oldest';
}

export interface AdminTestRequestReviewSummary {
  reviewStatus: AdminTestRequestReviewStatus;
  additionalTestsRequired: boolean;
  followUpRecommended: boolean;
  sharedWithPatient: boolean;
  sharedAt?: string | null;
  reviewedBy: string;
  reviewedAt: string;
}

export interface AdminTestRequestItem {
  id: string;
  patientId: string;
  patientName?: string;
  doctorId: string;
  doctorName?: string;
  orderGroupId: string;
  testName: string;
  category: AdminTestRequestCategory;
  priority: AdminTestRequestPriority;
  requestedDate: string;
  dueDate?: string | null;
  status: AdminTestRequestStatus;
  reportUploaded: boolean;
  reportCount: number;
  reportSubmittedAt?: string | null;
  reviewStatus?: AdminTestRequestReviewStatus | null;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminTestRequestDetail extends AdminTestRequestItem {
  review?: AdminTestRequestReviewSummary | null;
  reviewHistory: AdminTestRequestReviewSummary[];
  cancelReason?: string;
  cancelledAt?: string | null;
}

export interface AdminTestRequestSummaryCounts {
  total: number;
  requested: number;
  reportSubmitted: number;
  additionalInfoRequired: number;
  reviewed: number;
  urgent: number;
  cancelled: number;
  scanRequests?: number;
}

export interface PaginatedAdminTestRequestsResponse {
  items: AdminTestRequestItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  summary: AdminTestRequestSummaryCounts;
}

export type AdminDoctorReportReason =
  | 'unprofessional_behavior'
  | 'missed_appointment'
  | 'incorrect_prescription'
  | 'billing_issue'
  | 'other';

export type AdminDoctorReportStatus =
  | 'submitted'
  | 'under_investigation'
  | 'resolved';

export interface AdminDoctorReportItem {
  id: string;
  patientId: string;
  doctorId: string;
  appointmentId?: string;
  reason: AdminDoctorReportReason;
  description: string;
  status: AdminDoctorReportStatus;
  adminRemarks?: string;
  patientName?: string;
  patientEmail?: string;
  doctorName?: string;
  doctorEmail?: string;
  appointmentDate?: string;
  appointmentTimeSlot?: string;
  appointmentStatus?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminDoctorReportQuery {
  page: number;
  limit: number;
  search?: string;
  status?: AdminDoctorReportStatus;
  reason?: AdminDoctorReportReason;
  sort: 'newest' | 'oldest';
}

export interface AdminDoctorReportSummaryCounts {
  total: number;
  submitted: number;
  underInvestigation: number;
  resolved: number;
}

export interface AdminDoctorReportsOverview {
  totalReports: number;
  submittedCount: number;
  underInvestigationCount: number;
  resolvedCount: number;
  byReason: Array<{
    reason: string;
    count: number;
  }>;
  trends: Array<{
    dateKey: string;
    label: string;
    count: number;
  }>;
}

export interface PaginatedAdminDoctorReportsResponse {
  items: AdminDoctorReportItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  summary: AdminDoctorReportSummaryCounts;
}

export interface ResolveDoctorReportPayload {
  reportId: string;
  adminRemarks: string;
  status?: 'under_investigation' | 'resolved';
}

export interface AdminPremiumRevenueByCurrency {
  currency: string;
  amount: number;
  paidCount: number;
}

export interface AdminPremiumOverview {
  totalPlans: number;
  activePlans: number;
  totalSubscriptions: number;
  activeSubscriptions: number;
  expiredSubscriptions: number;
  cancelledSubscriptions: number;
  pendingSubscriptions: number;
  premiumUsers: number;
  verifiedRevenue: AdminPremiumRevenueByCurrency[];
}

export interface AdminSubscriptionPlan {
  id: string;
  name: string;
  description?: string;
  price: number;
  currency: string;
  durationDays: number;
  features: string[];
  isActive: boolean;
}

export interface CreateSubscriptionPlanPayload {
  name: string;
  description?: string;
  price: number;
  currency: string;
  durationDays: number;
  features: string[];
  isActive?: boolean;
}

export type UpdateSubscriptionPlanPayload = Partial<CreateSubscriptionPlanPayload>;

export type AdminSubscriptionStatus = 'pending' | 'active' | 'expired' | 'cancelled';
export type AdminPaymentStatus = 'created' | 'paid' | 'failed' | 'none';

export interface AdminSubscriptionItem {
  id: string;
  userId: string;
  patientName?: string;
  patientEmail?: string;
  planId: string;
  planName: string;
  planPrice: number;
  planCurrency: string;
  durationDays: number;
  status: AdminSubscriptionStatus;
  startDate?: string | null;
  endDate?: string | null;
  cancelledAt?: string | null;
  paymentStatus: AdminPaymentStatus;
  paymentAmount?: number | null;
  paymentCurrency?: string | null;
  paidAt?: string | null;
  createdAt: string;
}

export interface AdminSubscriptionsQuery {
  page: number;
  limit: number;
  search?: string;
  status?: AdminSubscriptionStatus;
  sort: 'newest' | 'oldest';
}

export interface PaginatedAdminSubscriptionsResponse {
  items: AdminSubscriptionItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export type UserGrowthPeriod = 'weekly' | 'monthly' | 'yearly';

export interface UserGrowthPoint {
  dateKey: string;
  label: string;
  total: number;
  patients: number;
  doctors: number;
}

export interface AdminUserGrowthData {
  period: UserGrowthPeriod;
  startDate: string;
  endDate: string;
  totalRegisteredUsers: number;
  totalPatients: number;
  totalDoctors: number;
  periodNewRegistrations: number;
  periodNewPatients: number;
  periodNewDoctors: number;
  series: UserGrowthPoint[];
}
