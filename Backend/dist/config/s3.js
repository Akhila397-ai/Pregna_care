import { S3Client } from "@aws-sdk/client-s3";
import { env } from "./env.js";
const normalizeEndpoint = (endpoint) => {
    const trimmed = endpoint?.trim() || "";
    if (!trimmed)
        return "";
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};
const getB2Config = () => ({
    keyId: process.env.B2_KEY_ID?.trim() ?? env.B2_KEY_ID ?? "",
    applicationKey: process.env.B2_APPLICATION_KEY?.trim() ?? env.B2_APPLICATION_KEY ?? "",
    bucket: process.env.B2_BUCKET_NAME?.trim() ?? env.B2_BUCKET_NAME ?? "",
    endpoint: normalizeEndpoint(process.env.B2_ENDPOINT?.trim() ?? env.B2_ENDPOINT),
    region: process.env.B2_REGION?.trim() || env.B2_REGION || "eu-central-003",
});
export const isB2Configured = () => {
    const cfg = getB2Config();
    return Boolean(cfg.keyId && cfg.applicationKey && cfg.bucket && cfg.endpoint && cfg.region);
};
let cachedB2Client = null;
let cachedB2Signature = "";
export const getB2Client = () => {
    const cfg = getB2Config();
    const signature = `${cfg.endpoint}|${cfg.region}|${cfg.bucket}|${cfg.keyId}|${cfg.applicationKey}`;
    if (cachedB2Client && cachedB2Signature === signature) {
        return cachedB2Client;
    }
    cachedB2Client = new S3Client({
        region: cfg.region,
        endpoint: cfg.endpoint,
        forcePathStyle: true,
        credentials: {
            accessKeyId: cfg.keyId,
            secretAccessKey: cfg.applicationKey,
        },
    });
    cachedB2Signature = signature;
    return cachedB2Client;
};
export const getB2Bucket = () => getB2Config().bucket;
// Legacy AWS S3 read-only fallback (used strictly for reading pre-migration objects if AWS_* remain set)
const getLegacyAwsConfig = () => ({
    region: process.env.AWS_REGION?.trim() || env.AWS_REGION || "us-east-1",
    accessKeyId: process.env.AWS_ACCESS_KEY_ID?.trim() ?? env.AWS_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY?.trim() ??
        env.AWS_SECRET_ACCESS_KEY ??
        "",
    bucket: process.env.AWS_S3_BUCKET?.trim() ?? env.AWS_S3_BUCKET ?? "",
});
export const isLegacyAwsConfigured = () => {
    const cfg = getLegacyAwsConfig();
    return Boolean(cfg.accessKeyId && cfg.secretAccessKey && cfg.bucket);
};
let cachedLegacyAwsClient = null;
let cachedLegacyAwsSignature = "";
export const getLegacyAwsClient = () => {
    const cfg = getLegacyAwsConfig();
    const signature = `${cfg.region}|${cfg.bucket}|${cfg.accessKeyId}|${cfg.secretAccessKey}`;
    if (cachedLegacyAwsClient && cachedLegacyAwsSignature === signature) {
        return cachedLegacyAwsClient;
    }
    cachedLegacyAwsClient = new S3Client({
        region: cfg.region,
        credentials: {
            accessKeyId: cfg.accessKeyId,
            secretAccessKey: cfg.secretAccessKey,
        },
    });
    cachedLegacyAwsSignature = signature;
    return cachedLegacyAwsClient;
};
export const getLegacyAwsBucket = () => getLegacyAwsConfig().bucket;
// Backwards-compatible aliases pointing to active Backblaze B2 configuration
export const isS3Configured = isB2Configured;
export const getS3Client = getB2Client;
export const getS3Bucket = getB2Bucket;
//# sourceMappingURL=s3.js.map