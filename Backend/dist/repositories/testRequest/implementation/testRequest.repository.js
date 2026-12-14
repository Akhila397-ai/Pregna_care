var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { injectable } from "inversify";
import { Types } from "mongoose";
import TestRequestModel from "../../../models/testRequest.model.js";
const POPULATE_FIELDS = [
    { path: "patientId", select: "name fullName email" },
    { path: "doctorId", select: "name fullName" },
];
let TestRequestRepository = class TestRequestRepository {
    async createMany(data) {
        const docs = data.map((item) => ({
            patientId: new Types.ObjectId(item.patientId),
            doctorId: new Types.ObjectId(item.doctorId),
            primaryDoctorRelationshipId: new Types.ObjectId(item.primaryDoctorRelationshipId),
            createdBy: new Types.ObjectId(item.createdBy),
            orderGroupId: item.orderGroupId,
            idempotencyKey: item.idempotencyKey,
            testName: item.testName,
            normalizedTestName: item.normalizedTestName,
            category: item.category,
            priority: item.priority,
            fastingRequired: item.fastingRequired,
            instructions: item.instructions,
            requestedDate: item.requestedDate,
            dueDate: item.dueDate ?? null,
            notes: item.notes,
            status: item.status,
            deletedAt: null,
        }));
        const inserted = await TestRequestModel.insertMany(docs);
        const ids = inserted.map((doc) => doc._id);
        const populated = await TestRequestModel.find({ _id: { $in: ids } })
            .populate(POPULATE_FIELDS)
            .sort({ createdAt: 1 });
        return populated.length > 0 ? populated : inserted;
    }
    async findById(requestId) {
        if (!Types.ObjectId.isValid(requestId))
            return null;
        return await TestRequestModel.findOne({
            _id: new Types.ObjectId(requestId),
            deletedAt: null,
        }).populate(POPULATE_FIELDS);
    }
    async findByIdempotencyKey(doctorId, patientId, idempotencyKey) {
        if (!Types.ObjectId.isValid(doctorId) || !Types.ObjectId.isValid(patientId)) {
            return [];
        }
        return await TestRequestModel.find({
            doctorId: new Types.ObjectId(doctorId),
            patientId: new Types.ObjectId(patientId),
            idempotencyKey,
            deletedAt: null,
        })
            .populate(POPULATE_FIELDS)
            .sort({ createdAt: 1 });
    }
    async findActiveDuplicate(patientId, normalizedTestName, requestedDate) {
        if (!Types.ObjectId.isValid(patientId))
            return null;
        return await TestRequestModel.findOne({
            patientId: new Types.ObjectId(patientId),
            normalizedTestName,
            requestedDate,
            status: "REQUESTED",
            deletedAt: null,
        });
    }
    async findPaginated(filter) {
        const scopeQuery = { deletedAt: null };
        if (filter.patientId) {
            scopeQuery.patientId = new Types.ObjectId(filter.patientId);
        }
        if (filter.doctorId) {
            scopeQuery.doctorId = new Types.ObjectId(filter.doctorId);
        }
        const listQuery = { ...scopeQuery };
        if (filter.category)
            listQuery.category = filter.category;
        if (filter.priority)
            listQuery.priority = filter.priority;
        if (filter.status)
            listQuery.status = filter.status;
        const sortDir = filter.sort === "oldest" ? 1 : -1;
        const skip = (filter.page - 1) * filter.limit;
        const [items, total, summaryAgg] = await Promise.all([
            TestRequestModel.find(listQuery)
                .populate(POPULATE_FIELDS)
                .sort({ requestedDate: sortDir, createdAt: sortDir })
                .skip(skip)
                .limit(filter.limit),
            TestRequestModel.countDocuments(listQuery),
            TestRequestModel.aggregate([
                { $match: scopeQuery },
                {
                    $group: {
                        _id: null,
                        total: { $sum: 1 },
                        requested: {
                            $sum: {
                                $cond: [
                                    { $in: ["$status", ["REQUESTED", "AWAITING_REPORT"]] },
                                    1,
                                    0,
                                ],
                            },
                        },
                        reportSubmitted: {
                            $sum: { $cond: [{ $eq: ["$status", "REPORT_SUBMITTED"] }, 1, 0] },
                        },
                        additionalInfoRequired: {
                            $sum: {
                                $cond: [{ $eq: ["$status", "ADDITIONAL_INFO_REQUIRED"] }, 1, 0],
                            },
                        },
                        reviewed: {
                            $sum: { $cond: [{ $eq: ["$status", "REVIEWED"] }, 1, 0] },
                        },
                        urgent: {
                            $sum: {
                                $cond: [
                                    {
                                        $and: [
                                            { $in: ["$status", ["REQUESTED", "AWAITING_REPORT"]] },
                                            { $eq: ["$priority", "urgent"] },
                                        ],
                                    },
                                    1,
                                    0,
                                ],
                            },
                        },
                        cancelled: {
                            $sum: { $cond: [{ $eq: ["$status", "CANCELLED"] }, 1, 0] },
                        },
                    },
                },
            ]),
        ]);
        const rawSummary = summaryAgg[0] ?? {
            total: 0,
            requested: 0,
            reportSubmitted: 0,
            additionalInfoRequired: 0,
            reviewed: 0,
            urgent: 0,
            cancelled: 0,
        };
        return {
            items,
            total,
            summary: {
                total: rawSummary.total,
                requested: rawSummary.requested,
                reportSubmitted: rawSummary.reportSubmitted,
                additionalInfoRequired: rawSummary.additionalInfoRequired,
                reviewed: rawSummary.reviewed,
                urgent: rawSummary.urgent,
                cancelled: rawSummary.cancelled,
            },
        };
    }
    async cancelRequest(requestId, cancelledBy, cancelReason) {
        if (!Types.ObjectId.isValid(requestId))
            return null;
        return await TestRequestModel.findOneAndUpdate({
            _id: new Types.ObjectId(requestId),
            deletedAt: null,
            status: { $in: ["REQUESTED", "AWAITING_REPORT"] },
        }, {
            $set: {
                status: "CANCELLED",
                cancelledAt: new Date(),
                cancelledBy: new Types.ObjectId(cancelledBy),
                cancelReason: cancelReason?.trim() || undefined,
            },
        }, { new: true }).populate(POPULATE_FIELDS);
    }
    async markReportSubmitted(requestId, patientId, data) {
        if (!Types.ObjectId.isValid(requestId) || !Types.ObjectId.isValid(patientId)) {
            return null;
        }
        const newObjectIds = data.medicalRecordIds.map((id) => new Types.ObjectId(id));
        if (data.appendToExisting) {
            return await TestRequestModel.findOneAndUpdate({
                _id: new Types.ObjectId(requestId),
                patientId: new Types.ObjectId(patientId),
                deletedAt: null,
                status: "ADDITIONAL_INFO_REQUIRED",
            }, {
                $set: {
                    status: "REPORT_SUBMITTED",
                    medicalRecordId: new Types.ObjectId(data.medicalRecordId),
                    submittedReport: data.submittedReport,
                },
                $push: {
                    medicalRecordIds: { $each: newObjectIds },
                    submittedReports: { $each: data.submittedReports },
                },
            }, { new: true }).populate(POPULATE_FIELDS);
        }
        return await TestRequestModel.findOneAndUpdate({
            _id: new Types.ObjectId(requestId),
            patientId: new Types.ObjectId(patientId),
            deletedAt: null,
            status: { $in: ["REQUESTED", "AWAITING_REPORT"] },
        }, {
            $set: {
                status: "REPORT_SUBMITTED",
                medicalRecordId: new Types.ObjectId(data.medicalRecordId),
                medicalRecordIds: newObjectIds,
                submittedReport: data.submittedReport,
                submittedReports: data.submittedReports,
            },
        }, { new: true }).populate(POPULATE_FIELDS);
    }
    async reviewReport(requestId, doctorId, data) {
        if (!Types.ObjectId.isValid(requestId) || !Types.ObjectId.isValid(doctorId)) {
            return null;
        }
        return await TestRequestModel.findOneAndUpdate({
            _id: new Types.ObjectId(requestId),
            doctorId: new Types.ObjectId(doctorId),
            deletedAt: null,
            status: {
                $in: ["REPORT_SUBMITTED", "ADDITIONAL_INFO_REQUIRED", "REVIEWED"],
            },
        }, {
            $set: {
                status: data.status,
                review: data.review,
            },
            $push: {
                reviewHistory: data.historyEntry,
            },
        }, { new: true }).populate(POPULATE_FIELDS);
    }
};
TestRequestRepository = __decorate([
    injectable()
], TestRequestRepository);
export { TestRequestRepository };
//# sourceMappingURL=testRequest.repository.js.map