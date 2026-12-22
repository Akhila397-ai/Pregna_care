import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  AvailabilityConflictItem,
  DoctorDashboardResponse,
  UpdateDoctorProfilePayload,
} from '../types/doctor.types';

const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

const CANONICAL_WEEKDAYS: Record<string, (typeof WEEKDAYS)[number]> = {
  mon: 'Monday',
  monday: 'Monday',
  tue: 'Tuesday',
  tuesday: 'Tuesday',
  wed: 'Wednesday',
  wednesday: 'Wednesday',
  thu: 'Thursday',
  thursday: 'Thursday',
  fri: 'Friday',
  friday: 'Friday',
  sat: 'Saturday',
  saturday: 'Saturday',
  sun: 'Sunday',
  sunday: 'Sunday',
};

const MAX_PROFILE_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
]);

const parseTimeToMinutes = (raw: string): number | null => {
  const match = /^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i.exec(raw.trim());
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toUpperCase();
  if (minutes < 0 || minutes > 59) return null;
  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    if (meridiem === 'AM') hours = hours === 12 ? 0 : hours;
    else hours = hours === 12 ? 12 : hours + 12;
  } else if (hours < 0 || hours > 23) {
    return null;
  }
  return hours * 60 + minutes;
};

const to24HourInputValue = (raw?: string, fallback = '09:00'): string => {
  if (!raw) return fallback;
  const mins = parseTimeToMinutes(raw);
  if (mins === null) return fallback;
  const h = Math.floor(mins / 60)
    .toString()
    .padStart(2, '0');
  const m = (mins % 60).toString().padStart(2, '0');
  return `${h}:${m}`;
};

const formatReadableTime = (raw?: string): string => {
  if (!raw) return 'Not set';
  const mins = parseTimeToMinutes(raw);
  if (mins === null) return raw;
  const h24 = Math.floor(mins / 60);
  const m = (mins % 60).toString().padStart(2, '0');
  const meridiem = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m} ${meridiem}`;
};

const normalizeWeekdays = (days?: string[]): string[] => {
  if (!Array.isArray(days)) return [];
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const d of days) {
    const canonical = CANONICAL_WEEKDAYS[d.trim().toLowerCase()];
    if (canonical && !seen.has(canonical)) {
      seen.add(canonical);
      normalized.push(canonical);
    }
  }
  return WEEKDAYS.filter((day) => seen.has(day) || normalized.includes(day));
};

const IconEdit: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
);

const IconClose: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

const IconCheckCircle: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const IconAlertTriangle: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </svg>
);

const IconCalendarClock: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect width="18" height="18" x="3" y="4" rx="2" />
    <path d="M16 2v4" />
    <path d="M8 2v4" />
    <path d="M3 10h18" />
    <path d="M12 14v3l2 1" />
  </svg>
);

const IconShieldCheck: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const IconCamera: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
    <circle cx="12" cy="13" r="3" />
  </svg>
);

const IconSave: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
    <polyline points="17 21 17 13 7 13 7 21" />
    <polyline points="7 3 7 8 15 8" />
  </svg>
);

interface DoctorProfileViewProps {
  dashboard: DoctorDashboardResponse;
  saving: boolean;
  onUpdateProfile: (payload: UpdateDoctorProfilePayload) => Promise<{
    ok: boolean;
    conflictingAppointments: AvailabilityConflictItem[];
    message?: string;
    error?: string;
  }>;
  onBackToDashboard: () => void;
}

interface FormValues {
  fullName: string;
  specialization: string;
  qualification: string;
  experience: string;
  bio: string;
  consultationFee: string;
  clinicName: string;
  clinicAddress: string;
  phone: string;
  days: string[];
  startTime: string;
  endTime: string;
}

const buildInitialForm = (dashboard: DoctorDashboardResponse): FormValues => ({
  fullName: dashboard.application.fullName || dashboard.name || '',
  specialization: dashboard.application.specialization || '',
  qualification: dashboard.application.qualification || '',
  experience: String(dashboard.application.experience ?? 0),
  bio: dashboard.application.bio || '',
  consultationFee: String(dashboard.application.consultationFee ?? 0),
  clinicName: dashboard.application.clinicName || '',
  clinicAddress: dashboard.application.clinicAddress || '',
  phone: dashboard.phone || '',
  days: normalizeWeekdays(dashboard.application.availability?.days),
  startTime: to24HourInputValue(
    dashboard.application.availability?.startTime,
    '09:00'
  ),
  endTime: to24HourInputValue(
    dashboard.application.availability?.endTime,
    '17:00'
  ),
});

export const DoctorProfileView: React.FC<DoctorProfileViewProps> = ({
  dashboard,
  saving,
  onUpdateProfile,
  onBackToDashboard,
}) => {
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [form, setForm] = useState<FormValues>(() => buildInitialForm(dashboard));
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [conflictingAppointments, setConflictingAppointments] = useState<
    AvailabilityConflictItem[]
  >([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  const currentAvatarUrl = useMemo(() => {
    if (photoPreviewUrl) return photoPreviewUrl;
    return (
      dashboard.imageUrl ||
      dashboard.application.profileImage ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(
        dashboard.name || dashboard.application.fullName
      )}&background=d4f5e2&color=10b981`
    );
  }, [dashboard, photoPreviewUrl]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setValidationError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
      setValidationError('Profile photo must be a JPG, JPEG, or PNG image.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_PROFILE_IMAGE_BYTES) {
      setValidationError('Profile photo size must not exceed 5 MB.');
      e.target.value = '';
      return;
    }

    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }

    setSelectedPhoto(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
  };

  const clearSelectedPhoto = () => {
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setSelectedPhoto(null);
    setPhotoPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleToggleDay = (day: (typeof WEEKDAYS)[number]) => {
    setValidationError(null);
    setForm((prev) => {
      const exists = prev.days.includes(day);
      const nextDays = exists
        ? prev.days.filter((d) => d !== day)
        : WEEKDAYS.filter((wd) => wd === day || prev.days.includes(wd));
      return { ...prev, days: nextDays };
    });
  };

  const handleStartEditing = () => {
    setForm(buildInitialForm(dashboard));
    clearSelectedPhoto();
    setValidationError(null);
    setSaveSuccess(null);
    setIsEditing(true);
  };

  const handleCancelEditing = () => {
    setForm(buildInitialForm(dashboard));
    clearSelectedPhoto();
    setValidationError(null);
    setIsEditing(false);
  };

  const validateForm = (): string | null => {
    if (form.fullName.trim().length < 2 || form.fullName.trim().length > 100) {
      return 'Full name must be between 2 and 100 characters.';
    }
    if (
      form.specialization.trim().length < 2 ||
      form.specialization.trim().length > 100
    ) {
      return 'Specialization must be between 2 and 100 characters.';
    }
    if (
      form.qualification.trim().length < 2 ||
      form.qualification.trim().length > 150
    ) {
      return 'Qualifications must be between 2 and 150 characters.';
    }

    const expNum = Number(form.experience);
    if (Number.isNaN(expNum) || expNum < 0 || expNum > 70) {
      return 'Years of experience must be between 0 and 70.';
    }

    if (form.bio.trim().length > 1000) {
      return 'Professional bio cannot exceed 1000 characters.';
    }

    const feeNum = Number(form.consultationFee);
    if (Number.isNaN(feeNum) || feeNum < 0 || feeNum > 100000) {
      return 'Consultation fee must be between 0 and 100,000.';
    }

    if (form.clinicName.trim().length < 2 || form.clinicName.trim().length > 150) {
      return 'Clinic or hospital name must be between 2 and 150 characters.';
    }

    if (
      form.clinicAddress.trim().length < 2 ||
      form.clinicAddress.trim().length > 300
    ) {
      return 'Clinic address must be between 2 and 300 characters.';
    }

    const trimmedPhone = form.phone.trim();
    if (
      trimmedPhone.length > 0 &&
      (trimmedPhone.length < 6 ||
        trimmedPhone.length > 25 ||
        !/^[0-9+\s()-]+$/.test(trimmedPhone))
    ) {
      return 'Please enter a valid contact phone number (6–25 digits/characters).';
    }

    if (form.days.length === 0) {
      return 'Please select at least one available weekday.';
    }

    const startMins = parseTimeToMinutes(form.startTime);
    const endMins = parseTimeToMinutes(form.endTime);
    if (startMins === null || endMins === null) {
      return 'Please enter valid start and end consultation times.';
    }
    if (startMins >= endMins) {
      return 'End time must be later than start time.';
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setSaveSuccess(null);

    const err = validateForm();
    if (err) {
      setValidationError(err);
      return;
    }

    const result = await onUpdateProfile({
      fullName: form.fullName.trim(),
      specialization: form.specialization.trim(),
      qualification: form.qualification.trim(),
      experience: Number(form.experience),
      bio: form.bio.trim(),
      consultationFee: Number(form.consultationFee),
      clinicName: form.clinicName.trim(),
      clinicAddress: form.clinicAddress.trim(),
      phone: form.phone.trim(),
      availability: {
        days: form.days,
        startTime: form.startTime,
        endTime: form.endTime,
      },
      profileImage: selectedPhoto,
    });

    if (!result.ok) {
      setValidationError(
        result.error || 'Failed to update profile and availability.'
      );
      return;
    }

    clearSelectedPhoto();
    setConflictingAppointments(result.conflictingAppointments || []);
    setSaveSuccess(
      result.message || 'Doctor profile and availability updated successfully.'
    );
    setIsEditing(false);
  };

  const displayedDays = normalizeWeekdays(
    dashboard.application.availability?.days
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[var(--text-primary)]">
            Doctor Profile & Clinic Availability
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Manage your professional credentials, clinic details, and weekly
            appointment schedule (Asia/Kolkata).
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!isEditing ? (
            <button
              type="button"
              onClick={handleStartEditing}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition cursor-pointer"
            >
              <IconEdit />
              Edit Profile & Availability
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleCancelEditing}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-primary)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] disabled:opacity-50 text-xs font-bold transition cursor-pointer"
            >
              <IconClose />
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={onBackToDashboard}
            className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline px-2 py-1 cursor-pointer"
          >
            ← Back to Dashboard
          </button>
        </div>
      </div>

      {/* Feedback & Conflict Banners */}
      {saveSuccess && (
        <div
          role="status"
          className="flex items-start gap-2.5 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold"
        >
          <IconCheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="flex-1">{saveSuccess}</div>
          <button
            type="button"
            onClick={() => setSaveSuccess(null)}
            className="text-[11px] underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {conflictingAppointments.length > 0 && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 space-y-2"
        >
          <div className="flex items-start gap-2">
            <IconAlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div className="text-xs">
              <p className="font-bold">
                {conflictingAppointments.length} upcoming{' '}
                {conflictingAppointments.length === 1
                  ? 'appointment falls'
                  : 'appointments fall'}{' '}
                outside your updated clinic hours
              </p>
              <p className="text-[11px] opacity-90 mt-0.5">
                Existing appointments were preserved and not cancelled
                automatically. Review or reschedule them from the Appointments
                view if needed:
              </p>
            </div>
          </div>
          <ul className="pl-6 space-y-1 text-[11px] list-disc">
            {conflictingAppointments.slice(0, 6).map((item) => (
              <li key={item.appointmentId}>
                <strong>{item.patientName || 'Patient'}</strong> —{' '}
                {new Date(item.appointmentDate).toLocaleDateString()} at{' '}
                <strong>{item.timeSlot}</strong> ({item.status})
              </li>
            ))}
          </ul>
        </div>
      )}

      {validationError && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold"
        >
          {validationError}
        </div>
      )}

      {!isEditing ? (
        /* ── View Mode ─────────────────────────────────────────── */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Summary Card */}
          <div className="lg:col-span-2 bg-[var(--bg-card)] rounded-3xl border border-[var(--border-primary)] p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <img
                src={currentAvatarUrl}
                alt={dashboard.name}
                className="w-20 h-20 rounded-2xl object-cover border-2 border-emerald-500 shrink-0"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-black text-[var(--text-primary)]">
                    Dr. {dashboard.application.fullName || dashboard.name}
                  </h3>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                    {dashboard.application.status === 'approved'
                      ? 'Verified Doctor'
                      : dashboard.application.status}
                  </span>
                </div>
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {dashboard.application.specialization}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {dashboard.application.qualification} •{' '}
                  {dashboard.application.experience} years experience
                </p>
              </div>
            </div>

            {dashboard.application.bio && (
              <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Professional Bio
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                  {dashboard.application.bio}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-1">
                <span className="block text-[11px] font-semibold text-[var(--text-muted)]">
                  Clinic / Hospital
                </span>
                <p className="font-bold text-[var(--text-primary)]">
                  {dashboard.application.clinicName}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-1">
                <span className="block text-[11px] font-semibold text-[var(--text-muted)]">
                  Consultation Fee
                </span>
                <p className="font-bold text-emerald-600 dark:text-emerald-400">
                  ₹{dashboard.application.consultationFee}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-1 sm:col-span-2">
                <span className="block text-[11px] font-semibold text-[var(--text-muted)]">
                  Clinic Address
                </span>
                <p className="font-bold text-[var(--text-primary)]">
                  {dashboard.application.clinicAddress}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-1">
                <span className="block text-[11px] font-semibold text-[var(--text-muted)]">
                  Account Email (Read-only)
                </span>
                <p className="font-semibold text-[var(--text-primary)] break-all">
                  {dashboard.email}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-1">
                <span className="block text-[11px] font-semibold text-[var(--text-muted)]">
                  Contact Phone
                </span>
                <p className="font-semibold text-[var(--text-primary)]">
                  {dashboard.phone || 'Not provided'}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Availability & Verification */}
          <div className="space-y-6">
            <div className="bg-[var(--bg-card)] rounded-3xl border border-[var(--border-primary)] p-6 space-y-4">
              <div className="flex items-center gap-2">
                <IconCalendarClock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-black text-[var(--text-primary)]">
                  Appointment Availability
                </h3>
              </div>

              <div className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Available Weekdays
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {displayedDays.length > 0 ? (
                    displayedDays.map((day) => (
                      <span
                        key={day}
                        className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20"
                      >
                        {day}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[var(--text-muted)]">
                      No available weekdays configured.
                    </span>
                  )}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-1">
                <span className="block text-[11px] font-semibold text-[var(--text-muted)]">
                  Consultation Hours (IST)
                </span>
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  {formatReadableTime(
                    dashboard.application.availability?.startTime
                  )}{' '}
                  —{' '}
                  {formatReadableTime(
                    dashboard.application.availability?.endTime
                  )}
                </p>
              </div>
            </div>

            <div className="bg-[var(--bg-card)] rounded-3xl border border-[var(--border-primary)] p-6 space-y-3">
              <div className="flex items-center gap-2">
                <IconShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-black text-[var(--text-primary)]">
                  Verified Credentials (Read-only)
                </h3>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                Medical council registration and admin verification details
                cannot be modified directly. Contact support if your
                registration changes.
              </p>
              <div className="p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs space-y-1">
                <span className="block text-[11px] text-[var(--text-muted)]">
                  Registration Number
                </span>
                <p className="font-bold text-[var(--text-primary)]">
                  {dashboard.application.registrationNumber}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ── Edit Mode ─────────────────────────────────────────── */
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Profile Photo + Professional Info */}
            <div className="lg:col-span-2 bg-[var(--bg-card)] rounded-3xl border border-[var(--border-primary)] p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-4 border-b border-[var(--border-primary)]">
                <img
                  src={currentAvatarUrl}
                  alt={form.fullName || dashboard.name}
                  className="w-20 h-20 rounded-2xl object-cover border-2 border-emerald-500 shrink-0"
                />
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[var(--text-primary)]">
                    Profile Photo
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    JPG or PNG up to 5 MB. Visible to patients in Find a Doctor
                    and Care Overview.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/jpg,image/png"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] hover:border-emerald-500 text-xs font-bold text-[var(--text-primary)] transition cursor-pointer"
                    >
                      <IconCamera />
                      {selectedPhoto ? 'Change Photo' : 'Upload New Photo'}
                    </button>
                    {selectedPhoto && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={clearSelectedPhoto}
                        className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                      >
                        Remove ({selectedPhoto.name})
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label
                    htmlFor="doctor-profile-fullName"
                    className="block text-xs font-bold text-[var(--text-secondary)]"
                  >
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="doctor-profile-fullName"
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, fullName: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="doctor-profile-specialization"
                    className="block text-xs font-bold text-[var(--text-secondary)]"
                  >
                    Specialization <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="doctor-profile-specialization"
                    type="text"
                    required
                    value={form.specialization}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        specialization: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="doctor-profile-qualification"
                    className="block text-xs font-bold text-[var(--text-secondary)]"
                  >
                    Qualifications <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="doctor-profile-qualification"
                    type="text"
                    required
                    value={form.qualification}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        qualification: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="doctor-profile-experience"
                      className="block text-xs font-bold text-[var(--text-secondary)]"
                    >
                      Experience (yrs) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="doctor-profile-experience"
                      type="number"
                      min={0}
                      max={70}
                      required
                      value={form.experience}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          experience: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-emerald-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="doctor-profile-fee"
                      className="block text-xs font-bold text-[var(--text-secondary)]"
                    >
                      Fee (₹) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="doctor-profile-fee"
                      type="number"
                      min={0}
                      max={100000}
                      required
                      value={form.consultationFee}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          consultationFee: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="doctor-profile-clinicName"
                    className="block text-xs font-bold text-[var(--text-secondary)]"
                  >
                    Clinic / Hospital Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="doctor-profile-clinicName"
                    type="text"
                    required
                    value={form.clinicName}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        clinicName: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="doctor-profile-phone"
                    className="block text-xs font-bold text-[var(--text-secondary)]"
                  >
                    Contact Phone
                  </label>
                  <input
                    id="doctor-profile-phone"
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={form.phone}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label
                    htmlFor="doctor-profile-clinicAddress"
                    className="block text-xs font-bold text-[var(--text-secondary)]"
                  >
                    Clinic Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="doctor-profile-clinicAddress"
                    type="text"
                    required
                    value={form.clinicAddress}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        clinicAddress: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="doctor-profile-bio"
                      className="block text-xs font-bold text-[var(--text-secondary)]"
                    >
                      Professional Bio
                    </label>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {form.bio.length}/1000
                    </span>
                  </div>
                  <textarea
                    id="doctor-profile-bio"
                    rows={3}
                    maxLength={1000}
                    placeholder="Share your clinical focus, maternity care approach, and areas of expertise..."
                    value={form.bio}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, bio: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-emerald-500 resize-y"
                  />
                </div>

                {/* Read-only System Fields */}
                <div className="space-y-1">
                  <span className="block text-xs font-bold text-[var(--text-muted)]">
                    Registration Number (Read-only)
                  </span>
                  <div className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface)]/60 border border-[var(--border-primary)] text-xs text-[var(--text-muted)]">
                    {dashboard.application.registrationNumber}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="block text-xs font-bold text-[var(--text-muted)]">
                    Account Email (Read-only)
                  </span>
                  <div className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface)]/60 border border-[var(--border-primary)] text-xs text-[var(--text-muted)] truncate">
                    {dashboard.email}
                  </div>
                </div>
              </div>
            </div>

            {/* Availability Editor Column */}
            <div className="bg-[var(--bg-card)] rounded-3xl border border-[var(--border-primary)] p-6 space-y-5 h-fit">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <IconCalendarClock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-sm font-black text-[var(--text-primary)]">
                    Clinic Availability (IST)
                  </h3>
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Select your consultation days and hours. New appointment
                  scheduling and rescheduling immediately enforce these hours.
                </p>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-bold text-[var(--text-secondary)]">
                  Available Weekdays <span className="text-rose-500">*</span>
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {WEEKDAYS.map((day) => {
                    const checked = form.days.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => handleToggleDay(day)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border text-left transition cursor-pointer ${
                          checked
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-primary)] hover:border-emerald-500/60'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="doctor-availability-start"
                    className="block text-xs font-bold text-[var(--text-secondary)]"
                  >
                    Start Time <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="doctor-availability-start"
                    type="time"
                    required
                    value={form.startTime}
                    onChange={(e) => {
                      setValidationError(null);
                      setForm((prev) => ({
                        ...prev,
                        startTime: e.target.value,
                      }));
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="doctor-availability-end"
                    className="block text-xs font-bold text-[var(--text-secondary)]"
                  >
                    End Time <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="doctor-availability-end"
                    type="time"
                    required
                    value={form.endTime}
                    onChange={(e) => {
                      setValidationError(null);
                      setForm((prev) => ({ ...prev, endTime: e.target.value }));
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-[var(--border-primary)] flex flex-col gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold shadow-sm transition cursor-pointer"
                >
                  <IconSave />
                  {saving ? 'Saving Changes...' : 'Save Profile & Availability'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleCancelEditing}
                  className="w-full px-4 py-2 rounded-xl border border-[var(--border-primary)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] disabled:opacity-50 text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
