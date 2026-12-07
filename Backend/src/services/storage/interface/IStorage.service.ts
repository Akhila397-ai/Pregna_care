import { Readable } from "node:stream";
import type { StorageProvider } from "../../../utils/s3Upload.js";

export interface StoredObjectStream {
  stream: Readable;
  contentType?: string;
  contentLength?: number;
}

export interface SignedUrlOptions {
  expiresIn?: number;
  contentDisposition?: string;
  contentType?: string;
}

export interface IStorageService {
  isCloudConfigured(): boolean;

  generateObjectKey(folder: string, mimetype: string): string;

  uploadPublicOrManagedObject(
    buffer: Buffer,
    key: string,
    mimetype: string
  ): Promise<string>;

  uploadPrivateObject(
    buffer: Buffer,
    key: string,
    mimetype: string
  ): Promise<StorageProvider>;

  getPrivateObjectStream(
    key: string,
    provider: StorageProvider
  ): Promise<StoredObjectStream>;

  getSignedUrl(
    key: string,
    options?: SignedUrlOptions,
    provider?: StorageProvider
  ): Promise<string>;

  deleteObjectStrict(
    key: string,
    provider?: StorageProvider
  ): Promise<void>;
}
