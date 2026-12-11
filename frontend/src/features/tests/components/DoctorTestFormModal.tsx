import React, { useState } from 'react';
import type {
  AssignedPatientSummary,
  CreateTestPayload,
  TestRecord,
  TestStatus,
  TestType,
  UpdateTestPayload,
} from '../types/testRecord.types';
import {
  TEST_STATUS_OPTIONS,
  TEST_TYPE_OPTIONS,
  todayDateKey,
} from '../utils/testRecord.utils';

interface DoctorTestFormModalProps {
  initial: TestRecord | null;
  patients: AssignedPatientSummary[];
  defaultPatientId?: string;
  saving: boolean;
  serverError: string | null;
  onClose: () => void;
  onCreate: (payload: CreateTestPayload) => void;
  onUpdate: (testId: string, payload: UpdateTestPayload) => void;
}

const inputClass =
  'w-full rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10';

const labelClass =
  'block text-xs font-bold text-[var(--text-secondary)] mb-1.5';

export const DoctorTestFormModal: React.FC<DoctorTestFormModalProps> = ({
  initial,
  patients,
  defaultPatientId,
  saving,
  serverError,
  onClose,
  onCreate,
  onUpdate,
}) => {
  const [patientId, setPatientId] = useState(
    initial?.patientId ?? defaultPatientId ?? patients[0]?.id ?? ''
  );
  const [testName, setTestName] = useState(initial?.testName ?? '');
  const [testType, setTestType] = useState<TestType>(
    initial?.testType ?? 'ultrasound_scan'
  );
  const [testDate, setTestDate] = useState(initial?.testDate ?? todayDateKey());
  const [testTime, setTestTime] = useState(initial?.testTime ?? '');
  const [hospitalName, setHospitalName] = useState(initial?.hospitalName ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [instructions, setInstructions] = useState(initial?.instructions ?? '');
  const [resultsSummary, setResultsSummary] = useState(
    initial?.resultsSummary ?? ''
  );
  const [status, setStatus] = useState<TestStatus>(
    initial?.status ?? 'scheduled'
  );
  const [reminderEnabled, setReminderEnabled] = useState(
    initial?.reminder?.enabled ?? true
  );
  const [reminderTime, setReminderTime] = useState(
    initial?.reminder?.reminderTime ?? '08:00'
  );
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const errors: Record<string, string> = {};

    if (!initial && !patientId) {
      errors.patientId = 'Please select a patient.';
    }
    if (!testName.trim()) {
      errors.testName = 'Test name is required.';
    }
    if (!testDate) {
      errors.testDate = 'Test date is required.';
    }
    if (!hospitalName.trim()) {
      errors.hospitalName = 'Hospital or laboratory name is required.';
    }
    if (status === 'scheduled' && reminderEnabled && !reminderTime) {
      errors.reminderTime = 'Reminder time is required when reminder is enabled.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    const reminder =
      status === 'cancelled'
        ? { enabled: false }
        : reminderEnabled
          ? { enabled: true, reminderTime }
          : { enabled: false };

    if (initial) {
      onUpdate(initial.id, {
        testName: testName.trim(),
        testType,
        testDate,
        testTime: testTime || null,
        hospitalName: hospitalName.trim(),
        description: description.trim() || null,
        instructions: instructions.trim() || null,
        resultsSummary: resultsSummary.trim() || null,
        status,
        reminder,
        notes: notes.trim() || null,
      });
      return;
    }

    onCreate({
      patientId,
      testName: testName.trim(),
      testType,
      testDate,
      testTime: testTime || undefined,
      hospitalName: hospitalName.trim(),
      description: description.trim() || undefined,
      instructions: instructions.trim() || undefined,
      resultsSummary: resultsSummary.trim() || undefined,
      status,
      reminder,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 sm:p-5 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-[var(--border-primary)] px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-black text-[var(--text-primary)]">
              {initial ? 'Edit Test / Scan' : 'Schedule Test or Scan'}
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Scheduled tests automatically sync to the patient&apos;s planner and reminder queue.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Close test modal"
            className="rounded-xl px-3 py-2 text-lg text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] cursor-pointer"
          >
            ×
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5 sm:p-6">
          {!initial && (
            <div>
              <label className={labelClass}>Assigned Patient *</label>
              <select
                value={patientId}
                onChange={(e) => {
                  setPatientId(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, patientId: '' }));
                }}
                className={inputClass}
              >
                <option value="">Select patient...</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.pregnancyWeek !== undefined
                      ? ` (Week ${p.pregnancyWeek})`
                      : ''}
                  </option>
                ))}
              </select>
              {fieldErrors.patientId && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.patientId}
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Test / Scan Name *</label>
              <input
                type="text"
                value={testName}
                maxLength={120}
                onChange={(e) => {
                  setTestName(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, testName: '' }));
                }}
                placeholder="e.g. Level-2 Anomaly Scan"
                className={inputClass}
              />
              {fieldErrors.testName && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.testName}
                </p>
              )}
            </div>

            <div>
              <label className={labelClass}>Test Type *</label>
              <select
                value={testType}
                onChange={(e) => setTestType(e.target.value as TestType)}
                className={inputClass}
              >
                {TEST_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={labelClass}>Test Date *</label>
              <input
                type="date"
                value={testDate}
                onChange={(e) => {
                  setTestDate(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, testDate: '' }));
                }}
                className={inputClass}
              />
              {fieldErrors.testDate && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.testDate}
                </p>
              )}
            </div>

            <div>
              <label className={labelClass}>Test Time (optional)</label>
              <input
                type="time"
                value={testTime}
                onChange={(e) => setTestTime(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Status *</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TestStatus)}
                className={inputClass}
              >
                {TEST_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Hospital / Laboratory Name *</label>
            <input
              type="text"
              value={hospitalName}
              maxLength={160}
              onChange={(e) => {
                setHospitalName(e.target.value);
                setFieldErrors((prev) => ({ ...prev, hospitalName: '' }));
              }}
              placeholder="e.g. City Maternity Diagnostics Center"
              className={inputClass}
            />
            {fieldErrors.hospitalName && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.hospitalName}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Description (optional)</label>
              <textarea
                rows={2}
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Purpose of the test or scan..."
                className={`${inputClass} resize-none`}
              />
            </div>

            <div>
              <label className={labelClass}>
                Preparation Instructions (optional)
              </label>
              <textarea
                rows={2}
                maxLength={1000}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g. Fast for 8 hours before GTT, drink water before scan..."
                className={`${inputClass} resize-none`}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>
              Results Summary (optional — add after test completion)
            </label>
            <textarea
              rows={2}
              maxLength={2000}
              value={resultsSummary}
              onChange={(e) => setResultsSummary(e.target.value)}
              placeholder="Summary of clinical findings when results are ready..."
              className={`${inputClass} resize-none`}
            />
          </div>

          {status === 'scheduled' && (
            <div className="rounded-2xl border border-[var(--border-primary)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">
                    Patient Push Reminder
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Notify patient via browser push on the test date.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={reminderEnabled}
                  onClick={() => setReminderEnabled((prev) => !prev)}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
                    reminderEnabled ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      reminderEnabled ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              {reminderEnabled && (
                <div>
                  <label className={labelClass}>Reminder Time (IST) *</label>
                  <input
                    type="time"
                    value={reminderTime}
                    onChange={(e) => {
                      setReminderTime(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, reminderTime: '' }));
                    }}
                    className={inputClass}
                  />
                  {fieldErrors.reminderTime && (
                    <p className="mt-1 text-xs text-rose-600">
                      {fieldErrors.reminderTime}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <div>
            <label className={labelClass}>Additional Notes (optional)</label>
            <input
              type="text"
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any follow-up notes..."
              className={inputClass}
            />
          </div>

          {serverError && (
            <p
              role="alert"
              className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/30 dark:text-rose-300"
            >
              {serverError}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-[var(--border-primary)] bg-[var(--bg-card)] px-5 py-4 sm:px-6">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : initial ? 'Save Changes' : 'Schedule Test'}
          </button>
        </div>
      </form>
    </div>
  );
};
