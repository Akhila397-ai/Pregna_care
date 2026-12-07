import React from 'react';
import type { SymptomAnalytics } from '../types/symptom.types';

interface SymptomSummaryCardsProps {
  analytics: SymptomAnalytics | null;
  loading: boolean;
}

export const SymptomSummaryCards: React.FC<SymptomSummaryCardsProps> = ({
  analytics,
  loading,
}) => {
  const total = analytics?.totalSymptoms ?? 0;
  const thisWeek = analytics?.symptomsThisWeek ?? 0;
  const mostFrequent = analytics?.mostFrequentSymptom;
  const highSeverity = analytics?.highSeverityCount ?? 0;

  const cards = [
    {
      label: 'Total Entries',
      value: loading && !analytics ? '—' : String(total),
      hint: 'All recorded logs',
      accent: 'text-emerald-600 dark:text-emerald-400',
      iconBg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400',
      icon: '📋',
    },
    {
      label: 'Symptoms This Week',
      value: loading && !analytics ? '—' : String(thisWeek),
      hint: 'Last 7 days',
      accent: 'text-sky-600 dark:text-sky-400',
      iconBg: 'bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400',
      icon: '📅',
    },
    {
      label: 'Most Frequent Symptom',
      value:
        loading && !analytics
          ? '—'
          : mostFrequent
            ? mostFrequent.name
            : 'None yet',
      hint: mostFrequent ? `${mostFrequent.count} ${mostFrequent.count === 1 ? 'time' : 'times'}` : 'No logs yet',
      accent: 'text-violet-600 dark:text-violet-400',
      iconBg: 'bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400',
      icon: '🔁',
    },
    {
      label: 'High-Severity Entries',
      value: loading && !analytics ? '—' : String(highSeverity),
      hint: 'Severe or Very Severe',
      accent: highSeverity > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--text-primary)]',
      iconBg: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400',
      icon: '⚠️',
    },
  ];

  return (
    <section
      aria-label="Symptom summary"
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
                className={`mt-2 truncate text-2xl font-black tracking-tight ${card.accent}`}
                title={card.value}
              >
                {card.value}
              </p>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">{card.hint}</p>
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
