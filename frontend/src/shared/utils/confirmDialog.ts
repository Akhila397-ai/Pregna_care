import Swal from 'sweetalert2';

export interface ConfirmDialogOptions {
  title: string;
  text: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'primary';
}

const CONFIRM_COLORS: Record<NonNullable<ConfirmDialogOptions['variant']>, string> = {
  danger: '#e11d48',
  warning: '#d97706',
  primary: '#059669',
};

export const confirmAction = async ({
  title,
  text,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
}: ConfirmDialogOptions): Promise<boolean> => {
  const isDark =
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('dark');

  const result = await Swal.fire({
    title,
    text,
    icon: variant === 'danger' ? 'warning' : variant === 'warning' ? 'warning' : 'question',
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    confirmButtonColor: CONFIRM_COLORS[variant],
    cancelButtonColor: isDark ? '#334155' : '#64748b',
    background: isDark ? '#0f172a' : '#ffffff',
    color: isDark ? '#f8fafc' : '#0f172a',
    reverseButtons: true,
    focusCancel: variant === 'danger',
    customClass: {
      popup: 'rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl',
      confirmButton: 'rounded-xl px-4 py-2 font-semibold',
      cancelButton: 'rounded-xl px-4 py-2 font-semibold',
    },
  });

  return result.isConfirmed;
};
