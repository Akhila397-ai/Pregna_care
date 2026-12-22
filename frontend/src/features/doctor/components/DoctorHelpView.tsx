import React from 'react';
import type { DoctorNavTab } from './DoctorSidebar';

interface DoctorHelpViewProps {
  onNavigateTab: (tab: DoctorNavTab) => void;
  onBackToDashboard: () => void;
}

export const DoctorHelpView: React.FC<DoctorHelpViewProps> = ({
  onNavigateTab,
  onBackToDashboard,
}) => {
  const topics: Array<{
    title: string;
    description: string;
    steps: string[];
    actionLabel: string;
    targetTab: DoctorNavTab;
  }> = [
    {
      title: 'Managing Appointment Requests & Follow-Ups',
      description:
        'Review incoming patient requests, confirm or decline with reasons, reschedule slots, and complete consultations.',
      steps: [
        'Open the Appointments section to filter pending requests, upcoming confirmed visits, and completed consultations.',
        'Click Accept, Reschedule, or Reject on any pending patient request. Patients receive automatic notifications.',
        'Use Schedule Appointment / Follow-up to book a visit within your configured clinic hours.',
      ],
      actionLabel: 'Open Appointments',
      targetTab: 'appointments',
    },
    {
      title: 'Updating Doctor Profile & Clinic Availability',
      description:
        'Keep your specialization, consultation fee, bio, profile photo, and weekly clinic hours accurate.',
      steps: [
        'Navigate to Profile and click Edit Profile & Availability.',
        'Select your active consulting weekdays and set IST start and end times (end time must be later than start time).',
        'Existing upcoming appointments outside new hours are preserved and flagged so you can reschedule them safely.',
      ],
      actionLabel: 'Open Profile & Availability',
      targetTab: 'profile',
    },
    {
      title: 'Accessing Authorized Patient Medical Records',
      description:
        'Review shared ultrasound scans, laboratory PDFs, and historical documents while respecting patient consent.',
      steps: [
        'Only patients with an active primary doctor relationship appear under My Patients and Medical Records.',
        'Document previews respect patient medical-record sharing consent and stream securely without exposing storage keys.',
        'Submitted reports attached to your ordered Test Requests can be reviewed inside the Patient Chart Tests & Scans tab.',
      ],
      actionLabel: 'Open Medical Records',
      targetTab: 'records',
    },
    {
      title: 'Managing Clinical & Push Notifications',
      description:
        'Stay on top of newly uploaded lab reports, rescheduled appointments, and primary care requests.',
      steps: [
        'Click the bell icon in the top navigation bar or Notifications in the sidebar to view your unread clinical alerts.',
        'Click any notification to jump directly to the corresponding appointment, request, or patient chart.',
        'Configure browser push delivery preferences and password security anytime from Settings.',
      ],
      actionLabel: 'Open Notification Settings',
      targetTab: 'settings',
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[var(--text-primary)]">
            Doctor Portal Help Center
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Practical guides for appointments, clinic availability, patient
            records, and notification management.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToDashboard}
          className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
        >
          ← Back to Dashboard
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {topics.map((topic) => (
          <section
            key={topic.title}
            className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-black text-[var(--text-primary)]">
                  {topic.title}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  {topic.description}
                </p>
              </div>
              <ul className="space-y-1.5 text-xs text-[var(--text-muted)] list-disc pl-4">
                {topic.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            </div>

            <div>
              <button
                type="button"
                onClick={() => onNavigateTab(topic.targetTab)}
                className="px-3.5 py-2 rounded-xl bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 text-xs font-bold transition cursor-pointer"
              >
                {topic.actionLabel} →
              </button>
            </div>
          </section>
        ))}
      </div>

      <section className="bg-[var(--bg-card)] border border-emerald-500/30 rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-black text-[var(--text-primary)]">
            Need Verification or Account Support?
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            For medical registration updates, account access questions, or
            technical assistance, email PregnaCare Support at{' '}
            <a
              href="mailto:support@pregnacare.com"
              className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              support@pregnacare.com
            </a>
            .
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('reports')}
          className="px-4 py-2 rounded-xl border border-[var(--border-primary)] hover:border-emerald-500 text-xs font-bold text-[var(--text-primary)] transition cursor-pointer shrink-0 self-start sm:self-auto"
        >
          View Governance Standing
        </button>
      </section>
    </div>
  );
};
