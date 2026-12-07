import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { logout } from '@/app/store/slices/auth.slice';
import type { AppAxiosError } from '@/shared/api/axiosInstance';
import { symptomApi } from '../api/symptom.api';
import type {
  CreateSymptomPayload,
  PaginatedSymptomsResponse,
  SymptomAnalytics,
  SymptomEntry,
  SymptomFilterParams,
  SymptomPagination,
  UpdateSymptomPayload,
} from '../types/symptom.types';

interface SymptomState {
  items: SymptomEntry[];
  pagination: SymptomPagination;
  analytics: SymptomAnalytics | null;
  filters: SymptomFilterParams;
  loading: boolean;
  analyticsLoading: boolean;
  saving: boolean;
  deleting: boolean;
  error: string | null;
  successMessage: string | null;
}

const DEFAULT_PAGINATION: SymptomPagination = {
  total: 0,
  page: 1,
  limit: 8,
  totalPages: 0,
  hasNextPage: false,
  hasPrevPage: false,
};

const DEFAULT_FILTERS: SymptomFilterParams = {
  page: 1,
  limit: 8,
  startDate: '',
  endDate: '',
  category: '',
  severity: '',
  sort: 'newest',
};

const buildInitialState = (): SymptomState => ({
  items: [],
  pagination: { ...DEFAULT_PAGINATION },
  analytics: null,
  filters: { ...DEFAULT_FILTERS },
  loading: false,
  analyticsLoading: false,
  saving: false,
  deleting: false,
  error: null,
  successMessage: null,
});

const errorMessage = (error: unknown, fallback: string): string =>
  (error as AppAxiosError).userFriendlyMessage || fallback;

export const fetchSymptomsThunk = createAsyncThunk<
  PaginatedSymptomsResponse,
  SymptomFilterParams,
  { rejectValue: string }
>('symptoms/fetchList', async (filters, { rejectWithValue }) => {
  try {
    return await symptomApi.getSymptoms(filters);
  } catch (error: unknown) {
    return rejectWithValue(errorMessage(error, 'Failed to load symptom history.'));
  }
});

export const fetchSymptomAnalyticsThunk = createAsyncThunk<
  SymptomAnalytics,
  { startDate?: string; endDate?: string } | undefined,
  { rejectValue: string }
>('symptoms/fetchAnalytics', async (range, { rejectWithValue }) => {
  try {
    return await symptomApi.getAnalytics(range);
  } catch (error: unknown) {
    return rejectWithValue(errorMessage(error, 'Failed to load symptom trends.'));
  }
});

export const createSymptomThunk = createAsyncThunk<
  { entry: SymptomEntry; message?: string },
  CreateSymptomPayload,
  { rejectValue: string }
>('symptoms/create', async (payload, { rejectWithValue }) => {
  try {
    return await symptomApi.createSymptom(payload);
  } catch (error: unknown) {
    return rejectWithValue(errorMessage(error, 'Failed to log symptom.'));
  }
});

export const updateSymptomThunk = createAsyncThunk<
  { entry: SymptomEntry; message?: string },
  { id: string; data: UpdateSymptomPayload },
  { rejectValue: string }
>('symptoms/update', async ({ id, data }, { rejectWithValue }) => {
  try {
    return await symptomApi.updateSymptom(id, data);
  } catch (error: unknown) {
    return rejectWithValue(errorMessage(error, 'Failed to update symptom entry.'));
  }
});

export const deleteSymptomThunk = createAsyncThunk<
  { id: string; message?: string },
  string,
  { rejectValue: string }
>('symptoms/delete', async (id, { rejectWithValue }) => {
  try {
    const res = await symptomApi.deleteSymptom(id);
    return { id, message: res.message };
  } catch (error: unknown) {
    return rejectWithValue(errorMessage(error, 'Failed to delete symptom entry.'));
  }
});

const symptomSlice = createSlice({
  name: 'symptoms',
  initialState: buildInitialState(),
  reducers: {
    setSymptomFilters: (state, action: PayloadAction<Partial<SymptomFilterParams>>) => {
      state.filters = {
        ...state.filters,
        ...action.payload,
      };
      state.error = null;
    },
    resetSymptomFilters: (state) => {
      state.filters = { ...DEFAULT_FILTERS };
      state.error = null;
    },
    clearSymptomMessages: (state) => {
      state.error = null;
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(logout, () => buildInitialState())

      .addCase(fetchSymptomsThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSymptomsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchSymptomsThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Failed to load symptom history.';
      })

      .addCase(fetchSymptomAnalyticsThunk.pending, (state) => {
        state.analyticsLoading = true;
      })
      .addCase(fetchSymptomAnalyticsThunk.fulfilled, (state, action) => {
        state.analyticsLoading = false;
        state.analytics = action.payload;
      })
      .addCase(fetchSymptomAnalyticsThunk.rejected, (state, action) => {
        state.analyticsLoading = false;
        state.error = action.payload ?? 'Failed to load symptom trends.';
      })

      .addCase(createSymptomThunk.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(createSymptomThunk.fulfilled, (state, action) => {
        state.saving = false;
        state.successMessage = action.payload.message || 'Symptom logged successfully.';
      })
      .addCase(createSymptomThunk.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload ?? 'Failed to log symptom.';
      })

      .addCase(updateSymptomThunk.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(updateSymptomThunk.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.map((item) =>
          item.id === action.payload.entry.id ? action.payload.entry : item
        );
        state.successMessage =
          action.payload.message || 'Symptom entry updated successfully.';
      })
      .addCase(updateSymptomThunk.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload ?? 'Failed to update symptom entry.';
      })

      .addCase(deleteSymptomThunk.pending, (state) => {
        state.deleting = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(deleteSymptomThunk.fulfilled, (state, action) => {
        state.deleting = false;
        state.items = state.items.filter((item) => item.id !== action.payload.id);
        state.successMessage =
          action.payload.message || 'Symptom entry deleted successfully.';
      })
      .addCase(deleteSymptomThunk.rejected, (state, action) => {
        state.deleting = false;
        state.error = action.payload ?? 'Failed to delete symptom entry.';
      });
  },
});

export const {
  setSymptomFilters,
  resetSymptomFilters,
  clearSymptomMessages,
} = symptomSlice.actions;

export default symptomSlice.reducer;
