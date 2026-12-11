import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { AppAxiosError } from '@/shared/api/axiosInstance';
import { careApi } from '../api/care.api';
import type {
  FollowUpRecommendation,
  PatientCareOverview,
} from '../types/care.types';

interface CareState {
  overview: PatientCareOverview | null;
  loading: boolean;
  actionLoadingId: string | null;
  error: string | null;
}

const initialState: CareState = {
  overview: null,
  loading: false,
  actionLoadingId: null,
  error: null,
};

const getErrMsg = (err: unknown, fallback: string): string =>
  (err as AppAxiosError)?.userFriendlyMessage ||
  (err as Error)?.message ||
  fallback;

export const fetchPatientCareOverview = createAsyncThunk<
  PatientCareOverview,
  void,
  { rejectValue: string }
>('care/fetchOverview', async (_, { rejectWithValue }) => {
  try {
    return await careApi.getPatientCareOverview();
  } catch (err) {
    return rejectWithValue(
      getErrMsg(err, 'Unable to load your Care Overview right now.')
    );
  }
});

export const completeCareFollowUp = createAsyncThunk<
  FollowUpRecommendation,
  string,
  { rejectValue: string }
>('care/completeFollowUp', async (followUpId, { rejectWithValue }) => {
  try {
    return await careApi.completePatientFollowUp(followUpId);
  } catch (err) {
    return rejectWithValue(
      getErrMsg(err, 'Unable to update follow-up status.')
    );
  }
});

export const scheduleCareFollowUp = createAsyncThunk<
  FollowUpRecommendation,
  string,
  { rejectValue: string }
>('care/scheduleFollowUp', async (followUpId, { rejectWithValue }) => {
  try {
    return await careApi.schedulePatientFollowUp(followUpId);
  } catch (err) {
    return rejectWithValue(
      getErrMsg(err, 'Unable to schedule follow-up reminder.')
    );
  }
});

const replaceFollowUpInOverview = (
  overview: PatientCareOverview | null,
  updated: FollowUpRecommendation
) => {
  if (!overview) return;
  overview.followUpRecommendations = overview.followUpRecommendations.map((f) =>
    f.id === updated.id ? updated : f
  );
  overview.careHistory = overview.careHistory.map((h) =>
    h.sourceId === updated.id && h.eventType === 'follow_up'
      ? { ...h, status: updated.status }
      : h
  );
};

const careSlice = createSlice({
  name: 'care',
  initialState,
  reducers: {
    clearCareError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPatientCareOverview.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPatientCareOverview.fulfilled, (state, action) => {
        state.loading = false;
        state.overview = action.payload;
      })
      .addCase(fetchPatientCareOverview.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload ?? 'Unable to load your Care Overview right now.';
      })
      .addCase(completeCareFollowUp.pending, (state, action) => {
        state.actionLoadingId = action.meta.arg;
        state.error = null;
      })
      .addCase(completeCareFollowUp.fulfilled, (state, action) => {
        state.actionLoadingId = null;
        replaceFollowUpInOverview(state.overview, action.payload);
      })
      .addCase(completeCareFollowUp.rejected, (state, action) => {
        state.actionLoadingId = null;
        state.error = action.payload ?? 'Unable to update follow-up status.';
      })
      .addCase(scheduleCareFollowUp.pending, (state, action) => {
        state.actionLoadingId = action.meta.arg;
        state.error = null;
      })
      .addCase(scheduleCareFollowUp.fulfilled, (state, action) => {
        state.actionLoadingId = null;
        replaceFollowUpInOverview(state.overview, action.payload);
      })
      .addCase(scheduleCareFollowUp.rejected, (state, action) => {
        state.actionLoadingId = null;
        state.error = action.payload ?? 'Unable to schedule follow-up reminder.';
      });
  },
});

export const { clearCareError } = careSlice.actions;
export default careSlice.reducer;
