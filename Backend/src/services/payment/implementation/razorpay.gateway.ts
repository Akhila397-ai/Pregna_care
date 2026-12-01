import "reflect-metadata";
import { injectable } from "inversify";
import crypto from "crypto";
import Razorpay from "razorpay";
import { env } from "../../../config/env.js";
import { AppError } from "../../../shared/errors/AppError.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import { CreateGatewayOrderInput,GatewayOrder,IPaymentGateway,VerifySignatureInput } from "../interface/IPaymentGateway.service.js";


@injectable()
export class Razorpaygateway implements IPaymentGateway {
    private client: Razorpay | null = null;

    private getClient(): Razorpay {
        if(!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
            throw new AppError("Payment are not configured right now", HttpStatus.INTERNAL_SERVER_ERROR)
        }
        if(!this.client){
            this.client = new Razorpay({ key_id: env.RAZORPAY_KEY_ID,key_secret: env.RAZORPAY_KEY_SECRET})
        }
        return this.client
    }

    async createOrder(input: CreateGatewayOrderInput): Promise<GatewayOrder> {
        const order = await this.getClient().orders.create({
            amount: Math.round(input.amount * 100),
            currency: input.currency,
            receipt: input.reciept,
            notes: input.notes,
        })
        return { orderid: order.id, amount: Number(order.amount), currency: order.currency}
    }

    async verifySignature(input: VerifySignatureInput): Promise<boolean> {
    if (!env.RAZORPAY_KEY_SECRET) {
        throw new AppError(
            "Payments are not configured right now",
            HttpStatus.INTERNAL_SERVER_ERROR
        );
    }

    const { orderId, paymentId, signature } = input;

    const expected = crypto
        .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

    const a = Buffer.from(expected, "hex");
    const b = Buffer.from(signature, "hex");

    return a.length === b.length &&
        crypto.timingSafeEqual(a, b);
}

    getPublicKey(): string {
    if (!env.RAZORPAY_KEY_ID) {
      throw new AppError("Payments are not configured right now.", HttpStatus.INTERNAL_SERVER_ERROR);
    }
    return env.RAZORPAY_KEY_ID;
  }

}