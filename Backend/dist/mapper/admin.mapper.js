export const toAdminAuthDTO = (user) => ({
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isBlocked: !!user.isBlocked,
    isVerified: !!user.isVerified,
});
export const toUserMappedData = (user) => ({
    _id: user._id.toString(),
    userId: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isBlocked: user.isBlocked,
    isDeleted: user.isDeleted,
    isVerified: user.isVerified,
    imageUrl: user.imageUrl,
    mobileNumber: user.phone,
    createdAt: user.createdAt,
});
export const toDoctorsMappedData = ({ application, user }) => ({
    _id: application._id.toString(),
    userId: application.userId.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone,
    imageUrl: user.imageUrl,
    isBlocked: user.isBlocked,
    isDeleted: user.isDeleted,
    isVerified: user.isVerified,
    // ← from DoctorApplication
    fullName: application.fullName,
    specialization: application.specialization,
    qualification: application.qualification,
    experience: application.experience,
    registrationNumber: application.registrationNumber,
    consultationFee: application.consultationFee,
    clinicName: application.clinicName,
    clinicAddress: application.clinicAddress,
    availability: application.availability,
    status: application.status,
    rejectionReason: application.rejectionReason,
    verificationRemarks: application.verificationRemarks || application.rejectionReason,
    verifiedBy: application.verifiedBy?.toString(),
    verifiedAt: application.verifiedAt,
    createdAt: application.createdAt,
    // Public/presigned profile photo only; verification docs are served via authenticated admin endpoints
    profileImage: application.profileImage || undefined,
    hasDegreeCertificate: !!application.degreeCertificateUrl,
    hasRegistrationCertificate: !!application.registrationCertificateUrl,
    hasGovernmentId: !!application.governmentIdUrl,
});
const extractRefInfo = (ref) => {
    if (typeof ref === "object" && ref !== null && "_id" in ref) {
        const obj = ref;
        return {
            id: String(obj._id),
            name: obj.fullName || obj.name,
        };
    }
    return { id: String(ref ?? "") };
};
const mapAdminReviewSummary = (entry) => ({
    reviewStatus: entry.reviewStatus,
    additionalTestsRequired: Boolean(entry.additionalTestsRequired),
    followUpRecommended: Boolean(entry.followUpRecommended),
    sharedWithPatient: Boolean(entry.sharedWithPatient),
    sharedAt: entry.sharedAt ? new Date(entry.sharedAt).toISOString() : null,
    reviewedBy: extractRefInfo(entry.reviewedBy).id,
    reviewedAt: new Date(entry.reviewedAt).toISOString(),
});
const mapAdminSubmittedReports = (doc) => {
    const primaryRecordId = doc.medicalRecordId
        ? doc.medicalRecordId.toString()
        : undefined;
    const rawReports = doc.submittedReports && doc.submittedReports.length > 0
        ? doc.submittedReports
        : doc.submittedReport
            ? [doc.submittedReport]
            : [];
    return rawReports.map((rep) => ({
        medicalRecordId: rep.medicalRecordId
            ? rep.medicalRecordId.toString()
            : primaryRecordId,
        originalFileName: rep.originalFileName || rep.fileName,
        mimeType: rep.mimeType,
        fileSize: rep.fileSize,
        reportDate: new Date(rep.reportDate).toISOString().slice(0, 10),
        uploadedAt: new Date(rep.uploadedAt).toISOString(),
    }));
};
export const toAdminTestRequestDTO = (doc) => {
    const patient = extractRefInfo(doc.patientId);
    const doctor = extractRefInfo(doc.doctorId);
    const reports = mapAdminSubmittedReports(doc);
    const recordCount = doc.medicalRecordIds && doc.medicalRecordIds.length > 0
        ? doc.medicalRecordIds.length
        : doc.medicalRecordId
            ? 1
            : 0;
    const reportCount = Math.max(reports.length, recordCount);
    const latestUpload = reports.length > 0
        ? reports[reports.length - 1].uploadedAt
        : null;
    return {
        id: String(doc._id),
        patientId: patient.id,
        patientName: patient.name,
        doctorId: doctor.id,
        doctorName: doctor.name,
        orderGroupId: doc.orderGroupId,
        testName: doc.testName,
        category: doc.category,
        priority: doc.priority,
        requestedDate: new Date(doc.requestedDate).toISOString().slice(0, 10),
        dueDate: doc.dueDate ? new Date(doc.dueDate).toISOString().slice(0, 10) : null,
        status: doc.status,
        reportUploaded: reportCount > 0,
        reportCount,
        reportSubmittedAt: latestUpload,
        reviewStatus: doc.review?.reviewStatus ?? null,
        reviewedAt: doc.review?.reviewedAt
            ? new Date(doc.review.reviewedAt).toISOString()
            : null,
        createdAt: new Date(doc.createdAt).toISOString(),
        updatedAt: new Date(doc.updatedAt).toISOString(),
    };
};
export const toAdminTestRequestDetailDTO = (doc) => ({
    ...toAdminTestRequestDTO(doc),
    fastingRequired: Boolean(doc.fastingRequired),
    instructions: doc.instructions,
    notes: doc.notes,
    submittedReports: mapAdminSubmittedReports(doc),
    review: doc.review ? mapAdminReviewSummary(doc.review) : null,
    reviewHistory: Array.isArray(doc.reviewHistory)
        ? doc.reviewHistory.map(mapAdminReviewSummary)
        : [],
    cancelReason: doc.cancelReason,
    cancelledAt: doc.cancelledAt ? new Date(doc.cancelledAt).toISOString() : null,
});
//# sourceMappingURL=admin.mapper.js.map