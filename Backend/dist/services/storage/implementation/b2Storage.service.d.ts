import "reflect-metadata";
import { StorageProvider } from "../../../utils/s3Upload.js";
import type { IStorageService, SignedUrlOptions, StoredObjectStream } from "../interface/IStorage.service.js";
export declare class B2StorageService implements IStorageService {
    isCloudConfigured(): boolean;
    generateObjectKey(folder: string, mimetype: string): string;
    uploadPublicOrManagedObject(buffer: Buffer, key: string, mimetype: string): Promise<string>;
    uploadPrivateObject(buffer: Buffer, key: string, mimetype: string): Promise<StorageProvider>;
    private fetchStreamFromClient;
    getPrivateObjectStream(key: string, provider: StorageProvider): Promise<StoredObjectStream>;
    private existsInBucket;
    getSignedUrl(key: string, options?: SignedUrlOptions, provider?: StorageProvider): Promise<string>;
    private unlinkIfExists;
    deleteObjectStrict(key: string, provider?: StorageProvider): Promise<void>;
}
//# sourceMappingURL=b2Storage.service.d.ts.map