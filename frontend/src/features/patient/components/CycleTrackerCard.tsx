import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CycleDetailsResponse } from '@/features/auth/types/auth.types';

interface CycleTrackerCardProps {
  cycleData: CycleDetailsResponse | null;
  onOpenCycleModal: () => void;
  onSwitchToPregnant?: () => void;
}

export const CycleTrackerCard: React.FC<CycleTrackerCardProps> = ({
  cycleData,
  onOpenCycleModal,
  onSwitchToPregnant,
}) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'overview' | 'period' | 'fertile' | 'history'>('overview');

  const currentCycleDay = cycleData?.currentCycleDay ?? 0;
  const cycleLength = cycleData?.cycleLength ?? 28;
  const periodLength = cycleData?.periodLength ?? 5;
  const ovulationDay = cycleData?.ovulationDay ?? Math.max(1, cycleLength - 14);
  const fertileWindowStart = Math.max(1, ovulationDay - 4);
  const fertileWindowEnd = Math.min(cycleLength, ovulationDay + 1);
  const isFertile = cycleData?.isFertile ?? false;
  const daysUntilNextPeriod = cycleData?.daysUntilNextPeriod ?? 0;

  const nextPeriodFormatted = cycleData?.nextPeriodDate
    ? new Date(cycleData.nextPeriodDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    : '';

  const fertileStartFormatted = cycleData?.fertileStartDate
    ? new Date(cycleData.fertileStartDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    : '';

  const fertileEndFormatted = cycleData?.fertileEndDate
    ? new Date(cycleData.fertileEndDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    : '';

  const lastPeriodFormatted = cycleData?.periodStartDate
    ? new Date(cycleData.periodStartDate).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '';

  const cycleDays = Array.from({ length: cycleLength }, (_, i) => i + 1);

  const getDayType = (day: number) => {
    if (day >= 1 && day <= periodLength) return 'period';
    if (day >= fertileWindowStart && day <= fertileWindowEnd) {
      if (day === ovulationDay) return 'ovulation';
      return 'fertile';
    }
    return 'normal';
  };

  return (
    <div className="space-y-6">
      {/* ── Header ───────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            ← Back to Home
          </button>
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] mt-1">
            Your Cycle
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
            Track your cycle progress and estimated fertile window.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCycleModal}
          className="px-3.5 py-2 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] hover:border-emerald-400 text-xs font-bold text-[var(--text-secondary)] transition cursor-pointer self-start sm:self-auto shadow-xs"
        >
          📅 {cycleData ? 'Update Period Date' : 'Set Period Date'}
        </button>
      </div>

      {/* ── Main Cycle Card or Empty Setup Prompt ────────── */}
      {!cycleData ? (
        <div className="bg-[var(--bg-card)] border-2 border-dashed border-emerald-300 dark:border-emerald-900 rounded-3xl p-6 sm:p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center text-2xl mx-auto">
            🌱
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="text-lg font-black text-[var(--text-primary)]">
              Add Your Last Period Date
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              Enter the start date of your last period and average cycle length to calculate your current cycle day, ovulation window, and next period estimate.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCycleModal}
            className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition cursor-pointer"
          >
            Set Cycle Details Now
          </button>
        </div>
      ) : (
        <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="space-y-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                  isFertile
                    ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {isFertile ? 'Fertile Window Active' : 'Follicular / Luteal Phase'}
              </span>

              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[var(--text-primary)]">
                Cycle Day {currentCycleDay}
              </h2>

              <div className="space-y-1 text-xs sm:text-sm text-[var(--text-secondary)]">
                <p>
                  <strong>Next period:</strong> Estimated around <strong>{nextPeriodFormatted}</strong> ({daysUntilNextPeriod} days remaining)
                </p>
                <p>
                  <strong>Fertile window:</strong> Estimated <strong>{fertileStartFormatted} – {fertileEndFormatted}</strong>
                </p>
              </div>

              <p className="text-[11px] text-[var(--text-muted)] pt-1 italic">
                * Dates are mathematical estimates based on your {cycleLength}-day cycle settings.
              </p>
            </div>

            {/* Quick Stat Blocks */}
            <div className="grid grid-cols-2 gap-3 shrink-0">
              <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-center min-w-[120px]">
                <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase block">
                  Next Period
                </span>
                <span className="text-xl font-black text-[var(--text-primary)] mt-1 block">
                  {nextPeriodFormatted}
                </span>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                  In {daysUntilNextPeriod} Days
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-center min-w-[120px]">
                <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase block">
                  Fertile Window
                </span>
                <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1 block">
                  {fertileStartFormatted} – {fertileEndFormatted}
                </span>
                <span className="text-[10px] text-[var(--text-secondary)] font-medium">
                  Peak Ovulation Day {ovulationDay}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 5 Primary Actions ───────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('period')}
          className={`p-4 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between ${
            activeTab === 'period'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-400/30'
              : 'bg-[var(--bg-card)] border-[var(--border-primary)] text-[var(--text-primary)] hover:border-emerald-300'
          }`}
        >
          <span className="text-2xl mb-2 block">🩸</span>
          <span className="font-bold text-xs sm:text-sm block">Track Period</span>
          <span className="text-[10px] text-[var(--text-muted)] mt-0.5">Cycle calendar</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('fertile')}
          className={`p-4 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between ${
            activeTab === 'fertile'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-400/30'
              : 'bg-[var(--bg-card)] border-[var(--border-primary)] text-[var(--text-primary)] hover:border-emerald-300'
          }`}
        >
          <span className="text-2xl mb-2 block">🌸</span>
          <span className="font-bold text-xs sm:text-sm block">Fertile Window</span>
          <span className="text-[10px] text-[var(--text-muted)] mt-0.5">Ovulation timing</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`p-4 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between ${
            activeTab === 'history'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-400/30'
              : 'bg-[var(--bg-card)] border-[var(--border-primary)] text-[var(--text-primary)] hover:border-emerald-300'
          }`}
        >
          <span className="text-2xl mb-2 block">📅</span>
          <span className="font-bold text-xs sm:text-sm block">Cycle Summary</span>
          <span className="text-[10px] text-[var(--text-muted)] mt-0.5">Logged cycle info</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/dashboard/explore')}
          className="p-4 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-left hover:border-emerald-400 transition cursor-pointer flex flex-col justify-between"
        >
          <span className="text-2xl mb-2 block">📚</span>
          <span className="font-bold text-xs sm:text-sm text-[var(--text-primary)] block">Learn</span>
          <span className="text-[10px] text-[var(--text-muted)] mt-0.5">Fertility articles</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/dashboard/doctors')}
          className="p-4 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-left hover:border-emerald-400 transition cursor-pointer flex flex-col justify-between col-span-2 sm:col-span-1"
        >
          <span className="text-2xl mb-2 block">👩‍⚕️</span>
          <span className="font-bold text-xs sm:text-sm text-[var(--text-primary)] block">Find a Doctor</span>
          <span className="text-[10px] text-[var(--text-muted)] mt-0.5">Fertility experts</span>
        </button>
      </div>

      {/* ── Active Sub-Section Insights (when cycleData exists) ── */}
      {cycleData && activeTab === 'fertile' && (
        <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 shadow-xs space-y-2">
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            🌸 Fertile Window &amp; Ovulation Estimate
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Based on your <strong>{cycleLength}-day</strong> cycle, ovulation is estimated around{' '}
            <strong>Cycle Day {ovulationDay}</strong> with peak fertile days between{' '}
            <strong>{fertileStartFormatted}</strong> and <strong>{fertileEndFormatted}</strong> (Cycle Days{' '}
            {fertileWindowStart}–{fertileWindowEnd}).
          </p>
        </div>
      )}

      {cycleData && activeTab === 'history' && (
        <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)]">
            <span className="text-[var(--text-muted)] block">Last Period Start</span>
            <strong className="text-sm text-[var(--text-primary)] mt-1 block">
              {lastPeriodFormatted || 'Not set'}
            </strong>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)]">
            <span className="text-[var(--text-muted)] block">Cycle / Period Length</span>
            <strong className="text-sm text-[var(--text-primary)] mt-1 block">
              {cycleLength} days / {periodLength} days
            </strong>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)]">
            <span className="text-[var(--text-muted)] block">Next Estimated Period</span>
            <strong className="text-sm text-[var(--text-primary)] mt-1 block">
              {nextPeriodFormatted} ({daysUntilNextPeriod} days)
            </strong>
          </div>
        </div>
      )}

      {/* ── Visual Cycle Calendar ────────────────────────── */}
      {cycleData && (
        <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              {cycleLength}-Day Visual Cycle Overview
            </h3>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                <span className="text-[var(--text-secondary)]">Period</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span className="text-[var(--text-secondary)]">Fertile</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-500" />
                <span className="text-[var(--text-secondary)]">Ovulation</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {cycleDays.map((day) => {
              const type = getDayType(day);
              const isToday = currentCycleDay === day;

              let badgeStyle =
                'bg-[var(--bg-surface)] border-[var(--border-primary)] text-[var(--text-primary)]';
              if (type === 'period') {
                badgeStyle =
                  'bg-rose-50 dark:bg-rose-950/40 border-rose-200 text-rose-700 dark:text-rose-300 font-bold';
              } else if (type === 'ovulation') {
                badgeStyle =
                  'bg-teal-100 dark:bg-teal-950/80 border-teal-500 text-teal-800 dark:text-teal-200 font-black';
              } else if (type === 'fertile') {
                badgeStyle =
                  'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 text-emerald-700 dark:text-emerald-300 font-bold';
              }

              return (
                <div
                  key={day}
                  className={`h-11 sm:h-12 rounded-xl border flex flex-col items-center justify-center text-xs relative ${badgeStyle} ${
                    isToday ? 'ring-2 ring-emerald-500 shadow-xs' : ''
                  }`}
                >
                  <span>Day {day}</span>
                  {isToday && (
                    <span className="text-[7px] uppercase font-bold text-emerald-600">Today</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Positive Test Switcher */}
      {onSwitchToPregnant && (
        <div className="bg-gradient-to-r from-rose-500/10 to-pink-500/10 border border-rose-300 dark:border-rose-800 rounded-3xl p-5 text-center shadow-xs">
          <span className="text-2xl block mb-1">🎉</span>
          <h4 className="text-sm font-bold text-[var(--text-primary)]">
            Got a Positive Pregnancy Test?
          </h4>
          <p className="text-xs text-[var(--text-secondary)] mb-3">
            Congratulations! Switch to pregnancy tracking for week-by-week updates and development milestones.
          </p>
          <button
            type="button"
            onClick={onSwitchToPregnant}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
          >
            Switch to Pregnancy Tracking 🤰
          </button>
        </div>
      )}
    </div>
  );
};
