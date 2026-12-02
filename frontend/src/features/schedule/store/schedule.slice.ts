import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { scheduleApi } from "../api/schedule.api";
import { logout } from "@/app/store/slices/auth.slice";
import type { AppAxiosError } from "@/shared/api/axiosInstance";
import { todayKey } from "../utils/schedule.utils";
import { CreateScheduleItemPayload, ScheduleItem, UpdateScheduleItemPayload } from "../types/schedule.types";
import { deleteDoctorThunk } from "@/app/store/slices/admin.slice";

interface ScheduleState {
    items: ScheduleItem[];
    date: string;
    loading: boolean;
    saving: boolean;
    error: string | null;
}

const buildInitialState = (): ScheduleState => ({
  items: [],
  date: todayKey(),
  loading: false,
  saving: false,
  error: null,
});

const errorMessage = (error: unknown, fallback: string): string => 
(error as AppAxiosError).userFriendlyMessage || fallback;

const sortItems = (items: ScheduleItem[]): ScheduleItem[] => 
[...items].sort((a,b) => {
    if(a.time && b.time) return a.time.localeCompare(b.time);
    if(a.time) return -1;
    if(b.time) return -1;
    return 0;
})

//---thunks---


export const fetchScheduleThunk = createAsyncThunk<ScheduleItem[], string, { rejectValue: string}>(
    'schedule/fetch',
    async (date, {rejectWithValue}) => {
        try {
            return await scheduleApi.getItems(date)
        } catch (error: unknown) {
            return rejectWithValue(errorMessage(error, "failed to load your schedule"))
        }
    }
);

export const createScheduleItemThunk = createAsyncThunk<ScheduleItem, CreateScheduleItemPayload,{ rejectValue: string}>('schedule/create', async (payload, {rejectWithValue}) => {
    try {
        return await scheduleApi.createItem(payload)
    } catch (error: unknown) {
        return rejectWithValue(errorMessage(error, "Failed to add the task"))
    }
})

export const updateScheduleItemThunk = createAsyncThunk<
  ScheduleItem,
  { id: string; data: UpdateScheduleItemPayload },
  { rejectValue: string }
>('schedule/update', async ({ id, data }, { rejectWithValue }) => {
  try {
    return await scheduleApi.updateItem(id, data);
  } catch (error: unknown) {
    return rejectWithValue(errorMessage(error, 'Failed to update the task.'));
  }
});

export const toggleScheduleItemThunk = createAsyncThunk<ScheduleItem, string, { rejectValue: string}>(
    'schedule/toggle',
    async (id, {rejectWithValue}) => {
        try {
            return await scheduleApi.toggleItem(id)
        } catch (error: unknown) {
            return rejectWithValue(errorMessage(error, "Failed to update the task"))
        }
    }
);

export const deleteScheduleItemThunk = createAsyncThunk<string, string, { rejectValue: string }>(
  'schedule/delete',
  async (id, { rejectWithValue }) => {
    try {
      await scheduleApi.deleteItem(id);
      return id;
    } catch (error: unknown) {
      return rejectWithValue(errorMessage(error, 'Failed to delete the task.'));
    }
  }
);


//____slice____

const scheduleSlice = createSlice({
    name: 'schedule',
    initialState: buildInitialState(),
    reducers: {
        setScheduleDate: (state, action: PayloadAction<string>) => {
            state.date = action.payload;
            state.items = [];
            state.error = null;
        },
        clearScheduleError: (state) => {
            state.error = null
       },
    },

    extraReducers: (builder) => {
        builder
        .addCase(logout, () => buildInitialState())

        .addCase(fetchScheduleThunk.pending, (state) => {
            state.loading = true;
            state.error = null
        })

        .addCase(fetchScheduleThunk.fulfilled, (state, action) => {
            state.loading = false;
            if(action.meta.arg === state.date){
                state.items = sortItems(action.payload)
            }
        })

        .addCase(fetchScheduleThunk.rejected, (state,action) => {
            state.loading = false;
            state.error = action.payload ?? "Failed to load your Schedule"
        })

        .addCase(createScheduleItemThunk.pending, (state) => {
            state.saving = true;
            state.error = null;
        })

        .addCase(createScheduleItemThunk.fulfilled, (state,action) => {
            state.saving = false;
            if(action.payload.date === state.date) {
                state.items = sortItems([...state.items, action.payload])
            }
        })

        .addCase(createScheduleItemThunk.rejected, (state,action) => {
            state.saving = false;
            state.error = action.payload ?? "Failed to add the task";
        })

        .addCase(updateScheduleItemThunk.pending, (state) => {
            state.saving = true;
            state.error = null;
        })

        .addCase(updateScheduleItemThunk.fulfilled, (state,action) => {
            state.saving = false;
            const rest = state.items.filter((item) => item.id !== action.payload.id);
            state.items = action.payload.date === state.date ? sortItems([...rest, action.payload]) : rest
        })

        .addCase(updateScheduleItemThunk.rejected, (state,action) => {
            state.saving = false;
            state.error = action.payload ?? "Failed to update the task"
        })

        .addCase(toggleScheduleItemThunk.fulfilled, (state, action) => {
            state.items = state.items.map((item) => (item.id ===action.payload.id ? action.payload: item))
        })

        .addCase(toggleScheduleItemThunk.rejected, (state, action) => {
            state.error = action.payload ?? "failed to update the task"
        })

        .addCase(deleteScheduleItemThunk.fulfilled, (state,action) => {
            state.items = state.items.filter((item) => item.id !== action.payload);
        })

        .addCase(deleteScheduleItemThunk.rejected,(state,action) => {
            state.error = action.payload ?? "Failed to delete the task"
        })
    }
})

export const { setScheduleDate, clearScheduleError} = scheduleSlice.actions;
export default scheduleSlice.reducer;