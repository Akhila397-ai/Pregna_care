import axiosInstance from '@/shared/api/axiosInstance';
import {
  DoctorApplyFormData,
  DoctorApplyResponse,
  DoctorStatusResponse,
  DoctorDashboardResponse,
  DoctorResubmitDocumentsFormData,
  GetVerifiedDoctorsResponse,
  UpdateDoctorProfilePayload,
  UpdateDoctorProfileResponse,
} from '../types/doctor.types';

export const doctorApi = {
  // apply
  apply: async (data: DoctorApplyFormData): Promise<DoctorApplyResponse> => {
    const formData = new FormData();

    formData.append('fullName', data.fullName);
    formData.append('specialization', data.specialization);
    formData.append('qualification', data.qualification);
    formData.append('experience', data.experience.toString());
    formData.append('registrationNumber', data.registrationNumber);
    formData.append('consultationFee', data.consultationFee.toString());
    formData.append('clinicName', data.clinicName);
    formData.append('clinicAddress', data.clinicAddress);
    formData.append('availability', JSON.stringify(data.availability));

    if (data.profileImage) {
      formData.append('profileImage', data.profileImage);
    }
    if (data.degreeCertificate) {
      formData.append('degreeCertificate', data.degreeCertificate);
    }
    if (data.registrationCertificate) {
      formData.append('registrationCertificate', data.registrationCertificate);
    }
    if (data.governmentId) {
      formData.append('governmentId', data.governmentId);
    }

    const res = await axiosInstance.post('/doctor/apply', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    return res.data;
  },

  resubmitDocuments: async (
    data: DoctorResubmitDocumentsFormData
  ): Promise<DoctorStatusResponse & { success?: boolean; message?: string }> => {
    const formData = new FormData();

    if (data.profileImage) {
      formData.append('profileImage', data.profileImage);
    }
    if (data.degreeCertificate) {
      formData.append('degreeCertificate', data.degreeCertificate);
    }
    if (data.registrationCertificate) {
      formData.append('registrationCertificate', data.registrationCertificate);
    }
    if (data.governmentId) {
      formData.append('governmentId', data.governmentId);
    }

    const res = await axiosInstance.patch('/doctor/resubmit-documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    return res.data;
  },

  getMyStatus: async (): Promise<DoctorStatusResponse> => {
    const res = await axiosInstance.get('/doctor/my-status');
    return res.data;
  },

  getMyDashboard: async (): Promise<DoctorDashboardResponse> => {
    const res = await axiosInstance.get('/doctor/my-dashboard');
    return res.data;
  },

  updateMyProfile: async (
    data: UpdateDoctorProfilePayload
  ): Promise<UpdateDoctorProfileResponse> => {
    const formData = new FormData();

    formData.append('fullName', data.fullName);
    formData.append('specialization', data.specialization);
    formData.append('qualification', data.qualification);
    formData.append('experience', data.experience.toString());
    formData.append('bio', data.bio ?? '');
    formData.append('consultationFee', data.consultationFee.toString());
    formData.append('clinicName', data.clinicName);
    formData.append('clinicAddress', data.clinicAddress);
    formData.append('phone', data.phone ?? '');
    formData.append('availability', JSON.stringify(data.availability));

    if (data.profileImage) {
      formData.append('profileImage', data.profileImage);
    }

    const res = await axiosInstance.patch<UpdateDoctorProfileResponse>(
      '/doctor/my-profile',
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );

    return res.data;
  },

  getVerifiedDoctors: async (): Promise<GetVerifiedDoctorsResponse> => {
    const res = await axiosInstance.get('/doctor/verified');
    return res.data;
  },

  // ── Appointments ───────────────────────────
  bookAppointment: async (data: import('../types/doctor.types').BookAppointmentRequest) => {
    const res = await axiosInstance.post<{ success: boolean; message: string; data: import('../types/doctor.types').Appointment }>(
      '/doctor/appointments/book',
      data
    );
    return res.data;
  },

  requestAppointment: async (data: import('../types/doctor.types').BookAppointmentRequest) => {
    const res = await axiosInstance.post<{ success: boolean; message: string; data: import('../types/doctor.types').Appointment }>(
      '/doctor/appointments/request',
      data
    );
    return res.data;
  },

  scheduleDoctorAppointment: async (
    data: import('../types/doctor.types').DoctorScheduleAppointmentRequest
  ) => {
    const res = await axiosInstance.post<{ success: boolean; message: string; data: import('../types/doctor.types').Appointment }>(
      '/doctor/appointments/doctor-schedule',
      data
    );
    return res.data;
  },

  getPatientAppointments: async () => {
    const res = await axiosInstance.get<{ success: boolean; data: import('../types/doctor.types').Appointment[] }>(
      '/doctor/appointments/patient'
    );
    return res.data;
  },

  getDoctorAppointments: async () => {
    const res = await axiosInstance.get<{ success: boolean; data: import('../types/doctor.types').Appointment[] }>(
      '/doctor/appointments/doctor'
    );
    return res.data;
  },

  respondToAppointmentRequest: async (
    appointmentId: string,
    data: import('../types/doctor.types').RespondAppointmentRequestPayload
  ) => {
    const res = await axiosInstance.patch<{ success: boolean; message: string; data: import('../types/doctor.types').Appointment }>(
      `/doctor/appointments/${appointmentId}/respond`,
      data
    );
    return res.data;
  },

  rescheduleAppointment: async (
    appointmentId: string,
    data: import('../types/doctor.types').RescheduleAppointmentRequest
  ) => {
    const res = await axiosInstance.patch<{ success: boolean; message: string; data: import('../types/doctor.types').Appointment }>(
      `/doctor/appointments/${appointmentId}/reschedule`,
      data
    );
    return res.data;
  },

  completeAppointment: async (
    appointmentId: string,
    data: import('../types/doctor.types').CompleteAppointmentRequest
  ) => {
    const res = await axiosInstance.patch<{ success: boolean; message: string; data: import('../types/doctor.types').Appointment }>(
      `/doctor/appointments/${appointmentId}/complete`,
      data
    );
    return res.data;
  },

  cancelAppointment: async (
    appointmentId: string,
    data: import('../types/doctor.types').CancelAppointmentRequest
  ) => {
    const res = await axiosInstance.patch<{ success: boolean; message: string; data: import('../types/doctor.types').Appointment }>(
      `/doctor/appointments/${appointmentId}/cancel`,
      data
    );
    return res.data;
  },

  // ── Primary Doctor (Patient Side) ───────────
  getPatientPrimaryDoctor: async () => {
    const res = await axiosInstance.get<{ success: boolean; data: import('../types/doctor.types').PatientPrimaryDoctorStatus }>(
      '/auth/primary-doctor'
    );
    return res.data;
  },

  requestPrimaryDoctor: async (
    doctorId: string,
    options?: import('../types/doctor.types').RequestPrimaryDoctorOptions
  ) => {
    const res = await axiosInstance.post<{ success: boolean; message: string; data: import('../types/doctor.types').PrimaryDoctorRelationship }>(
      '/auth/primary-doctor/request',
      { doctorId, ...options }
    );
    return res.data;
  },

  cancelPrimaryDoctorRequest: async () => {
    const res = await axiosInstance.post<{ success: boolean; message: string }>(
      '/auth/primary-doctor/cancel'
    );
    return res.data;
  },

  removePrimaryDoctor: async () => {
    const res = await axiosInstance.post<{ success: boolean; message: string }>(
      '/auth/primary-doctor/remove'
    );
    return res.data;
  },

  updatePrimaryDoctorConsent: async (
    consent: import('../types/doctor.types').UpdatePrimaryDoctorConsentRequest
  ) => {
    const res = await axiosInstance.patch<{
      success: boolean;
      message: string;
      data: import('../types/doctor.types').PrimaryDoctorRelationship;
    }>('/auth/primary-doctor/consent', consent);
    return res.data;
  },

  // ── Primary Doctor (Doctor Side) ───────────
  getDoctorPrimaryRequests: async (
    status: 'pending' | 'active' | 'declined' | 'cancelled' | 'ended' | 'all' = 'pending'
  ) => {
    const res = await axiosInstance.get<{ success: boolean; data: import('../types/doctor.types').PrimaryDoctorRelationship[] }>(
      '/doctor/primary-requests',
      { params: { status } }
    );
    return res.data;
  },

  respondToPrimaryRequest: async (
    requestId: string,
    data: import('../types/doctor.types').RespondPrimaryDoctorRequest
  ) => {
    const res = await axiosInstance.post<{ success: boolean; message: string; data: import('../types/doctor.types').PrimaryDoctorRelationship }>(
      `/doctor/primary-requests/${requestId}/respond`,
      data
    );
    return res.data;
  },

  // ── Patient-Wise Doctor Dashboard ───────────
  getMyPrimaryPatients: async (
    params?: import('../types/doctor.types').DoctorPatientsQueryParams
  ) => {
    const cleanParams: Record<string, string | number> = {
      page: params?.page ?? 1,
      limit: params?.limit ?? 12,
      trimester: params?.trimester ?? 'all',
    };
    if (params?.search?.trim()) {
      cleanParams.search = params.search.trim();
    }
    const res = await axiosInstance.get<{
      success: boolean;
      data: import('../types/doctor.types').PaginatedDoctorPatientsResponse;
    }>('/doctor/patients', { params: cleanParams });
    return res.data;
  },

  getMyPatientOverview: async (patientId: string) => {
    const res = await axiosInstance.get<{
      success: boolean;
      data: import('../types/doctor.types').DoctorPatientProfileOverview;
    }>(`/doctor/patients/${patientId}`);
    return res.data;
  },

  getMyPatientAppointments: async (patientId: string) => {
    const res = await axiosInstance.get<{
      success: boolean;
      data: import('../types/doctor.types').Appointment[];
    }>(`/doctor/patients/${patientId}/appointments`);
    return res.data;
  },

  getMyPatientMedicalRecords: async (
    patientId: string,
    params?: Partial<import('@/features/medicalRecords/types/medicalRecord.types').MedicalRecordFilterParams>
  ) => {
    const cleanParams: Record<string, string | number> = {
      page: params?.page ?? 1,
      limit: params?.limit ?? 20,
      sort: params?.sort ?? 'newest',
    };
    if (params?.category) cleanParams.category = params.category;
    if (params?.startDate) cleanParams.startDate = params.startDate;
    if (params?.endDate) cleanParams.endDate = params.endDate;
    if (params?.search?.trim()) cleanParams.search = params.search.trim();

    const res = await axiosInstance.get<{
      success: boolean;
      data: import('../types/doctor.types').DoctorPatientMedicalRecordsResponse;
    }>(`/doctor/patients/${patientId}/medical-records`, { params: cleanParams });
    return res.data;
  },

  getMyPatientConsultations: async (patientId: string) => {
    const res = await axiosInstance.get<{
      success: boolean;
      data: import('../types/doctor.types').DoctorPatientConsultationsResponse;
    }>(`/doctor/patients/${patientId}/consultations`);
    return res.data;
  },

  getMyPatientCareTimeline: async (patientId: string) => {
    const res = await axiosInstance.get<{
      success: boolean;
      data: import('../types/doctor.types').DoctorPatientCareTimelineItem[];
    }>(`/doctor/patients/${patientId}/care-timeline`);
    return res.data;
  },

  // ── Reporting ──────────────────────────────
  submitDoctorReport: async (data: import('../types/doctor.types').SubmitDoctorReportRequest) => {
    const res = await axiosInstance.post<{ success: boolean; message: string; data: import('../types/doctor.types').DoctorReport }>(
      '/doctor/reports',
      data
    );
    return res.data;
  },
};