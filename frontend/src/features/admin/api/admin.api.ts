import axiosInstance from '@/shared/api/axiosInstance';
import {
  AdminDashboardStats,
  AdminDoctorReportItem,
  AdminDoctorReportQuery,
  AdminDoctorReportsOverview,
  AdminPremiumOverview,
  AdminSubscriptionPlan,
  AdminSubscriptionsQuery,
  AdminTestRequestDetail,
  AdminTestRequestQuery,
  AdminUserGrowthData,
  CreateSubscriptionPlanPayload,
  DocumentPresignedUrl,
  DocumentType,
  GetMappedDoctorsResponse,
  getMappedUsersResponse,
  PaginatedAdminDoctorReportsResponse,
  PaginatedAdminSubscriptionsResponse,
  PaginatedAdminTestRequestsResponse,
  ResolveDoctorReportPayload,
  UpdateSubscriptionPlanPayload,
  UserGrowthPeriod,
} from '../types/admin.types';

export const adminApi = {
  getAllUsers: async (page: number, limit: number): Promise<getMappedUsersResponse> => {
    const res = await axiosInstance.get(`/admin/users?page=${page}&limit=${limit}`);
    return res.data;
  },
  getDashboardStats: async (): Promise<AdminDashboardStats> => {
    const res = await axiosInstance.get('/admin/dashboard/stats');
    return res.data.data
  },

  blockUser: async (userId: string): Promise<{ message: string }> => {
    const res = await axiosInstance.patch(`/admin/users/${userId}/block`);
    return res.data;
  },

  unblockUser: async (userId: string): Promise<{ message: string }> => {
    const res = await axiosInstance.patch(`/admin/users/${userId}/unblock`);
    return res.data;
  },

  deleteUser: async (userId: string): Promise<{ message: string }> => {
    const res = await axiosInstance.delete(`/admin/users/${userId}`);
    return res.data;
  },

  getAllDoctors: async (page = 1, limit = 10): Promise<GetMappedDoctorsResponse> => {
    const res = await axiosInstance.get(`/admin/doctors?page=${page}&limit=${limit}`);
    return res.data;
  },

  approveDoctor: async (doctorId: string): Promise<{ message: string }> => {
    const res = await axiosInstance.patch(`/admin/doctors/${doctorId}/approve`);
    return res.data;
  },

  rejectDoctor: async (doctorId: string, rejectionReason: string): Promise<{ message: string }> => {
    const res = await axiosInstance.patch(`/admin/doctors/${doctorId}/reject`, {
      rejectionReason: rejectionReason.trim(),
    });
    return res.data;
  },

  getDocumentUrl: async (
    doctorId: string,
    documentType: DocumentType
  ): Promise<DocumentPresignedUrl> => {
    const res = await axiosInstance.get(`/admin/doctors/${doctorId}/document/${documentType}`);
    return res.data;
  },

  fetchDocumentBlob: async (
    doctorId: string,
    documentType: DocumentType
  ): Promise<{ blob: Blob; contentType: string }> => {
    const res = await axiosInstance.get<Blob>(
      `/admin/doctors/${doctorId}/document/${documentType}/file`,
      { responseType: 'blob' }
    );
    const contentType =
      (res.headers['content-type'] as string | undefined) ||
      res.data.type ||
      'application/pdf';
    return { blob: res.data, contentType };
  },

  verifyDoctor: async (
    doctorId: string,
    action: 'approve' | 'reject' | 'more_documents_required' | 'under_review',
    remarks?: string
  ): Promise<{ message: string }> => {
    const res = await axiosInstance.patch(`/admin/doctors/${doctorId}/verify`, {
      action,
      remarks: remarks?.trim() || undefined,
    });
    return res.data;
  },

  blockDoctor: async (doctorId: string): Promise<{ message: string }> => {
    const res = await axiosInstance.patch(`/admin/doctors/${doctorId}/block`);
    return res.data;
  },

  unblockDoctor: async (doctorId: string): Promise<{ message: string }> => {
    const res = await axiosInstance.patch(`/admin/doctors/${doctorId}/unblock`);
    return res.data;
  },

  deleteDoctor: async (doctorId: string): Promise<{ message: string }> => {
    const res = await axiosInstance.delete(`/admin/doctors/${doctorId}`);
    return res.data;
  },

  getTestRequests: async (
    params: AdminTestRequestQuery
  ): Promise<PaginatedAdminTestRequestsResponse> => {
    const cleanParams: Record<string, string | number> = {
      page: params.page,
      limit: params.limit,
      sort: params.sort,
    };
    if (params.search?.trim()) cleanParams.search = params.search.trim();
    if (params.status) cleanParams.status = params.status;
    if (params.reportStatus) cleanParams.reportStatus = params.reportStatus;

    const res = await axiosInstance.get('/admin/test-requests', {
      params: cleanParams,
    });
    return res.data.data;
  },

  getTestRequestById: async (
    requestId: string
  ): Promise<AdminTestRequestDetail> => {
    const res = await axiosInstance.get(`/admin/test-requests/${requestId}`);
    return res.data.data;
  },

  getDoctorReportsOverview: async (): Promise<AdminDoctorReportsOverview> => {
    const res = await axiosInstance.get('/admin/doctor-reports/overview');
    return res.data.data;
  },

  getDoctorReports: async (
    params: AdminDoctorReportQuery
  ): Promise<PaginatedAdminDoctorReportsResponse> => {
    const cleanParams: Record<string, string | number> = {
      page: params.page,
      limit: params.limit,
      sort: params.sort,
    };
    if (params.search?.trim()) cleanParams.search = params.search.trim();
    if (params.status) cleanParams.status = params.status;
    if (params.reason) cleanParams.reason = params.reason;

    const res = await axiosInstance.get('/admin/doctor-reports', {
      params: cleanParams,
    });
    return res.data.data;
  },

  getDoctorReportById: async (
    reportId: string
  ): Promise<AdminDoctorReportItem> => {
    const res = await axiosInstance.get(`/admin/doctor-reports/${reportId}`);
    return res.data.data;
  },

  resolveDoctorReport: async ({
    reportId,
    adminRemarks,
    status = 'resolved',
  }: ResolveDoctorReportPayload): Promise<AdminDoctorReportItem> => {
    const res = await axiosInstance.patch(
      `/admin/doctor-reports/${reportId}/resolve`,
      {
        adminRemarks: adminRemarks.trim(),
        status,
      }
    );
    return res.data.data;
  },

  getPremiumOverview: async (): Promise<AdminPremiumOverview> => {
    const res = await axiosInstance.get('/admin/premium/overview');
    return res.data.data;
  },

  getAllPlans: async (): Promise<AdminSubscriptionPlan[]> => {
    const res = await axiosInstance.get('/admin/premium/plans');
    return res.data.data;
  },

  createPlan: async (
    payload: CreateSubscriptionPlanPayload
  ): Promise<AdminSubscriptionPlan> => {
    const res = await axiosInstance.post('/admin/premium/plans', payload);
    return res.data.data;
  },

  updatePlan: async (
    planId: string,
    payload: UpdateSubscriptionPlanPayload
  ): Promise<AdminSubscriptionPlan> => {
    const res = await axiosInstance.patch(`/admin/premium/plans/${planId}`, payload);
    return res.data.data;
  },

  getSubscriptions: async (
    params: AdminSubscriptionsQuery
  ): Promise<PaginatedAdminSubscriptionsResponse> => {
    const cleanParams: Record<string, string | number> = {
      page: params.page,
      limit: params.limit,
      sort: params.sort,
    };
    if (params.search?.trim()) cleanParams.search = params.search.trim();
    if (params.status) cleanParams.status = params.status;

    const res = await axiosInstance.get('/admin/premium/subscriptions', {
      params: cleanParams,
    });
    return res.data.data;
  },

  getUserGrowthAnalytics: async (
    period: UserGrowthPeriod
  ): Promise<AdminUserGrowthData> => {
    const res = await axiosInstance.get('/admin/analytics/user-growth', {
      params: { period },
    });
    return res.data.data;
  },
};