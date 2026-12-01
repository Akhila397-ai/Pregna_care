import { Types } from "mongoose";
import { ISubscriptionPlanDocument } from "../models/subscriptionPlan.model.js";
import { ISubscriptionDocument } from "../models/subscription.model.js";
import { SubscriptionDTO, SubscriptionPlanDTO } from "../dtos/subscription.dto.js";

export const toSubscriptionPlanDTO = (plan: ISubscriptionPlanDocument): SubscriptionPlanDTO => ({
  id: plan._id.toString(),
  name: plan.name,
  description: plan.description,
  price: plan.price,
  currency: plan.currency,
  durationDays: plan.durationDays,
  features: plan.features ?? [],
  isActive: plan.isActive,
});

const isPopulatedPlan = (value: unknown): value is ISubscriptionPlanDocument =>
  typeof value === "object" && value !== null && "name" in value && "durationDays" in value;

export const toSubscriptionDTO = (sub: ISubscriptionDocument): SubscriptionDTO => {
  const rawPlan: unknown = sub.planId;
  const planId = isPopulatedPlan(rawPlan)
    ? rawPlan._id.toString()
    : (rawPlan as Types.ObjectId).toString();

  return {
    id: sub._id.toString(),
    status: sub.status,
    startDate: sub.startDate,
    endDate: sub.endDate,
    planId,
    plan: isPopulatedPlan(rawPlan) ? toSubscriptionPlanDTO(rawPlan) : null,
  };
};