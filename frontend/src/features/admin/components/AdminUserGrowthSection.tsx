import React, { useEffect, useState } from 'react';
import { useAdmin } from '../hooks/useAdmin';
import type { UserGrowthPeriod, UserGrowthPoint } from '../types/admin.types';

const PERIOD_OPTIONS: Array<{ value: UserGrowthPeriod; label: string }> = [
  { value: 'weekly', label: 'Weekly (7d)' },
  { value: 'monthly', label: 'Monthly (30d)' },
  { value: 'yearly', label: 'Yearly (12m)' },
];

export const AdminUserGrowthSection: React.FC = () => {
  const {
    userGrowth,
    userGrowthLoading,
    userGrowthError,
    getUserGrowthAnalytics,
  } = useAdmin();

  const [period, setPeriod] = useState<UserGrowthPeriod>('monthly');
  const [hoveredPoint, setHoveredPoint] = useState<UserGrowthPoint | null>(null);

  useEffect(() => {
    void getUserGrowthAnalytics(period).catch(() => undefined);
  }, [getUserGrowthAnalytics, period]);

  const series = userGrowth?.series ?? [];
  const maxVal = Math.max(
    1,
    ...series.map((point) => Math.max(point.patients, point.doctors, point.total))
  );

  const chartWidth = 760;
  const chartHeight = 230;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 38;
  const plotWidth = chartWidth - padLeft - padRight;
  const plotHeight = chartHeight - padTop - padBottom;
  const stepX = series.length > 0 ? plotWidth / series.length : plotWidth;
  const groupWidth = Math.min(28, Math.max(6, stepX * 0.68));
  const barWidth = Math.max(3, groupWidth / 2 - 1);

  return (
    <section className="bg-[var(--bg-card)] rounded-2xl p-6 border border-[var(--border-primary)] shadow-xs space-y-5 mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            User Growth Analytics
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Actual patient and doctor registrations over time based on verified database timestamps.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[var(--bg-muted)] rounded-xl self-start sm:self-auto">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              disabled={userGrowthLoading}
              onClick={() => setPeriod(opt.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-60 ${
                period === opt.value
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {userGrowthError && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between">
          <span>{userGrowthError}</span>
          <button
            type="button"
            disabled={userGrowthLoading}
            onClick={() => void getUserGrowthAnalytics(period).catch(() => undefined)}
            className="font-semibold underline ml-3"
          >
            Retry
          </button>
        </div>
      )}

      {userGrowthLoading && !userGrowth ? (
        <div className="py-12 text-center text-xs text-[var(--text-muted)]">
          Loading user growth analytics...
        </div>
      ) : userGrowth ? (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {
                label: 'Total Registered Users',
                value: userGrowth.totalRegisteredUsers,
                sub: `${userGrowth.totalPatients} patients · ${userGrowth.totalDoctors} doctors`,
              },
              {
                label: 'New in Period',
                value: userGrowth.periodNewRegistrations,
                sub: PERIOD_OPTIONS.find((p) => p.value === period)?.label ?? '',
              },
              {
                label: 'New Patients',
                value: userGrowth.periodNewPatients,
                sub: 'Patient registrations',
              },
              {
                label: 'New Doctors',
                value: userGrowth.periodNewDoctors,
                sub: 'Doctor registrations',
              },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-3.5"
              >
                <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                  {card.label}
                </p>
                <p className="mt-1 text-xl font-black text-[var(--text-primary)]">
                  {card.value}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  {card.sub}
                </p>
              </div>
            ))}
          </div>

          {series.length === 0 || userGrowth.periodNewRegistrations === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border-primary)] rounded-xl">
              No new user registrations recorded during this {period} window.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] font-medium">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
                    Patients
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] font-medium">
                    <span className="w-2.5 h-2.5 rounded-xs bg-sky-500" />
                    Doctors
                  </span>
                </div>
                {hoveredPoint && (
                  <span className="text-[var(--text-primary)] font-semibold">
                    {hoveredPoint.label}: {hoveredPoint.patients} patients,{' '}
                    {hoveredPoint.doctors} doctors ({hoveredPoint.total} total)
                  </span>
                )}
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  className="w-full min-w-[520px] h-56 select-none"
                  role="img"
                  aria-label="User growth registration chart"
                >
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                    const y = padTop + plotHeight * (1 - ratio);
                    const tickVal = Math.round(maxVal * ratio);
                    return (
                      <g key={ratio}>
                        <line
                          x1={padLeft}
                          y1={y}
                          x2={chartWidth - padRight}
                          y2={y}
                          stroke="currentColor"
                          strokeOpacity={0.09}
                        />
                        <text
                          x={padLeft - 6}
                          y={y + 3}
                          textAnchor="end"
                          fontSize={10}
                          fill="currentColor"
                          opacity={0.55}
                        >
                          {tickVal}
                        </text>
                      </g>
                    );
                  })}

                  {series.map((point, index) => {
                    const centerX = padLeft + index * stepX + stepX / 2;
                    const patientH = (point.patients / maxVal) * plotHeight;
                    const doctorH = (point.doctors / maxVal) * plotHeight;
                    const showLabel =
                      series.length <= 12 ||
                      index % Math.ceil(series.length / 8) === 0 ||
                      index === series.length - 1;

                    return (
                      <g
                        key={point.dateKey}
                        onMouseEnter={() => setHoveredPoint(point)}
                        onMouseLeave={() => setHoveredPoint(null)}
                        className="cursor-pointer"
                      >
                        <rect
                          x={centerX - barWidth - 1}
                          y={padTop + plotHeight - patientH}
                          width={barWidth}
                          height={Math.max(patientH, point.patients > 0 ? 2 : 0)}
                          rx={2}
                          className="fill-emerald-500/85 hover:fill-emerald-500 transition-colors"
                        />
                        <rect
                          x={centerX + 1}
                          y={padTop + plotHeight - doctorH}
                          width={barWidth}
                          height={Math.max(doctorH, point.doctors > 0 ? 2 : 0)}
                          rx={2}
                          className="fill-sky-500/85 hover:fill-sky-500 transition-colors"
                        />
                        {showLabel && (
                          <text
                            x={centerX}
                            y={chartHeight - 12}
                            textAnchor="middle"
                            fontSize={10}
                            fill="currentColor"
                            opacity={0.65}
                          >
                            {point.label}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}
        </>
      ) : null}
    </section>
  );
};
