export const toMedicalRecordDTO = (doc) => ({
    id: doc._id.toString(),
    title: doc.title,
    category: doc.category,
    description: doc.description,
    documentDate: doc.documentDate.toISOString().slice(0, 10),
    uploadDate: doc.createdAt.toISOString(),
    fileName: doc.fileName,
    originalFileName: doc.originalFileName,
    mimeType: doc.mimeType,
    fileSize: doc.fileSize,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
});
//# sourceMappingURL=medicalRecord.mapper.js.map