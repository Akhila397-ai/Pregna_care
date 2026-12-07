import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { logout } from '@/app/store/slices/auth.slice';
import type { AppAxiosError } from '@/shared/api/axiosInstance';
import { medicalRecordApi } from '../api/medicalRecord.api';
import type {
  MedicalRecord,
  MedicalRecordFilterParams,
  MedicalRecordPagination,
  MedicalRecordSummary,
  PaginatedMedicalRecordsResponse,
  UploadMedicalRecordPayload,
} from '../types/medicalRecord.types';

interface MedicalRecordState {
  items: MedicalRecord[];
  pagination: MedicalRecordPagination;
  summary: MedicalRecordSummary;
  filters: MedicalRecordFilterParams;
  loading: boolean;
  uploading: boolean;
  uploadProgress: number;
  deleting: boolean;
  error: string | null;
  successMessage: string | null;
}

const DEFAULT_PAGINATION: MedicalRecordPagination = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
  hasNextPage: false,
  hasPrevPage: false,
};

const DEFAULT_SUMMARY: MedicalRecordSummary = {
  totalDocuments: 0,
  ultrasoundCount: 0,
  bloodTestCount: 0,
  recentUploadsCount: 0,
};

const DEFAULT_FILTERS: MedicalRecordFilterParams = {
  page: 1,
  limit: 10,
  category: '',
  startDate: '',
  endDate: '',
  search: '',
  sort: 'newest',
};

const buildInitialState = (): MedicalRecordState => ({
  items: [],
  pagination: { ...DEFAULT_PAGINATION },
  summary: { ...DEFAULT_SUMMARY },
  filters: { ...DEFAULT_FILTERS },
  loading: false,
  uploading: false,
  uploadProgress: 0,
  deleting: false,
  error: null,
  successMessage: null,
});

const errorMessage = (error: unknown, fallback: string): string =>
  (error as AppAxiosError).userFriendlyMessage || fallback;

export const fetchMedicalRecordsThunk = createAsyncThunk<
  PaginatedMedicalRecordsResponse,
  MedicalRecordFilterParams,
  { rejectValue: string }
>('medicalRecords/fetchList', async (filters, { rejectWithValue }) => {
  try {
    return await medicalRecordApi.getRecords(filters);
  } catch (error: unknown) {
    return rejectWithValue(
      errorMessage(error, 'Failed to load medical records.')
    );
  }
});

export const uploadMedicalRecordThunk = createAsyncThunk<
  { record: MedicalRecord; message?: string },
  UploadMedicalRecordPayload,
  { rejectValue: string }
>('medicalRecords/upload', async (payload, { dispatch, rejectWithValue }) => {
  try {
    return await medicalRecordApi.uploadRecord(payload, (percent) => {
      dispatch(setUploadProgress(percent));
    });
  } catch (error: unknown) {
    return rejectWithValue(
      errorMessage(error, 'Failed to upload medical document.')
    );
  }
});

export const deleteMedicalRecordThunk = createAsyncThunk<
  { id: string; message?: string },
  string,
  { rejectValue: string }
>('medicalRecords/delete', async (id, { rejectWithValue }) => {
  try {
    const res = await medicalRecordApi.deleteRecord(id);
    return { id, message: res.message };
  } catch (error: unknown) {
    return rejectWithValue(
      errorMessage(error, 'Failed to delete medical document.')
    );
  }
});

const medicalRecordSlice = createSlice({
  name: 'medicalRecords',
  initialState: buildInitialState(),
  reducers: {
    setMedicalRecordFilters: (
      state,
      action: PayloadAction<Partial<MedicalRecordFilterParams>>
    ) => {
      state.filters = {
        ...state.filters,
        ...action.payload,
      };
      state.error = null;
    },
    resetMedicalRecordFilters: (state) => {
      state.filters = { ...DEFAULT_FILTERS };
      state.error = null;
    },
    setUploadProgress: (state, action: PayloadAction<number>) => {
      state.uploadProgress = action.payload;
    },
    clearMedicalRecordMessages: (state) => {
      state.error = null;
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(logout, () => buildInitialState())

      .addCase(fetchMedicalRecordsThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMedicalRecordsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.pagination = action.payload.pagination;
        state.summary = action.payload.summary;
      })
      .addCase(fetchMedicalRecordsThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Failed to load medical records.';
      })

      .addCase(uploadMedicalRecordThunk.pending, (state) => {
        state.uploading = true;
        state.uploadProgress = 0;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(uploadMedicalRecordThunk.fulfilled, (state, action) => {
        state.uploading = false;
        state.uploadProgress = 100;
        state.successMessage =
          action.payload.message || 'Medical document uploaded successfully.';
      })
      .addCase(uploadMedicalRecordThunk.rejected, (state, action) => {
        state.uploading = false;
        state.uploadProgress = 0;
        state.error = action.payload ?? 'Failed to upload medical document.';
      })

      .addCase(deleteMedicalRecordThunk.pending, (state) => {
        state.deleting = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(deleteMedicalRecordThunk.fulfilled, (state, action) => {
        state.deleting = false;
        state.items = state.items.filter((item) => item.id !== action.payload.id);
        state.successMessage =
          action.payload.message || 'Medical document deleted successfully.';
      })
      .addCase(deleteMedicalRecordThunk.rejected, (state, action) => {
        state.deleting = false;
        state.error = action.payload ?? 'Failed to delete medical document.';
      });
  },
});

export const {
  setMedicalRecordFilters,
  resetMedicalRecordFilters,
  setUploadProgress,
  clearMedicalRecordMessages,
} = medicalRecordSlice.actions;

export default medicalRecordSlice.reducer;
