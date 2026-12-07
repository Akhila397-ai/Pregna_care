import { S3Client } from "@aws-sdk/client-s3";
export declare const isB2Configured: () => boolean;
export declare const getB2Client: () => S3Client;
export declare const getB2Bucket: () => string;
export declare const isLegacyAwsConfigured: () => boolean;
export declare const getLegacyAwsClient: () => S3Client;
export declare const getLegacyAwsBucket: () => string;
export declare const isS3Configured: () => boolean;
export declare const getS3Client: () => S3Client;
export declare const getS3Bucket: () => string;
//# sourceMappingURL=s3.d.ts.map