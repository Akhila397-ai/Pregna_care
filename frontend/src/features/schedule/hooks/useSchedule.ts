
import { useCallback } from "react";

import {
  useAppDispatch,
  useAppSelector,
} from "@/app/store/hooks";

import {
  fetchScheduleThunk,
  fetchScheduleRangeThunk,
  createScheduleItemThunk,
  updateScheduleItemThunk,
  toggleScheduleItemThunk,
  deleteScheduleItemThunk,
  setScheduleDate,
  clearScheduleError,
} from "../store/schedule.slice";

import type {
  CreateScheduleItemPayload,
  UpdateScheduleItemPayload,
  ScheduleDateRange,
} from "../types/schedule.types";


export const useSchedule = () => {

  const dispatch = useAppDispatch();

  const {
    items,
    weeklyItems,
    date,
    loading,
    weeklyLoading,
    saving,
    error,
  } = useAppSelector((state) => state.schedule);


  const loadDay = useCallback(
    (day: string) => dispatch(fetchScheduleThunk(day)),
    [dispatch]
  );


  const loadRange = useCallback(
    (range: ScheduleDateRange) =>
      dispatch(fetchScheduleRangeThunk(range)),
    [dispatch]
  );


  const changeDate = useCallback(
    (day: string) => dispatch(setScheduleDate(day)),
    [dispatch]
  );


  const clearError = useCallback(
    () => dispatch(clearScheduleError()),
    [dispatch]
  );


  const addItem = useCallback(
    async (payload: CreateScheduleItemPayload): Promise<boolean> => {
      const result = await dispatch(
        createScheduleItemThunk(payload)
      );

      return createScheduleItemThunk.fulfilled.match(result);
    },
    [dispatch]
  );


  const editItem = useCallback(
    async (
      id: string,
      data: UpdateScheduleItemPayload
    ): Promise<boolean> => {
      const result = await dispatch(
        updateScheduleItemThunk({ id, data })
      );

      return updateScheduleItemThunk.fulfilled.match(result);
    },
    [dispatch]
  );


  const toggleItem = useCallback(
    (id: string) => dispatch(toggleScheduleItemThunk(id)),
    [dispatch]
  );


  const removeItem = useCallback(
    (id: string) => dispatch(deleteScheduleItemThunk(id)),
    [dispatch]
  );


  return {
    items,
    weeklyItems,

    date,

    loading,
    weeklyLoading,
    saving,

    error,

    loadDay,
    loadRange,

    changeDate,
    clearError,

    addItem,
    editItem,
    toggleItem,
    removeItem,
  };
};
