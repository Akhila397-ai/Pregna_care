import React from 'react';
import type { MedicalRecordSummary } from '../types/medicalRecord.types';

interface MedicalRecordSummaryCardsProps {
  summary: MedicalRecordSummary;
  loading: boolean;
}

export const MedicalRecordSummaryCards: React.FC<
  MedicalRecordSummaryCardsProps
> = ({ summary, loading }) => {
  const cards = [
    {
      label: 'Total Documents',
      value: loading && summary.totalDocuments === 0 ? '—' : String(summary.totalDocuments),
      hint: 'Stored securely',
      accent: 'text-emerald-600 dark:text-emerald-400',
      iconBg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400',
      icon: '🗂️',
    },
    {
      label: 'Ultrasound Reports',
      value: loading && summary.totalDocuments === 0 ? '—' : String(summary.ultrasoundCount),
      hint: 'Prenatal scans',
      accent: 'text-sky-600 dark:text-sky-400',
      iconBg: 'bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400',
      icon: '🩻',
    },
    {
      label: 'Blood Test Reports',
      value: loading && summary.totalDocuments === 0 ? '—' : String(summary.bloodTestCount),
      hint: 'Lab blood panels',
      accent: 'text-rose-600 dark:text-rose-400',
      iconBg: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400',
      icon: '🩸',
    },
    {
      label: 'Recently Uploaded',
      value: loading && summary.totalDocuments === 0 ? '—' : String(summary.recentUploadsCount),
      hint: 'Last 7 days',
      accent: 'text-violet-600 dark:text-violet-400',
      iconBg: 'bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400',
      icon: '⬆️',
    },
  ];

  return (
    <section
      aria-label="Medical records summary"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-4 shadow-xs transition hover:shadow-sm"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--text-secondary)]">
                {card.label}
              </p>
              <p
                className={`mt-2 text-2xl font-black tracking-tight ${card.accent}`}
              >
                {card.value}
              </p>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                {card.hint}
              </p>
            </div>
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg ${card.iconBg}`}
              aria-hidden="true"
            >
              {card.icon}
            </div>
          </div>
        </div>
      ))}
    </section>
  );
};
