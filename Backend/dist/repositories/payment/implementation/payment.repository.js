var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { injectable } from "inversify";
import { Types } from "mongoose";
import PaymentModel from "../../../models/payment.model.js";
let PaymentRepository = class PaymentRepository {
    async createPayment(data) {
        return await PaymentModel.create({
            userId: new Types.ObjectId(data.userId),
            subscriptionId: new Types.ObjectId(data.subscriptionId),
            orderId: data.orderId,
            amount: data.amount,
            currency: data.currency,
            status: "created",
        });
    }
    async findByOrderId(orderId) {
        return await PaymentModel.findOne({ orderId });
    }
    async markPaid(orderId, paymentId, signature) {
        return await PaymentModel.findOneAndUpdate({ orderId }, { status: "paid", paymentId, signature, paidAt: new Date() }, { new: true });
    }
    async markFailed(orderId) {
        await PaymentModel.updateOne({ orderId, status: { $ne: "paid" } }, { status: "failed" });
    }
};
PaymentRepository = __decorate([
    injectable()
], PaymentRepository);
export { PaymentRepository };
//# sourceMappingURL=payment.repository.js.map