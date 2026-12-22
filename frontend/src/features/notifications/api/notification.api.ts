import axiosInstance from '@/shared/api/axiosInstance';

export type InAppNotificationType =
  | 'TEST_REQUESTED'
  | 'TEST_REPORT_SUBMITTED'
  | 'REPORT_REVIEWED'
  | 'ADDITIONAL_INFO_REQUIRED'
  | 'APPOINTMENT_SCHEDULED'
  | 'APPOINTMENT_UPDATED'
  | 'CONSULTATION_SHARED'
  | 'PRESCRIPTION_SHARED'
  | 'FOLLOW_UP_RECOMMENDED'
  | 'PRIMARY_DOCTOR_REQUEST';

export interface NotificationPreferences {
  pushNotificationsEnabled: boolean;
}

export interface InAppNotification {
  id: string;
  userId: string;
  type: InAppNotificationType;
  title: string;
  message: string;
  url: string;
  metadata?: {
    testRequestId?: string;
    appointmentId?: string;
    consultationNoteId?: string;
    prescriptionId?: string;
    patientId?: string;
    doctorId?: string;
    primaryRequestId?: string;
  };
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export const notificationApi = {
  getMyNotifications: async (): Promise<{
    items: InAppNotification[];
    unreadCount: number;
  }> => {
    const res = await axiosInstance.get<{
      success: boolean;
      data: { items: InAppNotification[]; unreadCount: number };
    }>('/notifications');
    return res.data.data;
  },

  markAsRead: async (notificationId: string): Promise<InAppNotification> => {
    const res = await axiosInstance.patch<{
      success: boolean;
      data: InAppNotification;
    }>(`/notifications/${notificationId}/read`);
    return res.data.data;
  },

  markAllAsRead: async (): Promise<{ updatedCount: number }> => {
    const res = await axiosInstance.patch<{
      success: boolean;
      data: { updatedCount: number };
    }>('/notifications/read-all');
    return res.data.data;
  },

  getPreferences: async (): Promise<NotificationPreferences> => {
    const res = await axiosInstance.get<{
      success: boolean;
      data: NotificationPreferences;
    }>('/notifications/preferences');
    return res.data.data;
  },

  updatePreferences: async (
    pushNotificationsEnabled: boolean
  ): Promise<NotificationPreferences> => {
    const res = await axiosInstance.patch<{
      success: boolean;
      data: NotificationPreferences;
    }>('/notifications/preferences', { pushNotificationsEnabled });
    return res.data.data;
  },
};
