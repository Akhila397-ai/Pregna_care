import React, { useCallback, useEffect, useState } from 'react';
import { confirmAction } from '@/shared/utils/confirmDialog';
import { notify } from '@/shared/utils/notify';
import type { AppAxiosError } from '@/shared/api/axiosInstance';
import type { CareVisibility } from '@/features/doctor/types/doctor.types';
import { testRecordApi } from '@/features/tests/api/testRecord.api';
import type { AssignedPatientSummary } from '@/features/tests/types/testRecord.types';
import { careApi } from '../api/care.api';
import type {
  ConsultationNote,
  FollowUpRecommendation,
  FollowUpStatus,
  Prescription,
  PrescriptionMedication,
  PrescriptionStatus,
} from '../types/care.types';
import { PrescriptionDocumentPreviewModal } from './PrescriptionDocumentPreviewModal';

interface DoctorCareManagementViewProps {
  initialPatientId?: string;
}

type DoctorCareTab = 'consultations' | 'prescriptions' | 'follow_ups';

const todayYmd = () => new Date().toISOString().slice(0, 10);

const getErrorMessage = (err: unknown, fallback: string) =>
  (err as AppAxiosError)?.userFriendlyMessage ||
  (err as Error)?.message ||
  fallback;

const VisibilityBadge: React.FC<{ visibility: CareVisibility }> = ({
  visibility,
}) =>
  visibility === 'shared_with_patient' ? (
    <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
      Shared with Patient
    </span>
  ) : (
    <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
      Private (Doctor Only)
    </span>
  );

export const DoctorCareManagementView: React.FC<
  DoctorCareManagementViewProps
> = ({ initialPatientId = '' }) => {
  const [patients, setPatients] = useState<AssignedPatientSummary[]>([]);
  const [selectedPatientId, setSelectedPatientId] =
    useState<string>(initialPatientId);
  const [activeTab, setActiveTab] = useState<DoctorCareTab>('consultations');

  const [consultations, setConsultations] = useState<ConsultationNote[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpRecommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Consultation Form State
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [editingNote, setEditingNote] = useState<ConsultationNote | null>(null);
  const [noteForm, setNoteForm] = useState({
    patientId: '',
    consultationDate: todayYmd(),
    summary: '',
    symptomsOrConcerns: '',
    diagnosis: '',
    treatmentPlan: '',
    recommendations: '',
    patientInstructions: '',
    privateNotes: '',
    visibility: 'private' as CareVisibility,
  });

  // Prescription Form State
  const [showRxModal, setShowRxModal] = useState(false);
  const [editingRx, setEditingRx] = useState<Prescription | null>(null);
  const [rxForm, setRxForm] = useState<{
    patientId: string;
    prescriptionDate: string;
    generalInstructions: string;
    status: PrescriptionStatus;
    visibility: CareVisibility;
    medications: PrescriptionMedication[];
  }>({
    patientId: '',
    prescriptionDate: todayYmd(),
    generalInstructions: '',
    status: 'draft',
    visibility: 'private',
    medications: [
      {
        medicationName: '',
        dosage: '',
        frequency: '',
        duration: '',
        instructions: '',
      },
    ],
  });
  const [previewDocRx, setPreviewDocRx] = useState<Prescription | null>(null);

  // Follow-up Form State
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [editingFollowUp, setEditingFollowUp] =
    useState<FollowUpRecommendation | null>(null);
  const [followUpForm, setFollowUpForm] = useState({
    patientId: '',
    title: '',
    description: '',
    recommendedDate: '',
    timeframe: '',
    status: 'pending' as FollowUpStatus,
    visibility: 'private' as CareVisibility,
    reminderEnabled: false,
    reminderTime: '09:00',
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSelectedPatientId(initialPatientId);
  }, [initialPatientId]);

  const loadPatientsAndCareData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const patientFilter = selectedPatientId || undefined;
      const [assignedList, noteList, rxList, fuList] = await Promise.all([
        testRecordApi.getAssignedPatients(),
        careApi.getDoctorConsultations({ patientId: patientFilter }),
        careApi.getDoctorPrescriptions({ patientId: patientFilter }),
        careApi.getDoctorFollowUps({ patientId: patientFilter }),
      ]);
      setPatients(assignedList);
      setConsultations(noteList);
      setPrescriptions(rxList);
      setFollowUps(fuList);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load clinical care records.'));
    } finally {
      setLoading(false);
    }
  }, [selectedPatientId]);

  useEffect(() => {
    void loadPatientsAndCareData();
  }, [loadPatientsAndCareData]);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  // ── Consultation Handlers ─────────────────────────────────
  const openNewNoteModal = () => {
    setEditingNote(null);
    setNoteForm({
      patientId: selectedPatientId || patients[0]?.id || '',
      consultationDate: todayYmd(),
      summary: '',
      symptomsOrConcerns: '',
      diagnosis: '',
      treatmentPlan: '',
      recommendations: '',
      patientInstructions: '',
      privateNotes: '',
      visibility: 'private',
    });
    setShowNoteModal(true);
  };

  const openEditNoteModal = (note: ConsultationNote) => {
    setEditingNote(note);
    setNoteForm({
      patientId: note.patientId,
      consultationDate: note.consultationDate.slice(0, 10),
      summary: note.summary,
      symptomsOrConcerns: note.symptomsOrConcerns ?? '',
      diagnosis: note.diagnosis ?? '',
      treatmentPlan: note.treatmentPlan ?? '',
      recommendations: note.recommendations ?? '',
      patientInstructions: note.patientInstructions ?? '',
      privateNotes: note.privateNotes ?? '',
      visibility: note.visibility,
    });
    setShowNoteModal(true);
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editingNote) {
        await careApi.updateConsultationNote(editingNote.id, {
          consultationDate: noteForm.consultationDate,
          summary: noteForm.summary,
          symptomsOrConcerns: noteForm.symptomsOrConcerns || null,
          diagnosis: noteForm.diagnosis || null,
          treatmentPlan: noteForm.treatmentPlan || null,
          recommendations: noteForm.recommendations || null,
          patientInstructions: noteForm.patientInstructions || null,
          privateNotes: noteForm.privateNotes || null,
          visibility: noteForm.visibility,
        });
        flashNotice('Consultation note updated.');
      } else {
        await careApi.createConsultationNote({
          patientId: noteForm.patientId,
          consultationDate: noteForm.consultationDate,
          summary: noteForm.summary,
          symptomsOrConcerns: noteForm.symptomsOrConcerns || undefined,
          diagnosis: noteForm.diagnosis || undefined,
          treatmentPlan: noteForm.treatmentPlan || undefined,
          recommendations: noteForm.recommendations || undefined,
          patientInstructions: noteForm.patientInstructions || undefined,
          privateNotes: noteForm.privateNotes || undefined,
          visibility: noteForm.visibility,
        });
        flashNotice(
          noteForm.visibility === 'shared_with_patient'
            ? 'Consultation note created and shared with patient.'
            : 'Consultation note saved as private draft.'
        );
      }
      setShowNoteModal(false);
      await loadPatientsAndCareData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save consultation note.'));
    } finally {
      setSaving(false);
    }
  };

  const handleShareNote = async (noteId: string) => {
    try {
      await careApi.shareConsultationNote(noteId);
      flashNotice('Consultation note is now shared with the patient.');
      await loadPatientsAndCareData();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to share consultation note.'));
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    const confirmed = await confirmAction({
      title: 'Delete consultation note?',
      text: 'This consultation note will be permanently removed.',
      confirmText: 'Delete Note',
      variant: 'danger',
    });
    if (!confirmed) return;
    try {
      await careApi.deleteConsultationNote(noteId);
      flashNotice('Consultation note deleted.');
      notify.success('Consultation note deleted.');
      await loadPatientsAndCareData();
    } catch (err) {
      const msg = getErrorMessage(err, 'Unable to delete consultation note.');
      setError(msg);
      notify.error(msg);
    }
  };

  // ── Prescription Handlers ─────────────────────────────────
  const openNewRxModal = () => {
    setEditingRx(null);
    setRxForm({
      patientId: selectedPatientId || patients[0]?.id || '',
      prescriptionDate: todayYmd(),
      generalInstructions: '',
      status: 'draft',
      visibility: 'private',
      medications: [
        {
          medicationName: '',
          dosage: '',
          frequency: '',
          duration: '',
          instructions: '',
        },
      ],
    });
    setShowRxModal(true);
  };

  const openEditRxModal = (rx: Prescription) => {
    setEditingRx(rx);
    setRxForm({
      patientId: rx.patientId,
      prescriptionDate: rx.prescriptionDate.slice(0, 10),
      generalInstructions: rx.generalInstructions ?? '',
      status: rx.status,
      visibility: rx.visibility,
      medications:
        rx.medications.length > 0
          ? rx.medications.map((m) => ({
              medicationName: m.medicationName,
              dosage: m.dosage,
              frequency: m.frequency,
              duration: m.duration,
              instructions: m.instructions ?? '',
            }))
          : [
              {
                medicationName: '',
                dosage: '',
                frequency: '',
                duration: '',
                instructions: '',
              },
            ],
    });
    setShowRxModal(true);
  };

  const handleSaveRx = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const cleanedMeds = rxForm.medications.map((m) => ({
      medicationName: m.medicationName.trim(),
      dosage: m.dosage.trim(),
      frequency: m.frequency.trim(),
      duration: m.duration.trim(),
      instructions: m.instructions?.trim() || undefined,
    }));

    const effectiveVisibility: CareVisibility =
      rxForm.status === 'draft' ? 'private' : rxForm.visibility;

    try {
      if (editingRx) {
        await careApi.updatePrescription(editingRx.id, {
          prescriptionDate: rxForm.prescriptionDate,
          medications: cleanedMeds,
          generalInstructions: rxForm.generalInstructions || null,
          status: rxForm.status,
          visibility: effectiveVisibility,
        });
        flashNotice('Prescription updated.');
      } else {
        await careApi.createPrescription({
          patientId: rxForm.patientId,
          prescriptionDate: rxForm.prescriptionDate,
          medications: cleanedMeds,
          generalInstructions: rxForm.generalInstructions || undefined,
          status: rxForm.status,
          visibility: effectiveVisibility,
        });
        flashNotice(
          rxForm.status === 'draft'
            ? 'Prescription saved as Draft (hidden from patient).'
            : effectiveVisibility === 'shared_with_patient'
              ? 'Prescription published and shared with patient.'
              : 'Prescription saved privately.'
        );
      }
      setShowRxModal(false);
      await loadPatientsAndCareData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save prescription.'));
    } finally {
      setSaving(false);
    }
  };

  const handleShareRx = async (rxId: string) => {
    try {
      await careApi.sharePrescription(rxId);
      flashNotice('Prescription published and shared with patient.');
      await loadPatientsAndCareData();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to share prescription.'));
    }
  };

  const handleRxStatusChange = async (
    rxId: string,
    status: PrescriptionStatus
  ) => {
    try {
      await careApi.updatePrescription(rxId, { status });
      flashNotice(`Prescription marked as ${status}.`);
      await loadPatientsAndCareData();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to update prescription status.'));
    }
  };

  const handleUploadRxDocument = async (rxId: string, file: File) => {
    try {
      await careApi.uploadPrescriptionDocument(rxId, file);
      flashNotice('Prescription document uploaded securely.');
      await loadPatientsAndCareData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to upload prescription document.'));
    }
  };

  const handleDownloadRxDocument = async (rx: Prescription) => {
    try {
      const { blob, fileName } = await careApi.fetchDoctorPrescriptionDocBlob(
        rx.id,
        'attachment'
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        fileName ||
        rx.document?.originalFileName ||
        `prescription-${rx.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('Unable to download prescription document.');
    }
  };

  const handleDeleteRx = async (rxId: string) => {
    const confirmed = await confirmAction({
      title: 'Delete prescription?',
      text: 'This prescription record will be removed.',
      confirmText: 'Delete Prescription',
      variant: 'danger',
    });
    if (!confirmed) return;
    try {
      await careApi.deletePrescription(rxId);
      flashNotice('Prescription removed.');
      notify.success('Prescription removed.');
      await loadPatientsAndCareData();
    } catch (err) {
      const msg = getErrorMessage(err, 'Unable to delete prescription.');
      setError(msg);
      notify.error(msg);
    }
  };

  // ── Follow-Up Handlers ────────────────────────────────────
  const openNewFollowUpModal = () => {
    setEditingFollowUp(null);
    setFollowUpForm({
      patientId: selectedPatientId || patients[0]?.id || '',
      title: '',
      description: '',
      recommendedDate: '',
      timeframe: '',
      status: 'pending',
      visibility: 'private',
      reminderEnabled: false,
      reminderTime: '09:00',
    });
    setShowFollowUpModal(true);
  };

  const openEditFollowUpModal = (fu: FollowUpRecommendation) => {
    setEditingFollowUp(fu);
    setFollowUpForm({
      patientId: fu.patientId,
      title: fu.title,
      description: fu.description ?? '',
      recommendedDate: fu.recommendedDate ? fu.recommendedDate.slice(0, 10) : '',
      timeframe: fu.timeframe ?? '',
      status: fu.status,
      visibility: fu.visibility,
      reminderEnabled: fu.reminder.enabled,
      reminderTime: fu.reminder.reminderTime ?? '09:00',
    });
    setShowFollowUpModal(true);
  };

  const handleSaveFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const reminderPayload = {
      enabled: followUpForm.reminderEnabled,
      reminderTime: followUpForm.reminderEnabled
        ? followUpForm.reminderTime || '09:00'
        : undefined,
    };
    try {
      if (editingFollowUp) {
        await careApi.updateFollowUp(editingFollowUp.id, {
          title: followUpForm.title,
          description: followUpForm.description || null,
          recommendedDate: followUpForm.recommendedDate || null,
          timeframe: followUpForm.timeframe || null,
          status: followUpForm.status,
          visibility: followUpForm.visibility,
          reminder: reminderPayload,
        });
        flashNotice('Follow-up recommendation updated.');
      } else {
        await careApi.createFollowUp({
          patientId: followUpForm.patientId,
          title: followUpForm.title,
          description: followUpForm.description || undefined,
          recommendedDate: followUpForm.recommendedDate || undefined,
          timeframe: followUpForm.timeframe || undefined,
          status: followUpForm.status,
          visibility: followUpForm.visibility,
          reminder: reminderPayload,
        });
        flashNotice('Follow-up recommendation saved.');
      }
      setShowFollowUpModal(false);
      await loadPatientsAndCareData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save follow-up.'));
    } finally {
      setSaving(false);
    }
  };

  const handleShareFollowUp = async (followUpId: string) => {
    try {
      await careApi.shareFollowUp(followUpId);
      flashNotice('Follow-up recommendation shared with patient.');
      await loadPatientsAndCareData();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to share follow-up.'));
    }
  };

  const handleFollowUpStatus = async (
    followUpId: string,
    status: FollowUpStatus
  ) => {
    try {
      await careApi.updateFollowUp(followUpId, { status });
      flashNotice(`Follow-up updated to ${status}.`);
      await loadPatientsAndCareData();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to update follow-up status.'));
    }
  };

  const handleDeleteFollowUp = async (followUpId: string) => {
    const confirmed = await confirmAction({
      title: 'Delete follow-up recommendation?',
      text: 'This follow-up recommendation will be removed from the care plan.',
      confirmText: 'Delete Follow-Up',
      variant: 'danger',
    });
    if (!confirmed) return;
    try {
      await careApi.deleteFollowUp(followUpId);
      flashNotice('Follow-up recommendation deleted.');
      notify.success('Follow-up recommendation deleted.');
      await loadPatientsAndCareData();
    } catch (err) {
      const msg = getErrorMessage(err, 'Unable to delete follow-up.');
      setError(msg);
      notify.error(msg);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[var(--text-primary)]">
            Patient Care, Prescriptions &amp; Follow-Ups
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Draft private clinical records first, then explicitly share approved summaries, prescriptions, and follow-ups with your patients.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedPatientId}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs font-bold text-[var(--text-primary)]"
          >
            <option value="">All Assigned Patients ({patients.length})</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.pregnancyWeek !== undefined ? ` (Wk ${p.pregnancyWeek})` : ''}
              </option>
            ))}
          </select>

          {activeTab === 'consultations' && (
            <button
              type="button"
              onClick={openNewNoteModal}
              disabled={patients.length === 0}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              + New Consultation Note
            </button>
          )}
          {activeTab === 'prescriptions' && (
            <button
              type="button"
              onClick={openNewRxModal}
              disabled={patients.length === 0}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              + New Prescription
            </button>
          )}
          {activeTab === 'follow_ups' && (
            <button
              type="button"
              onClick={openNewFollowUpModal}
              disabled={patients.length === 0}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              + New Follow-Up
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-200">
          {notice}
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 bg-[var(--bg-card)] p-1.5 rounded-2xl border border-[var(--border-primary)]">
        {(
          [
            {
              id: 'consultations',
              label: `Consultation Notes (${consultations.length})`,
            },
            {
              id: 'prescriptions',
              label: `Prescriptions (${prescriptions.length})`,
            },
            {
              id: 'follow_ups',
              label: `Follow-Up Recommendations (${followUps.length})`,
            },
          ] as Array<{ id: DoctorCareTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === tab.id
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="p-8 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] text-center text-xs text-[var(--text-secondary)]">
          Loading clinical care records...
        </div>
      )}

      {/* ── Consultations List ────────────────────────────── */}
      {!loading && activeTab === 'consultations' && (
        <div className="space-y-3">
          {consultations.length === 0 ? (
            <div className="p-8 rounded-3xl bg-[var(--bg-card)] border border-dashed border-[var(--border-primary)] text-center text-xs text-[var(--text-secondary)]">
              No consultation notes yet. Create a private note or publish a patient summary.
            </div>
          ) : (
            consultations.map((note) => (
              <div
                key={note.id}
                className="p-5 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-black text-[var(--text-primary)]">
                        {note.patientName || 'Patient'}
                      </span>
                      <VisibilityBadge visibility={note.visibility} />
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      Consultation Date: {note.consultationDate.slice(0, 10)}
                      {note.sharedAt
                        ? ` • Shared ${note.sharedAt.slice(0, 10)}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {note.visibility === 'private' && (
                      <button
                        type="button"
                        onClick={() => void handleShareNote(note.id)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        Share with Patient
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditNoteModal(note)}
                      className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] text-xs font-bold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteNote(note.id)}
                      className="px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-600 dark:text-rose-400 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <p className="text-xs text-[var(--text-primary)] whitespace-pre-wrap">
                  {note.summary}
                </p>

                {note.privateNotes && (
                  <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-xs text-[var(--text-secondary)]">
                    <strong className="text-[var(--text-primary)]">
                      Internal Private Notes (Hidden from Patient):
                    </strong>{' '}
                    {note.privateNotes}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ── Prescriptions List ────────────────────────────── */}
      {!loading && activeTab === 'prescriptions' && (
        <div className="space-y-3">
          {prescriptions.length === 0 ? (
            <div className="p-8 rounded-3xl bg-[var(--bg-card)] border border-dashed border-[var(--border-primary)] text-center text-xs text-[var(--text-secondary)]">
              No prescriptions found. Save a draft or publish a prescription to make it visible to the patient.
            </div>
          ) : (
            prescriptions.map((rx) => (
              <div
                key={rx.id}
                className="p-5 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-black text-[var(--text-primary)]">
                        {rx.patientName || 'Patient'}
                      </span>
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border ${
                          rx.status === 'draft'
                            ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                            : 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800'
                        }`}
                      >
                        {rx.status === 'draft' ? 'Draft' : rx.status}
                      </span>
                      <VisibilityBadge visibility={rx.visibility} />
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      Date: {rx.prescriptionDate.slice(0, 10)} •{' '}
                      {rx.medications.length} medication(s)
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(rx.status === 'draft' ||
                      rx.visibility === 'private') && (
                      <button
                        type="button"
                        onClick={() => void handleShareRx(rx.id)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        Publish &amp; Share
                      </button>
                    )}
                    {rx.status === 'active' && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleRxStatusChange(rx.id, 'completed')
                        }
                        className="px-3 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer"
                      >
                        Mark Completed
                      </button>
                    )}
                    <label className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] text-xs font-bold cursor-pointer hover:border-emerald-400">
                      {rx.document ? 'Replace File' : 'Attach File'}
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            void handleUploadRxDocument(rx.id, file);
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {rx.document && (
                      <button
                        type="button"
                        onClick={() => setPreviewDocRx(rx)}
                        className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] text-xs font-bold cursor-pointer"
                      >
                        View File
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditRxModal(rx)}
                      className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] text-xs font-bold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteRx(rx.id)}
                      className="px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-600 dark:text-rose-400 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {rx.medications.map((m, idx) => (
                    <div
                      key={`${rx.id}-m-${idx}`}
                      className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs"
                    >
                      <strong>{m.medicationName}</strong> ({m.dosage}) •{' '}
                      {m.frequency} • {m.duration}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── Follow-Up Recommendations List ────────────────── */}
      {!loading && activeTab === 'follow_ups' && (
        <div className="space-y-3">
          {followUps.length === 0 ? (
            <div className="p-8 rounded-3xl bg-[var(--bg-card)] border border-dashed border-[var(--border-primary)] text-center text-xs text-[var(--text-secondary)]">
              No follow-up recommendations created yet.
            </div>
          ) : (
            followUps.map((fu) => (
              <div
                key={fu.id}
                className="p-5 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-black text-[var(--text-primary)]">
                        {fu.title}
                      </span>
                      <VisibilityBadge visibility={fu.visibility} />
                      <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                        {fu.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      Patient: {fu.patientName || 'Patient'}
                      {fu.recommendedDate
                        ? ` • Date: ${fu.recommendedDate.slice(0, 10)}`
                        : fu.timeframe
                          ? ` • Timeframe: ${fu.timeframe}`
                          : ''}
                      {fu.scheduleItemId ? ' • Linked to Patient Schedule' : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {fu.visibility === 'private' && (
                      <button
                        type="button"
                        onClick={() => void handleShareFollowUp(fu.id)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        Share with Patient
                      </button>
                    )}
                    {fu.status !== 'completed' && fu.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleFollowUpStatus(fu.id, 'completed')
                        }
                        className="px-3 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer"
                      >
                        Complete
                      </button>
                    )}
                    {fu.status !== 'cancelled' && fu.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleFollowUpStatus(fu.id, 'cancelled')
                        }
                        className="px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 text-xs font-bold text-amber-700 dark:text-amber-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditFollowUpModal(fu)}
                      className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] text-xs font-bold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteFollowUp(fu.id)}
                      className="px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-600 dark:text-rose-400 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {fu.description && (
                  <p className="text-xs text-[var(--text-secondary)]">
                    {fu.description}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ── Consultation Note Form Modal ──────────────────── */}
      {showNoteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <form
            onSubmit={handleSaveNote}
            className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 max-w-2xl w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-primary)] pb-3">
              <h3 className="text-base font-black text-[var(--text-primary)]">
                {editingNote ? 'Edit Consultation Note' : 'New Consultation Note'}
              </h3>
              <button
                type="button"
                onClick={() => setShowNoteModal(false)}
                className="w-8 h-8 rounded-full bg-[var(--bg-muted)] text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {!editingNote && (
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Patient *
                  </label>
                  <select
                    required
                    value={noteForm.patientId}
                    onChange={(e) =>
                      setNoteForm({ ...noteForm, patientId: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold mb-1">
                  Consultation Date *
                </label>
                <input
                  type="date"
                  required
                  value={noteForm.consultationDate}
                  onChange={(e) =>
                    setNoteForm({
                      ...noteForm,
                      consultationDate: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Patient Visibility
                </label>
                <select
                  value={noteForm.visibility}
                  onChange={(e) =>
                    setNoteForm({
                      ...noteForm,
                      visibility: e.target.value as CareVisibility,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
                >
                  <option value="private">Private (Doctor Only Draft)</option>
                  <option value="shared_with_patient">
                    Share with Patient
                  </option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                Consultation Summary *
              </label>
              <textarea
                required
                rows={3}
                value={noteForm.summary}
                onChange={(e) =>
                  setNoteForm({ ...noteForm, summary: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">
                  Symptoms / Concerns
                </label>
                <textarea
                  rows={2}
                  value={noteForm.symptomsOrConcerns}
                  onChange={(e) =>
                    setNoteForm({
                      ...noteForm,
                      symptomsOrConcerns: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Diagnosis</label>
                <textarea
                  rows={2}
                  value={noteForm.diagnosis}
                  onChange={(e) =>
                    setNoteForm({ ...noteForm, diagnosis: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Treatment Plan
                </label>
                <textarea
                  rows={2}
                  value={noteForm.treatmentPlan}
                  onChange={(e) =>
                    setNoteForm({ ...noteForm, treatmentPlan: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Recommendations
                </label>
                <textarea
                  rows={2}
                  value={noteForm.recommendations}
                  onChange={(e) =>
                    setNoteForm({
                      ...noteForm,
                      recommendations: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                Additional Patient Instructions
              </label>
              <textarea
                rows={2}
                value={noteForm.patientInstructions}
                onChange={(e) =>
                  setNoteForm({
                    ...noteForm,
                    patientInstructions: e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                Private Internal Doctor Notes (Never shared with patient)
              </label>
              <textarea
                rows={2}
                value={noteForm.privateNotes}
                onChange={(e) =>
                  setNoteForm({ ...noteForm, privateNotes: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-xs"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNoteModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-[var(--border-primary)] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Consultation Note'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Prescription Form Modal ───────────────────────── */}
      {showRxModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <form
            onSubmit={handleSaveRx}
            className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 max-w-2xl w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-primary)] pb-3">
              <h3 className="text-base font-black text-[var(--text-primary)]">
                {editingRx ? 'Edit Prescription' : 'New Prescription'}
              </h3>
              <button
                type="button"
                onClick={() => setShowRxModal(false)}
                className="w-8 h-8 rounded-full bg-[var(--bg-muted)] text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {!editingRx && (
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Patient *
                  </label>
                  <select
                    required
                    value={rxForm.patientId}
                    onChange={(e) =>
                      setRxForm({ ...rxForm, patientId: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold mb-1">Date *</label>
                <input
                  type="date"
                  required
                  value={rxForm.prescriptionDate}
                  onChange={(e) =>
                    setRxForm({ ...rxForm, prescriptionDate: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Status</label>
                <select
                  value={rxForm.status}
                  onChange={(e) => {
                    const nextStatus = e.target.value as PrescriptionStatus;
                    setRxForm({
                      ...rxForm,
                      status: nextStatus,
                      visibility:
                        nextStatus === 'draft' ? 'private' : rxForm.visibility,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
                >
                  <option value="draft">Draft (Hidden from Patient)</option>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            {rxForm.status !== 'draft' && (
              <div>
                <label className="block text-xs font-bold mb-1">
                  Patient Visibility
                </label>
                <select
                  value={rxForm.visibility}
                  onChange={(e) =>
                    setRxForm({
                      ...rxForm,
                      visibility: e.target.value as CareVisibility,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
                >
                  <option value="private">Private (Doctor Only)</option>
                  <option value="shared_with_patient">
                    Share with Patient
                  </option>
                </select>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  Medications *
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setRxForm({
                      ...rxForm,
                      medications: [
                        ...rxForm.medications,
                        {
                          medicationName: '',
                          dosage: '',
                          frequency: '',
                          duration: '',
                          instructions: '',
                        },
                      ],
                    })
                  }
                  className="text-xs font-bold text-emerald-600 cursor-pointer"
                >
                  + Add Medication
                </button>
              </div>

              {rxForm.medications.map((med, idx) => (
                <div
                  key={`form-med-${idx}`}
                  className="p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-2"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Medication name (e.g. Folic Acid)"
                      value={med.medicationName}
                      onChange={(e) => {
                        const copy = [...rxForm.medications];
                        copy[idx] = { ...med, medicationName: e.target.value };
                        setRxForm({ ...rxForm, medications: copy });
                      }}
                      className="px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Dosage (e.g. 5 mg)"
                      value={med.dosage}
                      onChange={(e) => {
                        const copy = [...rxForm.medications];
                        copy[idx] = { ...med, dosage: e.target.value };
                        setRxForm({ ...rxForm, medications: copy });
                      }}
                      className="px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Frequency (e.g. Once daily)"
                      value={med.frequency}
                      onChange={(e) => {
                        const copy = [...rxForm.medications];
                        copy[idx] = { ...med, frequency: e.target.value };
                        setRxForm({ ...rxForm, medications: copy });
                      }}
                      className="px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Duration (e.g. 30 days)"
                      value={med.duration}
                      onChange={(e) => {
                        const copy = [...rxForm.medications];
                        copy[idx] = { ...med, duration: e.target.value };
                        setRxForm({ ...rxForm, medications: copy });
                      }}
                      className="px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Medication instructions (optional)"
                      value={med.instructions ?? ''}
                      onChange={(e) => {
                        const copy = [...rxForm.medications];
                        copy[idx] = { ...med, instructions: e.target.value };
                        setRxForm({ ...rxForm, medications: copy });
                      }}
                      className="flex-1 px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs"
                    />
                    {rxForm.medications.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setRxForm({
                            ...rxForm,
                            medications: rxForm.medications.filter(
                              (_, i) => i !== idx
                            ),
                          })
                        }
                        className="px-2.5 py-2 rounded-xl text-xs font-bold text-rose-600 cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                General Instructions
              </label>
              <textarea
                rows={2}
                value={rxForm.generalInstructions}
                onChange={(e) =>
                  setRxForm({
                    ...rxForm,
                    generalInstructions: e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowRxModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-[var(--border-primary)] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Prescription'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Follow-Up Form Modal ──────────────────────────── */}
      {showFollowUpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <form
            onSubmit={handleSaveFollowUp}
            className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-primary)] pb-3">
              <h3 className="text-base font-black text-[var(--text-primary)]">
                {editingFollowUp
                  ? 'Edit Follow-Up Recommendation'
                  : 'New Follow-Up Recommendation'}
              </h3>
              <button
                type="button"
                onClick={() => setShowFollowUpModal(false)}
                className="w-8 h-8 rounded-full bg-[var(--bg-muted)] text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {!editingFollowUp && (
              <div>
                <label className="block text-xs font-bold mb-1">
                  Patient *
                </label>
                <select
                  required
                  value={followUpForm.patientId}
                  onChange={(e) =>
                    setFollowUpForm({
                      ...followUpForm,
                      patientId: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold mb-1">Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Return for antenatal checkup & BP monitoring"
                value={followUpForm.title}
                onChange={(e) =>
                  setFollowUpForm({ ...followUpForm, title: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">
                  Recommended Date
                </label>
                <input
                  type="date"
                  value={followUpForm.recommendedDate}
                  onChange={(e) =>
                    setFollowUpForm({
                      ...followUpForm,
                      recommendedDate: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Timeframe Label
                </label>
                <input
                  type="text"
                  placeholder="e.g. After 2 weeks"
                  value={followUpForm.timeframe}
                  onChange={(e) =>
                    setFollowUpForm({
                      ...followUpForm,
                      timeframe: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Status</label>
                <select
                  value={followUpForm.status}
                  onChange={(e) =>
                    setFollowUpForm({
                      ...followUpForm,
                      status: e.target.value as FollowUpStatus,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
                >
                  <option value="pending">Pending</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Visibility
                </label>
                <select
                  value={followUpForm.visibility}
                  onChange={(e) =>
                    setFollowUpForm({
                      ...followUpForm,
                      visibility: e.target.value as CareVisibility,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
                >
                  <option value="private">Private (Doctor Only)</option>
                  <option value="shared_with_patient">
                    Share with Patient
                  </option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                Description / Instructions
              </label>
              <textarea
                rows={3}
                value={followUpForm.description}
                onChange={(e) =>
                  setFollowUpForm({
                    ...followUpForm,
                    description: e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
              />
            </div>

            <div className="p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={followUpForm.reminderEnabled}
                  onChange={(e) =>
                    setFollowUpForm({
                      ...followUpForm,
                      reminderEnabled: e.target.checked,
                    })
                  }
                />
                Sync reminder to Patient Schedule (when shared &amp; dated)
              </label>
              {followUpForm.reminderEnabled && (
                <input
                  type="time"
                  value={followUpForm.reminderTime}
                  onChange={(e) =>
                    setFollowUpForm({
                      ...followUpForm,
                      reminderTime: e.target.value,
                    })
                  }
                  className="px-2.5 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs"
                />
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowFollowUpModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-[var(--border-primary)] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Follow-Up'}
              </button>
            </div>
          </form>
        </div>
      )}

      {previewDocRx && (
        <PrescriptionDocumentPreviewModal
          prescription={previewDocRx}
          actor="doctor"
          onClose={() => setPreviewDocRx(null)}
          onDownload={handleDownloadRxDocument}
        />
      )}
    </div>
  );
};
