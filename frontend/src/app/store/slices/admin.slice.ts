import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { adminApi } from '@/features/admin/api/admin.api';
import {
  IUserMappedData,
  IDoctorMappedData,
  AdminDashboardStats,
  AdminTestRequestItem,
  AdminTestRequestDetail,
  AdminTestRequestQuery,
  AdminTestRequestSummaryCounts,
  PaginatedAdminTestRequestsResponse,
  AdminDoctorReportItem,
  AdminDoctorReportQuery,
  AdminDoctorReportSummaryCounts,
  PaginatedAdminDoctorReportsResponse,
  ResolveDoctorReportPayload,
} from '@/features/admin/types/admin.types';
import { AxiosError } from 'axios';

interface AdminState {
  users: IUserMappedData[];
  totalUsers: number;
  totalPages: number;

  doctors: IDoctorMappedData[];
  totalDoctors: number;
  doctorPages: number;

  dashboardStats: AdminDashboardStats | null;
  statsLoading: boolean;
  statsError: string | null;

  testRequests: AdminTestRequestItem[];
  testRequestsPagination: PaginatedAdminTestRequestsResponse['pagination'] | null;
  testRequestsSummary: AdminTestRequestSummaryCounts | null;
  testRequestsLoading: boolean;
  testRequestsError: string | null;

  selectedTestRequest: AdminTestRequestDetail | null;
  selectedTestRequestLoading: boolean;
  selectedTestRequestError: string | null;

  doctorReports: AdminDoctorReportItem[];
  doctorReportsPagination: PaginatedAdminDoctorReportsResponse['pagination'] | null;
  doctorReportsSummary: AdminDoctorReportSummaryCounts | null;
  doctorReportsLoading: boolean;
  doctorReportsError: string | null;

  selectedDoctorReport: AdminDoctorReportItem | null;
  selectedDoctorReportLoading: boolean;
  selectedDoctorReportError: string | null;

  loading: boolean;
  actionLoading: boolean;
  error: string | null;
}

const initialState: AdminState = {
  users: [],
  totalUsers: 0,
  totalPages: 0,
  doctors: [],
  totalDoctors: 0,
  doctorPages: 0,
  dashboardStats: null,
  statsLoading: false,
  statsError: null,
  testRequests: [],
  testRequestsPagination: null,
  testRequestsSummary: null,
  testRequestsLoading: false,
  testRequestsError: null,
  selectedTestRequest: null,
  selectedTestRequestLoading: false,
  selectedTestRequestError: null,
  doctorReports: [],
  doctorReportsPagination: null,
  doctorReportsSummary: null,
  doctorReportsLoading: false,
  doctorReportsError: null,
  selectedDoctorReport: null,
  selectedDoctorReportLoading: false,
  selectedDoctorReportError: null,
  loading: false,
  actionLoading: false,
  error: null,
};

const extractAdminError = (error: unknown, fallback: string): string => {
  const err = error as AxiosError<{ error?: string; message?: string }>;
  return err.response?.data?.message || err.response?.data?.error || fallback;
};

// ── Thunks ────────────────────────────────────

export const getUsersThunk = createAsyncThunk(
  'admin/getUsers',
  async ({ page, limit }: { page: number; limit: number }, { rejectWithValue }) => {
    try {
      return await adminApi.getAllUsers(page, limit);
    } catch (error: unknown) {
      return rejectWithValue(extractAdminError(error, 'Failed to fetch users.'));
    }
  }
);

export const blockUserThunk = createAsyncThunk(
  'admin/blockUser',
  async (userId: string, { rejectWithValue }) => {
    try {
      await adminApi.blockUser(userId);
      return userId;
    } catch (error: unknown) {
      return rejectWithValue(extractAdminError(error, 'Failed to block user.'));
    }
  }
);

export const unblockUserThunk = createAsyncThunk(
  'admin/unblockUser',
  async (userId: string, { rejectWithValue }) => {
    try {
      await adminApi.unblockUser(userId);
      return userId;
    } catch (error: unknown) {
      return rejectWithValue(extractAdminError(error, 'Failed to unblock user.'));
    }
  }
);

export const deleteUserThunk = createAsyncThunk(
  'admin/deleteUser',
  async (userId: string, { rejectWithValue }) => {
    try {
      await adminApi.deleteUser(userId);
      return userId;
    } catch (error: unknown) {
      return rejectWithValue(extractAdminError(error, 'Failed to delete user.'));
    }
  }
);

export const getDoctorsThunk = createAsyncThunk(
  'admin/getDoctors',
  async ({ page, limit }: { page: number; limit: number }, { rejectWithValue }) => {
    try {
      return await adminApi.getAllDoctors(page, limit);
    } catch (error: unknown) {
      return rejectWithValue(extractAdminError(error, 'Failed to fetch doctors.'));
    }
  }
);

export const getDashboardStatsThunk = createAsyncThunk(
  'admin/getDashboardStats',
  async (_, { rejectWithValue }) => {
    try {
      return await adminApi.getDashboardStats();
    } catch (error: unknown) {
      return rejectWithValue(extractAdminError(error, 'Failed to fetch dashboard statistics.'));
    }
  }
);

export const verifyDoctorThunk = createAsyncThunk(
  'admin/verifyDoctor',
  async (
    {
      doctorId,
      action,
      remarks,
    }: {
      doctorId: string;
      action: 'approve' | 'reject' | 'more_documents_required' | 'under_review';
      remarks?: string;
    },
    { rejectWithValue }
  ) => {
    try {
      await adminApi.verifyDoctor(doctorId, action, remarks);
      return { doctorId, action, remarks: remarks?.trim() };
    } catch (error: unknown) {
      return rejectWithValue(extractAdminError(error, 'Verification failed.'));
    }
  }
);

export const approveDoctorThunk = createAsyncThunk(
  'admin/approveDoctor',
  async (doctorId: string, { rejectWithValue }) => {
    try {
      await adminApi.approveDoctor(doctorId);
      return doctorId;
    } catch (error: unknown) {
      return rejectWithValue(extractAdminError(error, 'Failed to approve doctor.'));
    }
  }
);

export const rejectDoctorThunk = createAsyncThunk(
  'admin/rejectDoctor',
  async (
    { doctorId, rejectionReason }: { doctorId: string; rejectionReason: string },
    { rejectWithValue }
  ) => {
    try {
      const trimmedReason = rejectionReason.trim();
      await adminApi.rejectDoctor(doctorId, trimmedReason);
      return { doctorId, rejectionReason: trimmedReason };
    } catch (error: unknown) {
      return rejectWithValue(extractAdminError(error, 'Failed to reject doctor.'));
    }
  }
);

export const blockDoctorThunk = createAsyncThunk(
  'admin/blockDoctor',
  async (doctorId: string, { rejectWithValue }) => {
    try {
      await adminApi.blockDoctor(doctorId);
      return doctorId;
    } catch (error: unknown) {
      return rejectWithValue(extractAdminError(error, 'Failed to block doctor.'));
    }
  }
);

export const unblockDoctorThunk = createAsyncThunk(
  'admin/unblockDoctor',
  async (doctorId: string, { rejectWithValue }) => {
    try {
      await adminApi.unblockDoctor(doctorId);
      return doctorId;
    } catch (error: unknown) {
      return rejectWithValue(extractAdminError(error, 'Failed to unblock doctor.'));
    }
  }
);

export const deleteDoctorThunk = createAsyncThunk(
  'admin/deleteDoctor',
  async (doctorId: string, { rejectWithValue }) => {
    try {
      await adminApi.deleteDoctor(doctorId);
      return doctorId;
    } catch (error: unknown) {
      return rejectWithValue(extractAdminError(error, 'Failed to delete doctor.'));
    }
  }
);

export const getAdminTestRequestsThunk = createAsyncThunk(
  'admin/getTestRequests',
  async (query: AdminTestRequestQuery, { rejectWithValue }) => {
    try {
      return await adminApi.getTestRequests(query);
    } catch (error: unknown) {
      return rejectWithValue(
        extractAdminError(error, 'Failed to fetch test requests.')
      );
    }
  }
);

export const getAdminTestRequestByIdThunk = createAsyncThunk(
  'admin/getTestRequestById',
  async (requestId: string, { rejectWithValue }) => {
    try {
      return await adminApi.getTestRequestById(requestId);
    } catch (error: unknown) {
      return rejectWithValue(
        extractAdminError(error, 'Failed to fetch test request details.')
      );
    }
  }
);

export const getAdminDoctorReportsThunk = createAsyncThunk(
  'admin/getDoctorReports',
  async (query: AdminDoctorReportQuery, { rejectWithValue }) => {
    try {
      return await adminApi.getDoctorReports(query);
    } catch (error: unknown) {
      return rejectWithValue(
        extractAdminError(error, 'Failed to fetch doctor reports.')
      );
    }
  }
);

export const getAdminDoctorReportByIdThunk = createAsyncThunk(
  'admin/getDoctorReportById',
  async (reportId: string, { rejectWithValue }) => {
    try {
      return await adminApi.getDoctorReportById(reportId);
    } catch (error: unknown) {
      return rejectWithValue(
        extractAdminError(error, 'Failed to fetch doctor report details.')
      );
    }
  }
);

export const resolveDoctorReportThunk = createAsyncThunk(
  'admin/resolveDoctorReport',
  async (payload: ResolveDoctorReportPayload, { rejectWithValue }) => {
    try {
      return await adminApi.resolveDoctorReport(payload);
    } catch (error: unknown) {
      return rejectWithValue(
        extractAdminError(error, 'Failed to update doctor report.')
      );
    }
  }
);

// ── Slice ─────────────────────────────────────
const adminSlice = createSlice({
  name: 'admin',
  initialState,
  reducers: {
    clearAdminData: (state) => {
      state.users = [];
      state.totalUsers = 0;
      state.totalPages = 0;
      state.doctors = [];
      state.totalDoctors = 0;
      state.doctorPages = 0;
      state.error = null;
      state.actionLoading = false;
      state.dashboardStats = null;
      state.statsLoading = false;
      state.statsError = null;
      state.testRequests = [];
      state.testRequestsPagination = null;
      state.testRequestsSummary = null;
      state.testRequestsLoading = false;
      state.testRequestsError = null;
      state.selectedTestRequest = null;
      state.selectedTestRequestLoading = false;
      state.selectedTestRequestError = null;
      state.doctorReports = [];
      state.doctorReportsPagination = null;
      state.doctorReportsSummary = null;
      state.doctorReportsLoading = false;
      state.doctorReportsError = null;
      state.selectedDoctorReport = null;
      state.selectedDoctorReportLoading = false;
      state.selectedDoctorReportError = null;
    },
    clearAdminError: (state) => {
      state.error = null;
    },
    clearSelectedTestRequest: (state) => {
      state.selectedTestRequest = null;
      state.selectedTestRequestError = null;
    },
    clearSelectedDoctorReport: (state) => {
      state.selectedDoctorReport = null;
      state.selectedDoctorReportError = null;
    },
  },
  extraReducers: (builder) => {
    // ── Get Users ──────────────────────────────
    builder
      .addCase(getUsersThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getUsersThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.users = action.payload.users;
        state.totalUsers = action.payload.totalUsers;
        state.totalPages = action.payload.totalPages;
      })
      .addCase(getUsersThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch users.';
      });

    // ── Block User ─────────────────────────────
    builder
      .addCase(blockUserThunk.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(blockUserThunk.fulfilled, (state, action) => {
        state.actionLoading = false;
        const user = state.users.find((u) => u._id === action.payload);
        if (user) user.isBlocked = true;
      })
      .addCase(blockUserThunk.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = (action.payload as string) || 'Failed to block user.';
      });

    // ── Unblock User ───────────────────────────
    builder
      .addCase(unblockUserThunk.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(unblockUserThunk.fulfilled, (state, action) => {
        state.actionLoading = false;
        const user = state.users.find((u) => u._id === action.payload);
        if (user) user.isBlocked = false;
      })
      .addCase(unblockUserThunk.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = (action.payload as string) || 'Failed to unblock user.';
      });

    // ── Delete User ────────────────────────────
    builder
      .addCase(deleteUserThunk.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(deleteUserThunk.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.users = state.users.filter((u) => u._id !== action.payload);
        state.totalUsers = Math.max(0, state.totalUsers - 1);
      })
      .addCase(deleteUserThunk.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = (action.payload as string) || 'Failed to delete user.';
      });

    // ── Get Doctors ────────────────────────────
    builder
      .addCase(getDoctorsThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getDoctorsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.doctors = action.payload.doctors;
        state.totalDoctors = action.payload.totalDoctors;
        state.doctorPages = action.payload.totalPages;
      })
      .addCase(getDoctorsThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch doctors.';
      });

    // ── Dashboard Stats ────────────────────────
    builder
      .addCase(getDashboardStatsThunk.pending, (state) => {
        state.statsLoading = true;
        state.statsError = null;
      })
      .addCase(getDashboardStatsThunk.fulfilled, (state, action) => {
        state.statsLoading = false;
        state.dashboardStats = action.payload;
      })
      .addCase(getDashboardStatsThunk.rejected, (state, action) => {
        state.statsLoading = false;
        state.statsError = (action.payload as string) || 'Failed to fetch dashboard statistics.';
      });

    // ── Verify Doctor ──────────────────────────
    builder
      .addCase(verifyDoctorThunk.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(verifyDoctorThunk.fulfilled, (state, action) => {
        state.actionLoading = false;
        const { doctorId, action: act, remarks } = action.payload;
        const doctor = state.doctors.find((d) => d._id === doctorId);
        if (doctor) {
          const statusMap = {
            approve: 'approved',
            reject: 'rejected',
            more_documents_required: 'more_documents_required',
            under_review: 'under_review',
          } as const;
          doctor.status = statusMap[act];
          doctor.verificationRemarks = remarks || undefined;
          if (act === 'reject') {
            doctor.rejectionReason = remarks || undefined;
          } else {
            doctor.rejectionReason = undefined;
          }
        }
      })
      .addCase(verifyDoctorThunk.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = (action.payload as string) || 'Verification failed.';
      });

    // ── Approve Doctor ─────────────────────────
    builder
      .addCase(approveDoctorThunk.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(approveDoctorThunk.fulfilled, (state, action) => {
        state.actionLoading = false;
        const doc = state.doctors.find((d) => d._id === action.payload);
        if (doc) {
          doc.status = 'approved';
          doc.rejectionReason = undefined;
        }
      })
      .addCase(approveDoctorThunk.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = (action.payload as string) || 'Failed to approve doctor.';
      });

    // ── Reject Doctor ──────────────────────────
    builder
      .addCase(rejectDoctorThunk.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(rejectDoctorThunk.fulfilled, (state, action) => {
        state.actionLoading = false;
        const { doctorId, rejectionReason } = action.payload;
        const doc = state.doctors.find((d) => d._id === doctorId);
        if (doc) {
          doc.status = 'rejected';
          doc.rejectionReason = rejectionReason;
          doc.verificationRemarks = rejectionReason;
        }
      })
      .addCase(rejectDoctorThunk.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = (action.payload as string) || 'Failed to reject doctor.';
      });

    // ── Block Doctor ───────────────────────────
    builder
      .addCase(blockDoctorThunk.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(blockDoctorThunk.fulfilled, (state, action) => {
        state.actionLoading = false;
        const doc = state.doctors.find((d) => d._id === action.payload);
        if (doc) doc.isBlocked = true;
      })
      .addCase(blockDoctorThunk.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = (action.payload as string) || 'Failed to block doctor.';
      });

    // ── Unblock Doctor ─────────────────────────
    builder
      .addCase(unblockDoctorThunk.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(unblockDoctorThunk.fulfilled, (state, action) => {
        state.actionLoading = false;
        const doc = state.doctors.find((d) => d._id === action.payload);
        if (doc) doc.isBlocked = false;
      })
      .addCase(unblockDoctorThunk.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = (action.payload as string) || 'Failed to unblock doctor.';
      });

    // ── Delete Doctor ──────────────────────────
    builder
      .addCase(deleteDoctorThunk.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(deleteDoctorThunk.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.doctors = state.doctors.filter((d) => d._id !== action.payload);
        state.totalDoctors = Math.max(0, state.totalDoctors - 1);
      })
      .addCase(deleteDoctorThunk.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = (action.payload as string) || 'Failed to delete doctor.';
      });

    // ── TestRequest Monitoring ─────────────────
    builder
      .addCase(getAdminTestRequestsThunk.pending, (state) => {
        state.testRequestsLoading = true;
        state.testRequestsError = null;
      })
      .addCase(getAdminTestRequestsThunk.fulfilled, (state, action) => {
        state.testRequestsLoading = false;
        state.testRequests = action.payload.items;
        state.testRequestsPagination = action.payload.pagination;
        state.testRequestsSummary = action.payload.summary;
      })
      .addCase(getAdminTestRequestsThunk.rejected, (state, action) => {
        state.testRequestsLoading = false;
        state.testRequestsError =
          (action.payload as string) || 'Failed to fetch test requests.';
      });

    builder
      .addCase(getAdminTestRequestByIdThunk.pending, (state) => {
        state.selectedTestRequestLoading = true;
        state.selectedTestRequestError = null;
      })
      .addCase(getAdminTestRequestByIdThunk.fulfilled, (state, action) => {
        state.selectedTestRequestLoading = false;
        state.selectedTestRequest = action.payload;
      })
      .addCase(getAdminTestRequestByIdThunk.rejected, (state, action) => {
        state.selectedTestRequestLoading = false;
        state.selectedTestRequestError =
          (action.payload as string) || 'Failed to fetch test request details.';
      });

    // ── Doctor Reports Monitoring ──────────────
    builder
      .addCase(getAdminDoctorReportsThunk.pending, (state) => {
        state.doctorReportsLoading = true;
        state.doctorReportsError = null;
      })
      .addCase(getAdminDoctorReportsThunk.fulfilled, (state, action) => {
        state.doctorReportsLoading = false;
        state.doctorReports = action.payload.items;
        state.doctorReportsPagination = action.payload.pagination;
        state.doctorReportsSummary = action.payload.summary;
      })
      .addCase(getAdminDoctorReportsThunk.rejected, (state, action) => {
        state.doctorReportsLoading = false;
        state.doctorReportsError =
          (action.payload as string) || 'Failed to fetch doctor reports.';
      });

    builder
      .addCase(getAdminDoctorReportByIdThunk.pending, (state) => {
        state.selectedDoctorReportLoading = true;
        state.selectedDoctorReportError = null;
      })
      .addCase(getAdminDoctorReportByIdThunk.fulfilled, (state, action) => {
        state.selectedDoctorReportLoading = false;
        state.selectedDoctorReport = action.payload;
      })
      .addCase(getAdminDoctorReportByIdThunk.rejected, (state, action) => {
        state.selectedDoctorReportLoading = false;
        state.selectedDoctorReportError =
          (action.payload as string) || 'Failed to fetch doctor report details.';
      });

    builder
      .addCase(resolveDoctorReportThunk.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(resolveDoctorReportThunk.fulfilled, (state, action) => {
        state.actionLoading = false;
        const updated = action.payload;
        const idx = state.doctorReports.findIndex((r) => r.id === updated.id);
        if (idx !== -1) {
          state.doctorReports[idx] = updated;
        }
        if (state.selectedDoctorReport?.id === updated.id) {
          state.selectedDoctorReport = updated;
        }
      })
      .addCase(resolveDoctorReportThunk.rejected, (state, action) => {
        state.actionLoading = false;
        state.error =
          (action.payload as string) || 'Failed to update doctor report.';
      });
  },
});

export const {
  clearAdminData,
  clearAdminError,
  clearSelectedTestRequest,
  clearSelectedDoctorReport,
} = adminSlice.actions;
export default adminSlice.reducer;
