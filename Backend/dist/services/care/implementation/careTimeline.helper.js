import { CARE_TIMELINE_CATEGORIES, } from "../../../dtos/care.dto.js";
import { buildPregnancyMilestones, calculatePregnancyDetails, } from "../../../utils/pregnancyCalculator.js";
const extractRefId = (ref) => {
    if (!ref)
        return "";
    if (typeof ref === "object" && ref !== null && "_id" in ref) {
        return String(ref._id);
    }
    return String(ref);
};
const extractDoctorMeta = (doctorRef, docAppRef) => {
    const doctorId = extractRefId(doctorRef) || undefined;
    const appObj = typeof docAppRef === "object" && docAppRef !== null
        ? docAppRef
        : null;
    const userObj = typeof doctorRef === "object" && doctorRef !== null
        ? doctorRef
        : null;
    return {
        doctorId,
        doctorName: appObj?.fullName || userObj?.fullName || userObj?.name,
        doctorSpecialization: appObj?.specialization,
    };
};
const toIso = (value, fallback = new Date()) => {
    if (!value)
        return fallback.toISOString();
    const parsed = value instanceof Date ? value : new Date(value);
    return Number.isNaN(parsed.getTime())
        ? fallback.toISOString()
        : parsed.toISOString();
};
export const buildUnifiedCareTimeline = (sources, query) => {
    const now = sources.now ?? new Date();
    const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const eventMap = new Map();
    const addEvent = (evt) => {
        if (!eventMap.has(evt.id)) {
            eventMap.set(evt.id, evt);
        }
    };
    // 1. Primary Doctor Relationships (established, ended, changed)
    for (const rel of sources.relationships) {
        const docMeta = extractDoctorMeta(rel.doctorId, rel.doctorApplicationId);
        const relId = rel._id.toString();
        const relHistory = rel.history ?? [];
        if (relHistory.length > 0) {
            relHistory.forEach((h, idx) => {
                const ts = toIso(h.timestamp, rel.createdAt);
                if (h.event === "PRIMARY_ACCEPTED") {
                    addEvent({
                        id: `rel-acc-${relId}-${idx}`,
                        patientId: sources.patientId,
                        eventType: "relationship_established",
                        category: "relationships",
                        title: `Primary Doctor Connected${docMeta.doctorName ? `: ${docMeta.doctorName}` : ""}`,
                        description: h.note ||
                            "Primary maternal care relationship accepted and established.",
                        timestamp: ts,
                        sourceId: relId,
                        sourceModule: "primary_doctor",
                        ...docMeta,
                        status: "active",
                        isUpcoming: false,
                        visibility: "shared_with_patient",
                        linkTarget: "doctors",
                        details: [
                            ...(docMeta.doctorSpecialization
                                ? [{ label: "Specialization", value: docMeta.doctorSpecialization }]
                                : []),
                        ],
                    });
                }
                else if (h.event === "PRIMARY_ENDED" ||
                    h.event === "PRIMARY_CHANGED") {
                    addEvent({
                        id: `rel-${h.event.toLowerCase()}-${relId}-${idx}`,
                        patientId: sources.patientId,
                        eventType: h.event === "PRIMARY_CHANGED"
                            ? "relationship_changed"
                            : "relationship_ended",
                        category: "relationships",
                        title: h.event === "PRIMARY_CHANGED"
                            ? `Primary Doctor Changed${docMeta.doctorName ? ` (${docMeta.doctorName})` : ""}`
                            : `Primary Doctor Relationship Ended${docMeta.doctorName ? ` (${docMeta.doctorName})` : ""}`,
                        description: h.note || "Primary doctor care relationship was updated.",
                        timestamp: ts,
                        sourceId: relId,
                        sourceModule: "primary_doctor",
                        ...docMeta,
                        status: rel.status,
                        isUpcoming: false,
                        visibility: "shared_with_patient",
                        linkTarget: "doctors",
                    });
                }
                else if (sources.viewer === "patient" &&
                    (h.event === "PRIMARY_REQUESTED" ||
                        h.event === "PRIMARY_DECLINED" ||
                        h.event === "PRIMARY_CANCELLED")) {
                    addEvent({
                        id: `rel-${h.event.toLowerCase()}-${relId}-${idx}`,
                        patientId: sources.patientId,
                        eventType: h.event === "PRIMARY_REQUESTED"
                            ? "relationship_changed"
                            : "relationship_ended",
                        category: "relationships",
                        title: h.event === "PRIMARY_REQUESTED"
                            ? `Primary Doctor Request Sent${docMeta.doctorName ? ` to ${docMeta.doctorName}` : ""}`
                            : h.event === "PRIMARY_DECLINED"
                                ? `Primary Doctor Request Declined${docMeta.doctorName ? ` (${docMeta.doctorName})` : ""}`
                                : `Primary Doctor Request Cancelled${docMeta.doctorName ? ` (${docMeta.doctorName})` : ""}`,
                        description: h.note ||
                            rel.rejectionReason ||
                            "Primary care request status updated.",
                        timestamp: ts,
                        sourceId: relId,
                        sourceModule: "primary_doctor",
                        ...docMeta,
                        status: rel.status,
                        isUpcoming: false,
                        visibility: "patient_owned",
                        linkTarget: "doctors",
                    });
                }
            });
        }
        else if (rel.status === "active" || rel.status === "ended") {
            addEvent({
                id: `rel-${rel.status}-${relId}`,
                patientId: sources.patientId,
                eventType: rel.status === "ended"
                    ? "relationship_ended"
                    : "relationship_established",
                category: "relationships",
                title: rel.status === "ended"
                    ? "Primary Doctor Relationship Ended"
                    : `Primary Doctor Connected${docMeta.doctorName ? `: ${docMeta.doctorName}` : ""}`,
                description: rel.status === "ended"
                    ? "Primary care relationship ended."
                    : "Active primary care relationship established.",
                timestamp: toIso(rel.endedAt || rel.respondedAt || rel.createdAt),
                sourceId: relId,
                sourceModule: "primary_doctor",
                ...docMeta,
                status: rel.status,
                isUpcoming: false,
                visibility: "shared_with_patient",
                linkTarget: "doctors",
            });
        }
    }
    // 2. Appointments (booked, confirmed, rescheduled, cancelled, completed)
    for (const apt of sources.appointments) {
        const aptId = apt._id.toString();
        const docMeta = extractDoctorMeta(apt.doctorId, apt.doctorApplicationId);
        const aptDate = new Date(apt.appointmentDate);
        const aptDateStr = Number.isNaN(aptDate.getTime())
            ? ""
            : aptDate.toISOString().slice(0, 10);
        const isFutureSlot = !Number.isNaN(aptDate.getTime()) &&
            aptDate.getTime() >= startOfToday.getTime();
        const isUpcomingActive = isFutureSlot &&
            ["pending", "confirmed", "scheduled", "rescheduled"].includes(apt.status);
        // Scheduled / upcoming / booked appointment milestone on appointmentDate or createdAt
        if (apt.status === "pending") {
            addEvent({
                id: `apt-booked-${aptId}`,
                patientId: sources.patientId,
                eventType: "appointment_booked",
                category: "appointments",
                title: `Appointment Requested (${aptDateStr} · ${apt.timeSlot})`,
                description: apt.reason || "Appointment request awaiting doctor confirmation.",
                timestamp: toIso(apt.appointmentDate, apt.createdAt),
                sourceId: aptId,
                sourceModule: "appointment",
                ...docMeta,
                status: apt.status,
                isUpcoming: isUpcomingActive,
                visibility: "shared_with_patient",
                linkTarget: "appointments",
                relatedIds: { appointmentId: aptId },
                details: [
                    { label: "Scheduled Date", value: `${aptDateStr} at ${apt.timeSlot}` },
                    {
                        label: "Mode",
                        value: apt.consultationMode === "online" ? "Online" : "In-Person Clinic",
                    },
                    ...(apt.appointmentType
                        ? [{ label: "Type", value: apt.appointmentType.replace(/_/g, " ") }]
                        : []),
                ],
            });
        }
        else if (apt.status === "confirmed" || apt.status === "scheduled") {
            addEvent({
                id: `apt-confirmed-${aptId}`,
                patientId: sources.patientId,
                eventType: "appointment_confirmed",
                category: "appointments",
                title: apt.initiatedBy === "doctor"
                    ? `Follow-Up Visit Scheduled (${aptDateStr} · ${apt.timeSlot})`
                    : `Appointment Confirmed (${aptDateStr} · ${apt.timeSlot})`,
                description: apt.followUpInstructions ||
                    apt.reason ||
                    `Scheduled ${(apt.appointmentType || "consultation").replace(/_/g, " ")}.`,
                timestamp: toIso(apt.appointmentDate, apt.respondedAt || apt.createdAt),
                sourceId: aptId,
                sourceModule: "appointment",
                ...docMeta,
                status: apt.status,
                isUpcoming: isUpcomingActive,
                visibility: "shared_with_patient",
                linkTarget: "appointments",
                relatedIds: { appointmentId: aptId },
                details: [
                    { label: "Visit Date", value: `${aptDateStr} at ${apt.timeSlot}` },
                    ...(apt.recommendedTestsOrReports
                        ? [
                            {
                                label: "Reports to Bring",
                                value: apt.recommendedTestsOrReports,
                            },
                        ]
                        : []),
                    ...(apt.followUpInstructions
                        ? [
                            {
                                label: "Doctor Instructions",
                                value: apt.followUpInstructions,
                            },
                        ]
                        : []),
                ],
            });
        }
        else if (apt.status === "completed") {
            const notesVisible = sources.viewer === "doctor" ||
                apt.consultationVisibility === "shared_with_patient";
            addEvent({
                id: `apt-completed-${aptId}`,
                patientId: sources.patientId,
                eventType: "appointment_completed",
                category: "appointments",
                title: `Appointment Completed (${aptDateStr} · ${apt.timeSlot})`,
                description: (notesVisible ? apt.consultationNotes : undefined) ||
                    apt.reason ||
                    `Completed ${(apt.appointmentType || "consultation").replace(/_/g, " ")}.`,
                timestamp: toIso(apt.completedAt || apt.appointmentDate, apt.createdAt),
                sourceId: aptId,
                sourceModule: "appointment",
                ...docMeta,
                status: "completed",
                isUpcoming: false,
                visibility: notesVisible ? "shared_with_patient" : "private",
                linkTarget: "appointments",
                relatedIds: { appointmentId: aptId },
                details: [
                    ...(apt.recommendedNextVisitDate
                        ? [
                            {
                                label: "Recommended Next Visit",
                                value: toIso(apt.recommendedNextVisitDate).slice(0, 10),
                            },
                        ]
                        : []),
                ],
            });
        }
        else if (apt.status === "cancelled" || apt.status === "rejected") {
            addEvent({
                id: `apt-cancelled-${aptId}`,
                patientId: sources.patientId,
                eventType: "appointment_cancelled",
                category: "appointments",
                title: apt.status === "rejected"
                    ? `Appointment Request Declined (${aptDateStr})`
                    : `Appointment Cancelled (${aptDateStr} · ${apt.timeSlot})`,
                description: apt.cancelReason ||
                    apt.rejectionReason ||
                    apt.reason ||
                    "Appointment did not proceed.",
                timestamp: toIso(apt.cancelledAt || apt.respondedAt || apt.appointmentDate, apt.createdAt),
                sourceId: aptId,
                sourceModule: "appointment",
                ...docMeta,
                status: apt.status,
                isUpcoming: false,
                visibility: "shared_with_patient",
                linkTarget: "appointments",
                relatedIds: { appointmentId: aptId },
            });
        }
        else if (apt.status === "rescheduled") {
            addEvent({
                id: `apt-rescheduled-current-${aptId}`,
                patientId: sources.patientId,
                eventType: "appointment_rescheduled",
                category: "appointments",
                title: `Appointment Rescheduled to ${aptDateStr} · ${apt.timeSlot}`,
                description: apt.followUpInstructions ||
                    apt.reason ||
                    "Visit date/time was rescheduled.",
                timestamp: toIso(apt.appointmentDate, apt.rescheduledAt || apt.createdAt),
                sourceId: aptId,
                sourceModule: "appointment",
                ...docMeta,
                status: "rescheduled",
                isUpcoming: isUpcomingActive,
                visibility: "shared_with_patient",
                linkTarget: "appointments",
                relatedIds: { appointmentId: aptId },
            });
        }
        // Historical reschedule events recorded in rescheduleHistory[]
        if (Array.isArray(apt.rescheduleHistory) && apt.rescheduleHistory.length > 0) {
            apt.rescheduleHistory.forEach((hist, idx) => {
                const prevDate = toIso(hist.previousAppointmentDate).slice(0, 10);
                addEvent({
                    id: `apt-resched-hist-${aptId}-${idx}`,
                    patientId: sources.patientId,
                    eventType: "appointment_rescheduled",
                    category: "appointments",
                    title: `Appointment Rescheduled from ${prevDate} (${hist.previousTimeSlot})`,
                    description: hist.reason ||
                        `Rescheduled by ${hist.changedBy} to ${aptDateStr} · ${apt.timeSlot}.`,
                    timestamp: toIso(hist.changedAt, apt.createdAt),
                    sourceId: aptId,
                    sourceModule: "appointment",
                    ...docMeta,
                    status: "rescheduled",
                    isUpcoming: false,
                    visibility: "shared_with_patient",
                    linkTarget: "appointments",
                    relatedIds: { appointmentId: aptId },
                });
            });
        }
    }
    // 3. Consultation Notes
    for (const note of sources.consultations) {
        if (sources.viewer === "patient" && note.visibility !== "shared_with_patient") {
            continue;
        }
        const noteId = note._id.toString();
        const docMeta = extractDoctorMeta(note.doctorId, note.doctorApplicationId);
        const details = [
            ...(note.chiefComplaints
                ? [{ label: "Chief Complaints", value: note.chiefComplaints }]
                : []),
            ...(note.clinicalObservations
                ? [{ label: "Clinical Observations", value: note.clinicalObservations }]
                : []),
            ...(note.assessment
                ? [{ label: "Assessment", value: note.assessment }]
                : []),
            ...(note.diagnosis ? [{ label: "Diagnosis", value: note.diagnosis }] : []),
            ...(note.recommendations
                ? [{ label: "Recommendations", value: note.recommendations }]
                : []),
            ...(note.patientInstructions
                ? [{ label: "Patient Instructions", value: note.patientInstructions }]
                : []),
        ];
        if (sources.viewer === "doctor" && note.privateNotes) {
            details.push({ label: "Private Clinical Note", value: note.privateNotes });
        }
        addEvent({
            id: `consult-${noteId}`,
            patientId: sources.patientId,
            eventType: "consultation_completed",
            category: "consultations",
            title: note.diagnosis
                ? `Consultation: ${note.diagnosis}`
                : `Clinical Consultation (${(note.consultationType || "routine_antenatal").replace(/_/g, " ")})`,
            description: note.summary,
            timestamp: toIso(note.consultationDate, note.createdAt),
            sourceId: noteId,
            sourceModule: "consultation",
            ...docMeta,
            status: note.visibility === "shared_with_patient"
                ? "shared_with_patient"
                : note.status || "private",
            isUpcoming: false,
            visibility: note.visibility === "shared_with_patient"
                ? "shared_with_patient"
                : "private",
            linkTarget: "consultations",
            relatedIds: {
                consultationNoteId: noteId,
                appointmentId: note.appointmentId
                    ? extractRefId(note.appointmentId)
                    : undefined,
            },
            details,
        });
    }
    // Track MedicalRecord IDs covered by TestRequest uploads so we don't emit duplicate upload events
    const testRequestMedicalRecordIds = new Set();
    // 4. Doctor-Initiated Test & Scan Requests, Uploaded Reports, Reviews & Shared Feedback
    for (const reqItem of sources.testRequests) {
        const reqId = reqItem._id.toString();
        const docMeta = extractDoctorMeta(reqItem.doctorId);
        const catLabel = reqItem.category.replace(/_/g, " ");
        const priorityLabel = reqItem.priority === "urgent" ? "Urgent" : "Routine";
        const dueDateObj = reqItem.dueDate ? new Date(reqItem.dueDate) : null;
        const isUpcomingReq = ["REQUESTED", "AWAITING_REPORT", "ADDITIONAL_INFO_REQUIRED"].includes(reqItem.status) &&
            dueDateObj !== null &&
            !Number.isNaN(dueDateObj.getTime()) &&
            dueDateObj.getTime() >= startOfToday.getTime();
        addEvent({
            id: `treq-ord-${reqId}`,
            patientId: sources.patientId,
            eventType: "test_requested",
            category: "tests",
            title: `Investigation Requested: ${reqItem.testName}`,
            description: `${catLabel} · ${priorityLabel} priority${reqItem.fastingRequired ? " · Fasting required" : ""}${reqItem.instructions ? ` — ${reqItem.instructions}` : ""}`,
            timestamp: toIso(reqItem.createdAt || reqItem.requestedDate),
            sourceId: reqId,
            sourceModule: "test_request",
            ...docMeta,
            status: reqItem.status,
            isUpcoming: isUpcomingReq,
            visibility: "shared_with_patient",
            linkTarget: "tests",
            relatedIds: { testRequestId: reqId },
            details: [
                { label: "Category", value: catLabel },
                { label: "Priority", value: priorityLabel },
                ...(reqItem.dueDate
                    ? [{ label: "Due Date", value: toIso(reqItem.dueDate).slice(0, 10) }]
                    : []),
                ...(reqItem.status === "CANCELLED" && reqItem.cancelReason
                    ? [{ label: "Cancellation Reason", value: reqItem.cancelReason }]
                    : []),
            ],
        });
        const reports = Array.isArray(reqItem.submittedReports) &&
            reqItem.submittedReports.length > 0
            ? reqItem.submittedReports
            : reqItem.submittedReport
                ? [reqItem.submittedReport]
                : [];
        reports.forEach((rep, idx) => {
            const recId = rep.medicalRecordId
                ? extractRefId(rep.medicalRecordId)
                : undefined;
            if (recId)
                testRequestMedicalRecordIds.add(recId);
            addEvent({
                id: `treq-up-${reqId}-${recId || idx}`,
                patientId: sources.patientId,
                eventType: "report_uploaded",
                category: "medical_reports",
                title: `Report Uploaded for ${reqItem.testName}`,
                description: `${rep.originalFileName}${rep.patientNotes ? ` — "${rep.patientNotes}"` : ""}`,
                timestamp: toIso(rep.uploadedAt, reqItem.updatedAt),
                sourceId: recId || reqId,
                sourceModule: "test_request",
                ...docMeta,
                status: reqItem.status,
                isUpcoming: false,
                visibility: "shared_with_patient",
                linkTarget: "tests",
                relatedIds: {
                    testRequestId: reqId,
                    ...(recId &&
                        (sources.viewer === "patient" || sources.shareMedicalRecordsConsent)
                        ? { medicalRecordId: recId }
                        : {}),
                },
                details: [
                    { label: "File", value: rep.originalFileName },
                    {
                        label: "Report Date",
                        value: toIso(rep.reportDate).slice(0, 10),
                    },
                ],
            });
        });
        if (reqItem.review) {
            const rev = reqItem.review;
            const canSeeReviewContent = sources.viewer === "doctor" || rev.sharedWithPatient === true;
            if (rev.reviewStatus === "additional_info_required") {
                addEvent({
                    id: `treq-rev-${reqId}`,
                    patientId: sources.patientId,
                    eventType: "report_reviewed",
                    category: "tests",
                    title: `Additional Info Requested: ${reqItem.testName}`,
                    description: rev.additionalInfoMessage ||
                        "Doctor requested additional report pages or clearer documentation.",
                    timestamp: toIso(rev.reviewedAt, reqItem.updatedAt),
                    sourceId: reqId,
                    sourceModule: "test_request",
                    ...docMeta,
                    status: "ADDITIONAL_INFO_REQUIRED",
                    isUpcoming: false,
                    visibility: "shared_with_patient",
                    linkTarget: "tests",
                    relatedIds: { testRequestId: reqId },
                });
            }
            else {
                addEvent({
                    id: `treq-rev-${reqId}`,
                    patientId: sources.patientId,
                    eventType: rev.sharedWithPatient
                        ? "feedback_shared"
                        : "report_reviewed",
                    category: "tests",
                    title: rev.sharedWithPatient
                        ? `Doctor Feedback Shared: ${reqItem.testName}`
                        : `Report Reviewed: ${reqItem.testName}`,
                    description: canSeeReviewContent
                        ? rev.clinicalObservations ||
                            rev.findings ||
                            rev.recommendations ||
                            "Medical report reviewed by doctor."
                        : "Your doctor completed the report review. Clinical notes have not been shared yet.",
                    timestamp: toIso(rev.reviewedAt, reqItem.updatedAt),
                    sourceId: reqId,
                    sourceModule: "test_request",
                    ...docMeta,
                    status: rev.sharedWithPatient ? "shared_with_patient" : "reviewed",
                    isUpcoming: false,
                    visibility: rev.sharedWithPatient ? "shared_with_patient" : "private",
                    linkTarget: "tests",
                    relatedIds: { testRequestId: reqId },
                    details: canSeeReviewContent
                        ? [
                            ...(rev.clinicalObservations
                                ? [
                                    {
                                        label: "Observations",
                                        value: rev.clinicalObservations,
                                    },
                                ]
                                : []),
                            ...(rev.recommendations
                                ? [{ label: "Recommendations", value: rev.recommendations }]
                                : []),
                            ...(rev.additionalInstructions
                                ? [
                                    {
                                        label: "Additional Instructions",
                                        value: rev.additionalInstructions,
                                    },
                                ]
                                : []),
                        ]
                        : undefined,
                });
            }
        }
    }
    // 5. Legacy / Lab-Scheduled TestRecord items
    for (const test of sources.testRecords) {
        const testId = test._id.toString();
        const docMeta = extractDoctorMeta(test.doctorId);
        const testDateObj = new Date(test.testDate);
        const isUpcomingTest = test.status === "scheduled" &&
            !Number.isNaN(testDateObj.getTime()) &&
            testDateObj.getTime() >= startOfToday.getTime();
        addEvent({
            id: `trec-ord-${testId}`,
            patientId: sources.patientId,
            eventType: "test_requested",
            category: "tests",
            title: `Scheduled Lab / Scan: ${test.testName}`,
            description: `${test.hospitalName} · ${test.testType.replace(/_/g, " ")}`,
            timestamp: toIso(test.createdAt || test.testDate),
            sourceId: testId,
            sourceModule: "test_record",
            ...docMeta,
            status: test.status,
            isUpcoming: isUpcomingTest,
            visibility: "shared_with_patient",
            linkTarget: "tests",
            relatedIds: { testRecordId: testId },
        });
        if (test.report?.uploadedAt) {
            addEvent({
                id: `trec-rep-${testId}`,
                patientId: sources.patientId,
                eventType: "report_uploaded",
                category: "medical_reports",
                title: `Lab Report Uploaded: ${test.testName}`,
                description: test.report.originalFileName,
                timestamp: toIso(test.report.uploadedAt),
                sourceId: testId,
                sourceModule: "test_record",
                ...docMeta,
                status: test.status,
                isUpcoming: false,
                visibility: "shared_with_patient",
                linkTarget: "tests",
                relatedIds: { testRecordId: testId },
            });
        }
        if (test.status === "results_available" && test.resultsSummary) {
            addEvent({
                id: `trec-res-${testId}`,
                patientId: sources.patientId,
                eventType: "report_reviewed",
                category: "tests",
                title: `Test Results Available: ${test.testName}`,
                description: test.resultsSummary,
                timestamp: toIso(test.updatedAt || test.testDate),
                sourceId: testId,
                sourceModule: "test_record",
                ...docMeta,
                status: "results_available",
                isUpcoming: false,
                visibility: "shared_with_patient",
                linkTarget: "tests",
                relatedIds: { testRecordId: testId },
            });
        }
    }
    // 6. Independent Medical Records (respect consent for doctors, deduplicate TestRequest files)
    if (sources.viewer === "patient" || sources.shareMedicalRecordsConsent) {
        for (const rec of sources.medicalRecords) {
            const recId = rec._id.toString();
            const linkedReqId = rec.testRequestId
                ? extractRefId(rec.testRequestId)
                : undefined;
            if (linkedReqId && testRequestMedicalRecordIds.has(recId)) {
                continue;
            }
            addEvent({
                id: `medrec-${recId}`,
                patientId: sources.patientId,
                eventType: "report_uploaded",
                category: "medical_reports",
                title: `Medical Report Uploaded: ${rec.title}`,
                description: `${rec.category.replace(/_/g, " ")} · ${rec.originalFileName}`,
                timestamp: toIso(rec.documentDate || rec.createdAt),
                sourceId: recId,
                sourceModule: "medical_record",
                status: "uploaded",
                isUpcoming: false,
                visibility: "patient_owned",
                linkTarget: "records",
                relatedIds: { medicalRecordId: recId },
                details: [
                    { label: "Document Category", value: rec.category.replace(/_/g, " ") },
                    { label: "File Name", value: rec.originalFileName },
                ],
            });
        }
    }
    // 7. Prescriptions (created, updated/amended, discontinued)
    for (const rx of sources.prescriptions) {
        if (sources.viewer === "patient" &&
            (rx.visibility !== "shared_with_patient" || rx.status === "draft")) {
            continue;
        }
        const rxId = rx._id.toString();
        const docMeta = extractDoctorMeta(rx.doctorId, rx.doctorApplicationId);
        const medsPreview = (rx.medications ?? [])
            .map((m) => `${m.medicationName} (${m.dosage})`)
            .slice(0, 3)
            .join(", ");
        addEvent({
            id: `rx-created-${rxId}`,
            patientId: sources.patientId,
            eventType: "prescription_created",
            category: "prescriptions",
            title: `Prescription Issued (${rx.medications.length} medication${rx.medications.length === 1 ? "" : "s"})`,
            description: medsPreview || rx.generalInstructions || "Clinical prescription.",
            timestamp: toIso(rx.prescriptionDate, rx.createdAt),
            sourceId: rxId,
            sourceModule: "prescription",
            ...docMeta,
            status: rx.status,
            isUpcoming: false,
            visibility: rx.visibility === "shared_with_patient"
                ? "shared_with_patient"
                : "private",
            linkTarget: "prescriptions",
            relatedIds: {
                prescriptionId: rxId,
                consultationNoteId: rx.consultationNoteId
                    ? extractRefId(rx.consultationNoteId)
                    : undefined,
            },
            details: [
                ...rx.medications.map((m, idx) => ({
                    label: `Medication ${idx + 1}`,
                    value: `${m.medicationName} — ${m.dosage} · ${m.frequency} · ${m.duration}`,
                })),
                ...(rx.generalInstructions
                    ? [{ label: "General Instructions", value: rx.generalInstructions }]
                    : []),
            ],
        });
        const auditEntries = rx.auditHistory ?? [];
        auditEntries.forEach((entry, idx) => {
            if (entry.action === "discontinued" ||
                entry.action === "medication_discontinued") {
                addEvent({
                    id: `rx-disc-${rxId}-${idx}`,
                    patientId: sources.patientId,
                    eventType: "prescription_discontinued",
                    category: "prescriptions",
                    title: entry.action === "medication_discontinued"
                        ? "Medication Discontinued"
                        : "Prescription Discontinued",
                    description: entry.reason ||
                        rx.discontinueReason ||
                        "Prescription updated by doctor.",
                    timestamp: toIso(entry.timestamp, rx.updatedAt),
                    sourceId: rxId,
                    sourceModule: "prescription",
                    ...docMeta,
                    status: rx.status,
                    isUpcoming: false,
                    visibility: rx.visibility === "shared_with_patient"
                        ? "shared_with_patient"
                        : "private",
                    linkTarget: "prescriptions",
                    relatedIds: { prescriptionId: rxId },
                });
            }
            else if (entry.action === "amended") {
                addEvent({
                    id: `rx-amend-${rxId}-${idx}`,
                    patientId: sources.patientId,
                    eventType: "prescription_updated",
                    category: "prescriptions",
                    title: "Prescription Amended",
                    description: entry.reason || "Medication regimen amended by prescribing doctor.",
                    timestamp: toIso(entry.timestamp, rx.updatedAt),
                    sourceId: rxId,
                    sourceModule: "prescription",
                    ...docMeta,
                    status: rx.status,
                    isUpcoming: false,
                    visibility: rx.visibility === "shared_with_patient"
                        ? "shared_with_patient"
                        : "private",
                    linkTarget: "prescriptions",
                    relatedIds: { prescriptionId: rxId },
                });
            }
        });
        // Fallback if a prescription was cancelled directly without auditHistory entry
        const hasDiscontinuedAudit = auditEntries.some((e) => e.action === "discontinued" || e.action === "medication_discontinued");
        if (rx.status === "cancelled" && !hasDiscontinuedAudit && rx.discontinuedAt) {
            addEvent({
                id: `rx-disc-fallback-${rxId}`,
                patientId: sources.patientId,
                eventType: "prescription_discontinued",
                category: "prescriptions",
                title: "Prescription Discontinued",
                description: rx.discontinueReason || "Prescription was discontinued by doctor.",
                timestamp: toIso(rx.discontinuedAt, rx.updatedAt),
                sourceId: rxId,
                sourceModule: "prescription",
                ...docMeta,
                status: "cancelled",
                isUpcoming: false,
                visibility: rx.visibility === "shared_with_patient"
                    ? "shared_with_patient"
                    : "private",
                linkTarget: "prescriptions",
                relatedIds: { prescriptionId: rxId },
            });
        }
    }
    // 8. Follow-Up Recommendations
    for (const fu of sources.followUps) {
        if (sources.viewer === "patient" && fu.visibility !== "shared_with_patient") {
            continue;
        }
        const fuId = fu._id.toString();
        const docMeta = extractDoctorMeta(fu.doctorId, fu.doctorApplicationId);
        const recDateObj = fu.recommendedDate ? new Date(fu.recommendedDate) : null;
        const isUpcomingFu = (fu.status === "pending" || fu.status === "scheduled") &&
            recDateObj !== null &&
            !Number.isNaN(recDateObj.getTime()) &&
            recDateObj.getTime() >= startOfToday.getTime();
        addEvent({
            id: `fu-${fuId}`,
            patientId: sources.patientId,
            eventType: fu.status === "scheduled" || fu.scheduleItemId
                ? "follow_up_scheduled"
                : "follow_up_recommended",
            category: "consultations",
            title: `Follow-Up Recommended: ${fu.title}`,
            description: fu.description ||
                (fu.timeframe ? `Recommended timeframe: ${fu.timeframe}` : "Doctor follow-up plan."),
            timestamp: toIso(fu.completedAt || fu.recommendedDate || fu.sharedAt || fu.createdAt),
            sourceId: fuId,
            sourceModule: "follow_up",
            ...docMeta,
            status: fu.status,
            isUpcoming: isUpcomingFu,
            visibility: fu.visibility === "shared_with_patient"
                ? "shared_with_patient"
                : "private",
            linkTarget: "consultations",
            relatedIds: { followUpId: fuId },
            details: [
                ...(fu.timeframe ? [{ label: "Timeframe", value: fu.timeframe }] : []),
                ...(fu.recommendedDate
                    ? [
                        {
                            label: "Recommended Date",
                            value: toIso(fu.recommendedDate).slice(0, 10),
                        },
                    ]
                    : []),
            ],
        });
    }
    // 9. Pregnancy Progress & LMP Milestones
    let pregnancySummary = { shared: false };
    const canIncludePregnancy = Boolean(sources.lmpDate) &&
        (sources.viewer === "patient" || sources.sharePregnancyDetails);
    if (canIncludePregnancy && sources.lmpDate) {
        try {
            const calc = calculatePregnancyDetails(sources.lmpDate, now);
            pregnancySummary = {
                shared: true,
                lmpDate: calc.lmpDate.toISOString(),
                estimatedDueDate: calc.estimatedDueDate.toISOString(),
                weeks: calc.weeks,
                days: calc.days,
                formattedAge: calc.formattedAge,
                trimester: calc.trimester,
                daysRemaining: calc.daysRemaining,
                progressPercent: calc.progressPercent,
                babySize: calc.babySize,
            };
            const milestones = buildPregnancyMilestones(sources.lmpDate, now);
            for (const m of milestones) {
                addEvent({
                    id: m.id,
                    patientId: sources.patientId,
                    eventType: "pregnancy_milestone",
                    category: "pregnancy_milestones",
                    title: m.title,
                    description: m.description,
                    timestamp: m.date.toISOString(),
                    sourceId: m.id,
                    sourceModule: "pregnancy_tracking",
                    status: m.status,
                    isUpcoming: m.isUpcoming,
                    visibility: "patient_owned",
                    linkTarget: "pregnancy",
                    details: [
                        { label: "Gestational Week", value: `Week ${m.week}` },
                        { label: "Trimester", value: `Trimester ${m.trimester}` },
                    ],
                });
            }
        }
        catch {
            pregnancySummary = { shared: false };
        }
    }
    // Apply date-range filter before counting & category filtering
    const startBoundary = query.startDate
        ? new Date(`${query.startDate}T00:00:00.000Z`).getTime()
        : null;
    const endBoundary = query.endDate
        ? new Date(`${query.endDate}T23:59:59.999Z`).getTime()
        : null;
    const dateFiltered = Array.from(eventMap.values()).filter((item) => {
        const ts = new Date(item.timestamp).getTime();
        if (startBoundary !== null && ts < startBoundary)
            return false;
        if (endBoundary !== null && ts > endBoundary)
            return false;
        return true;
    });
    const countsByCategory = CARE_TIMELINE_CATEGORIES.reduce((acc, key) => {
        acc[key] = 0;
        return acc;
    }, {});
    countsByCategory.all = dateFiltered.length;
    for (const evt of dateFiltered) {
        countsByCategory[evt.category] = (countsByCategory[evt.category] || 0) + 1;
    }
    const categoryFiltered = query.category === "all"
        ? dateFiltered
        : dateFiltered.filter((evt) => evt.category === query.category);
    categoryFiltered.sort((a, b) => {
        const diff = new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
        return query.sort === "oldest" ? -diff : diff;
    });
    const total = categoryFiltered.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);
    const startIdx = (query.page - 1) * query.limit;
    const pagedItems = categoryFiltered.slice(startIdx, startIdx + query.limit);
    return {
        items: pagedItems,
        pagination: {
            total,
            page: query.page,
            limit: query.limit,
            totalPages,
            hasNextPage: query.page < totalPages,
            hasPrevPage: query.page > 1 && total > 0,
        },
        countsByCategory,
        pregnancySummary,
    };
};
//# sourceMappingURL=careTimeline.helper.js.map