var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { injectable } from "inversify";
import { Types } from "mongoose";
import DoctorReportModel from "../../../models/doctorReport.model.js";
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
let DoctorReportRepository = class DoctorReportRepository {
    async createReport(data) {
        const doc = await DoctorReportModel.create({
            patientId: new Types.ObjectId(data.patientId),
            doctorId: new Types.ObjectId(data.doctorId),
            appointmentId: data.appointmentId ? new Types.ObjectId(data.appointmentId) : undefined,
            reason: data.reason,
            description: data.description.trim(),
            status: 'submitted',
        });
        return doc;
    }
    async findAllReports(status) {
        const filter = {};
        if (status) {
            filter.status = status;
        }
        return await DoctorReportModel.find(filter)
            .populate('patientId', 'name email phone fullName')
            .populate('doctorId', 'name email phone')
            .populate('appointmentId', 'appointmentDate timeSlot status')
            .sort({ createdAt: -1 });
    }
    async findPaginatedForAdmin(query) {
        const baseMatch = {};
        if (query.status)
            baseMatch.status = query.status;
        if (query.reason)
            baseMatch.reason = query.reason;
        const sortDir = query.sort === 'oldest' ? 1 : -1;
        const skip = (query.page - 1) * query.limit;
        const trimmedSearch = query.search?.trim();
        const pipeline = [
            { $match: baseMatch },
            {
                $lookup: {
                    from: 'users',
                    localField: 'patientId',
                    foreignField: '_id',
                    pipeline: [{ $project: { _id: 1, name: 1, fullName: 1, email: 1 } }],
                    as: 'patientDoc',
                },
            },
            {
                $lookup: {
                    from: 'users',
                    localField: 'doctorId',
                    foreignField: '_id',
                    pipeline: [{ $project: { _id: 1, name: 1, fullName: 1, email: 1 } }],
                    as: 'doctorDoc',
                },
            },
            {
                $lookup: {
                    from: 'appointments',
                    localField: 'appointmentId',
                    foreignField: '_id',
                    pipeline: [{ $project: { _id: 1, appointmentDate: 1, timeSlot: 1, status: 1 } }],
                    as: 'appointmentDoc',
                },
            },
            {
                $addFields: {
                    patientInfo: { $arrayElemAt: ['$patientDoc', 0] },
                    doctorInfo: { $arrayElemAt: ['$doctorDoc', 0] },
                    appointmentInfo: { $arrayElemAt: ['$appointmentDoc', 0] },
                },
            },
        ];
        if (trimmedSearch) {
            const regex = new RegExp(escapeRegex(trimmedSearch), 'i');
            pipeline.push({
                $match: {
                    $or: [
                        { description: regex },
                        { 'patientInfo.fullName': regex },
                        { 'patientInfo.name': regex },
                        { 'patientInfo.email': regex },
                        { 'doctorInfo.fullName': regex },
                        { 'doctorInfo.name': regex },
                        { 'doctorInfo.email': regex },
                    ],
                },
            });
        }
        pipeline.push({
            $addFields: {
                patientId: { $ifNull: ['$patientInfo', '$patientId'] },
                doctorId: { $ifNull: ['$doctorInfo', '$doctorId'] },
                appointmentId: { $ifNull: ['$appointmentInfo', '$appointmentId'] },
            },
        }, {
            $project: {
                patientDoc: 0,
                doctorDoc: 0,
                appointmentDoc: 0,
                patientInfo: 0,
                doctorInfo: 0,
                appointmentInfo: 0,
            },
        }, {
            $facet: {
                items: [
                    { $sort: { createdAt: sortDir } },
                    { $skip: skip },
                    { $limit: query.limit },
                ],
                totalCount: [{ $count: 'total' }],
            },
        });
        const [facetResult, summaryAgg] = await Promise.all([
            DoctorReportModel.aggregate(pipeline),
            DoctorReportModel.aggregate([
                {
                    $group: {
                        _id: null,
                        total: { $sum: 1 },
                        submitted: {
                            $sum: { $cond: [{ $eq: ['$status', 'submitted'] }, 1, 0] },
                        },
                        underInvestigation: {
                            $sum: { $cond: [{ $eq: ['$status', 'under_investigation'] }, 1, 0] },
                        },
                        resolved: {
                            $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] },
                        },
                    },
                },
            ]),
        ]);
        const firstFacet = facetResult[0];
        const items = firstFacet?.items ?? [];
        const total = firstFacet?.totalCount?.[0]?.total ?? 0;
        const rawSummary = summaryAgg[0] ?? {
            total: 0,
            submitted: 0,
            underInvestigation: 0,
            resolved: 0,
        };
        return {
            items,
            total,
            summary: {
                total: rawSummary.total,
                submitted: rawSummary.submitted,
                underInvestigation: rawSummary.underInvestigation,
                resolved: rawSummary.resolved,
            },
        };
    }
    async findReportById(reportId) {
        if (!Types.ObjectId.isValid(reportId))
            return null;
        return await DoctorReportModel.findById(new Types.ObjectId(reportId))
            .populate('patientId', 'name email phone fullName')
            .populate('doctorId', 'name email phone')
            .populate('appointmentId', 'appointmentDate timeSlot status');
    }
    async findReportsByPatientId(patientId) {
        const pId = Types.ObjectId.isValid(patientId) ? new Types.ObjectId(patientId) : patientId;
        return await DoctorReportModel.find({ patientId: pId })
            .populate('doctorId', 'name email phone')
            .sort({ createdAt: -1 });
    }
    async resolveReport(reportId, adminRemarks, adminUserId, status = 'resolved') {
        if (!Types.ObjectId.isValid(reportId))
            return null;
        const updateSet = {
            status,
            adminRemarks: adminRemarks.trim(),
        };
        const updateUnset = {};
        if (status === 'resolved') {
            updateSet.resolvedAt = new Date();
            updateSet.resolvedBy = new Types.ObjectId(adminUserId);
        }
        else {
            updateUnset.resolvedAt = '';
            updateUnset.resolvedBy = '';
        }
        const updateQuery = { $set: updateSet };
        if (Object.keys(updateUnset).length > 0) {
            updateQuery.$unset = updateUnset;
        }
        return await DoctorReportModel.findByIdAndUpdate(new Types.ObjectId(reportId), updateQuery, { new: true })
            .populate('patientId', 'name email phone fullName')
            .populate('doctorId', 'name email phone')
            .populate('appointmentId', 'appointmentDate timeSlot status');
    }
    async getAdminOverviewStats() {
        const today = new Date();
        const startUtc = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - 29));
        const [facetResult] = await DoctorReportModel.aggregate([
            {
                $facet: {
                    statusCounts: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
                    reasonCounts: [
                        { $group: { _id: '$reason', count: { $sum: 1 } } },
                        { $sort: { count: -1, _id: 1 } },
                    ],
                    dailyTrends: [
                        { $match: { createdAt: { $gte: startUtc } } },
                        {
                            $group: {
                                _id: {
                                    $dateToString: {
                                        format: '%Y-%m-%d',
                                        date: '$createdAt',
                                        timezone: 'UTC',
                                    },
                                },
                                count: { $sum: 1 },
                            },
                        },
                        { $sort: { _id: 1 } },
                    ],
                },
            },
        ]);
        const statusMap = new Map((facetResult?.statusCounts ?? []).map((entry) => [entry._id, entry.count]));
        const submittedCount = statusMap.get('submitted') ?? 0;
        const underInvestigationCount = statusMap.get('under_investigation') ?? 0;
        const resolvedCount = statusMap.get('resolved') ?? 0;
        const totalReports = submittedCount + underInvestigationCount + resolvedCount;
        const byReason = (facetResult?.reasonCounts ?? []).map((entry) => ({
            reason: entry._id || 'other',
            count: entry.count,
        }));
        const trendMap = new Map((facetResult?.dailyTrends ?? []).map((entry) => [entry._id, entry.count]));
        const trends = [];
        for (let offset = 0; offset < 30; offset += 1) {
            const d = new Date(startUtc.getTime() + offset * 24 * 60 * 60 * 1000);
            const dateKey = d.toISOString().slice(0, 10);
            const label = d.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                timeZone: 'UTC',
            });
            trends.push({
                dateKey,
                label,
                count: trendMap.get(dateKey) ?? 0,
            });
        }
        return {
            totalReports,
            submittedCount,
            underInvestigationCount,
            resolvedCount,
            byReason,
            trends,
        };
    }
};
DoctorReportRepository = __decorate([
    injectable()
], DoctorReportRepository);
export { DoctorReportRepository };
//# sourceMappingURL=doctorReport.repository.js.map