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
        doctorClinicName: doctorAppRef?.clinicName,
    };
};
export const toConsultationNoteDTO = (doc, options) => {
    const names = resolveNames(doc);
    const dto = {
        id: doc._id.toString(),
        ...names,
        appointmentId: extractObjectId(doc.appointmentId),
        consultationDate: doc.consultationDate.toISOString(),
        summary: doc.summary,
        symptomsOrConcerns: doc.symptomsOrConcerns,
        diagnosis: doc.diagnosis,
        treatmentPlan: doc.treatmentPlan,
        recommendations: doc.recommendations,
        patientInstructions: doc.patientInstructions,
        visibility: doc.visibility,
        sharedAt: doc.sharedAt ? doc.sharedAt.toISOString() : undefined,
        sharedBy: extractObjectId(doc.sharedBy),
        createdAt: doc.createdAt.toISOString(),
        updatedAt: doc.updatedAt.toISOString(),
    };
    if (options?.includePrivateNotes) {
        dto.privateNotes = doc.privateNotes;
    }
    return dto;
};
export const toPrescriptionDTO = (doc) => {
    const names = resolveNames(doc);
    return {
        id: doc._id.toString(),
        ...names,
        appointmentId: extractObjectId(doc.appointmentId),
        consultationNoteId: extractObjectId(doc.consultationNoteId),
        prescriptionDate: doc.prescriptionDate.toISOString(),
        medications: (doc.medications ?? []).map((item) => ({
            medicationName: item.medicationName,
            dosage: item.dosage,
            frequency: item.frequency,
            duration: item.duration,
            instructions: item.instructions,
        })),
        generalInstructions: doc.generalInstructions,
        status: doc.status,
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
        createdAt: doc.createdAt.toISOString(),
        updatedAt: doc.updatedAt.toISOString(),
    };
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