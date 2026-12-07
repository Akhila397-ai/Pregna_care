import test from "node:test";
import assert from "node:assert/strict";
import { S3Client } from "@aws-sdk/client-s3";
import { getB2Client, isB2Configured } from "../src/config/s3.js";
import { B2StorageService } from "../src/services/storage/implementation/b2Storage.service.js";
import { container } from "../src/container/index.js";
import { TYPES } from "../src/container/types.js";
import type { IStorageService } from "../src/services/storage/interface/IStorage.service.js";

test("Inversify container resolves StorageService to B2StorageService", () => {
  const storage = container.get<IStorageService>(TYPES.StorageService);
  assert.ok(storage instanceof B2StorageService);
});

test("getB2Client normalizes B2_ENDPOINT without protocol and enables forcePathStyle", async () => {
  const prevEndpoint = process.env.B2_ENDPOINT;
  const prevRegion = process.env.B2_REGION;
  const prevKeyId = process.env.B2_KEY_ID;
  const prevAppKey = process.env.B2_APPLICATION_KEY;
  const prevBucket = process.env.B2_BUCKET_NAME;

  try {
    process.env.B2_ENDPOINT = "s3.eu-central-003.backblazeb2.com";
    process.env.B2_REGION = "eu-central-003";
    process.env.B2_KEY_ID = "test-key-id";
    process.env.B2_APPLICATION_KEY = "test-app-key";
    process.env.B2_BUCKET_NAME = "pregnacare";

    assert.equal(isB2Configured(), true);
    const client = getB2Client();
    assert.ok(client instanceof S3Client);
    assert.equal(client.config.forcePathStyle, true);
    const resolvedEndpoint = await client.config.endpoint?.();
    assert.equal(resolvedEndpoint?.protocol, "https:");
    assert.equal(resolvedEndpoint?.hostname, "s3.eu-central-003.backblazeb2.com");
  } finally {
    process.env.B2_ENDPOINT = prevEndpoint;
    process.env.B2_REGION = prevRegion;
    process.env.B2_KEY_ID = prevKeyId;
    process.env.B2_APPLICATION_KEY = prevAppKey;
    process.env.B2_BUCKET_NAME = prevBucket;
  }
});

test("B2StorageService throws safe error without exposing secrets when B2 upload fails", async () => {
  const prevEndpoint = process.env.B2_ENDPOINT;
  const prevRegion = process.env.B2_REGION;
  const prevKeyId = process.env.B2_KEY_ID;
  const prevAppKey = process.env.B2_APPLICATION_KEY;
  const prevBucket = process.env.B2_BUCKET_NAME;

  try {
    process.env.B2_ENDPOINT = "https://s3.eu-central-003.backblazeb2.com";
    process.env.B2_REGION = "eu-central-003";
    process.env.B2_KEY_ID = "invalid-key-id-secret-value";
    process.env.B2_APPLICATION_KEY = "invalid-app-key-secret-value";
    process.env.B2_BUCKET_NAME = "pregnacare";

    const storage = new B2StorageService();
    await assert.rejects(
      () =>
        storage.uploadPrivateObject(
          Buffer.from("%PDF-1.4\n%%EOF"),
          "test-invalid-creds/sample.pdf",
          "application/pdf"
        ),
      (err: unknown) => {
        assert.ok(err instanceof Error);
        assert.match(err.message, /Failed to upload medical document/);
        assert.equal(err.message.includes("invalid-key-id-secret-value"), false);
        assert.equal(err.message.includes("invalid-app-key-secret-value"), false);
        return true;
      }
    );
  } finally {
    process.env.B2_ENDPOINT = prevEndpoint;
    process.env.B2_REGION = prevRegion;
    process.env.B2_KEY_ID = prevKeyId;
    process.env.B2_APPLICATION_KEY = prevAppKey;
    process.env.B2_BUCKET_NAME = prevBucket;
  }
});
