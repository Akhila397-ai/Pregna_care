import { injectable } from "inversify";
import { Types } from "mongoose";
import PaymentModel, { IPaymentDocument } from "../../../models/payment.model.js";
import { CreatePaymentData, IPaymentRepository } from "../interface/IPayment.repository.js";

@injectable()
export class PaymentRepository implements IPaymentRepository {
  async createPayment(data: CreatePaymentData): Promise<IPaymentDocument> {
    return await PaymentModel.create({
      userId: new Types.ObjectId(data.userId),
      subscriptionId: new Types.ObjectId(data.subscriptionId),
      orderId: data.orderId,
      amount: data.amount,
      currency: data.currency,
      status: "created",
    });
  }

  async findByOrderId(orderId: string): Promise<IPaymentDocument | null> {
    return await PaymentModel.findOne({ orderId });
  }

  async markPaid(orderId: string, paymentId: string, signature: string): Promise<IPaymentDocument | null> {
    return await PaymentModel.findOneAndUpdate(
      { orderId },
      { status: "paid", paymentId, signature, paidAt: new Date() },
      { new: true }
    );
  }

  async markFailed(orderId: string): Promise<void> {
    await PaymentModel.updateOne({ orderId, status: { $ne: "paid" } }, { status: "failed" });
  }
}