export interface CreateGatewayOrderInput {
    amount: number;
    currency: string;
    reciept: string;
    notes?: Record<string, string>;
}
export interface GatewayOrder {
    orderid: string;
    amount: number;
    currency: string;
}
export interface VerifySignatureInput {
    orderId: string;
    paymentId: string;
    signature: string;
}
export interface IPaymentGateway {
    createOrder(input: CreateGatewayOrderInput): Promise<GatewayOrder>;
    verifySignature(input: VerifySignatureInput): Promise<boolean>;
    getPublicKey(): string;
}
//# sourceMappingURL=IPaymentGateway.service.d.ts.map