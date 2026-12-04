
import {
  createSlice,
  createAsyncThunk,
  PayloadAction,
} from "@reduxjs/toolkit";

import { scheduleApi } from "../api/schedule.api";
import { logout } from "@/app/store/slices/auth.slice";

import type { AppAxiosError } from "@/shared/api/axiosInstance";

import { todayKey } from "../utils/schedule.utils";

import type {
  CreateScheduleItemPayload,
  ScheduleItem,
  UpdateScheduleItemPayload,
  ScheduleDateRange,
} from "../types/schedule.types";


interface ScheduleState {
  items: ScheduleItem[];
  weeklyItems: ScheduleItem[];

  date: string;

  loading: boolean;
  weeklyLoading: boolean;
  saving: boolean;

  error: string | null;
}


const buildInitialState = (): ScheduleState => ({
  items: [],
  weeklyItems: [],

  date: todayKey(),

  loading: false,
  weeklyLoading: false,
  saving: false,

  error: null,
});


const errorMessage = (
  error: unknown,
  fallback: string
): string =>
  (error as AppAxiosError).userFriendlyMessage || fallback;


const sortItems = (
  items: ScheduleItem[]
): ScheduleItem[] =>
  [...items].sort((a, b) => {
    const dateComparison = a.date.localeCompare(b.date);

    if (dateComparison !== 0) {
      return dateComparison;
    }

    if (a.time && b.time) {
      return a.time.localeCompare(b.time);
    }

    if (a.time) return -1;
    if (b.time) return 1;

    return 0;
  });


// FETCH SELECTED DAY
export const fetchScheduleThunk = createAsyncThunk<
  ScheduleItem[],
  string,
  { rejectValue: string }
>(
  "schedule/fetch",
  async (date, { rejectWithValue }) => {
    try {
      return await scheduleApi.getItems(date);
    } catch (error: unknown) {
      return rejectWithValue(
        errorMessage(error, "Failed to load your schedule.")
      );
    }
  }
);


// FETCH WEEKLY TASKS
export const fetchScheduleRangeThunk = createAsyncThunk<
  ScheduleItem[],
  ScheduleDateRange,
  { rejectValue: string }
>(
  "schedule/fetchRange",
  async (range, { rejectWithValue }) => {
    try {
      return await scheduleApi.getItemsBetweenDates(range);
    } catch (error: unknown) {
      return rejectWithValue(
        errorMessage(error, "Failed to load weekly schedule.")
      );
    }
  }
);


// CREATE TASK
export const createScheduleItemThunk = createAsyncThunk<
  ScheduleItem,
  CreateScheduleItemPayload,
  { rejectValue: string }
>(
  "schedule/create",
  async (payload, { rejectWithValue }) => {
    try {
      return await scheduleApi.createItem(payload);
    } catch (error: unknown) {
      return rejectWithValue(
        errorMessage(error, "Failed to add the task.")
      );
    }
  }
);


// UPDATE TASK
export const updateScheduleItemThunk = createAsyncThunk<
  ScheduleItem,
  { id: string; data: UpdateScheduleItemPayload },
  { rejectValue: string }
>(
  "schedule/update",
  async ({ id, data }, { rejectWithValue }) => {
    try {
      return await scheduleApi.updateItem(id, data);
    } catch (error: unknown) {
      return rejectWithValue(
        errorMessage(error, "Failed to update the task.")
      );
    }
  }
);


// COMPLETE OR UNCOMPLETE TASK
export const toggleScheduleItemThunk = createAsyncThunk<
  ScheduleItem,
  string,
  { rejectValue: string }
>(
  "schedule/toggle",
  async (id, { rejectWithValue }) => {
    try {
      return await scheduleApi.toggleItem(id);
    } catch (error: unknown) {
      return rejectWithValue(
        errorMessage(error, "Failed to update the task.")
      );
    }
  }
);


// DELETE TASK
export const deleteScheduleItemThunk = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>(
  "schedule/delete",
  async (id, { rejectWithValue }) => {
    try {
      await scheduleApi.deleteItem(id);
      return id;
    } catch (error: unknown) {
      return rejectWithValue(
        errorMessage(error, "Failed to delete the task.")
      );
    }
  }
);


const scheduleSlice = createSlice({
  name: "schedule",

  initialState: buildInitialState(),

  reducers: {
    setScheduleDate: (
      state,
      action: PayloadAction<string>
    ) => {
      state.date = action.payload;
      state.items = [];
      state.error = null;
    },

    clearScheduleError: (state) => {
      state.error = null;
    },
  },

  extraReducers: (builder) => {

    builder

      .addCase(logout, () => buildInitialState())


      // DAILY FETCH
      .addCase(fetchScheduleThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(fetchScheduleThunk.fulfilled, (state, action) => {
        state.loading = false;

        if (action.meta.arg === state.date) {
          state.items = sortItems(action.payload);
        }
      })

      .addCase(fetchScheduleThunk.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload ?? "Failed to load your schedule.";
      })


      // WEEKLY FETCH
      .addCase(fetchScheduleRangeThunk.pending, (state) => {
        state.weeklyLoading = true;
      })

      .addCase(fetchScheduleRangeThunk.fulfilled, (state, action) => {
        state.weeklyLoading = false;
        state.weeklyItems = sortItems(action.payload);
      })

      .addCase(fetchScheduleRangeThunk.rejected, (state, action) => {
        state.weeklyLoading = false;
        state.error =
          action.payload ?? "Failed to load weekly schedule.";
      })


      // CREATE
      .addCase(createScheduleItemThunk.pending, (state) => {
        state.saving = true;
        state.error = null;
      })

      .addCase(createScheduleItemThunk.fulfilled, (state, action) => {
        state.saving = false;

        if (action.payload.date === state.date) {
          state.items = sortItems([
            ...state.items,
            action.payload,
          ]);
        }

        state.weeklyItems = sortItems([
          ...state.weeklyItems,
          action.payload,
        ].filter(
          (item, index, array) =>
            array.findIndex((entry) => entry.id === item.id) === index
        ));
      })

      .addCase(createScheduleItemThunk.rejected, (state, action) => {
        state.saving = false;
        state.error =
          action.payload ?? "Failed to add the task.";
      })


      // UPDATE
      .addCase(updateScheduleItemThunk.pending, (state) => {
        state.saving = true;
        state.error = null;
      })

      .addCase(updateScheduleItemThunk.fulfilled, (state, action) => {
        state.saving = false;

        state.items = state.items.filter(
          (item) => item.id !== action.payload.id
        );

        if (action.payload.date === state.date) {
          state.items = sortItems([
            ...state.items,
            action.payload,
          ]);
        }

        state.weeklyItems = state.weeklyItems.filter(
          (item) => item.id !== action.payload.id
        );

        state.weeklyItems = sortItems([
          ...state.weeklyItems,
          action.payload,
        ]);
      })

      .addCase(updateScheduleItemThunk.rejected, (state, action) => {
        state.saving = false;
        state.error =
          action.payload ?? "Failed to update the task.";
      })


      // TOGGLE
      .addCase(toggleScheduleItemThunk.fulfilled, (state, action) => {
        state.items = state.items.map((item) =>
          item.id === action.payload.id
            ? action.payload
            : item
        );

        state.weeklyItems = state.weeklyItems.map((item) =>
          item.id === action.payload.id
            ? action.payload
            : item
        );
      })

      .addCase(toggleScheduleItemThunk.rejected, (state, action) => {
        state.error =
          action.payload ?? "Failed to update the task.";
      })


      // DELETE
      .addCase(deleteScheduleItemThunk.fulfilled, (state, action) => {
        state.items = state.items.filter(
          (item) => item.id !== action.payload
        );

        state.weeklyItems = state.weeklyItems.filter(
          (item) => item.id !== action.payload
        );
      })

      .addCase(deleteScheduleItemThunk.rejected, (state, action) => {
        state.error =
          action.payload ?? "Failed to delete the task.";
      });
  },
});


export const {
  setScheduleDate,
  clearScheduleError,
} = scheduleSlice.actions;

export default scheduleSlice.reducer;
