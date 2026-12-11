import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { logout } from '@/app/store/slices/auth.slice';
import type { AppAxiosError } from '@/shared/api/axiosInstance';
import { testRecordApi } from '../api/testRecord.api';
import type {
  AssignedPatientSummary,
  CreateTestPayload,
  PaginatedTestsResponse,
  TestFilterParams,
  TestPagination,
  TestRecord,
  TestSummaryCounts,
  UpdateTestPayload,
  UpdateTestStatusPayload,
} from '../types/testRecord.types';

interface TestRecordState {
  items: TestRecord[];
  pagination: TestPagination;
  summary: TestSummaryCounts;
  assignedPatients: AssignedPatientSummary[];
  filters: TestFilterParams;
  loading: boolean;
  patientsLoading: boolean;
  saving: boolean;
  uploadingReport: boolean;
  uploadProgress: number;
  deleting: boolean;
  error: string | null;
  successMessage: string | null;
}

const DEFAULT_PAGINATION: TestPagination = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
  hasNextPage: false,
  hasPrevPage: false,
};

const DEFAULT_SUMMARY: TestSummaryCounts = {
  total: 0,
  upcoming: 0,
  completed: 0,
  resultsAvailable: 0,
  cancelled: 0,
};

const DEFAULT_FILTERS: TestFilterParams = {
  page: 1,
  limit: 10,
  patientId: '',
  testType: '',
  status: '',
  startDate: '',
  endDate: '',
  bucket: 'all',
  sort: 'newest',
};

const buildInitialState = (): TestRecordState => ({
  items: [],
  pagination: { ...DEFAULT_PAGINATION },
  summary: { ...DEFAULT_SUMMARY },
  assignedPatients: [],
  filters: { ...DEFAULT_FILTERS },
  loading: false,
  patientsLoading: false,
  saving: false,
  uploadingReport: false,
  uploadProgress: 0,
  deleting: false,
  error: null,
  successMessage: null,
});

const errorMessage = (error: unknown, fallback: string): string =>
  (error as AppAxiosError).userFriendlyMessage || fallback;

export const fetchAssignedPatientsThunk = createAsyncThunk<
  AssignedPatientSummary[],
  void,
  { rejectValue: string }
>('tests/fetchPatients', async (_, { rejectWithValue }) => {
  try {
    return await testRecordApi.getAssignedPatients();
  } catch (error: unknown) {
    return rejectWithValue(errorMessage(error, 'Failed to load assigned patients.'));
  }
});

export const fetchTestsThunk = createAsyncThunk<
  PaginatedTestsResponse,
  TestFilterParams,
  { rejectValue: string }
>('tests/fetchList', async (filters, { rejectWithValue }) => {
  try {
    return await testRecordApi.getTests(filters);
  } catch (error: unknown) {
    return rejectWithValue(errorMessage(error, 'Failed to load tests and scans.'));
  }
});

export const createTestThunk = createAsyncThunk<
  { test: TestRecord; message?: string },
  CreateTestPayload,
  { rejectValue: string }
>('tests/create', async (payload, { rejectWithValue }) => {
  try {
    return await testRecordApi.createTest(payload);
  } catch (error: unknown) {
    return rejectWithValue(errorMessage(error, 'Failed to schedule test.'));
  }
});

export const updateTestThunk = createAsyncThunk<
  { test: TestRecord; message?: string },
  { testId: string; data: UpdateTestPayload },
  { rejectValue: string }
>('tests/update', async ({ testId, data }, { rejectWithValue }) => {
  try {
    return await testRecordApi.updateTest(testId, data);
  } catch (error: unknown) {
    return rejectWithValue(errorMessage(error, 'Failed to update test.'));
  }
});

export const updateTestStatusThunk = createAsyncThunk<
  { test: TestRecord; message?: string },
  { testId: string; data: UpdateTestStatusPayload },
  { rejectValue: string }
>('tests/updateStatus', async ({ testId, data }, { rejectWithValue }) => {
  try {
    return await testRecordApi.updateTestStatus(testId, data);
  } catch (error: unknown) {
    return rejectWithValue(errorMessage(error, 'Failed to update test status.'));
  }
});

export const uploadTestReportThunk = createAsyncThunk<
  { test: TestRecord; message?: string },
  { testId: string; file: File },
  { rejectValue: string }
>('tests/uploadReport', async ({ testId, file }, { dispatch, rejectWithValue }) => {
  try {
    return await testRecordApi.uploadReport(testId, file, (percent) => {
      dispatch(setTestUploadProgress(percent));
    });
  } catch (error: unknown) {
    return rejectWithValue(errorMessage(error, 'Failed to upload test report.'));
  }
});

export const deleteTestThunk = createAsyncThunk<
  { testId: string; message?: string },
  string,
  { rejectValue: string }
>('tests/delete', async (testId, { rejectWithValue }) => {
  try {
    const res = await testRecordApi.deleteTest(testId);
    return { testId, message: res.message };
  } catch (error: unknown) {
    return rejectWithValue(errorMessage(error, 'Failed to delete test.'));
  }
});

const testRecordSlice = createSlice({
  name: 'tests',
  initialState: buildInitialState(),
  reducers: {
    setTestFilters: (state, action: PayloadAction<Partial<TestFilterParams>>) => {
      state.filters = {
        ...state.filters,
        ...action.payload,
      };
      state.error = null;
    },
    resetTestFilters: (state) => {
      state.filters = { ...DEFAULT_FILTERS };
      state.error = null;
    },
    setTestUploadProgress: (state, action: PayloadAction<number>) => {
      state.uploadProgress = action.payload;
    },
    clearTestMessages: (state) => {
      state.error = null;
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(logout, () => buildInitialState())

      .addCase(fetchAssignedPatientsThunk.pending, (state) => {
        state.patientsLoading = true;
      })
      .addCase(fetchAssignedPatientsThunk.fulfilled, (state, action) => {
        state.patientsLoading = false;
        state.assignedPatients = action.payload;
      })
      .addCase(fetchAssignedPatientsThunk.rejected, (state, action) => {
        state.patientsLoading = false;
        state.error = action.payload ?? 'Failed to load assigned patients.';
      })

      .addCase(fetchTestsThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTestsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.pagination = action.payload.pagination;
        state.summary = action.payload.summary;
      })
      .addCase(fetchTestsThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Failed to load tests and scans.';
      })

      .addCase(createTestThunk.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(createTestThunk.fulfilled, (state, action) => {
        state.saving = false;
        state.successMessage =
          action.payload.message || 'Test or scan scheduled successfully.';
      })
      .addCase(createTestThunk.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload ?? 'Failed to schedule test.';
      })

      .addCase(updateTestThunk.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(updateTestThunk.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.map((item) =>
          item.id === action.payload.test.id ? action.payload.test : item
        );
        state.successMessage =
          action.payload.message || 'Test or scan updated successfully.';
      })
      .addCase(updateTestThunk.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload ?? 'Failed to update test.';
      })

      .addCase(updateTestStatusThunk.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(updateTestStatusThunk.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.map((item) =>
          item.id === action.payload.test.id ? action.payload.test : item
        );
        state.successMessage =
          action.payload.message || 'Test status updated successfully.';
      })
      .addCase(updateTestStatusThunk.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload ?? 'Failed to update test status.';
      })

      .addCase(uploadTestReportThunk.pending, (state) => {
        state.uploadingReport = true;
        state.uploadProgress = 0;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(uploadTestReportThunk.fulfilled, (state, action) => {
        state.uploadingReport = false;
        state.uploadProgress = 100;
        state.items = state.items.map((item) =>
          item.id === action.payload.test.id ? action.payload.test : item
        );
        state.successMessage =
          action.payload.message || 'Medical test report uploaded successfully.';
      })
      .addCase(uploadTestReportThunk.rejected, (state, action) => {
        state.uploadingReport = false;
        state.uploadProgress = 0;
        state.error = action.payload ?? 'Failed to upload test report.';
      })

      .addCase(deleteTestThunk.pending, (state) => {
        state.deleting = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(deleteTestThunk.fulfilled, (state, action) => {
        state.deleting = false;
        state.items = state.items.filter(
          (item) => item.id !== action.payload.testId
        );
        state.successMessage =
          action.payload.message || 'Test or scan record deleted successfully.';
      })
      .addCase(deleteTestThunk.rejected, (state, action) => {
        state.deleting = false;
        state.error = action.payload ?? 'Failed to delete test.';
      });
  },
});

export const {
  setTestFilters,
  resetTestFilters,
  setTestUploadProgress,
  clearTestMessages,
} = testRecordSlice.actions;

export default testRecordSlice.reducer;
