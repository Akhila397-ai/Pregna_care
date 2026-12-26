import { toast } from 'sonner';
import type { AppAxiosError } from '@/shared/api/axiosInstance';

const DEFAULT_DURATION_MS = 4000;

export const getFriendlyErrorMessage = (
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string => {
  if (typeof error === 'string' && error.trim()) {
    return error.trim();
  }

  if (error && typeof error === 'object') {
    const axiosErr = error as Partial<AppAxiosError>;
    if (
      typeof axiosErr.userFriendlyMessage === 'string' &&
      axiosErr.userFriendlyMessage.trim()
    ) {
      return axiosErr.userFriendlyMessage.trim();
    }

    const responseMsg =
      axiosErr.response?.data?.message || axiosErr.response?.data?.error;
    if (typeof responseMsg === 'string' && responseMsg.trim()) {
      return responseMsg.trim();
    }

    if (error instanceof Error && error.message.trim()) {
      // Avoid surfacing low-level Axios/network codes directly
      if (!/^Request failed with status code \d+$/i.test(error.message)) {
        return error.message.trim();
      }
    }
  }

  return fallback;
};

export const notify = {
  success: (message: string, description?: string): string | number =>
    toast.success(message, { description, duration: DEFAULT_DURATION_MS }),

  error: (message: string, description?: string): string | number =>
    toast.error(message, { description, duration: 5000 }),

  warning: (message: string, description?: string): string | number =>
    toast.warning(message, { description, duration: 4500 }),

  info: (message: string, description?: string): string | number =>
    toast.info(message, { description, duration: DEFAULT_DURATION_MS }),

  loading: (message: string): string | number => toast.loading(message),

  dismiss: (id?: string | number): void => {
    toast.dismiss(id);
  },
};
