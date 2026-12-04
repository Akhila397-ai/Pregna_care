import { IPaymentDocument } from "../../../models/payment.model.js";
export interface CreatePaymentData {
    userId: string;
    subscriptionId: string;
    orderId: string;
    amount: number;
    currency: string;
}
export interface IPaymentRepository {
    createPayment(data: CreatePaymentData): Promise<IPaymentDocument>;
    findByOrderId(orderId: string): Promise<IPaymentDocument | null>;
    markPaid(orderId: string, paymentId: string, signature: string): Promise<IPaymentDocument | null>;
    markFailed(orderId: string): Promise<void>;
}
//# sourceMappingURL=IPayment.repository.d.ts.map