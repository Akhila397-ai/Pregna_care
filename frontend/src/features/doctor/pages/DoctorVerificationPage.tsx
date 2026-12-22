import { useEffect, useState }  from 'react';
import { useAdmin }             from '../../admin/hooks/useAdmin';
import { adminApi }             from '../../admin/api/admin.api';
import { ConfirmModal }         from '../../admin/components/ConfirmModal';
import { DocumentType, IDoctorMappedData }   from '../../admin/types/admin.types';

type VerifyAction = 'approve' | 'reject' | 'more_documents_required' | 'under_review';

const STATUS_CONFIG = {
  pending: {
    label: 'Pending',
    color: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    dot:   'bg-amber-500',
  },
  under_review: {
    label: 'Under Review',
    color: 'bg-sky-500/10 text-sky-500 border-sky-500/20',
    dot:   'bg-sky-500',
  },
  approved: {
    label: 'Approved',
    color: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    dot:   'bg-emerald-500',
  },
  rejected: {
    label: 'Rejected',
    color: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
    dot:   'bg-rose-500',
  },
  more_documents_required: {
    label: 'More Docs Required',
    color: 'bg-orange-500/10 text-orange-500 border-orange-500/20',
    dot:   'bg-orange-500',
  },
};

const DoctorVerificationPage = () => {
  const {
    doctors, totalDoctors, doctorPages,
    loading, actionLoading, error,
    getDoctors, verifyDoctor, rejectDoctor,
    blockDoctor, unblockDoctor, deleteDoctor, clearError,
  } = useAdmin();

  const [page,           setPage]           = useState(1);
  const [search,         setSearch]         = useState('');
  const [statusFilter,   setStatusFilter]   = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState<IDoctorMappedData | null>(null);
  const [actionModal,    setActionModal]    = useState(false);
  const [action,         setAction]         = useState<VerifyAction>('approve');
  const [remarks,        setRemarks]        = useState('');
  const [modalError,     setModalError]     = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [docModal,       setDocModal]       = useState<{
    url: string;
    title: string;
    mimeType?: string;
    isObjectUrl?: boolean;
  } | null>(null);
  const [docLoading, setDocLoading] = useState<string | null>(null);
  const [docError, setDocError] = useState<string | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    type: 'block' | 'unblock' | 'delete';
    doctor: IDoctorMappedData | null;
  }>({
    isOpen: false,
    type: 'block',
    doctor: null,
  });
  const limit = 10;

  useEffect(() => {
    void getDoctors(page, limit).catch(() => undefined);
  }, [getDoctors, page]);

  const closeDocModal = () => {
    if (docModal?.isObjectUrl) {
      URL.revokeObjectURL(docModal.url);
    }
    setDocModal(null);
  };

  const handleViewDocument = async (
    doctorId: string,
    documentType: DocumentType,
    title: string
  ) => {
    setDocLoading(documentType);
    setDocError(null);
    try {
      const result = await adminApi.getDocumentUrl(doctorId, documentType);
      if (result.storageMode === 'stream' || !result.url.startsWith('http')) {
        const { blob, contentType } = await adminApi.fetchDocumentBlob(
          doctorId,
          documentType
        );
        const blobUrl = URL.createObjectURL(blob);
        setDocModal({ url: blobUrl, title, mimeType: contentType, isObjectUrl: true });
      } else {
        setDocModal({ url: result.url, title });
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string; message?: string } } };
      setDocError(e.response?.data?.message || e.response?.data?.error || 'Failed to load document.');
    } finally {
      setDocLoading(null);
    }
  };

  const filtered = doctors.filter((d) => {
    const matchSearch =
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.email.toLowerCase().includes(search.toLowerCase()) ||
      d.specialization.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter ? d.status === statusFilter : true;
    return matchSearch && matchStatus;
  });

  const openAction = (
    doctor: IDoctorMappedData,
    act:    VerifyAction
  ) => {
    setSelectedDoctor(doctor);
    setAction(act);
    setRemarks(
      act === 'more_documents_required' ? doctor.verificationRemarks || '' : ''
    );
    setModalError(null);
    setActionModal(true);
  };

  const confirmAction = async () => {
    if (!selectedDoctor || actionLoading) return;
    const trimmedRemarks = remarks.trim();
    if (
      (action === 'reject' || action === 'more_documents_required') &&
      trimmedRemarks.length < 3
    ) {
      setModalError(
        action === 'reject'
          ? 'Rejection reason must be at least 3 characters.'
          : 'Please specify required documents (at least 3 characters).'
      );
      return;
    }

    setSuccessMessage(null);
    clearError();
    try {
      const doctorName = selectedDoctor.fullName || selectedDoctor.name;
      if (action === 'reject') {
        await rejectDoctor(selectedDoctor._id, trimmedRemarks);
        setSuccessMessage(`Dr. ${doctorName} has been rejected.`);
      } else {
        await verifyDoctor(selectedDoctor._id, action, trimmedRemarks || undefined);
        const labels: Record<Exclude<VerifyAction, 'reject'>, string> = {
          approve: `Dr. ${doctorName} has been approved.`,
          under_review: `Dr. ${doctorName}'s application marked under review.`,
          more_documents_required: `Requested additional documents from Dr. ${doctorName}.`,
        };
        setSuccessMessage(labels[action]);
      }
      setActionModal(false);
      setSelectedDoctor(null);
      setRemarks('');
      setModalError(null);
      await getDoctors(page, limit).catch(() => undefined);
    } catch (err: unknown) {
      setModalError(typeof err === 'string' ? err : 'Action failed.');
    }
  };

  const handleConfirmAccountAction = async () => {
    if (!confirmModal.doctor || actionLoading) return;
    const docId = confirmModal.doctor._id;
    const docName = confirmModal.doctor.fullName || confirmModal.doctor.name;
    setSuccessMessage(null);
    clearError();
    try {
      if (confirmModal.type === 'block') {
        await blockDoctor(docId);
        setSuccessMessage(`Dr. ${docName} has been blocked.`);
      } else if (confirmModal.type === 'unblock') {
        await unblockDoctor(docId);
        setSuccessMessage(`Dr. ${docName} has been unblocked.`);
      } else {
        await deleteDoctor(docId);
        setSuccessMessage(`Dr. ${docName}'s application has been deleted.`);
      }
      setConfirmModal({ isOpen: false, type: 'block', doctor: null });
      await getDoctors(page, limit).catch(() => undefined);
    } catch {
      setConfirmModal({ isOpen: false, type: 'block', doctor: null });
    }
  };

  return (
    <div className="p-6 font-sans">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Doctor Verification
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            {totalDoctors} total applications
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <input
          type="text"
          placeholder="Search by name, email or specialization..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-[200px] px-4 py-2 rounded-xl border
            border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] text-sm outline-none
            focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 rounded-xl border border-[var(--border-primary)]
            bg-[var(--bg-card)] text-[var(--text-primary)] text-sm outline-none focus:border-emerald-500"
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="under_review">Under Review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="more_documents_required">More Docs Required</option>
        </select>
      </div>

      {successMessage && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400
          text-sm rounded-xl px-4 py-3 mb-4 flex items-center justify-between">
          <span>{successMessage}</span>
          <button onClick={() => setSuccessMessage(null)} className="font-bold">
            ✕
          </button>
        </div>
      )}

      {(error || docError) && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500
          text-sm rounded-xl px-4 py-3 mb-4 flex items-center justify-between">
          <span>{error || docError}</span>
          <button
            onClick={() => {
              clearError();
              setDocError(null);
            }}
            className="font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Cards */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <svg className="animate-spin w-8 h-8 text-emerald-500" fill="none"
            viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10"
              stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor"
              d="M4 12a8 8 0 018-8v8H4z"/>
          </svg>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-[var(--text-muted)]">
          No doctor applications found.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((doctor) => {
            const statusCfg = STATUS_CONFIG[doctor.status] || STATUS_CONFIG.pending;

            return (
              <div key={doctor._id}
                className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-primary)]
                  shadow-sm p-6 transition-colors duration-200">

                {/* Top Row */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/20
                      flex items-center justify-center text-emerald-600 dark:text-emerald-400
                      font-bold text-lg flex-shrink-0">
                      {doctor.name?.charAt(0).toUpperCase() || 'D'}
                    </div>
                    <div>
                      <h3 className="font-bold text-[var(--text-primary)] text-base">
                        {doctor.fullName || doctor.name}
                      </h3>
                      <p className="text-sm text-[var(--text-secondary)]">{doctor.email}</p>
                      <p className="text-xs text-[var(--text-muted)]">{doctor.phone || '—'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1
                      rounded-full text-xs font-semibold border ${statusCfg.color}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
                      {statusCfg.label}
                    </span>
                  </div>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4
                  py-4 border-t border-b border-[var(--border-primary)]">
                  {[
                    { label: 'Specialization', value: doctor.specialization },
                    { label: 'Qualification',  value: doctor.qualification },
                    { label: 'Experience',     value: `${doctor.experience} yrs` },
                    { label: 'Reg. Number',    value: doctor.registrationNumber },
                    { label: 'Fee',            value: `$${doctor.consultationFee}` },
                    { label: 'Clinic',         value: doctor.clinicName },
                    {
                      label: 'Applied',
                      value: doctor.createdAt
                        ? new Date(doctor.createdAt).toLocaleDateString()
                        : '—',
                    },
                    {
                      label: 'Verified At',
                      value: doctor.verifiedAt
                        ? new Date(doctor.verifiedAt).toLocaleString()
                        : '—',
                    },
                  ].map((item) => (
                    <div key={item.label}>
                      <p className="text-xs text-[var(--text-muted)] font-medium mb-0.5">
                        {item.label}
                      </p>
                      <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Verification Remarks / Rejection Reason */}
                {(doctor.rejectionReason || doctor.verificationRemarks) && (
                  <div
                    className={`rounded-xl px-4 py-3 mb-4 border ${
                      doctor.status === 'rejected'
                        ? 'bg-rose-500/10 border-rose-500/20'
                        : 'bg-amber-500/10 border-amber-500/20'
                    }`}
                  >
                    <p
                      className={`text-xs font-semibold mb-1 ${
                        doctor.status === 'rejected'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {doctor.status === 'rejected'
                        ? 'Rejection Reason:'
                        : 'Verification Remarks:'}
                    </p>
                    <p className="text-sm text-[var(--text-primary)]">
                      {doctor.status === 'rejected'
                        ? doctor.rejectionReason || doctor.verificationRemarks
                        : doctor.verificationRemarks}
                    </p>
                  </div>
                )}

                {/* Documents */}
                <div className="flex flex-wrap gap-2 mb-4">
                  <p className="text-xs text-[var(--text-muted)] font-semibold
                    w-full mb-1">
                    Documents:
                  </p>
                  {(
                    [
                      {
                        label: '📄 Degree Certificate',
                        type: 'degreeCertificate' as DocumentType,
                        title: 'Degree Certificate',
                        exists: doctor.hasDegreeCertificate,
                      },
                      {
                        label: '📋 Registration Certificate',
                        type: 'registrationCertificate' as DocumentType,
                        title: 'Registration Certificate',
                        exists: doctor.hasRegistrationCertificate,
                      },
                      {
                        label: '🪪 Government ID',
                        type: 'governmentId' as DocumentType,
                        title: 'Government ID',
                        exists: doctor.hasGovernmentId,
                      },
                    ]
                  ).map((doc) => (
                    <button
                      key={doc.type}
                      onClick={() =>
                        doc.exists &&
                        void handleViewDocument(doctor._id, doc.type, doc.title)
                      }
                      disabled={!doc.exists || docLoading === doc.type}
                      className="flex items-center gap-2 px-3 py-1.5
                        rounded-xl border border-[var(--border-primary)] text-xs
                        font-medium text-[var(--text-secondary)] hover:border-emerald-500
                        hover:text-emerald-500 transition disabled:opacity-40
                        disabled:cursor-not-allowed bg-[var(--bg-surface)]"
                    >
                      {docLoading === doc.type ? 'Loading...' : doc.label}
                      <svg className="w-3 h-3" fill="none"
                        viewBox="0 0 24 24" stroke="currentColor"
                        strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round"
                          d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                        />
                      </svg>
                    </button>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2">
                  {doctor.status !== 'approved' && doctor.status !== 'rejected' && (
                    <button
                      onClick={() => openAction(doctor, 'approve')}
                      disabled={actionLoading}
                      className="px-4 py-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400
                        hover:bg-emerald-500/20 text-xs font-semibold transition disabled:opacity-50"
                    >
                      ✓ Approve
                    </button>
                  )}
                  {(doctor.status === 'pending' || doctor.status === 'more_documents_required') && (
                    <button
                      onClick={() => openAction(doctor, 'under_review')}
                      disabled={actionLoading}
                      className="px-4 py-2 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400
                        hover:bg-sky-500/20 text-xs font-semibold transition disabled:opacity-50"
                    >
                      🔍 Mark Under Review
                    </button>
                  )}
                  {doctor.status !== 'approved' && doctor.status !== 'rejected' && (
                    <button
                      onClick={() => openAction(doctor, 'more_documents_required')}
                      disabled={actionLoading}
                      className="px-4 py-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400
                        hover:bg-amber-500/20 text-xs font-semibold transition disabled:opacity-50"
                    >
                      📎 {doctor.status === 'more_documents_required' ? 'Update Doc Request' : 'Request More Docs'}
                    </button>
                  )}
                  {doctor.status !== 'rejected' && (
                    <button
                      onClick={() => openAction(doctor, 'reject')}
                      disabled={actionLoading}
                      className="px-4 py-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400
                        hover:bg-rose-500/20 text-xs font-semibold transition disabled:opacity-50"
                    >
                      ✕ Reject
                    </button>
                  )}
                  <div className="ml-auto flex gap-2">
                    {doctor.isBlocked ? (
                      <button
                        onClick={() =>
                          setConfirmModal({ isOpen: true, type: 'unblock', doctor })
                        }
                        disabled={actionLoading}
                        className="px-3 py-2 rounded-xl bg-[var(--bg-muted)] text-[var(--text-secondary)]
                          hover:bg-[var(--bg-card)] border border-[var(--border-primary)] text-xs font-medium transition disabled:opacity-50"
                      >
                        Unblock
                      </button>
                    ) : (
                      <button
                        onClick={() =>
                          setConfirmModal({ isOpen: true, type: 'block', doctor })
                        }
                        disabled={actionLoading}
                        className="px-3 py-2 rounded-xl bg-[var(--bg-muted)] text-[var(--text-secondary)]
                          hover:bg-[var(--bg-card)] border border-[var(--border-primary)] text-xs font-medium transition disabled:opacity-50"
                      >
                        Block
                      </button>
                    )}
                    <button
                      onClick={() =>
                        setConfirmModal({ isOpen: true, type: 'delete', doctor })
                      }
                      disabled={actionLoading}
                      className="px-3 py-2 rounded-xl bg-rose-500/10 text-rose-500
                        hover:bg-rose-500/20 text-xs font-medium transition disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {doctorPages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <p className="text-sm text-[var(--text-secondary)]">
            Page {page} of {doctorPages}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-4 py-2 rounded-xl border border-[var(--border-primary)]
                text-sm text-[var(--text-secondary)] disabled:opacity-50
                hover:border-emerald-500 transition bg-[var(--bg-card)]"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => Math.min(doctorPages, p + 1))}
              disabled={page === doctorPages}
              className="px-4 py-2 rounded-xl border border-[var(--border-primary)]
                text-sm text-[var(--text-secondary)] disabled:opacity-50
                hover:border-emerald-500 transition bg-[var(--bg-card)]"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Document Viewer Modal */}
      {docModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center
          justify-center z-50 p-4 backdrop-blur-xs">
          <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-primary)] shadow-2xl w-full
            max-w-4xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4
              border-b border-[var(--border-primary)]">
              <h3 className="font-bold text-[var(--text-primary)]">{docModal.title}</h3>
              <button
                onClick={closeDocModal}
                className="w-8 h-8 rounded-lg bg-[var(--bg-muted)] hover:bg-[var(--border-primary)]
                  flex items-center justify-center text-[var(--text-secondary)] transition"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-hidden p-4">
              {docModal.mimeType === 'application/pdf' ||
              (!docModal.mimeType && docModal.url.includes('.pdf')) ? (
                <iframe
                  src={docModal.url}
                  className="w-full h-[70vh] rounded-xl border border-[var(--border-primary)]"
                  title={docModal.title}
                />
              ) : (
                <div className="flex items-center justify-center h-[70vh]">
                  <img
                    src={docModal.url}
                    alt={docModal.title}
                    className="max-h-full max-w-full object-contain rounded-xl"
                  />
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-[var(--border-primary)] flex justify-end">
              <a
                href={docModal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white
                  text-sm font-semibold hover:bg-emerald-700 transition shadow-lg shadow-emerald-500/20"
              >
                Open in New Tab ↗
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Action Modal */}
      {actionModal && selectedDoctor && (
        <div className="fixed inset-0 bg-black/60 flex items-center
          justify-center z-50 px-4 backdrop-blur-xs">
          <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-primary)] shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-[var(--text-primary)] mb-2">
              {action === 'approve'                 && 'Approve Application'}
              {action === 'reject'                  && 'Reject Application'}
              {action === 'under_review'             && 'Mark Under Review'}
              {action === 'more_documents_required'  && 'Request More Documents'}
            </h3>
            <p className="text-sm text-[var(--text-secondary)] mb-4">
              Doctor:{' '}
              <span className="font-semibold text-[var(--text-primary)]">
                {selectedDoctor.fullName || selectedDoctor.name}
              </span>
            </p>

            {/* Remarks required for reject and more_docs */}
            {(action === 'reject' ||
              action === 'more_documents_required' ||
              action === 'under_review') && (
              <div className="mb-4">
                <label className="block text-sm font-semibold
                  text-[var(--text-secondary)] mb-1.5">
                  {action === 'more_documents_required'
                    ? 'Specify what documents are needed:'
                    : 'Remarks:'}
                  {action === 'reject' && (
                    <span className="text-rose-500 ml-1">*</span>
                  )}
                </label>
                <textarea
                  value={remarks}
                  onChange={(e) => {
                    setRemarks(e.target.value);
                    setModalError(null);
                  }}
                  placeholder={
                    action === 'more_documents_required'
                      ? 'Please upload a clearer copy of your degree certificate...'
                      : 'Enter reason...'
                  }
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl border border-[var(--border-primary)]
                    bg-[var(--bg-card)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] text-sm outline-none focus:border-emerald-500
                    resize-none"
                />
                {modalError && (
                  <p className="text-xs text-rose-500 mt-1.5">{modalError}</p>
                )}
              </div>
            )}

            {/* Approve confirmation */}
            {action === 'approve' && (
              <div className="bg-emerald-500/10 border border-emerald-500/20
                rounded-xl px-4 py-3 mb-4">
                <p className="text-sm text-emerald-600 dark:text-emerald-400">
                  This will approve the application and grant the doctor
                  access to their dashboard.
                </p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setActionModal(false);
                  setRemarks('');
                  setModalError(null);
                  setSelectedDoctor(null);
                }}
                disabled={actionLoading}
                className="flex-1 py-2.5 rounded-xl border border-[var(--border-primary)]
                  text-[var(--text-secondary)] font-semibold text-sm hover:border-rose-400
                  hover:text-rose-500 transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmAction}
                disabled={
                  actionLoading ||
                  (action === 'reject' && remarks.trim().length < 3) ||
                  (action === 'more_documents_required' && remarks.trim().length < 3)
                }
                className={`flex-1 py-2.5 rounded-xl font-bold text-sm
                  transition text-white disabled:opacity-50 ${
                  action === 'approve'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : action === 'reject'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : action === 'under_review'
                    ? 'bg-sky-600 hover:bg-sky-700'
                    : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                {actionLoading ? 'Submitting...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={
          confirmModal.type === 'block'
            ? 'Block Doctor Account'
            : confirmModal.type === 'unblock'
            ? 'Unblock Doctor Account'
            : 'Delete Doctor Application'
        }
        message={
          confirmModal.type === 'block'
            ? `Are you sure you want to block Dr. ${confirmModal.doctor?.fullName || confirmModal.doctor?.name}?`
            : confirmModal.type === 'unblock'
            ? `Are you sure you want to unblock Dr. ${confirmModal.doctor?.fullName || confirmModal.doctor?.name}?`
            : `Are you sure you want to delete Dr. ${confirmModal.doctor?.fullName || confirmModal.doctor?.name}'s application?`
        }
        confirmText={
          confirmModal.type === 'block'
            ? 'Block Account'
            : confirmModal.type === 'unblock'
            ? 'Unblock Account'
            : 'Delete Doctor'
        }
        confirmVariant={
          confirmModal.type === 'unblock'
            ? 'primary'
            : confirmModal.type === 'block'
            ? 'warning'
            : 'danger'
        }
        isLoading={actionLoading}
        onConfirm={handleConfirmAccountAction}
        onClose={() => setConfirmModal({ isOpen: false, type: 'block', doctor: null })}
      />
    </div>
  );
};

export default DoctorVerificationPage;