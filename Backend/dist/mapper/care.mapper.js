const extractObjectId = (ref) => {
    if (!ref)
        return undefined;
    if (typeof ref === "object" && ref !== null && "_id" in ref) {
        return String(ref._id);
    }
    return String(ref);
};
const resolveNames = (doc) => {
    const patientRef = typeof doc.patientId === "object" && doc.patientId !== null
        ? doc.patientId
        : null;
    const doctorRef = typeof doc.doctorId === "object" && doc.doctorId !== null
        ? doc.doctorId
        : null;
    const doctorAppRef = typeof doc.doctorApplicationId === "object" &&
        doc.doctorApplicationId !== null
        ? doc.doctorApplicationId
        : null;
    return {
        patientId: extractObjectId(doc.patientId) ?? "",
        patientName: patientRef?.fullName || patientRef?.name,
        doctorId: extractObjectId(doc.doctorId) ?? "",
        doctorName: doctorAppRef?.fullName || doctorRef?.name,
        doctorSpecialization: doctorAppRef?.specialization,
        doctorQualification: doctorAppRef?.qualification,
        doctorRegistrationNumber: doctorAppRef?.registrationNumber,
        doctorClinicName: doctorAppRef?.clinicName,
        doctorClinicAddress: doctorAppRef?.clinicAddress,
    };
};
export const toConsultationNoteDTO = (doc, options) => {
    const names = resolveNames(doc);
    const dto = {
        id: doc._id.toString(),
        ...names,
        appointmentId: extractObjectId(doc.appointmentId),
        consultationDate: doc.consultationDate.toISOString(),
        consultationType: doc.consultationType ?? "routine_antenatal",
        pregnancyWeek: doc.pregnancyWeek,
        trimester: doc.trimester,
        chiefComplaints: doc.chiefComplaints,
        summary: doc.summary,
        symptomsOrConcerns: doc.symptomsOrConcerns,
        relevantMedicalHistory: doc.relevantMedicalHistory,
        clinicalObservations: doc.clinicalObservations,
        examinationFindings: doc.examinationFindings,
        assessment: doc.assessment,
        diagnosis: doc.diagnosis,
        treatmentPlan: doc.treatmentPlan,
        recommendations: doc.recommendations,
        patientInstructions: doc.patientInstructions,
        additionalInstructions: doc.additionalInstructions,
        followUpRecommended: Boolean(doc.followUpRecommended),
        followUpTimeframe: doc.followUpTimeframe,
        additionalTestsRequired: Boolean(doc.additionalTestsRequired),
        status: doc.status ?? "draft",
        finalizedAt: doc.finalizedAt ? doc.finalizedAt.toISOString() : undefined,
        visibility: doc.visibility,
        sharedAt: doc.sharedAt ? doc.sharedAt.toISOString() : undefined,
        sharedBy: extractObjectId(doc.sharedBy),
        createdAt: doc.createdAt.toISOString(),
        updatedAt: doc.updatedAt.toISOString(),
    };
    if (options?.includePrivateNotes) {
        dto.privateNotes = doc.privateNotes;
    }
    if (options?.includeAuditHistory !== false) {
        dto.auditHistory = (doc.auditHistory ?? []).map((entry) => ({
            action: entry.action,
            actorId: extractObjectId(entry.actorId) ?? "",
            actorName: entry.actorName,
            timestamp: entry.timestamp
                ? new Date(entry.timestamp).toISOString()
                : doc.updatedAt.toISOString(),
            reason: entry.reason,
            changedFields: entry.changedFields,
            summarySnapshot: entry.summarySnapshot,
        }));
    }
    return dto;
};
export const toPrescriptionDTO = (doc, options) => {
    const names = resolveNames(doc);
    const dto = {
        id: doc._id.toString(),
        ...names,
        appointmentId: extractObjectId(doc.appointmentId),
        consultationNoteId: extractObjectId(doc.consultationNoteId),
        prescriptionDate: doc.prescriptionDate.toISOString(),
        medications: (doc.medications ?? []).map((item) => ({
            medicationName: item.medicationName,
            dosage: item.dosage,
            frequency: item.frequency,
            route: item.route ?? "oral",
            duration: item.duration,
            startDate: item.startDate ? item.startDate.toISOString() : undefined,
            endDate: item.endDate ? item.endDate.toISOString() : undefined,
            mealTiming: item.mealTiming ?? "anytime",
            instructions: item.instructions,
            status: item.status ?? "active",
            discontinuedAt: item.discontinuedAt
                ? item.discontinuedAt.toISOString()
                : undefined,
            discontinuedBy: extractObjectId(item.discontinuedBy),
            discontinueReason: item.discontinueReason,
        })),
        generalInstructions: doc.generalInstructions,
        status: doc.status,
        doctorVerified: Boolean(doc.doctorVerified),
        verifiedAt: doc.verifiedAt ? doc.verifiedAt.toISOString() : undefined,
        discontinueReason: doc.discontinueReason,
        discontinuedAt: doc.discontinuedAt
            ? doc.discontinuedAt.toISOString()
            : undefined,
        visibility: doc.visibility,
        sharedAt: doc.sharedAt ? doc.sharedAt.toISOString() : undefined,
        sharedBy: extractObjectId(doc.sharedBy),
        document: doc.document
            ? {
                originalFileName: doc.document.originalFileName,
                mimeType: doc.document.mimeType,
                fileSize: doc.document.fileSize,
                uploadedAt: doc.document.uploadedAt.toISOString(),
            }
            : null,
        hasGeneratedPdf: true,
        createdAt: doc.createdAt.toISOString(),
        updatedAt: doc.updatedAt.toISOString(),
    };
    if (options?.includeAuditHistory !== false) {
        dto.auditHistory = (doc.auditHistory ?? []).map((entry) => ({
            action: entry.action,
            actorId: extractObjectId(entry.actorId) ?? "",
            actorName: entry.actorName,
            timestamp: entry.timestamp
                ? new Date(entry.timestamp).toISOString()
                : doc.updatedAt.toISOString(),
            reason: entry.reason,
            changedFields: entry.changedFields,
        }));
    }
    return dto;
};
export const toFollowUpRecommendationDTO = (doc) => {
    const names = resolveNames(doc);
    const testRef = typeof doc.testRecordId === "object" && doc.testRecordId !== null
        ? doc.testRecordId
        : null;
    return {
        id: doc._id.toString(),
        ...names,
        appointmentId: extractObjectId(doc.appointmentId),
        testRecordId: extractObjectId(doc.testRecordId),
        testName: testRef?.testName,
        consultationNoteId: extractObjectId(doc.consultationNoteId),
        scheduleItemId: extractObjectId(doc.scheduleItemId),
        title: doc.title,
        description: doc.description,
        recommendedDate: doc.recommendedDate
            ? doc.recommendedDate.toISOString()
            : undefined,
        timeframe: doc.timeframe,
        status: doc.status,
        visibility: doc.visibility,
        sharedAt: doc.sharedAt ? doc.sharedAt.toISOString() : undefined,
        sharedBy: extractObjectId(doc.sharedBy),
        reminder: {
            enabled: Boolean(doc.reminder?.enabled),
            reminderTime: doc.reminder?.reminderTime,
        },
        completedAt: doc.completedAt ? doc.completedAt.toISOString() : undefined,
        cancelledAt: doc.cancelledAt ? doc.cancelledAt.toISOString() : undefined,
        createdAt: doc.createdAt.toISOString(),
        updatedAt: doc.updatedAt.toISOString(),
    };
};
//# sourceMappingURL=care.mapper.js.map