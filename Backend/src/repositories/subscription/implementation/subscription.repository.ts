import { injectable } from "inversify";
import { Types } from "mongoose";
import { CreateSubscriptionData, ISubscriptionRepository } from "../interface/ISubscription.repository.js";
import subscriptionModel, { ISubscriptionDocument } from "../../../models/subscription.model.js";
import subscriptionPlanModel from "../../../models/subscriptionPlan.model.js";
import paymentModel from "../../../models/payment.model.js";
import type {
    AdminPremiumOverviewDTO,
    AdminSubscriptionItemDTO,
    AdminSubscriptionsQueryDTO,
} from "../../../dtos/admin.dto.js";

const escapeRegex = (value: string): string =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");


const PLAN_FIELDS = "name description price currency durationDays features isActive";

@injectable()
export class SubscriptionRepository implements ISubscriptionRepository {
    async creatingPending(data: CreateSubscriptionData): Promise<ISubscriptionDocument> {
        return await subscriptionModel.create({
            userId: new Types.ObjectId(data.userId),
            planId: new Types.ObjectId(data.planId),
            status: "pending"
        });
    }

    async findById(subscriptionId: string): Promise<ISubscriptionDocument | null> {
        if (!Types.ObjectId.isValid(subscriptionId)) return null;
        return await subscriptionModel.findById(subscriptionId).populate("planId", PLAN_FIELDS)
    }

    async findActiveByUser(userId: string): Promise<ISubscriptionDocument | null> {
        if (!Types.ObjectId.isValid(userId)) return null;
        return await subscriptionModel.findOne({
            userId: new Types.ObjectId(userId),
            status: "active",
            endDate: { $gt: new Date() },
        })
            .populate("planId", PLAN_FIELDS)
            .sort({ endDate: -1 })
    }

    async findByUser(userId: string): Promise<ISubscriptionDocument[]> {
        if (!Types.ObjectId.isValid(userId)) return [];
        return await subscriptionModel.find({ userId: new Types.ObjectId(userId) })
            .populate("planId", PLAN_FIELDS)
    }

    async activate(subscriptionId: string, startDate: Date, endDate: Date): Promise<ISubscriptionDocument | null> {
        if (!Types.ObjectId.isValid(subscriptionId)) return null;
        return await subscriptionModel.findByIdAndUpdate(
            subscriptionId,
            { status: "active", startDate, endDate },
            { new: true }
        ).populate("planId", PLAN_FIELDS)
    }

    async cancel(subscriptionId: string): Promise<ISubscriptionDocument | null> {
        if (!Types.ObjectId.isValid(subscriptionId)) return null;
        return await subscriptionModel.findByIdAndUpdate(
            subscriptionId,
            { status: "cancelled", cancelledAt: new Date() },
            { new: true }
        ).populate("planId", PLAN_FIELDS)
    }

    async markExpired(): Promise<number> {
        const result = await subscriptionModel.updateMany(
            { status: "active", endDate: { $lte: new Date() } },
            { status: "expired" }
        );
        return result.modifiedCount;
    }

    async getAdminOverviewStats(): Promise<AdminPremiumOverviewDTO> {
        const now = new Date();
        const [
            totalPlans,
            activePlans,
            subAgg,
            activePremiumUsersAgg,
            revenueAgg,
        ] = await Promise.all([
            subscriptionPlanModel.countDocuments({}),
            subscriptionPlanModel.countDocuments({ isActive: true }),
            subscriptionModel.aggregate<{
                total: number;
                active: number;
                expired: number;
                cancelled: number;
                pending: number;
            }>([
                {
                    $group: {
                        _id: null,
                        total: { $sum: 1 },
                        active: {
                            $sum: {
                                $cond: [
                                    { $and: [{ $eq: ["$status", "active"] }, { $gt: ["$endDate", now] }] },
                                    1,
                                    0,
                                ],
                            },
                        },
                        expired: {
                            $sum: {
                                $cond: [
                                    {
                                        $or: [
                                            { $eq: ["$status", "expired"] },
                                            { $and: [{ $eq: ["$status", "active"] }, { $lte: ["$endDate", now] }] },
                                        ],
                                    },
                                    1,
                                    0,
                                ],
                            },
                        },
                        cancelled: {
                            $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] },
                        },
                        pending: {
                            $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
                        },
                    },
                },
            ]),
            subscriptionModel.aggregate<{ count: number }>([
                { $match: { status: "active", endDate: { $gt: now } } },
                { $group: { _id: "$userId" } },
                { $count: "count" },
            ]),
            paymentModel.aggregate<{
                _id: string;
                amount: number;
                paidCount: number;
            }>([
                { $match: { status: "paid" } },
                {
                    $group: {
                        _id: "$currency",
                        amount: { $sum: "$amount" },
                        paidCount: { $sum: 1 },
                    },
                },
                { $sort: { _id: 1 } },
            ]),
        ]);

        const subCounts = subAgg[0] ?? {
            total: 0,
            active: 0,
            expired: 0,
            cancelled: 0,
            pending: 0,
        };

        return {
            totalPlans,
            activePlans,
            totalSubscriptions: subCounts.total,
            activeSubscriptions: subCounts.active,
            expiredSubscriptions: subCounts.expired,
            cancelledSubscriptions: subCounts.cancelled,
            pendingSubscriptions: subCounts.pending,
            premiumUsers: activePremiumUsersAgg[0]?.count ?? 0,
            verifiedRevenue: revenueAgg.map((r) => ({
                currency: r._id || "INR",
                amount: r.amount,
                paidCount: r.paidCount,
            })),
        };
    }

    async findPaginatedForAdmin(query: AdminSubscriptionsQueryDTO): Promise<{
        items: AdminSubscriptionItemDTO[];
        total: number;
    }> {
        const now = new Date();
        const baseMatch: Record<string, unknown> = {};
        if (query.status === "active") {
            baseMatch.status = "active";
            baseMatch.endDate = { $gt: now };
        } else if (query.status === "expired") {
            baseMatch.$or = [
                { status: "expired" },
                { status: "active", endDate: { $lte: now } },
            ];
        } else if (query.status) {
            baseMatch.status = query.status;
        }

        const sortDir = query.sort === "oldest" ? 1 : -1;
        const skip = (query.page - 1) * query.limit;
        const trimmedSearch = query.search?.trim();

        const pipeline: Record<string, unknown>[] = [
            { $match: baseMatch },
            {
                $lookup: {
                    from: "users",
                    localField: "userId",
                    foreignField: "_id",
                    pipeline: [{ $project: { _id: 1, name: 1, fullName: 1, email: 1 } }],
                    as: "userDoc",
                },
            },
            {
                $lookup: {
                    from: "subscriptionplans",
                    localField: "planId",
                    foreignField: "_id",
                    pipeline: [{ $project: { _id: 1, name: 1, price: 1, currency: 1, durationDays: 1 } }],
                    as: "planDoc",
                },
            },
            {
                $lookup: {
                    from: "payments",
                    localField: "_id",
                    foreignField: "subscriptionId",
                    pipeline: [
                        { $sort: { createdAt: -1 } },
                        { $limit: 1 },
                        { $project: { status: 1, amount: 1, currency: 1, paidAt: 1 } },
                    ],
                    as: "paymentDoc",
                },
            },
            {
                $addFields: {
                    userInfo: { $arrayElemAt: ["$userDoc", 0] },
                    planInfo: { $arrayElemAt: ["$planDoc", 0] },
                    paymentInfo: { $arrayElemAt: ["$paymentDoc", 0] },
                },
            },
        ];

        if (trimmedSearch) {
            const regex = new RegExp(escapeRegex(trimmedSearch), "i");
            pipeline.push({
                $match: {
                    $or: [
                        { "userInfo.fullName": regex },
                        { "userInfo.name": regex },
                        { "userInfo.email": regex },
                        { "planInfo.name": regex },
                    ],
                },
            });
        }

        pipeline.push({
            $facet: {
                items: [
                    { $sort: { createdAt: sortDir } },
                    { $skip: skip },
                    { $limit: query.limit },
                ],
                totalCount: [{ $count: "total" }],
            },
        });

        const [facet] = await subscriptionModel.aggregate<{
            items: Array<{
                _id: Types.ObjectId;
                userId: Types.ObjectId;
                planId: Types.ObjectId;
                status: "pending" | "active" | "expired" | "cancelled";
                startDate?: Date;
                endDate?: Date;
                cancelledAt?: Date;
                createdAt: Date;
                userInfo?: { _id: Types.ObjectId; name?: string; fullName?: string; email?: string };
                planInfo?: { _id: Types.ObjectId; name: string; price: number; currency: string; durationDays: number };
                paymentInfo?: { status: "created" | "paid" | "failed"; amount: number; currency: string; paidAt?: Date };
            }>;
            totalCount: Array<{ total: number }>;
        }>(pipeline as unknown as Parameters<typeof subscriptionModel.aggregate>[0]);

        const rawItems = facet?.items ?? [];
        const total = facet?.totalCount?.[0]?.total ?? 0;

        const items: AdminSubscriptionItemDTO[] = rawItems.map((row) => {
            const effectiveStatus =
                row.status === "active" && row.endDate && row.endDate <= now
                    ? "expired"
                    : row.status;

            return {
                id: row._id.toString(),
                userId: row.userId.toString(),
                patientName: row.userInfo?.fullName || row.userInfo?.name,
                patientEmail: row.userInfo?.email,
                planId: row.planId.toString(),
                planName: row.planInfo?.name ?? "Plan",
                planPrice: row.planInfo?.price ?? 0,
                planCurrency: row.planInfo?.currency ?? "INR",
                durationDays: row.planInfo?.durationDays ?? 0,
                status: effectiveStatus,
                startDate: row.startDate ? new Date(row.startDate).toISOString() : null,
                endDate: row.endDate ? new Date(row.endDate).toISOString() : null,
                cancelledAt: row.cancelledAt ? new Date(row.cancelledAt).toISOString() : null,
                paymentStatus: row.paymentInfo?.status ?? "none",
                paymentAmount: row.paymentInfo?.amount ?? null,
                paymentCurrency: row.paymentInfo?.currency ?? null,
                paidAt: row.paymentInfo?.paidAt ? new Date(row.paymentInfo.paidAt).toISOString() : null,
                createdAt: new Date(row.createdAt).toISOString(),
            };
        });

        return { items, total };
    }
}