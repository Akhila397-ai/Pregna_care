import "reflect-metadata";
import { injectable } from "inversify";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl as awsGetSignedUrl } from "@aws-sdk/s3-request-presigner";
import fs from "node:fs/promises";
import { createReadStream } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";

import {
  getB2Bucket,
  getB2Client,
  getLegacyAwsBucket,
  getLegacyAwsClient,
  isB2Configured,
  isLegacyAwsConfigured,
} from "../../../config/s3.js";
import { logger } from "../../../shared/logger/logger.js";
import {
  generateS3Key,
  resolvePrivateLocalPath,
  resolvePublicLocalPath,
  StorageProvider,
} from "../../../utils/s3Upload.js";
import type {
  IStorageService,
  SignedUrlOptions,
  StoredObjectStream,
} from "../interface/IStorage.service.js";

const isNotFoundError = (error: unknown): boolean => {
  if (typeof error !== "object" || error === null) return false;
  const err = error as {
    name?: string;
    Code?: string;
    code?: string;
    $metadata?: { httpStatusCode?: number };
  };
  return (
    err.name === "NoSuchKey" ||
    err.name === "NotFound" ||
    err.Code === "NoSuchKey" ||
    err.Code === "NotFound" ||
    err.$metadata?.httpStatusCode === 404
  );
};

const toReadable = (body: unknown): Readable => {
  if (body instanceof Readable) return body;
  return Readable.from(body as AsyncIterable<Uint8Array>);
};

@injectable()
export class B2StorageService implements IStorageService {
  isCloudConfigured(): boolean {
    return isB2Configured();
  }

  generateObjectKey(folder: string, mimetype: string): string {
    return generateS3Key(folder, mimetype);
  }

  async uploadPublicOrManagedObject(
    buffer: Buffer,
    key: string,
    mimetype: string
  ): Promise<string> {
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
      } catch (error: unknown) {
        logger.error("[B2StorageService] Upload failed", {
          key,
          error: error instanceof Error ? error.message : String(error),
        });
        throw new Error("Failed to upload document to cloud storage.");
      }
    }

    const localFilePath = path.resolve(process.cwd(), "uploads", key);
    await fs.mkdir(path.dirname(localFilePath), { recursive: true });
    await fs.writeFile(localFilePath, buffer);
    return key;
  }

  async uploadPrivateObject(
    buffer: Buffer,
    key: string,
    mimetype: string
  ): Promise<StorageProvider> {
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
        logger.error("[B2StorageService] Private upload failed", {
          key,
          error: error instanceof Error ? error.message : String(error),
        });
        throw new Error("Failed to upload medical document to secure storage.");
      }
    }

    const localFilePath = resolvePrivateLocalPath(key);
    await fs.mkdir(path.dirname(localFilePath), { recursive: true });
    await fs.writeFile(localFilePath, buffer);
    return "local";
  }

  private async fetchStreamFromClient(
    client: S3Client,
    bucket: string,
    key: string
  ): Promise<StoredObjectStream> {
    const response = await client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      })
    );

    if (!response.Body) {
      throw new Error("Stored document body is empty or missing.");
    }

    return {
      stream: toReadable(response.Body),
      contentType: response.ContentType,
      contentLength: response.ContentLength,
    };
  }

  async getPrivateObjectStream(
    key: string,
    provider: StorageProvider
  ): Promise<StoredObjectStream> {
    if (provider === "local") {
      const localFilePath = resolvePrivateLocalPath(key);
      try {
        const stat = await fs.stat(localFilePath);
        return {
          stream: createReadStream(localFilePath),
          contentLength: stat.size,
        };
      } catch (err: unknown) {
        const code =
          typeof err === "object" && err !== null && "code" in err
            ? (err as { code?: string }).code
            : undefined;
        // Compatibility fallback for pre-migration local doctor documents stored under uploads/
        if (code === "ENOENT" && key.startsWith("doctor-documents/")) {
          const legacyLocalPath = resolvePublicLocalPath(key);
          const legacyStat = await fs.stat(legacyLocalPath);
          return {
            stream: createReadStream(legacyLocalPath),
            contentLength: legacyStat.size,
          };
        }
        throw err;
      }
    }

    // Active cloud provider: Backblaze B2
    if (isB2Configured()) {
      try {
        return await this.fetchStreamFromClient(getB2Client(), getB2Bucket(), key);
      } catch (error: unknown) {
        // Non-destructive read fallback for unmigrated legacy AWS S3 objects
        if (isNotFoundError(error) && isLegacyAwsConfigured()) {
          logger.warn(
            "[B2StorageService] Object not yet in Backblaze B2; reading from legacy AWS S3 fallback",
            { key }
          );
          return await this.fetchStreamFromClient(
            getLegacyAwsClient(),
            getLegacyAwsBucket(),
            key
          );
        }
        throw error;
      }
    }

    if (provider === "s3" && isLegacyAwsConfigured()) {
      return await this.fetchStreamFromClient(
        getLegacyAwsClient(),
        getLegacyAwsBucket(),
        key
      );
    }

    throw new Error("Cloud storage is not configured.");
  }

  private async existsInBucket(
    client: S3Client,
    bucket: string,
    key: string
  ): Promise<boolean> {
    try {
      await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
      return true;
    } catch (error: unknown) {
      if (isNotFoundError(error)) return false;
      throw error;
    }
  }

  async getSignedUrl(
    key: string,
    options?: SignedUrlOptions,
    provider?: StorageProvider
  ): Promise<string> {
    if (!key) return "";
    const expiresIn = options?.expiresIn ?? 600;

    if (provider === "local" || key.startsWith("doctor-documents/")) {
      if (provider === "local" || !isB2Configured()) {
        return "";
      }
    }

    if (isB2Configured()) {
      const b2Client = getB2Client();
      const b2Bucket = getB2Bucket();

      // If legacy AWS is still configured, verify whether an unmigrated object still lives in AWS
      if (isLegacyAwsConfigured()) {
        try {
          const inB2 = await this.existsInBucket(b2Client, b2Bucket, key);
          if (!inB2) {
            const inAws = await this.existsInBucket(
              getLegacyAwsClient(),
              getLegacyAwsBucket(),
              key
            );
            if (inAws) {
              const legacyCmd = new GetObjectCommand({
                Bucket: getLegacyAwsBucket(),
                Key: key,
                ...(options?.contentDisposition
                  ? { ResponseContentDisposition: options.contentDisposition }
                  : {}),
                ...(options?.contentType
                  ? { ResponseContentType: options.contentType }
                  : {}),
              });
              return await awsGetSignedUrl(getLegacyAwsClient(), legacyCmd, {
                expiresIn,
              });
            }
          }
        } catch (error: unknown) {
          logger.warn(
            "[B2StorageService] Fallback existence check failed; generating B2 signed URL",
            { key, error: error instanceof Error ? error.message : String(error) }
          );
        }
      }

      try {
        const command = new GetObjectCommand({
          Bucket: b2Bucket,
          Key: key,
          ...(options?.contentDisposition
            ? { ResponseContentDisposition: options.contentDisposition }
            : {}),
          ...(options?.contentType
            ? { ResponseContentType: options.contentType }
            : {}),
        });
        return await awsGetSignedUrl(b2Client, command, { expiresIn });
      } catch (error: unknown) {
        logger.error("[B2StorageService] Signed URL generation failed", {
          key,
          error: error instanceof Error ? error.message : String(error),
        });
        return key.startsWith("doctor-profiles/") ? `/uploads/${key}` : "";
      }
    }

    if (isLegacyAwsConfigured()) {
      const command = new GetObjectCommand({
        Bucket: getLegacyAwsBucket(),
        Key: key,
        ...(options?.contentDisposition
          ? { ResponseContentDisposition: options.contentDisposition }
          : {}),
        ...(options?.contentType
          ? { ResponseContentType: options.contentType }
          : {}),
      });
      return await awsGetSignedUrl(getLegacyAwsClient(), command, {
        expiresIn,
      });
    }

    return key.startsWith("doctor-profiles/") ? `/uploads/${key}` : "";
  }

  private async unlinkIfExists(filePath: string): Promise<boolean> {
    try {
      await fs.unlink(filePath);
      return true;
    } catch (error: unknown) {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? (error as { code?: string }).code
          : undefined;
      if (code === "ENOENT") {
        return false;
      }
      throw error;
    }
  }

  async deleteObjectStrict(
    key: string,
    provider?: StorageProvider
  ): Promise<void> {
    if (!key) {
      throw new Error("Missing storage key for deletion.");
    }

    const effectiveProvider: StorageProvider =
      provider ?? (isB2Configured() ? "b2" : "local");

    if (effectiveProvider === "local") {
      const removedPrivate = await this.unlinkIfExists(resolvePrivateLocalPath(key));
      const removedPublic = await this.unlinkIfExists(resolvePublicLocalPath(key));
      if (!removedPrivate && !removedPublic) {
        logger.warn("[B2StorageService] Local file already missing on disk", {
          key,
        });
      }
      return;
    }

    // Never destructively delete legacy AWS S3 objects unless explicitly migrated;
    // for B2 records (and active storage), delete from Backblaze B2 strictly.
    if (effectiveProvider === "b2" || isB2Configured()) {
      if (!isB2Configured()) {
        throw new Error("Backblaze B2 storage is not configured for deletion.");
      }

      await getB2Client().send(
        new DeleteObjectCommand({
          Bucket: getB2Bucket(),
          Key: key,
        })
      );
      return;
    }

    throw new Error("Storage provider is not configured for deletion.");
  }
}
