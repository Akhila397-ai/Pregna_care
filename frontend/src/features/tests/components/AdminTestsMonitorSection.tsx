import React, { useEffect, useState } from 'react';
import { testRecordApi } from '../api/testRecord.api';
import type { AdminTestOverview } from '../types/testRecord.types';
import {
  formatTestDate,
  getTestStatusMeta,
  getTestTypeLabel,
} from '../utils/testRecord.utils';

export const AdminTestsMonitorSection: React.FC = () => {
  const [overview, setOverview] = useState<AdminTestOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await testRecordApi.getAdminOverview();
        if (active) setOverview(data);
      } catch {
        if (active) setError('Unable to load tests & scans monitoring metrics.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="bg-[var(--bg-card)] rounded-2xl p-6 border border-[var(--border-primary)] shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Tests &amp; Scans Platform Monitoring
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Operational status overview only — private clinical results and patient report files remain restricted.
          </p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          Privacy Protected
        </span>
      </div>

      {loading ? (
        <p className="py-6 text-center text-xs text-[var(--text-muted)]">
          Loading test monitoring metrics...
        </p>
      ) : error ? (
        <p className="text-xs text-rose-600">{error}</p>
      ) : overview ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { label: 'Total Tests', value: overview.summary.total },
              { label: 'Scheduled', value: overview.summary.upcoming },
              { label: 'Completed', value: overview.summary.completed },
              { label: 'Results Ready', value: overview.summary.resultsAvailable },
              { label: 'Cancelled', value: overview.summary.cancelled },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-3"
              >
                <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                  {item.label}
                </p>
                <p className="mt-1 text-xl font-black text-[var(--text-primary)]">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {overview.recentRecords.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-primary)] text-[var(--text-muted)]">
                    <th className="py-2 pr-3 font-semibold">Test Type</th>
                    <th className="py-2 pr-3 font-semibold">Test Date</th>
                    <th className="py-2 pr-3 font-semibold">Facility</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 font-semibold">Artifacts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-primary)]">
                  {overview.recentRecords.slice(0, 8).map((row) => {
                    const meta = getTestStatusMeta(row.status);
                    return (
                      <tr key={row.id}>
                        <td className="py-2.5 pr-3 font-semibold text-[var(--text-primary)]">
                          {getTestTypeLabel(row.testType)}
                        </td>
                        <td className="py-2.5 pr-3 text-[var(--text-secondary)]">
                          {formatTestDate(row.testDate)}
                        </td>
                        <td className="py-2.5 pr-3 text-[var(--text-secondary)]">
                          {row.hospitalName}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badge}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-2.5 text-[var(--text-secondary)]">
                          {row.hasReport ? 'Report' : 'No report'} ·{' '}
                          {row.hasResults ? 'Summary' : 'Pending'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}
    </section>
  );
};
