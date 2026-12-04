import "reflect-metadata";
import { CreateGatewayOrderInput, GatewayOrder, IPaymentGateway, VerifySignatureInput } from "../interface/IPaymentGateway.service.js";
export declare class Razorpaygateway implements IPaymentGateway {
    private client;
    private getClient;
    createOrder(input: CreateGatewayOrderInput): Promise<GatewayOrder>;
    verifySignature(input: VerifySignatureInput): Promise<boolean>;
    getPublicKey(): string;
}
//# sourceMappingURL=razorpay.gateway.d.ts.map