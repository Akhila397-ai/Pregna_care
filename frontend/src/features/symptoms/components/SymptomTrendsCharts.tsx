import React, { useState } from 'react';
import type { SymptomAnalytics, SymptomFrequencyPoint } from '../types/symptom.types';
import {
  formatShortDate,
  getCategoryMeta,
  getSeverityMeta,
} from '../utils/symptom.utils';

interface SymptomTrendsChartsProps {
  analytics: SymptomAnalytics | null;
  loading: boolean;
}

export const SymptomTrendsCharts: React.FC<SymptomTrendsChartsProps> = ({
  analytics,
  loading,
}) => {
  const [hoveredPoint, setHoveredPoint] = useState<SymptomFrequencyPoint | null>(null);

  if (loading && !analytics) {
    return (
      <section className="rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-6">
        <p className="py-10 text-center text-sm text-[var(--text-muted)]">
          Loading symptom trends...
        </p>
      </section>
    );
  }

  if (!analytics || analytics.totalSymptoms === 0) {
    return (
      <section className="rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-6">
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-xl dark:bg-emerald-950/40">
            📊
          </div>
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Visual Symptom Trends
          </h2>
          <p className="mt-1 max-w-md text-xs text-[var(--text-secondary)]">
            Once you log symptoms, your frequency timeline, average severity, and severity distribution will appear here.
          </p>
        </div>
      </section>
    );
  }

  const timeline = analytics.frequencyOverTime.slice(-14);
  const maxCount = Math.max(1, ...timeline.map((point) => point.count));

  const chartWidth = 640;
  const chartHeight = 200;
  const padLeft = 34;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 34;
  const plotWidth = chartWidth - padLeft - padRight;
  const plotHeight = chartHeight - padTop - padBottom;
  const stepX = timeline.length > 0 ? plotWidth / timeline.length : plotWidth;
  const barWidth = Math.min(28, Math.max(10, stepX * 0.56));

  const avgSeverityMeta = analytics.averageSeverityLabel
    ? getSeverityMeta(analytics.averageSeverityLabel)
    : null;

  const activePoint = hoveredPoint ?? timeline[timeline.length - 1] ?? null;

  return (
    <section
      aria-label="Visual symptom trends"
      className="grid grid-cols-1 gap-5 lg:grid-cols-12"
    >
      {/* Frequency Over Time Chart */}
      <div className="rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-5 shadow-xs lg:col-span-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-[var(--text-primary)]">
              Symptom Frequency Over Time
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Daily entries across your recent logged dates
            </p>
          </div>

          {activePoint && (
            <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 py-1.5 text-right text-xs">
              <p className="font-bold text-[var(--text-primary)]">
                {formatShortDate(activePoint.date)}: {activePoint.count}{' '}
                {activePoint.count === 1 ? 'symptom' : 'symptoms'}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Avg severity: {activePoint.averageSeverity}/4
              </p>
            </div>
          )}
        </div>

        <div className="mt-4 w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="h-52 w-full min-w-[320px]"
            role="img"
            aria-label="Bar chart of symptom frequency over time"
          >
            {/* Horizontal grid lines */}
            {[0, 0.5, 1].map((ratio) => {
              const y = padTop + plotHeight * (1 - ratio);
              const tickVal = Math.round(maxCount * ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={chartWidth - padRight}
                    y2={y}
                    stroke="currentColor"
                    className="text-[var(--border-primary)]"
                    strokeDasharray={ratio === 0 ? undefined : '4 4'}
                    strokeWidth={1}
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-[var(--text-muted)] text-[10px] font-semibold"
                  >
                    {tickVal}
                  </text>
                </g>
              );
            })}

            {/* Bars */}
            {timeline.map((point, index) => {
              const barHeight = Math.max(
                4,
                (point.count / maxCount) * plotHeight
              );
              const x = padLeft + index * stepX + (stepX - barWidth) / 2;
              const y = padTop + plotHeight - barHeight;
              const isHighlighted = activePoint?.date === point.date;

              const barFill =
                point.averageSeverity >= 3
                  ? '#e11d48'
                  : point.averageSeverity >= 2
                    ? '#f59e0b'
                    : '#10b981';

              return (
                <g
                  key={point.date}
                  onMouseEnter={() => setHoveredPoint(point)}
                  onFocus={() => setHoveredPoint(point)}
                  tabIndex={0}
                  className="cursor-pointer outline-none"
                >
                  <rect
                    x={x}
                    y={y}
                    width={barWidth}
                    height={barHeight}
                    rx={6}
                    fill={barFill}
                    opacity={isHighlighted ? 1 : 0.8}
                  />
                  {(timeline.length <= 7 ||
                    index === 0 ||
                    index === timeline.length - 1 ||
                    index % 2 === 0) && (
                    <text
                      x={x + barWidth / 2}
                      y={chartHeight - 10}
                      textAnchor="middle"
                      className="fill-[var(--text-muted)] text-[10px] font-medium"
                    >
                      {formatShortDate(point.date)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-4 text-[11px] text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Mild avg (&lt; 2)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            Moderate avg (2–2.9)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-600" />
            High avg (≥ 3)
          </span>
        </div>
      </div>

      {/* Severity Distribution & Summary Metrics */}
      <div className="flex flex-col justify-between gap-5 rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-5 shadow-xs lg:col-span-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-[var(--text-primary)]">
                Severity Distribution
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Average intensity across {analytics.totalSymptoms} logged{' '}
                {analytics.totalSymptoms === 1 ? 'symptom' : 'symptoms'}
              </p>
            </div>

            {avgSeverityMeta && (
              <div className="text-right">
                <span className="block text-lg font-black text-[var(--text-primary)]">
                  {analytics.averageSeverity.toFixed(1)}
                  <span className="text-xs font-semibold text-[var(--text-muted)]">
                    /4
                  </span>
                </span>
                <span
                  className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${avgSeverityMeta.badge}`}
                >
                  Avg: {avgSeverityMeta.label}
                </span>
              </div>
            )}
          </div>

          {/* Segmented stacked bar */}
          <div
            className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]"
            role="img"
            aria-label="Severity distribution bar"
          >
            {analytics.severityDistribution.map((item) => {
              if (item.count === 0) return null;
              const meta = getSeverityMeta(item.severity);
              const widthPct = (item.count / analytics.totalSymptoms) * 100;
              return (
                <div
                  key={item.severity}
                  style={{ width: `${widthPct}%`, backgroundColor: meta.barColor }}
                  title={`${meta.label}: ${item.count} (${item.percentage}%)`}
                />
              );
            })}
          </div>

          {/* Per-severity bars */}
          <div className="mt-4 space-y-2.5">
            {analytics.severityDistribution.map((item) => {
              const meta = getSeverityMeta(item.severity);
              return (
                <div key={item.severity} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                      <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </span>
                    <span className="font-bold text-[var(--text-secondary)]">
                      {item.count} ({item.percentage}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${item.percentage}%`,
                        backgroundColor: meta.barColor,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Category breakdown pills */}
        <div className="border-t border-[var(--border-primary)] pt-3">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            By Category
          </p>
          <div className="flex flex-wrap gap-1.5">
            {analytics.categoryDistribution
              .filter((cat) => cat.count > 0)
              .map((cat) => {
                const meta = getCategoryMeta(cat.category);
                return (
                  <span
                    key={cat.category}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${meta.badge}`}
                  >
                    {meta.label}: {cat.count}
                  </span>
                );
              })}
          </div>
        </div>
      </div>
    </section>
  );
};
