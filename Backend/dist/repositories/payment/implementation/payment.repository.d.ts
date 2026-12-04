import { IPaymentDocument } from "../../../models/payment.model.js";
import { CreatePaymentData, IPaymentRepository } from "../interface/IPayment.repository.js";
export declare class PaymentRepository implements IPaymentRepository {
    createPayment(data: CreatePaymentData): Promise<IPaymentDocument>;
    findByOrderId(orderId: string): Promise<IPaymentDocument | null>;
    markPaid(orderId: string, paymentId: string, signature: string): Promise<IPaymentDocument | null>;
    markFailed(orderId: string): Promise<void>;
}
//# sourceMappingURL=payment.repository.d.ts.map