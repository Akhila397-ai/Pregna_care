import axiosInstance from '@/shared/api/axiosInstance';
import type {
  CreateSymptomPayload,
  PaginatedSymptomsResponse,
  SymptomAnalytics,
  SymptomEntry,
  SymptomFilterParams,
  UpdateSymptomPayload,
} from '../types/symptom.types';

export const symptomApi = {
  getSymptoms: async (
    params: SymptomFilterParams
  ): Promise<PaginatedSymptomsResponse> => {
    const cleanParams: Record<string, string | number> = {
      page: params.page,
      limit: params.limit,
      sort: params.sort,
    };
    if (params.startDate) cleanParams.startDate = params.startDate;
    if (params.endDate) cleanParams.endDate = params.endDate;
    if (params.category) cleanParams.category = params.category;
    if (params.severity) cleanParams.severity = params.severity;

    const res = await axiosInstance.get('/symptoms', { params: cleanParams });
    const data = res.data?.data;
    if (!data || !Array.isArray(data.items)) {
      throw new Error('Unexpected response from /symptoms');
    }
    return data;
  },

  getSymptomById: async (id: string): Promise<SymptomEntry> => {
    const res = await axiosInstance.get(`/symptoms/${id}`);
    return res.data.data;
  },

  getAnalytics: async (range?: {
    startDate?: string;
    endDate?: string;
  }): Promise<SymptomAnalytics> => {
    const cleanParams: Record<string, string> = {};
    if (range?.startDate) cleanParams.startDate = range.startDate;
    if (range?.endDate) cleanParams.endDate = range.endDate;

    const res = await axiosInstance.get('/symptoms/analytics', {
      params: cleanParams,
    });
    return res.data.data;
  },

  createSymptom: async (
    payload: CreateSymptomPayload
  ): Promise<{ entry: SymptomEntry; message?: string }> => {
    const res = await axiosInstance.post('/symptoms', payload);
    return {
      entry: res.data.data,
      message: res.data.message,
    };
  },

  updateSymptom: async (
    id: string,
    payload: UpdateSymptomPayload
  ): Promise<{ entry: SymptomEntry; message?: string }> => {
    const res = await axiosInstance.patch(`/symptoms/${id}`, payload);
    return {
      entry: res.data.data,
      message: res.data.message,
    };
  },

  deleteSymptom: async (id: string): Promise<{ message?: string }> => {
    const res = await axiosInstance.delete(`/symptoms/${id}`);
    return { message: res.data?.message };
  },
};
