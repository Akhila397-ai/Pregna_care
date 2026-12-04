var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import "reflect-metadata";
import { injectable } from "inversify";
import crypto from "crypto";
import Razorpay from "razorpay";
import { env } from "../../../config/env.js";
import { AppError } from "../../../shared/errors/AppError.js";
import { HttpStatus } from "../../../constants/status.constant.js";
let Razorpaygateway = class Razorpaygateway {
    client = null;
    getClient() {
        if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
            throw new AppError("Payment are not configured right now", HttpStatus.INTERNAL_SERVER_ERROR);
        }
        if (!this.client) {
            this.client = new Razorpay({ key_id: env.RAZORPAY_KEY_ID, key_secret: env.RAZORPAY_KEY_SECRET });
        }
        return this.client;
    }
    async createOrder(input) {
        const order = await this.getClient().orders.create({
            amount: Math.round(input.amount * 100),
            currency: input.currency,
            receipt: input.reciept,
            notes: input.notes,
        });
        return { orderid: order.id, amount: Number(order.amount), currency: order.currency };
    }
    async verifySignature(input) {
        if (!env.RAZORPAY_KEY_SECRET) {
            throw new AppError("Payments are not configured right now", HttpStatus.INTERNAL_SERVER_ERROR);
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
    getPublicKey() {
        if (!env.RAZORPAY_KEY_ID) {
            throw new AppError("Payments are not configured right now.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
        return env.RAZORPAY_KEY_ID;
    }
};
Razorpaygateway = __decorate([
    injectable()
], Razorpaygateway);
export { Razorpaygateway };
//# sourceMappingURL=razorpay.gateway.js.map