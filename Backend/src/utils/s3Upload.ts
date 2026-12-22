import {
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import {
  getB2Bucket,
  getB2Client,
  isB2Configured,
} from "../config/s3.js";
import { v4 as uuidv4 } from "uuid";
import fs from "fs/promises";
import { createReadStream } from "node:fs";
import path from "path";
import { Readable } from "node:stream";
import { logger } from "../shared/logger/logger.js";

export type AllowedMimeType =
  | "application/pdf"
  | "image/jpeg"
  | "image/jpg"
  | "image/png";

export const ALLOWED_MIME_TYPES: AllowedMimeType[] = [
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
];

export const PDF_ONLY: AllowedMimeType[] = ["application/pdf"];

export const IMAGE_ONLY: AllowedMimeType[] = [
  "image/jpeg",
  "image/jpg",
  "image/png",
];

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
export const MEDICAL_RECORD_MAX_FILE_SIZE =
  Math.max(1, Number(process.env.MEDICAL_RECORD_MAX_FILE_SIZE_MB) || 10) *
  1024 *
  1024; // Default 10MB
export const MAX_REPORT_FILES = Math.max(
  1,
  Number(process.env.MAX_REPORT_FILES) || 5
);

const ALLOWED_EXTENSIONS_BY_MIME: Record<
  "application/pdf" | "image/jpeg" | "image/png",
  string[]
> = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
};

export type StorageProvider = "b2" | "s3" | "local";

export const getActiveStorageProvider = (): StorageProvider =>
  isB2Configured() ? "b2" : "local";

export const sanitizeFileName = (originalName: string): string => {
  const baseName = path.basename(originalName || "document").trim();
  const cleaned = baseName
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_")
    .replace(/^\.+/, "");

  if (!cleaned) return "document";
  return cleaned.slice(0, 140);
};

export const detectFileSignature = (
  buffer: Buffer
): "application/pdf" | "image/jpeg" | "image/png" | null => {
  if (!buffer || buffer.length < 4) return null;

  // PDF: %PDF-
  if (
    buffer.length >= 5 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    return "application/pdf";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  return null;
};

export const validateMedicalRecordFile = (file?: {
  buffer?: Buffer;
  mimetype?: string;
  size?: number;
  originalname?: string;
}): {
  valid: boolean;
  normalizedMimeType?: "application/pdf" | "image/jpeg" | "image/png";
  sanitizedFileName?: string;
  error?: string;
} => {
  if (!file || !file.buffer || !file.size || file.size <= 0 || file.buffer.length === 0) {
    return { valid: false, error: "Please select a non-empty file to upload." };
  }

  if (file.size > MEDICAL_RECORD_MAX_FILE_SIZE) {
    return { valid: false, error: "File too large. Maximum allowed size is 10MB." };
  }

  const declaredMime = (file.mimetype || "").toLowerCase();
  if (!ALLOWED_MIME_TYPES.includes(declaredMime as AllowedMimeType)) {
    return {
      valid: false,
      error: "Unsupported file format. Only PDF, JPG, JPEG, and PNG files are allowed.",
    };
  }

  const normalizedDeclared =
    declaredMime === "image/jpg" ? "image/jpeg" : (declaredMime as "application/pdf" | "image/jpeg" | "image/png");

  if (file.originalname) {
    const ext = path.extname(file.originalname).toLowerCase();
    const expectedExts = ALLOWED_EXTENSIONS_BY_MIME[normalizedDeclared];
    if (!ext || !expectedExts.includes(ext)) {
      return {
        valid: false,
        error: "File extension does not match an allowed format (.pdf, .jpg, .jpeg, .png).",
      };
    }
  }

  const detectedSignature = detectFileSignature(file.buffer);
  if (!detectedSignature || detectedSignature !== normalizedDeclared) {
    return {
      valid: false,
      error:
        "File content does not match its declared file type. Please upload a valid PDF, JPG, or PNG document.",
    };
  }

  return {
    valid: true,
    normalizedMimeType: normalizedDeclared,
    sanitizedFileName: sanitizeFileName(file.originalname || "document"),
  };
};

export const generateMedicalRecordStorageKey = (
  patientId: string,
  mimetype: string
): string => {
  const safePatientId = patientId.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!safePatientId) {
    throw new Error("Invalid patient identifier for storage key.");
  }
  return generateS3Key(`medical-records/${safePatientId}`, mimetype);
};

const getPrivateStorageRoot = (): string =>
  path.resolve(process.cwd(), "private-uploads");

export const resolvePrivateLocalPath = (key: string): string => {
  if (!key || key.includes("..") || path.isAbsolute(key)) {
    throw new Error("Invalid storage key.");
  }
  const root = getPrivateStorageRoot();
  const resolved = path.resolve(root, key);
  if (!resolved.startsWith(`${root}${path.sep}`)) {
    throw new Error("Storage key escapes private storage root.");
  }
  return resolved;
};

export const resolvePublicLocalPath = (key: string): string => {
  if (!key || key.includes("..") || path.isAbsolute(key)) {
    throw new Error("Invalid storage key.");
  }
  const root = path.resolve(process.cwd(), "uploads");
  const resolved = path.resolve(root, key);
  if (!resolved.startsWith(`${root}${path.sep}`)) {
    throw new Error("Storage key escapes public storage root.");
  }
  return resolved;
};

export const uploadPrivateObject = async (
  buffer: Buffer,
  key: string,
  mimetype: string
): Promise<StorageProvider> => {
  if (isB2Configured()) {
    const client = getB2Client();
    const bucket = getB2Bucket();
    try {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: buffer,
          ContentType: mimetype,
        })
      );
      return "b2";
    } catch (error: unknown) {
      logger.error("[B2 Private Upload Error]:", error);
      throw new Error("Failed to upload medical document to secure storage.");
    }
  }

  const localFilePath = resolvePrivateLocalPath(key);
  await fs.mkdir(path.dirname(localFilePath), { recursive: true });
  await fs.writeFile(localFilePath, buffer);
  return "local";
};

export const getPrivateObjectStream = async (
  key: string,
  provider: StorageProvider
): Promise<{
  stream: Readable;
  contentType?: string;
  contentLength?: number;
}> => {
  if (provider === "b2" || provider === "s3") {
    if (!isB2Configured()) {
      throw new Error("Backblaze B2 storage is not configured.");
    }
    const client = getB2Client();
    const bucket = getB2Bucket();
    const response = await client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      })
    );

    if (!response.Body) {
      throw new Error("Stored document body is empty or missing.");
    }

    const body = response.Body;
    const stream =
      body instanceof Readable
        ? body
        : Readable.from(body as AsyncIterable<Uint8Array>);

    return {
      stream,
      contentType: response.ContentType,
      contentLength: response.ContentLength,
    };
  }

  const localFilePath = resolvePrivateLocalPath(key);
  const stat = await fs.stat(localFilePath);
  return {
    stream: createReadStream(localFilePath),
    contentLength: stat.size,
  };
};

export const getPrivatePresignedUrl = async (
  key: string,
  provider: StorageProvider,
  options?: {
    expiresIn?: number;
    contentDisposition?: string;
    contentType?: string;
  }
): Promise<string | null> => {
  if (!key || provider === "local" || !isB2Configured()) {
    return null;
  }

  const client = getB2Client();
  const bucket = getB2Bucket();
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
    ...(options?.contentDisposition
      ? { ResponseContentDisposition: options.contentDisposition }
      : {}),
    ...(options?.contentType
      ? { ResponseContentType: options.contentType }
      : {}),
  });

  return await getSignedUrl(client, command, {
    expiresIn: options?.expiresIn ?? 120,
  });
};

export const deletePrivateObjectStrict = async (
  key: string,
  provider: StorageProvider
): Promise<void> => {
  if (!key) {
    throw new Error("Missing storage key for deletion.");
  }

  if (provider === "b2" || provider === "s3") {
    if (!isB2Configured()) {
      throw new Error("Backblaze B2 storage is not configured for deletion.");
    }
    const client = getB2Client();
    const bucket = getB2Bucket();
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
      })
    );
    return;
  }

  const localFilePath = resolvePrivateLocalPath(key);
  try {
    await fs.unlink(localFilePath);
  } catch (error: unknown) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? (error as { code?: string }).code
        : undefined;
    if (code === "ENOENT") {
      logger.warn("[Local Private Delete] File already missing on disk", { key });
      return;
    }
    throw error;
  }
};

export const generateS3Key = (
  folder: string,
  mimetype: string
): string => {
  const extMap: Record<string, string> = {
    "application/pdf": "pdf",
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
  };
  const ext = extMap[mimetype] || "bin";
  const uuid = uuidv4();
  return `${folder}/${uuid}.${ext}`;
};

export const uploadToS3 = async (
  buffer: Buffer,
  key: string,
  mimetype: string
): Promise<string> => {
  if (isB2Configured()) {
    const client = getB2Client();
    const bucket = getB2Bucket();
    try {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: buffer,
          ContentType: mimetype,
        })
      );
      return key;
    } catch (error: any) {
      logger.error("[B2 Upload Error]:", error?.message || error);
      throw new Error("Failed to upload document to cloud storage.");
    }
  }

  // Fallback to local disk storage when Backblaze B2 is not configured
  const localFilePath = path.resolve(process.cwd(), "uploads", key);
  await fs.mkdir(path.dirname(localFilePath), { recursive: true });
  await fs.writeFile(localFilePath, buffer);
  return key;
};

export const getPresignedUrl = async (
  key: string,
  expiresIn: number = 600
): Promise<string> => {
  if (!key) return "";

  if (isB2Configured()) {
    try {
      const client = getB2Client();
      const bucket = getB2Bucket();
      const command = new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      });
      return await getSignedUrl(client, command, { expiresIn });
    } catch (error: any) {
      logger.error("[B2 Presigned URL Error]:", error?.message || error);
      return `/uploads/${key}`;
    }
  }

  return `/uploads/${key}`;
};

export const deleteFromS3 = async (key: string): Promise<void> => {
  if (!key) return;

  if (isB2Configured()) {
    try {
      const client = getB2Client();
      const bucket = getB2Bucket();
      await client.send(
        new DeleteObjectCommand({
          Bucket: bucket,
          Key: key,
        })
      );
    } catch (error: any) {
      logger.error("[B2 Delete Error]:", error?.message || error);
    }
    return;
  }

  try {
    const localFilePath = path.resolve(process.cwd(), "uploads", key);
    await fs.unlink(localFilePath);
  } catch {
    // Ignore if file already removed
  }
};

export const validateFile = (
  mimetype: string,
  size: number,
  allowedTypes: AllowedMimeType[]
): { valid: boolean; error?: string } => {
  if (!allowedTypes.includes(mimetype as AllowedMimeType)) {
    return {
      valid: false,
      error: `Invalid type "${mimetype}". Allowed: ${allowedTypes.join(", ")}`,
    };
  }
  if (size > MAX_FILE_SIZE) {
    return { valid: false, error: "File exceeds 5MB limit." };
  }
  return { valid: true };
};

export const validateDoctorUploadFile = (
  file: {
    buffer?: Buffer;
    mimetype?: string;
    size?: number;
    originalname?: string;
  },
  allowedTypes: AllowedMimeType[]
): {
  valid: boolean;
  normalizedMimeType?: "application/pdf" | "image/jpeg" | "image/png";
  sanitizedFileName?: string;
  error?: string;
} => {
  if (!file || !file.buffer || !file.size || file.size <= 0 || file.buffer.length === 0) {
    return { valid: false, error: "Please select a non-empty file to upload." };
  }

  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: "File exceeds 5MB limit." };
  }

  const declaredMime = (file.mimetype || "").toLowerCase();
  if (!allowedTypes.includes(declaredMime as AllowedMimeType)) {
    return {
      valid: false,
      error: `Invalid type "${file.mimetype || "unknown"}". Allowed: ${allowedTypes.join(", ")}`,
    };
  }

  const normalizedDeclared: "application/pdf" | "image/jpeg" | "image/png" =
    declaredMime === "image/jpg"
      ? "image/jpeg"
      : (declaredMime as "application/pdf" | "image/jpeg" | "image/png");

  if (file.originalname) {
    const ext = path.extname(file.originalname).toLowerCase();
    const expectedExts = ALLOWED_EXTENSIONS_BY_MIME[normalizedDeclared];
    if (!ext || !expectedExts.includes(ext)) {
      return {
        valid: false,
        error: `File extension does not match declared type (${expectedExts.join(", ")}).`,
      };
    }
  }

  const detectedSignature = detectFileSignature(file.buffer);
  if (!detectedSignature || detectedSignature !== normalizedDeclared) {
    return {
      valid: false,
      error: "File signature does not match its declared file type.",
    };
  }

  return {
    valid: true,
    normalizedMimeType: normalizedDeclared,
    sanitizedFileName: sanitizeFileName(file.originalname || "document"),
  };
};