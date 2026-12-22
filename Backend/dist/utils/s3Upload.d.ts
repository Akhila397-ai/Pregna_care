import { Readable } from "node:stream";
export type AllowedMimeType = "application/pdf" | "image/jpeg" | "image/jpg" | "image/png";
export declare const ALLOWED_MIME_TYPES: AllowedMimeType[];
export declare const PDF_ONLY: AllowedMimeType[];
export declare const IMAGE_ONLY: AllowedMimeType[];
export declare const MAX_FILE_SIZE: number;
export declare const MEDICAL_RECORD_MAX_FILE_SIZE: number;
export declare const MAX_REPORT_FILES: number;
export type StorageProvider = "b2" | "s3" | "local";
export declare const getActiveStorageProvider: () => StorageProvider;
export declare const sanitizeFileName: (originalName: string) => string;
export declare const detectFileSignature: (buffer: Buffer) => "application/pdf" | "image/jpeg" | "image/png" | null;
export declare const validateMedicalRecordFile: (file?: {
    buffer?: Buffer;
    mimetype?: string;
    size?: number;
    originalname?: string;
}) => {
    valid: boolean;
    normalizedMimeType?: "application/pdf" | "image/jpeg" | "image/png";
    sanitizedFileName?: string;
    error?: string;
};
export declare const generateMedicalRecordStorageKey: (patientId: string, mimetype: string) => string;
export declare const resolvePrivateLocalPath: (key: string) => string;
export declare const resolvePublicLocalPath: (key: string) => string;
export declare const uploadPrivateObject: (buffer: Buffer, key: string, mimetype: string) => Promise<StorageProvider>;
export declare const getPrivateObjectStream: (key: string, provider: StorageProvider) => Promise<{
    stream: Readable;
    contentType?: string;
    contentLength?: number;
}>;
export declare const getPrivatePresignedUrl: (key: string, provider: StorageProvider, options?: {
    expiresIn?: number;
    contentDisposition?: string;
    contentType?: string;
}) => Promise<string | null>;
export declare const deletePrivateObjectStrict: (key: string, provider: StorageProvider) => Promise<void>;
export declare const generateS3Key: (folder: string, mimetype: string) => string;
export declare const uploadToS3: (buffer: Buffer, key: string, mimetype: string) => Promise<string>;
export declare const getPresignedUrl: (key: string, expiresIn?: number) => Promise<string>;
export declare const deleteFromS3: (key: string) => Promise<void>;
export declare const validateFile: (mimetype: string, size: number, allowedTypes: AllowedMimeType[]) => {
    valid: boolean;
    error?: string;
};
export declare const validateDoctorUploadFile: (file: {
    buffer?: Buffer;
    mimetype?: string;
    size?: number;
    originalname?: string;
}, allowedTypes: AllowedMimeType[]) => {
    valid: boolean;
    normalizedMimeType?: "application/pdf" | "image/jpeg" | "image/png";
    sanitizedFileName?: string;
    error?: string;
};
//# sourceMappingURL=s3Upload.d.ts.map