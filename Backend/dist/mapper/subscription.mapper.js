export const toSubscriptionPlanDTO = (plan) => ({
    id: plan._id.toString(),
    name: plan.name,
    description: plan.description,
    price: plan.price,
    currency: plan.currency,
    durationDays: plan.durationDays,
    features: plan.features ?? [],
    isActive: plan.isActive,
});
const isPopulatedPlan = (value) => typeof value === "object" && value !== null && "name" in value && "durationDays" in value;
export const toSubscriptionDTO = (sub) => {
    const rawPlan = sub.planId;
    const planId = isPopulatedPlan(rawPlan)
        ? rawPlan._id.toString()
        : rawPlan.toString();
    return {
        id: sub._id.toString(),
        status: sub.status,
        startDate: sub.startDate,
        endDate: sub.endDate,
        planId,
        plan: isPopulatedPlan(rawPlan) ? toSubscriptionPlanDTO(rawPlan) : null,
    };
};
//# sourceMappingURL=subscription.mapper.js.map