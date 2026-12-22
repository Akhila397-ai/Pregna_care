declare const webpush: typeof import("web-push");
import type { IPushSubscriptionRepository, SavePushSubscriptionData } from "../../../repositories/pushSubscription/interface/IPushSubscription.repository.js";
import type { IUserRepository } from "../../../repositories/auth/interface/IUser.repository.js";
import type { IDoctorRepository } from "../../../repositories/doctor/interface/IDoctor.repository.js";
import type { IPushSubscriptionService, PushDeliveryResult, PushNotificationPayload } from "../interface/IPushSubscription.service.js";
import type { IPushSubscriptionDocument } from "../../../models/pushSubscription.model.js";
type WebPushSubscriptionInput = Parameters<typeof webpush.sendNotification>[0];
export declare class PushSubscriptionService implements IPushSubscriptionService {
    private pushSubscriptionRepository;
    private userRepository?;
    private doctorRepository?;
    private vapidConfigured;
    constructor(pushSubscriptionRepository: IPushSubscriptionRepository, userRepository?: IUserRepository | undefined, doctorRepository?: IDoctorRepository | undefined);
    private tryConfigureVapid;
    protected ensureVapidConfigured(): void;
    protected sendWebPushNotification(subscription: WebPushSubscriptionInput, payload: string): Promise<void>;
    subscribe(data: SavePushSubscriptionData): Promise<void>;
    getSubscriptions(userId: string): Promise<IPushSubscriptionDocument[]>;
    unsubscribe(userId: string, endpoint: string): Promise<void>;
    sendNotification(userId: string, payload: PushNotificationPayload): Promise<PushDeliveryResult>;
}
export {};
//# sourceMappingURL=pushSubscription.service.d.ts.map