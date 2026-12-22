import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import {
  getUsersThunk,
  blockUserThunk,
  unblockUserThunk,
  deleteUserThunk,
  getDoctorsThunk,
  approveDoctorThunk,
  rejectDoctorThunk,
  blockDoctorThunk,
  unblockDoctorThunk,
  deleteDoctorThunk,
  clearAdminError,
  verifyDoctorThunk,
  clearAdminData,
  getDashboardStatsThunk,
  getAdminTestRequestsThunk,
  getAdminTestRequestByIdThunk,
  clearSelectedTestRequest,
  getAdminDoctorReportsThunk,
  getAdminDoctorReportByIdThunk,
  resolveDoctorReportThunk,
  clearSelectedDoctorReport,
} from '@/app/store/slices/admin.slice';
import type {
  AdminDoctorReportQuery,
  AdminTestRequestQuery,
  ResolveDoctorReportPayload,
} from '@/features/admin/types/admin.types';
import { useCallback } from 'react';

export const useAdmin = () => {
  const dispatch = useAppDispatch();

  const {
    loading,
    actionLoading,
    error,
    users,
    totalUsers,
    totalPages,
    doctors,
    totalDoctors,
    doctorPages,
    dashboardStats,
    statsError,
    statsLoading,
    testRequests,
    testRequestsPagination,
    testRequestsSummary,
    testRequestsLoading,
    testRequestsError,
    selectedTestRequest,
    selectedTestRequestLoading,
    selectedTestRequestError,
    doctorReports,
    doctorReportsPagination,
    doctorReportsSummary,
    doctorReportsLoading,
    doctorReportsError,
    selectedDoctorReport,
    selectedDoctorReportLoading,
    selectedDoctorReportError,
  } = useAppSelector((state) => state.admin);

  const { user } = useAppSelector((state) => state.auth);

  // ── User Management ───────────────────────────
  const getUsers = useCallback(
    (page = 1, limit = 10) => {
      return dispatch(getUsersThunk({ page, limit })).unwrap();
    },
    [dispatch]
  );

  const blockUser = (userId: string) => {
    return dispatch(blockUserThunk(userId)).unwrap();
  };

  const unblockUser = (userId: string) => {
    return dispatch(unblockUserThunk(userId)).unwrap();
  };

  const deleteUser = (userId: string) => {
    return dispatch(deleteUserThunk(userId)).unwrap();
  };

  // ── Doctor Management ─────────────────────────
  const getDoctors = useCallback(
    (page = 1, limit = 10) => {
      return dispatch(getDoctorsThunk({ page, limit })).unwrap();
    },
    [dispatch]
  );

  const getDashboardStats = useCallback(() => {
    return dispatch(getDashboardStatsThunk()).unwrap();
  }, [dispatch]);

  const verifyDoctor = (
    doctorId: string,
    action: 'approve' | 'reject' | 'more_documents_required' | 'under_review',
    remarks?: string
  ) => {
    return dispatch(verifyDoctorThunk({ doctorId, action, remarks })).unwrap();
  };

  const approveDoctor = (doctorId: string) => {
    return dispatch(approveDoctorThunk(doctorId)).unwrap();
  };

  const rejectDoctor = (doctorId: string, rejectionReason: string) => {
    return dispatch(rejectDoctorThunk({ doctorId, rejectionReason })).unwrap();
  };

  const blockDoctor = (doctorId: string) => {
    return dispatch(blockDoctorThunk(doctorId)).unwrap();
  };

  const unblockDoctor = (doctorId: string) => {
    return dispatch(unblockDoctorThunk(doctorId)).unwrap();
  };

  const deleteDoctor = (doctorId: string) => {
    return dispatch(deleteDoctorThunk(doctorId)).unwrap();
  };

  const getTestRequests = useCallback(
    (query: AdminTestRequestQuery) => {
      return dispatch(getAdminTestRequestsThunk(query)).unwrap();
    },
    [dispatch]
  );

  const getTestRequestById = useCallback(
    (requestId: string) => {
      return dispatch(getAdminTestRequestByIdThunk(requestId)).unwrap();
    },
    [dispatch]
  );

  const getDoctorReports = useCallback(
    (query: AdminDoctorReportQuery) => {
      return dispatch(getAdminDoctorReportsThunk(query)).unwrap();
    },
    [dispatch]
  );

  const getDoctorReportById = useCallback(
    (reportId: string) => {
      return dispatch(getAdminDoctorReportByIdThunk(reportId)).unwrap();
    },
    [dispatch]
  );

  const resolveDoctorReport = useCallback(
    (payload: ResolveDoctorReportPayload) => {
      return dispatch(resolveDoctorReportThunk(payload)).unwrap();
    },
    [dispatch]
  );

  return {
    admin: user,
    loading,
    actionLoading,
    error,
    users,
    totalUsers,
    totalPages,
    doctors,
    totalDoctors,
    doctorPages,

    getUsers,
    blockUser,
    unblockUser,
    deleteUser,
    getDoctors,
    dashboardStats,
    statsError,
    statsLoading,
    getDashboardStats,
    testRequests,
    testRequestsPagination,
    testRequestsSummary,
    testRequestsLoading,
    testRequestsError,
    selectedTestRequest,
    selectedTestRequestLoading,
    selectedTestRequestError,
    getTestRequests,
    getTestRequestById,
    clearSelectedTestRequest: () => dispatch(clearSelectedTestRequest()),
    doctorReports,
    doctorReportsPagination,
    doctorReportsSummary,
    doctorReportsLoading,
    doctorReportsError,
    selectedDoctorReport,
    selectedDoctorReportLoading,
    selectedDoctorReportError,
    getDoctorReports,
    getDoctorReportById,
    resolveDoctorReport,
    clearSelectedDoctorReport: () => dispatch(clearSelectedDoctorReport()),
    approveDoctor,
    rejectDoctor,
    blockDoctor,
    unblockDoctor,
    deleteDoctor,
    verifyDoctor,
    clearError: () => dispatch(clearAdminError()),
    clearData: () => dispatch(clearAdminData()),
  };
};