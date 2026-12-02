import { useCallback } from "react";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { fetchScheduleThunk, createScheduleItemThunk, updateScheduleItemThunk, toggleScheduleItemThunk, deleteScheduleItemThunk, setScheduleDate, clearScheduleError } from "../store/schedule.slice";
import { CreateScheduleItemPayload, UpdateScheduleItemPayload } from "../types/schedule.types";

export const useSchedule = () => {
    const dispatch = useAppDispatch();
    const {items, date, loading, saving, error} = useAppSelector((state) => state.schedule);

    const loadDay = useCallback((day: string) => dispatch(fetchScheduleThunk(day)), [dispatch]);
    const changeDate = useCallback((day: string) => dispatch(setScheduleDate(day)), [dispatch]);
    const clearError = useCallback(() => dispatch(clearScheduleError()), [dispatch]);


   const addItem = useCallback(
    async (payload: CreateScheduleItemPayload): Promise<boolean> =>
      createScheduleItemThunk.fulfilled.match(await dispatch(createScheduleItemThunk(payload))),
    [dispatch]
  );

  const editItem = useCallback(
    async (id: string, data: UpdateScheduleItemPayload): Promise<boolean> =>
      updateScheduleItemThunk.fulfilled.match(await dispatch(updateScheduleItemThunk({ id, data }))),
    [dispatch]
  );

    const toggleItem = useCallback((id: string) => dispatch(toggleScheduleItemThunk(id)), [dispatch]);
    const removeItem = useCallback((id: string) => dispatch(deleteScheduleItemThunk(id)), [dispatch]);

    return {items, date, loading, saving, error, loadDay, changeDate, clearError, addItem, editItem, toggleItem, removeItem };
}