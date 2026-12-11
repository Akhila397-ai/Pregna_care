import axiosInstance from '@/shared/api/axiosInstance';
import type {
  AdminTestOverview,
  AssignedPatientSummary,
  CreateTestPayload,
  PaginatedTestsResponse,
  TestFilterParams,
  TestRecord,
  UpdateTestPayload,
  UpdateTestStatusPayload,
} from '../types/testRecord.types';

export const testRecordApi = {
  getAssignedPatients: async (): Promise<AssignedPatientSummary[]> => {
    const res = await axiosInstance.get('/tests/patients');
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  getTests: async (
    params: TestFilterParams
  ): Promise<PaginatedTestsResponse> => {
    const cleanParams: Record<string, string | number> = {
      page: params.page,
      limit: params.limit,
      bucket: params.bucket,
      sort: params.sort,
    };
    if (params.patientId) cleanParams.patientId = params.patientId;
    if (params.testType) cleanParams.testType = params.testType;
    if (params.status) cleanParams.status = params.status;
    if (params.startDate) cleanParams.startDate = params.startDate;
    if (params.endDate) cleanParams.endDate = params.endDate;

    const res = await axiosInstance.get('/tests', { params: cleanParams });
    const data = res.data?.data;
    if (!data || !Array.isArray(data.items)) {
      throw new Error('Unexpected response from /tests');
    }
    return data;
  },

  createTest: async (
    payload: CreateTestPayload
  ): Promise<{ test: TestRecord; message?: string }> => {
    const res = await axiosInstance.post('/tests', payload);
    return {
      test: res.data.data,
      message: res.data.message,
    };
  },

  updateTest: async (
    testId: string,
    payload: UpdateTestPayload
  ): Promise<{ test: TestRecord; message?: string }> => {
    const res = await axiosInstance.patch(`/tests/${testId}`, payload);
    return {
      test: res.data.data,
      message: res.data.message,
    };
  },

  updateTestStatus: async (
    testId: string,
    payload: UpdateTestStatusPayload
  ): Promise<{ test: TestRecord; message?: string }> => {
    const res = await axiosInstance.patch(`/tests/${testId}/status`, payload);
    return {
      test: res.data.data,
      message: res.data.message,
    };
  },

  uploadReport: async (
    testId: string,
    file: File,
    onProgress?: (percent: number) => void
  ): Promise<{ test: TestRecord; message?: string }> => {
    const formData = new FormData();
    formData.append('file', file);

    const res = await axiosInstance.post(`/tests/${testId}/report`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (!onProgress) return;
        const total = event.total || file.size;
        if (total > 0) {
          onProgress(Math.min(100, Math.round((event.loaded / total) * 100)));
        }
      },
    });

    return {
      test: res.data.data,
      message: res.data.message,
    };
  },

  fetchReportBlob: async (
    testId: string,
    disposition: 'inline' | 'attachment'
  ): Promise<{ blob: Blob; contentType: string }> => {
    const res = await axiosInstance.get<Blob>(`/tests/${testId}/report`, {
      params: { disposition },
      responseType: 'blob',
    });

    const contentType =
      (res.headers['content-type'] as string | undefined) ||
      res.data.type ||
      'application/octet-stream';

    return { blob: res.data, contentType };
  },

  deleteTest: async (testId: string): Promise<{ message?: string }> => {
    const res = await axiosInstance.delete(`/tests/${testId}`);
    return { message: res.data?.message };
  },

  getAdminOverview: async (): Promise<AdminTestOverview> => {
    const res = await axiosInstance.get('/tests/admin/overview');
    return res.data.data;
  },
};
