import axiosInstance from "@/shared/api/axiosInstance";
import { CreateScheduleItemPayload, ScheduleItem, UpdateScheduleItemPayload } from "../types/schedule.types";

export const scheduleApi = {
    getItems: async (date: string): Promise<ScheduleItem[]> => {
        const res = await axiosInstance.get("/schedule", { params: { date }})
        const data = res.data?.data;
        if(!Array.isArray(data)) throw new Error("Unexpected response from /schedule")
        return data
    },

    createItem: async (payload: CreateScheduleItemPayload): Promise<ScheduleItem> => {
        const res = await axiosInstance.post(`/schedule`, payload)
        return res.data.data;
    },

    updateItem: async(id: string, payload: UpdateScheduleItemPayload): Promise<ScheduleItem> => {
        const res = await axiosInstance.patch(`/schedule/${id}`, payload);
        return res.data.data
    },

    toggleItem: async (id: string): Promise<ScheduleItem> => {
        const res = await axiosInstance.patch(`/schedule/${id}/toggle`);
        return res.data.data
    },

    deleteItem: async (id: string): Promise<void> => {
        await axiosInstance.delete(`/schedule/${id}`)
    }
    
}