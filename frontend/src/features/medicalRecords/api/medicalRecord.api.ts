import axiosInstance from '@/shared/api/axiosInstance';
import type {
  MedicalRecord,
  MedicalRecordFilterParams,
  PaginatedMedicalRecordsResponse,
  UploadMedicalRecordPayload,
} from '../types/medicalRecord.types';

export const medicalRecordApi = {
  getRecords: async (
    params: MedicalRecordFilterParams
  ): Promise<PaginatedMedicalRecordsResponse> => {
    const cleanParams: Record<string, string | number> = {
      page: params.page,
      limit: params.limit,
      sort: params.sort,
    };
    if (params.category) cleanParams.category = params.category;
    if (params.startDate) cleanParams.startDate = params.startDate;
    if (params.endDate) cleanParams.endDate = params.endDate;
    if (params.search?.trim()) cleanParams.search = params.search.trim();

    const res = await axiosInstance.get('/medical-records', {
      params: cleanParams,
    });
    const data = res.data?.data;
    if (!data || !Array.isArray(data.items)) {
      throw new Error('Unexpected response from /medical-records');
    }
    return data;
  },

  uploadRecord: async (
    payload: UploadMedicalRecordPayload,
    onProgress?: (percent: number) => void
  ): Promise<{ record: MedicalRecord; message?: string }> => {
    const formData = new FormData();
    formData.append('title', payload.title.trim());
    formData.append('category', payload.category);
    formData.append('documentDate', payload.documentDate);
    if (payload.description?.trim()) {
      formData.append('description', payload.description.trim());
    }
    formData.append('file', payload.file);

    const res = await axiosInstance.post('/medical-records', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (event) => {
        if (!onProgress) return;
        const total = event.total || payload.file.size;
        if (total > 0) {
          onProgress(Math.min(100, Math.round((event.loaded / total) * 100)));
        }
      },
    });

    return {
      record: res.data.data,
      message: res.data.message,
    };
  },

  fetchRecordBlob: async (
    id: string,
    mode: 'view' | 'download'
  ): Promise<{ blob: Blob; contentType: string }> => {
    const res = await axiosInstance.get<Blob>(`/medical-records/${id}/${mode}`, {
      responseType: 'blob',
    });

    const contentType =
      (res.headers['content-type'] as string | undefined) ||
      res.data.type ||
      'application/octet-stream';

    return {
      blob: res.data,
      contentType,
    };
  },

  deleteRecord: async (id: string): Promise<{ message?: string }> => {
    const res = await axiosInstance.delete(`/medical-records/${id}`);
    return { message: res.data?.message };
  },
};
