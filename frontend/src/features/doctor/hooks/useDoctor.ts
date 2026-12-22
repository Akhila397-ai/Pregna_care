import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import { authApi } from '@/features/auth/api/auth.api';
import { logout as authLogout } from '@/app/store/slices/auth.slice';
import { clearAdminData } from '@/app/store/slices/admin.slice';
import {
  doctorApplyThunk,
  resubmitDoctorDocumentsThunk,
  getMyStatusThunk,
  getMyDashboardThunk,
  updateMyProfileThunk,
  clearDoctorState,
  clearDoctorError,
} from '../store/doctor.slice';
import {
  AvailabilityConflictItem,
  DoctorApplyFormData,
  DoctorResubmitDocumentsFormData,
  UpdateDoctorProfilePayload,
} from '../types/doctor.types';

export const useDoctor = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const {
    application,
    dashboard,
    status,
    name,
    loading,
    updatingProfile,
    error,
  } = useAppSelector((state) => state.doctor);

  const { user, token } = useAppSelector((state) => state.auth);
  const hasUser = Boolean(user);
  const userRole = user?.role;

  // Apply as Doctor
  const apply = useCallback(
    async (data: DoctorApplyFormData) => {
      const result = await dispatch(doctorApplyThunk(data));

      if (doctorApplyThunk.fulfilled.match(result)) {
        navigate('/doctor/pending', { replace: true });
      }
    },
    [dispatch, navigate]
  );

  // Resubmit additional verification documents
  const resubmitDocuments = useCallback(
    async (data: DoctorResubmitDocumentsFormData): Promise<boolean> => {
      const result = await dispatch(resubmitDoctorDocumentsThunk(data));
      return resubmitDoctorDocumentsThunk.fulfilled.match(result);
    },
    [dispatch]
  );

  // Check Application Status
  const checkStatusAndRedirect = useCallback(async () => {
    if (!token) return;
    if (user?.role === 'admin') {
      console.warn('[useDoctor] checkStatusRedirect blocked - user is admin');
      return;
    }
    const result = await dispatch(getMyStatusThunk());

    if (!getMyStatusThunk.fulfilled.match(result)) return;

    const { status: appStatus } = result.payload;

    switch (appStatus) {
      case 'approved':
        navigate('/doctor/dashboard', { replace: true });
        break;

      case 'rejected':
        navigate('/doctor/rejected');
        break;

      case 'more_documents_required':
      case 'under_review':
      case 'pending':
      default:
        navigate('/doctor/pending');
        break;
    }
  }, [dispatch, navigate, token, user?.role]);

  // Doctor Dashboard
  const fetchDashboard = useCallback(async () => {
    if (!hasUser || userRole === 'admin') return;
    await dispatch(getMyDashboardThunk());
  }, [dispatch, hasUser, userRole]);

  // Fetch Status
  const fetchStatus = useCallback(async () => {
    if (!hasUser || userRole === 'admin') return;
    await dispatch(getMyStatusThunk());
  }, [dispatch, userRole, hasUser]);

  // Synchronized Logout (backend cookie + auth slice + doctor slice + access token)
  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch (err: unknown) {
      console.error('Backend logout request failed; clearing local session', err);
    } finally {
      dispatch(authLogout());
      dispatch(clearAdminData());
      dispatch(clearDoctorState());
      navigate('/doctor/login', { replace: true });
    }
  }, [dispatch, navigate]);

  const clearError = useCallback(() => {
    dispatch(clearDoctorError());
  }, [dispatch]);

  // Update Doctor Profile & Availability
  const updateProfile = useCallback(
    async (
      data: UpdateDoctorProfilePayload
    ): Promise<{
      ok: boolean;
      conflictingAppointments: AvailabilityConflictItem[];
      message?: string;
      error?: string;
    }> => {
      const result = await dispatch(updateMyProfileThunk(data));
      if (updateMyProfileThunk.fulfilled.match(result)) {
        return {
          ok: true,
          conflictingAppointments: result.payload.conflictingAppointments,
          message: result.payload.message,
        };
      }
      return {
        ok: false,
        conflictingAppointments: [],
        error:
          (typeof result.payload === 'string' && result.payload) ||
          'Failed to update profile and availability.',
      };
    },
    [dispatch]
  );

  return {
    application,
    dashboard,
    status,
    name,
    user,
    loading,
    updatingProfile,
    error,

    apply,
    resubmitDocuments,
    checkStatusAndRedirect,
    fetchDashboard,
    fetchStatus,
    updateProfile,
    logout,
    clearError,
  };
};
