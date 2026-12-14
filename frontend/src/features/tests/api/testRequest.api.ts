import axiosInstance from '@/shared/api/axiosInstance';
import type {
  CreateTestRequestOrderPayload,
  CreateTestRequestOrderResponse,
  PaginatedTestRequestsResponse,
  ReviewTestRequestPayload,
  SubmitTestRequestReportPayload,
  TestRequest,
  TestRequestCategory,
  TestRequestPriority,
  TestRequestStatus,
} from '../types/testRequest.types';

export interface GetTestRequestsParams {
  page?: number;
  limit?: number;
  patientId?: string;
  category?: TestRequestCategory | '';
  priority?: TestRequestPriority | '';
  status?: TestRequestStatus | '';
  sort?: 'newest' | 'oldest';
}

export const testRequestApi = {
  createOrder: async (
    payload: CreateTestRequestOrderPayload
  ): Promise<{ data: CreateTestRequestOrderResponse; message?: string }> => {
    const res = await axiosInstance.post('/test-requests', payload);
    return {
      data: res.data.data,
      message: res.data.message,
    };
  },

  getRequests: async (
    params: GetTestRequestsParams = {}
  ): Promise<PaginatedTestRequestsResponse> => {
    const cleanParams: Record<string, string | number> = {
      page: params.page ?? 1,
      limit: params.limit ?? 30,
      sort: params.sort ?? 'newest',
    };
    if (params.patientId) cleanParams.patientId = params.patientId;
    if (params.category) cleanParams.category = params.category;
    if (params.priority) cleanParams.priority = params.priority;
    if (params.status) cleanParams.status = params.status;

    const res = await axiosInstance.get('/test-requests', {
      params: cleanParams,
    });
    return res.data.data;
  },

  cancelRequest: async (
    requestId: string,
    cancelReason?: string
  ): Promise<{ request: TestRequest; message?: string }> => {
    const res = await axiosInstance.patch(`/test-requests/${requestId}/cancel`, {
      cancelReason: cancelReason?.trim() || undefined,
    });
    return {
      request: res.data.data,
      message: res.data.message,
    };
  },

  submitReport: async (
    requestId: string,
    payload: SubmitTestRequestReportPayload,
    onProgress?: (percent: number) => void
  ): Promise<{ request: TestRequest; message?: string }> => {
    const formData = new FormData();
    formData.append('reportDate', payload.reportDate);
    if (payload.patientNotes?.trim()) {
      formData.append('patientNotes', payload.patientNotes.trim());
    }
    const totalSize = payload.files.reduce((acc, f) => acc + f.size, 0);
    payload.files.forEach((file) => {
      formData.append('files', file);
    });

    const res = await axiosInstance.post(
      `/test-requests/${requestId}/report`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (event) => {
          if (!onProgress) return;
          const total = event.total || totalSize;
          if (total > 0) {
            onProgress(Math.min(100, Math.round((event.loaded / total) * 100)));
          }
        },
      }
    );

    return {
      request: res.data.data,
      message: res.data.message,
    };
  },

  reviewRequest: async (
    requestId: string,
    payload: ReviewTestRequestPayload
  ): Promise<{ request: TestRequest; message?: string }> => {
    const res = await axiosInstance.patch(`/test-requests/${requestId}/review`, payload);
    return {
      request: res.data.data,
      message: res.data.message,
    };
  },
};
