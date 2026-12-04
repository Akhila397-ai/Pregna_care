
import axiosInstance from "@/shared/api/axiosInstance";

import type {
  CreateScheduleItemPayload,
  ScheduleItem,
  UpdateScheduleItemPayload,
  ScheduleDateRange,
} from "../types/schedule.types";

export const scheduleApi = {

  // GET TASKS FOR A SELECTED DAY
  getItems: async (
    date: string
  ): Promise<ScheduleItem[]> => {

    const res = await axiosInstance.get("/schedule", {
      params: { date },
    });

    const data = res.data?.data;

    if (!Array.isArray(data)) {
      throw new Error("Unexpected response from /schedule");
    }

    return data;
  },


  // GET TASKS BETWEEN TWO DATES
  getItemsBetweenDates: async (
    range: ScheduleDateRange
  ): Promise<ScheduleItem[]> => {

    const res = await axiosInstance.get(
      "/schedule/range",
      {
        params: range,
      }
    );

    const data = res.data?.data;

    if (!Array.isArray(data)) {
      throw new Error(
        "Unexpected response from /schedule/range"
      );
    }

    return data;
  },


  // CREATE TASK
  createItem: async (
    payload: CreateScheduleItemPayload
  ): Promise<ScheduleItem> => {

    const res = await axiosInstance.post(
      "/schedule",
      payload
    );

    return res.data.data;
  },


  // UPDATE TASK
  updateItem: async (
    id: string,
    payload: UpdateScheduleItemPayload
  ): Promise<ScheduleItem> => {

    const res = await axiosInstance.patch(
      `/schedule/${id}`,
      payload
    );

    return res.data.data;
  },


  // COMPLETE OR UNCOMPLETE TASK
  toggleItem: async (
    id: string
  ): Promise<ScheduleItem> => {

    const res = await axiosInstance.patch(
      `/schedule/${id}/toggle`
    );

    return res.data.data;
  },


  // DELETE TASK
  deleteItem: async (
    id: string
  ): Promise<void> => {

    await axiosInstance.delete(
      `/schedule/${id}`
    );
  },
};
