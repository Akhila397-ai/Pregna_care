import multer from "multer";
import { MAX_FILE_SIZE, MEDICAL_RECORD_MAX_FILE_SIZE, MAX_REPORT_FILES, ALLOWED_MIME_TYPES, } from "../utils/s3Upload.js";
const storage = multer.memoryStorage();
const fileFilter = (_req, file, cb) => {
    console.log('[multer] incoming field:', file.fieldname);
    console.log('[multer] mimetype:', file.mimetype);
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
        cb(null, true);
    }
    else {
        cb(new Error(`Invalid file type: ${file.mimetype}.Allowed: PDF, JPG, PNG`));
    }
};
export const uploadMIddleware = multer({
    storage,
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter,
});
export const doctorDocumentUpload = uploadMIddleware.fields([
    { name: 'profileImage', maxCount: 1 },
    { name: 'degreeCertificate', maxCount: 1 },
    { name: 'registrationCertificate', maxCount: 1 },
    { name: 'governmentId', maxCount: 1 }
]);
export const doctorProfileImageUpload = uploadMIddleware.single('profileImage');
export const handleMulterError = (err, req, res, next) => {
    if (err) {
        console.log(`[multer] error:`, err.message, '| field:', err.field);
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
            return res.status(400).json({
                error: `Unexpected field: "${err.field}". Expected: degreeCertificate, registrationCertificate, governmentId`,
            });
        }
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                error: 'File too large. Maximum size is 5MB.',
            });
        }
        return res.status(400).json({ error: err.message });
    }
    next();
};
const medicalRecordMulter = multer({
    storage,
    limits: {
        fileSize: MEDICAL_RECORD_MAX_FILE_SIZE,
        files: 1,
    },
    fileFilter: (_req, file, cb) => {
        if (ALLOWED_MIME_TYPES.includes(file.mimetype.toLowerCase())) {
            cb(null, true);
        }
        else {
            cb(new Error(`Unsupported file format (${file.mimetype}). Allowed formats: PDF, JPG, JPEG, PNG.`));
        }
    },
});
export const medicalRecordUpload = medicalRecordMulter.single("file");
export const handleMedicalRecordMulterError = (err, req, res, next) => {
    if (!err) {
        next();
        return;
    }
    const requestId = req.id || "N/A";
    if (err.code === "LIMIT_FILE_SIZE") {
        res.status(400).json({
            success: false,
            message: "File too large. Maximum size is 10MB.",
            error: "File too large. Maximum size is 10MB.",
            requestId,
        });
        return;
    }
    if (err.code === "LIMIT_UNEXPECTED_FILE" || err.code === "LIMIT_FILE_COUNT") {
        res.status(400).json({
            success: false,
            message: "Only one file can be uploaded per request under field 'file'.",
            error: "Only one file can be uploaded per request under field 'file'.",
            requestId,
        });
        return;
    }
    const message = err.message || "Invalid file upload.";
    res.status(400).json({
        success: false,
        message,
        error: message,
        requestId,
    });
};
const testRequestReportMulter = multer({
    storage,
    limits: {
        fileSize: MEDICAL_RECORD_MAX_FILE_SIZE,
        files: MAX_REPORT_FILES,
    },
    fileFilter: (_req, file, cb) => {
        if (ALLOWED_MIME_TYPES.includes(file.mimetype.toLowerCase())) {
            cb(null, true);
        }
        else {
            cb(new Error(`Unsupported file format (${file.mimetype}). Allowed formats: PDF, JPG, JPEG, PNG.`));
        }
    },
});
export const testRequestReportUpload = testRequestReportMulter.fields([
    { name: "files", maxCount: MAX_REPORT_FILES },
    { name: "file", maxCount: 1 },
]);
export const handleTestRequestMulterError = (err, req, res, next) => {
    if (!err) {
        next();
        return;
    }
    const requestId = req.id || "N/A";
    if (err.code === "LIMIT_FILE_SIZE") {
        res.status(400).json({
            success: false,
            message: "Each uploaded report must be 10MB or smaller.",
            error: "Each uploaded report must be 10MB or smaller.",
            requestId,
        });
        return;
    }
    if (err.code === "LIMIT_UNEXPECTED_FILE" || err.code === "LIMIT_FILE_COUNT") {
        res.status(400).json({
            success: false,
            message: `You can upload at most ${MAX_REPORT_FILES} report files per investigation.`,
            error: `You can upload at most ${MAX_REPORT_FILES} report files per investigation.`,
            requestId,
        });
        return;
    }
    const message = err.message || "Invalid file upload.";
    res.status(400).json({
        success: false,
        message,
        error: message,
        requestId,
    });
};
//# sourceMappingURL=upload.middleware.js.map