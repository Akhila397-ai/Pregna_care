import React from 'react';
import type {
  SymptomCategory,
  SymptomEntry,
  SymptomFilterParams,
  SymptomPagination,
  SymptomSeverity,
  SymptomSortOrder,
} from '../types/symptom.types';
import {
  SYMPTOM_CATEGORY_OPTIONS,
  SEVERITY_OPTIONS,
  formatSymptomDate,
  formatSymptomTime,
  getCategoryMeta,
  getSeverityMeta,
} from '../utils/symptom.utils';

interface SymptomHistoryListProps {
  items: SymptomEntry[];
  pagination: SymptomPagination;
  filters: SymptomFilterParams;
  loading: boolean;
  onFilterChange: (partial: Partial<SymptomFilterParams>) => void;
  onClearFilters: () => void;
  onEdit: (entry: SymptomEntry) => void;
  onRequestDelete: (entry: SymptomEntry) => void;
  onLogNew: () => void;
}

const controlClass =
  'rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-emerald-500';

export const SymptomHistoryList: React.FC<SymptomHistoryListProps> = ({
  items,
  pagination,
  filters,
  loading,
  onFilterChange,
  onClearFilters,
  onEdit,
  onRequestDelete,
  onLogNew,
}) => {
  const hasActiveFilters = Boolean(
    filters.startDate ||
      filters.endDate ||
      filters.category ||
      filters.severity ||
      filters.sort !== 'newest'
  );

  return (
    <section
      aria-label="Symptom history"
      className="rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-5 shadow-xs space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-[var(--text-primary)]">
            Symptom History
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Filter, review, edit, or remove your recorded symptoms.
          </p>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="rounded-xl px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/30 cursor-pointer"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
            From Date
          </label>
          <input
            type="date"
            value={filters.startDate ?? ''}
            max={filters.endDate || undefined}
            onChange={(e) =>
              onFilterChange({ startDate: e.target.value, page: 1 })
            }
            className={`w-full ${controlClass}`}
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
            To Date
          </label>
          <input
            type="date"
            value={filters.endDate ?? ''}
            min={filters.startDate || undefined}
            onChange={(e) =>
              onFilterChange({ endDate: e.target.value, page: 1 })
            }
            className={`w-full ${controlClass}`}
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
            Category
          </label>
          <select
            value={filters.category ?? ''}
            onChange={(e) =>
              onFilterChange({
                category: e.target.value as SymptomCategory | '',
                page: 1,
              })
            }
            className={`w-full ${controlClass}`}
          >
            <option value="">All categories</option>
            {SYMPTOM_CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
            Severity
          </label>
          <select
            value={filters.severity ?? ''}
            onChange={(e) =>
              onFilterChange({
                severity: e.target.value as SymptomSeverity | '',
                page: 1,
              })
            }
            className={`w-full ${controlClass}`}
          >
            <option value="">All severities</option>
            {SEVERITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
            Sort By
          </label>
          <select
            value={filters.sort}
            onChange={(e) =>
              onFilterChange({
                sort: e.target.value as SymptomSortOrder,
                page: 1,
              })
            }
            className={`w-full ${controlClass}`}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
      </div>

      {/* List / Loading / Empty states */}
      {loading && items.length === 0 ? (
        <p className="py-10 text-center text-sm text-[var(--text-muted)]">
          Loading symptom history...
        </p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-primary)] py-12 px-4 text-center space-y-2">
          <p className="text-sm font-bold text-[var(--text-primary)]">
            {hasActiveFilters
              ? 'No symptoms match your filters'
              : 'No symptoms logged yet'}
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            {hasActiveFilters
              ? 'Try adjusting the date range, category, or severity filters.'
              : 'Log your daily symptoms to keep track of patterns and share updates with your care team.'}
          </p>
          {!hasActiveFilters && (
            <button
              type="button"
              onClick={onLogNew}
              className="mt-2 inline-flex items-center rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
            >
              + Log Your First Symptom
            </button>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((entry) => {
            const catMeta = getCategoryMeta(entry.category);
            const sevMeta = getSeverityMeta(entry.severity);

            return (
              <li
                key={entry.id}
                className="flex flex-col gap-3 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4 transition hover:shadow-xs sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      {entry.symptomName}
                    </h3>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${catMeta.badge}`}
                    >
                      {catMeta.label}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${sevMeta.badge}`}
                    >
                      <span className={`h-2 w-2 rounded-full ${sevMeta.dot}`} />
                      {sevMeta.label}
                    </span>

                    {entry.isUrgentWarning && (
                      <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                        ⚠️ Seek medical advice
                      </span>
                    )}
                  </div>

                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    {formatSymptomDate(entry.date)} · {formatSymptomTime(entry.time)}
                  </p>

                  {entry.notes && (
                    <p className="break-words text-xs leading-relaxed text-[var(--text-secondary)]">
                      {entry.notes}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => onEdit(entry)}
                    className="rounded-lg px-2.5 py-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-muted)] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestDelete(entry)}
                    className="rounded-lg px-2.5 py-1.5 text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-primary)] pt-3 text-xs">
          <span className="text-[var(--text-secondary)]">
            Showing page <strong>{pagination.page}</strong> of{' '}
            <strong>{pagination.totalPages}</strong> ({pagination.total} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!pagination.hasPrevPage || loading}
              onClick={() => onFilterChange({ page: pagination.page - 1 })}
              className="rounded-xl border border-[var(--border-primary)] px-3 py-1.5 font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={!pagination.hasNextPage || loading}
              onClick={() => onFilterChange({ page: pagination.page + 1 })}
              className="rounded-xl border border-[var(--border-primary)] px-3 py-1.5 font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
