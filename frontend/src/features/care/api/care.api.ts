import axiosInstance from '@/shared/api/axiosInstance';
import type { CareVisibility } from '@/features/doctor/types/doctor.types';
import type {
  CareTimelineQuery,
  CareTimelineResponse,
  ConsultationNote,
  CreateConsultationNotePayload,
  CreateFollowUpPayload,
  CreatePrescriptionPayload,
  DiscontinuePrescriptionPayload,
  FollowUpRecommendation,
  FollowUpStatus,
  PatientCareOverview,
  Prescription,
  PrescriptionStatus,
  UpdateConsultationNotePayload,
  UpdateFollowUpPayload,
  UpdatePrescriptionPayload,
} from '../types/care.types';

const parseDispositionFileName = (header?: string): string | null => {
  if (!header) return null;
  const utf8Match = header.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      return utf8Match[1];
    }
  }
  const basicMatch = header.match(/filename="?([^";]+)"?/i);
  return basicMatch?.[1] ?? null;
};

export const careApi = {
  // ── Patient Care Overview Endpoints ────────────────────
  getPatientCareOverview: async (): Promise<PatientCareOverview> => {
    const res = await axiosInstance.get<{
      success: boolean;
      data: PatientCareOverview;
    }>('/patient/care-overview');
    return res.data.data;
  },

  getPatientCareTimeline: async (
    params?: CareTimelineQuery
  ): Promise<CareTimelineResponse> => {
    const res = await axiosInstance.get<{
      success: boolean;
      data: CareTimelineResponse;
    }>('/patient/care-overview/timeline', { params });
    return res.data.data;
  },

  getDoctorPatientCareTimeline: async (
    patientId: string,
    params?: CareTimelineQuery
  ): Promise<CareTimelineResponse> => {
    const res = await axiosInstance.get<{
      success: boolean;
      data: CareTimelineResponse;
    }>(`/doctor/care/patients/${patientId}/timeline`, { params });
    return res.data.data;
  },

  getSharedConsultation: async (
    consultationId: string
  ): Promise<ConsultationNote> => {
    const res = await axiosInstance.get<{
      success: boolean;
      data: ConsultationNote;
    }>(`/patient/care-overview/consultations/${consultationId}`);
    return res.data.data;
  },

  getSharedPrescription: async (
    prescriptionId: string
  ): Promise<Prescription> => {
    const res = await axiosInstance.get<{
      success: boolean;
      data: Prescription;
    }>(`/patient/care-overview/prescriptions/${prescriptionId}`);
    return res.data.data;
  },

  fetchPatientPrescriptionDocBlob: async (
    prescriptionId: string,
    disposition: 'inline' | 'attachment'
  ): Promise<{ blob: Blob; fileName: string | null }> => {
    const res = await axiosInstance.get<Blob>(
      `/patient/care-overview/prescriptions/${prescriptionId}/document`,
      {
        params: { disposition },
        responseType: 'blob',
      }
    );
    const contentDisposition = res.headers['content-disposition'] as
      | string
      | undefined;
    return {
      blob: res.data,
      fileName: parseDispositionFileName(contentDisposition),
    };
  },

  completePatientFollowUp: async (
    followUpId: string
  ): Promise<FollowUpRecommendation> => {
    const res = await axiosInstance.patch<{
      success: boolean;
      data: FollowUpRecommendation;
    }>(`/patient/care-overview/follow-ups/${followUpId}/complete`);
    return res.data.data;
  },

  schedulePatientFollowUp: async (
    followUpId: string
  ): Promise<FollowUpRecommendation> => {
    const res = await axiosInstance.post<{
      success: boolean;
      data: FollowUpRecommendation;
    }>(`/patient/care-overview/follow-ups/${followUpId}/schedule`);
    return res.data.data;
  },

  // ── Doctor Consultation Notes ──────────────────────────
  getDoctorConsultations: async (filters?: {
    patientId?: string;
    visibility?: CareVisibility;
  }): Promise<ConsultationNote[]> => {
    const res = await axiosInstance.get<{
      success: boolean;
      data: ConsultationNote[];
    }>('/doctor/care/consultations', { params: filters });
    return res.data.data;
  },

  createConsultationNote: async (
    payload: CreateConsultationNotePayload
  ): Promise<ConsultationNote> => {
    const res = await axiosInstance.post<{
      success: boolean;
      data: ConsultationNote;
    }>('/doctor/care/consultations', payload);
    return res.data.data;
  },

  updateConsultationNote: async (
    consultationId: string,
    payload: UpdateConsultationNotePayload
  ): Promise<ConsultationNote> => {
    const res = await axiosInstance.patch<{
      success: boolean;
      data: ConsultationNote;
    }>(`/doctor/care/consultations/${consultationId}`, payload);
    return res.data.data;
  },

  shareConsultationNote: async (
    consultationId: string
  ): Promise<ConsultationNote> => {
    const res = await axiosInstance.patch<{
      success: boolean;
      data: ConsultationNote;
    }>(`/doctor/care/consultations/${consultationId}/share`);
    return res.data.data;
  },

  deleteConsultationNote: async (consultationId: string): Promise<void> => {
    await axiosInstance.delete(`/doctor/care/consultations/${consultationId}`);
  },

  // ── Doctor Prescriptions ───────────────────────────────
  getDoctorPrescriptions: async (filters?: {
    patientId?: string;
    status?: PrescriptionStatus;
    visibility?: CareVisibility;
  }): Promise<Prescription[]> => {
    const res = await axiosInstance.get<{
      success: boolean;
      data: Prescription[];
    }>('/doctor/care/prescriptions', { params: filters });
    return res.data.data;
  },

  createPrescription: async (
    payload: CreatePrescriptionPayload
  ): Promise<Prescription> => {
    const res = await axiosInstance.post<{
      success: boolean;
      data: Prescription;
    }>('/doctor/care/prescriptions', payload);
    return res.data.data;
  },

  updatePrescription: async (
    prescriptionId: string,
    payload: UpdatePrescriptionPayload
  ): Promise<Prescription> => {
    const res = await axiosInstance.patch<{
      success: boolean;
      data: Prescription;
    }>(`/doctor/care/prescriptions/${prescriptionId}`, payload);
    return res.data.data;
  },

  sharePrescription: async (prescriptionId: string): Promise<Prescription> => {
    const res = await axiosInstance.patch<{
      success: boolean;
      data: Prescription;
    }>(`/doctor/care/prescriptions/${prescriptionId}/share`);
    return res.data.data;
  },

  discontinuePrescription: async (
    prescriptionId: string,
    payload: DiscontinuePrescriptionPayload
  ): Promise<Prescription> => {
    const res = await axiosInstance.patch<{
      success: boolean;
      data: Prescription;
    }>(`/doctor/care/prescriptions/${prescriptionId}/discontinue`, payload);
    return res.data.data;
  },

  uploadPrescriptionDocument: async (
    prescriptionId: string,
    file: File
  ): Promise<Prescription> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await axiosInstance.post<{
      success: boolean;
      data: Prescription;
    }>(`/doctor/care/prescriptions/${prescriptionId}/document`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },

  fetchDoctorPrescriptionDocBlob: async (
    prescriptionId: string,
    disposition: 'inline' | 'attachment'
  ): Promise<{ blob: Blob; fileName: string | null }> => {
    const res = await axiosInstance.get<Blob>(
      `/doctor/care/prescriptions/${prescriptionId}/document`,
      {
        params: { disposition },
        responseType: 'blob',
      }
    );
    const contentDisposition = res.headers['content-disposition'] as
      | string
      | undefined;
    return {
      blob: res.data,
      fileName: parseDispositionFileName(contentDisposition),
    };
  },

  deletePrescription: async (prescriptionId: string): Promise<void> => {
    await axiosInstance.delete(`/doctor/care/prescriptions/${prescriptionId}`);
  },

  // ── Doctor Follow-Up Recommendations ─────────────────────
  getDoctorFollowUps: async (filters?: {
    patientId?: string;
    status?: FollowUpStatus;
    visibility?: CareVisibility;
  }): Promise<FollowUpRecommendation[]> => {
    const res = await axiosInstance.get<{
      success: boolean;
      data: FollowUpRecommendation[];
    }>('/doctor/care/follow-ups', { params: filters });
    return res.data.data;
  },

  createFollowUp: async (
    payload: CreateFollowUpPayload
  ): Promise<FollowUpRecommendation> => {
    const res = await axiosInstance.post<{
      success: boolean;
      data: FollowUpRecommendation;
    }>('/doctor/care/follow-ups', payload);
    return res.data.data;
  },

  updateFollowUp: async (
    followUpId: string,
    payload: UpdateFollowUpPayload
  ): Promise<FollowUpRecommendation> => {
    const res = await axiosInstance.patch<{
      success: boolean;
      data: FollowUpRecommendation;
    }>(`/doctor/care/follow-ups/${followUpId}`, payload);
    return res.data.data;
  },

  shareFollowUp: async (
    followUpId: string
  ): Promise<FollowUpRecommendation> => {
    const res = await axiosInstance.patch<{
      success: boolean;
      data: FollowUpRecommendation;
    }>(`/doctor/care/follow-ups/${followUpId}/share`);
    return res.data.data;
  },

  deleteFollowUp: async (followUpId: string): Promise<void> => {
    await axiosInstance.delete(`/doctor/care/follow-ups/${followUpId}`);
  },
};
