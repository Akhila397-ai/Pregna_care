import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
if (!process.env.MONGO_URI) {
  dotenv.config({ path: path.resolve(__dirname, "../../.env") });
}

interface EnvironmentConfig {
  NODE_ENV: string;
  PORT: number;
  MONGO_URI: string;
  JWT_SECRET: string;
  JWT_REFRESH_SECRET: string;
  JWT_RESET_SECRET: string;
  FRONT_URL: string;
  EMAIL_USER?: string;
  EMAIL_PASS?: string;
  EMAIL_HOST?: string;
  EMAIL_PORT?: number;
  EMAIL_SECURE: boolean;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  B2_KEY_ID?: string;
  B2_APPLICATION_KEY?: string;
  B2_BUCKET_NAME?: string;
  B2_ENDPOINT?: string;
  B2_REGION: string;
  AWS_REGION: string;
  AWS_ACCESS_KEY_ID?: string;
  AWS_SECRET_ACCESS_KEY?: string;
  AWS_S3_BUCKET?: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
  REMINDER_MAX_ATTEMPTS: number;
  REMINDER_RETRY_BASE_DELAY_MS: number;
  REMINDER_LEASE_DURATION_MS: number;
  REMINDER_BATCH_SIZE: number;
  AI_API_KEY?: string;
  AI_MODEL: string;
  AI_MAX_HISTORY: number;
}

function normalizeEndpointUrl(endpoint?: string): string | undefined {
  const trimmed = endpoint?.trim();
  if (!trimmed) return undefined;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function parsePositiveInt(value: string | undefined, fallback: number, min: number): number {
  const parsed = value ? Number.parseInt(value, 10) : Number.NaN;
  if (Number.isNaN(parsed) || parsed < min) {
    return fallback;
  }
  return parsed;
}

function validateEnv(): EnvironmentConfig {
  const isProduction = process.env.NODE_ENV === "production";

  const requiredVars: (keyof EnvironmentConfig)[] = [
    "MONGO_URI",
    "JWT_SECRET",
    "JWT_REFRESH_SECRET",
    "JWT_RESET_SECRET",
  ];

  const missing = requiredVars.filter((v) => !process.env[v]?.trim());
  if (missing.length > 0 && isProduction) {
    throw new Error(`[EnvConfig] Missing critical environment variables: ${missing.join(", ")}`);
  }

  return {
    NODE_ENV: process.env.NODE_ENV || "development",
    PORT: parseInt(process.env.PORT || "5000", 10),
    MONGO_URI: process.env.MONGO_URI || "mongodb://localhost:27017/pregnacare",
    JWT_SECRET: process.env.JWT_SECRET?.trim() || (isProduction ? "" : "default_jwt_secret_dev_only"),
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET?.trim() || (isProduction ? "" : "default_refresh_secret_dev_only"),
    JWT_RESET_SECRET: process.env.JWT_RESET_SECRET?.trim() || (isProduction ? "" : "default_reset_secret_dev_only"),
    FRONT_URL: process.env.FRONT_URL || "http://localhost:5173",
    EMAIL_USER: process.env.EMAIL_USER?.trim(),
    EMAIL_PASS: process.env.EMAIL_PASS?.replace(/\s+/g, ""),
    EMAIL_HOST: process.env.EMAIL_HOST?.trim(),
    EMAIL_PORT: process.env.EMAIL_PORT ? parseInt(process.env.EMAIL_PORT, 10) : undefined,
    EMAIL_SECURE: process.env.EMAIL_SECURE === "true" || process.env.EMAIL_PORT === "465",
    AWS_REGION: process.env.AWS_REGION || "us-east-1",
    AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID?.trim(),
    AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY?.trim(),
    AWS_S3_BUCKET: process.env.AWS_S3_BUCKET?.trim(),
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || process.env.CLIENT_ID,
    RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID?.trim(),
    RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET?.trim(),
    B2_KEY_ID: process.env.B2_KEY_ID?.trim(),
    B2_APPLICATION_KEY: process.env.B2_APPLICATION_KEY?.trim(),
    B2_BUCKET_NAME: process.env.B2_BUCKET_NAME?.trim(),
    B2_ENDPOINT: normalizeEndpointUrl(process.env.B2_ENDPOINT),
    B2_REGION: process.env.B2_REGION?.trim() || "eu-central-003",
    VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY?.trim(),
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY?.trim(),
    VAPID_SUBJECT: process.env.VAPID_SUBJECT?.trim(),
    REMINDER_MAX_ATTEMPTS: parsePositiveInt(process.env.REMINDER_MAX_ATTEMPTS, 3, 1),
    REMINDER_RETRY_BASE_DELAY_MS: parsePositiveInt(process.env.REMINDER_RETRY_BASE_DELAY_MS, 60_000, 1_000),
    REMINDER_LEASE_DURATION_MS: parsePositiveInt(process.env.REMINDER_LEASE_DURATION_MS, 120_000, 10_000),
    REMINDER_BATCH_SIZE: parsePositiveInt(process.env.REMINDER_BATCH_SIZE, 100, 1),
        AI_API_KEY: process.env.AI_API_KEY?.trim(),
    AI_MODEL: process.env.AI_MODEL?.trim() || "gemini-2.5-flash",
    AI_MAX_HISTORY: parsePositiveInt(process.env.AI_MAX_HISTORY, 12, 2),
  };
}

export const env = validateEnv();
