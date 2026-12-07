import mongoose from "mongoose";
import {
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { ConnectDB } from "../config/db.js";
import {
  getB2Bucket,
  getB2Client,
  getLegacyAwsBucket,
  getLegacyAwsClient,
  isB2Configured,
  isLegacyAwsConfigured,
} from "../config/s3.js";
import DoctorApplicationModel from "../models/doctorApplication.model.js";
import MedicalRecordModel from "../models/medicalRecord.model.js";

const execute = process.argv.includes("--execute");

const streamToBuffer = async (body: unknown): Promise<Buffer> => {
  const chunks: Buffer[] = [];
  for await (const chunk of body as AsyncIterable<Uint8Array>) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
};

const headObject = async (
  client: ReturnType<typeof getB2Client>,
  bucket: string,
  key: string
): Promise<{ exists: boolean; contentLength?: number; contentType?: string }> => {
  try {
    const res = await client.send(
      new HeadObjectCommand({ Bucket: bucket, Key: key })
    );
    return {
      exists: true,
      contentLength: res.ContentLength,
      contentType: res.ContentType,
    };
  } catch (error: unknown) {
    const err = error as {
      name?: string;
      Code?: string;
      $metadata?: { httpStatusCode?: number };
    };
    if (
      err.name === "NotFound" ||
      err.name === "NoSuchKey" ||
      err.Code === "NotFound" ||
      err.$metadata?.httpStatusCode === 404
    ) {
      return { exists: false };
    }
    throw error;
  }
};

async function run(): Promise<void> {
  if (!isB2Configured()) {
    throw new Error("Backblaze B2 environment variables are not configured.");
  }
  if (!isLegacyAwsConfigured()) {
    throw new Error(
      "Legacy AWS S3 environment variables are required to read source objects."
    );
  }

  await ConnectDB();

  const b2Client = getB2Client();
  const b2Bucket = getB2Bucket();
  const awsClient = getLegacyAwsClient();
  const awsBucket = getLegacyAwsBucket();

  const keysToCheck = new Set<string>();

  const doctorApps = await DoctorApplicationModel.find({}, {
    profileImage: 1,
    degreeCertificateUrl: 1,
    registrationCertificateUrl: 1,
    governmentIdUrl: 1,
  }).lean();

  for (const app of doctorApps) {
    for (const field of [
      app.profileImage,
      app.degreeCertificateUrl,
      app.registrationCertificateUrl,
      app.governmentIdUrl,
    ]) {
      if (field && !field.startsWith("http")) {
        keysToCheck.add(field);
      }
    }
  }

  const legacyMedicalRecords = await MedicalRecordModel.find(
    { storageProvider: "s3" },
    { storageKey: 1 }
  ).lean();

  for (const rec of legacyMedicalRecords) {
    if (rec.storageKey) {
      keysToCheck.add(rec.storageKey);
    }
  }

  console.log(
    `[AWS->B2 Migration] Mode: ${execute ? "EXECUTE (non-destructive copy)" : "DRY RUN"} | Keys found: ${keysToCheck.size}`
  );

  let alreadyInB2 = 0;
  let copied = 0;
  let missingInAws = 0;

  for (const key of keysToCheck) {
    const b2Head = await headObject(b2Client, b2Bucket, key);
    if (b2Head.exists) {
      alreadyInB2 += 1;
      continue;
    }

    const awsHead = await headObject(awsClient, awsBucket, key);
    if (!awsHead.exists) {
      missingInAws += 1;
      console.warn(`[SKIP] Key missing in both B2 and AWS S3: ${key}`);
      continue;
    }

    if (!execute) {
      console.log(
        `[DRY RUN] Would copy ${key} (${awsHead.contentLength ?? 0} bytes) -> B2 bucket "${b2Bucket}"`
      );
      continue;
    }

    const awsObj = await awsClient.send(
      new GetObjectCommand({ Bucket: awsBucket, Key: key })
    );
    const buffer = await streamToBuffer(awsObj.Body);

    await b2Client.send(
      new PutObjectCommand({
        Bucket: b2Bucket,
        Key: key,
        Body: buffer,
        ContentType: awsObj.ContentType || awsHead.contentType,
      })
    );

    const verifiedHead = await headObject(b2Client, b2Bucket, key);
    if (!verifiedHead.exists || verifiedHead.contentLength !== buffer.length) {
      throw new Error(`Verification failed after copying key to B2: ${key}`);
    }

    await MedicalRecordModel.updateMany(
      { storageKey: key, storageProvider: "s3" },
      { $set: { storageProvider: "b2" } }
    );

    copied += 1;
    console.log(`[COPIED & VERIFIED] ${key} (${buffer.length} bytes)`);
  }

  console.log("[AWS->B2 Migration Summary]", {
    mode: execute ? "execute" : "dry-run",
    totalKeys: keysToCheck.size,
    alreadyInB2,
    copied,
    missingInAws,
  });

  await mongoose.disconnect();
}

run().catch(async (error: unknown) => {
  console.error(
    "[AWS->B2 Migration Failed]",
    error instanceof Error ? error.message : error
  );
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
