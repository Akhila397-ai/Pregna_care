import { injectable } from "inversify";
import { Types } from "mongoose";

import TestRequestModel, {
  ITestRequestDocument,
} from "../../../models/testRequest.model.js";
import { TestRequestSummaryCountsDTO } from "../../../dtos/testRequest.dto.js";
import {
  AdminTestRequestPaginatedFilter,
  CreateTestRequestRepoData,
  ITestRequestRepository,
  MarkReportSubmittedRepoData,
  ReviewTestRequestRepoData,
  TestRequestPaginatedFilter,
} from "../interface/ITestRequest.repository.js";

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const POPULATE_FIELDS = [
  { path: "patientId", select: "name fullName email" },
  { path: "doctorId", select: "name fullName" },
];

@injectable()
export class TestRequestRepository implements ITestRequestRepository {
  async createMany(
    data: CreateTestRequestRepoData[]
  ): Promise<ITestRequestDocument[]> {
    const docs = data.map((item) => ({
      patientId: new Types.ObjectId(item.patientId),
      doctorId: new Types.ObjectId(item.doctorId),
      primaryDoctorRelationshipId: new Types.ObjectId(
        item.primaryDoctorRelationshipId
      ),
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

  async findById(requestId: string): Promise<ITestRequestDocument | null> {
    if (!Types.ObjectId.isValid(requestId)) return null;

    return await TestRequestModel.findOne({
      _id: new Types.ObjectId(requestId),
      deletedAt: null,
    }).populate(POPULATE_FIELDS);
  }

  async findByIdempotencyKey(
    doctorId: string,
    patientId: string,
    idempotencyKey: string
  ): Promise<ITestRequestDocument[]> {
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

  async findActiveDuplicate(
    patientId: string,
    normalizedTestName: string,
    requestedDate: Date
  ): Promise<ITestRequestDocument | null> {
    if (!Types.ObjectId.isValid(patientId)) return null;

    return await TestRequestModel.findOne({
      patientId: new Types.ObjectId(patientId),
      normalizedTestName,
      requestedDate,
      status: "REQUESTED",
      deletedAt: null,
    });
  }

  async findPaginated(filter: TestRequestPaginatedFilter): Promise<{
    items: ITestRequestDocument[];
    total: number;
    summary: TestRequestSummaryCountsDTO;
  }> {
    const scopeQuery: Record<string, unknown> = { deletedAt: null };
    if (filter.patientId) {
      scopeQuery.patientId = new Types.ObjectId(filter.patientId);
    }
    if (filter.doctorId) {
      scopeQuery.doctorId = new Types.ObjectId(filter.doctorId);
    }

    const listQuery: Record<string, unknown> = { ...scopeQuery };
    if (filter.category) listQuery.category = filter.category;
    if (filter.priority) listQuery.priority = filter.priority;
    if (filter.status) listQuery.status = filter.status;

    const sortDir = filter.sort === "oldest" ? 1 : -1;
    const skip = (filter.page - 1) * filter.limit;

    const [items, total, summaryAgg] = await Promise.all([
      TestRequestModel.find(listQuery)
        .populate(POPULATE_FIELDS)
        .sort({ requestedDate: sortDir, createdAt: sortDir })
        .skip(skip)
        .limit(filter.limit),
      TestRequestModel.countDocuments(listQuery),
      TestRequestModel.aggregate<{
        total: number;
        requested: number;
        reportSubmitted: number;
        additionalInfoRequired: number;
        reviewed: number;
        urgent: number;
        cancelled: number;
      }>([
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

  async findPaginatedForAdmin(filter: AdminTestRequestPaginatedFilter): Promise<{
    items: ITestRequestDocument[];
    total: number;
    summary: TestRequestSummaryCountsDTO;
  }> {
    const baseMatch: Record<string, unknown> = { deletedAt: null };
    if (filter.status) {
      baseMatch.status = filter.status;
    }

    const hasUploadedReportExpr = {
      $or: [
        { $gt: [{ $size: { $ifNull: ["$submittedReports", []] } }, 0] },
        { $ne: [{ $ifNull: ["$submittedReport", null] }, null] },
        { $gt: [{ $size: { $ifNull: ["$medicalRecordIds", []] } }, 0] },
        { $ne: [{ $ifNull: ["$medicalRecordId", null] }, null] },
      ],
    };

    if (filter.reportStatus === "uploaded") {
      baseMatch.$expr = hasUploadedReportExpr;
    } else if (filter.reportStatus === "not_uploaded") {
      baseMatch.$expr = { $not: hasUploadedReportExpr };
    } else if (filter.reportStatus === "awaiting_review") {
      baseMatch.status = "REPORT_SUBMITTED";
      baseMatch.$expr = hasUploadedReportExpr;
    } else if (filter.reportStatus === "reviewed") {
      baseMatch["review.reviewStatus"] = "reviewed";
    } else if (filter.reportStatus === "additional_info_required") {
      baseMatch["review.reviewStatus"] = "additional_info_required";
    }

    const sortDir = filter.sort === "oldest" ? 1 : -1;
    const skip = (filter.page - 1) * filter.limit;
    const trimmedSearch = filter.search?.trim();

    const pipeline: Record<string, unknown>[] = [
      { $match: baseMatch },
      {
        $lookup: {
          from: "users",
          localField: "patientId",
          foreignField: "_id",
          pipeline: [{ $project: { _id: 1, name: 1, fullName: 1, email: 1 } }],
          as: "patientDoc",
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "doctorId",
          foreignField: "_id",
          pipeline: [{ $project: { _id: 1, name: 1, fullName: 1 } }],
          as: "doctorDoc",
        },
      },
      {
        $addFields: {
          patientInfo: { $arrayElemAt: ["$patientDoc", 0] },
          doctorInfo: { $arrayElemAt: ["$doctorDoc", 0] },
        },
      },
    ];

    if (trimmedSearch) {
      const regex = new RegExp(escapeRegex(trimmedSearch), "i");
      pipeline.push({
        $match: {
          $or: [
            { testName: regex },
            { "patientInfo.fullName": regex },
            { "patientInfo.name": regex },
            { "doctorInfo.fullName": regex },
            { "doctorInfo.name": regex },
          ],
        },
      });
    }

    pipeline.push(
      {
        $addFields: {
          patientId: { $ifNull: ["$patientInfo", "$patientId"] },
          doctorId: { $ifNull: ["$doctorInfo", "$doctorId"] },
        },
      },
      { $project: { patientDoc: 0, doctorDoc: 0, patientInfo: 0, doctorInfo: 0 } },
      {
        $facet: {
          items: [
            { $sort: { requestedDate: sortDir, createdAt: sortDir } },
            { $skip: skip },
            { $limit: filter.limit },
          ],
          totalCount: [{ $count: "total" }],
        },
      }
    );

    const [facetResult, summaryAgg] = await Promise.all([
      TestRequestModel.aggregate<{
        items: ITestRequestDocument[];
        totalCount: Array<{ total: number }>;
      }>(pipeline as unknown as Parameters<typeof TestRequestModel.aggregate>[0]),
      TestRequestModel.aggregate<{
        total: number;
        requested: number;
        reportSubmitted: number;
        additionalInfoRequired: number;
        reviewed: number;
        urgent: number;
        cancelled: number;
        scanRequests: number;
      }>([
        { $match: { deletedAt: null } },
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
            scanRequests: {
              $sum: {
                $cond: [{ $eq: ["$category", "ultrasound_scan"] }, 1, 0],
              },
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
      requested: 0,
      reportSubmitted: 0,
      additionalInfoRequired: 0,
      reviewed: 0,
      urgent: 0,
      cancelled: 0,
      scanRequests: 0,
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
        scanRequests: rawSummary.scanRequests,
      },
    };
  }

  async cancelRequest(
    requestId: string,
    cancelledBy: string,
    cancelReason?: string
  ): Promise<ITestRequestDocument | null> {
    if (!Types.ObjectId.isValid(requestId)) return null;

    return await TestRequestModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(requestId),
        deletedAt: null,
        status: { $in: ["REQUESTED", "AWAITING_REPORT"] },
      },
      {
        $set: {
          status: "CANCELLED",
          cancelledAt: new Date(),
          cancelledBy: new Types.ObjectId(cancelledBy),
          cancelReason: cancelReason?.trim() || undefined,
        },
      },
      { new: true }
    ).populate(POPULATE_FIELDS);
  }

  async markReportSubmitted(
    requestId: string,
    patientId: string,
    data: MarkReportSubmittedRepoData
  ): Promise<ITestRequestDocument | null> {
    if (!Types.ObjectId.isValid(requestId) || !Types.ObjectId.isValid(patientId)) {
      return null;
    }

    const newObjectIds = data.medicalRecordIds.map((id) => new Types.ObjectId(id));

    if (data.appendToExisting) {
      return await TestRequestModel.findOneAndUpdate(
        {
          _id: new Types.ObjectId(requestId),
          patientId: new Types.ObjectId(patientId),
          deletedAt: null,
          status: "ADDITIONAL_INFO_REQUIRED",
        },
        {
          $set: {
            status: "REPORT_SUBMITTED",
            medicalRecordId: new Types.ObjectId(data.medicalRecordId),
            submittedReport: data.submittedReport,
          },
          $push: {
            medicalRecordIds: { $each: newObjectIds },
            submittedReports: { $each: data.submittedReports },
          },
        },
        { new: true }
      ).populate(POPULATE_FIELDS);
    }

    return await TestRequestModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(requestId),
        patientId: new Types.ObjectId(patientId),
        deletedAt: null,
        status: { $in: ["REQUESTED", "AWAITING_REPORT"] },
      },
      {
        $set: {
          status: "REPORT_SUBMITTED",
          medicalRecordId: new Types.ObjectId(data.medicalRecordId),
          medicalRecordIds: newObjectIds,
          submittedReport: data.submittedReport,
          submittedReports: data.submittedReports,
        },
      },
      { new: true }
    ).populate(POPULATE_FIELDS);
  }

  async reviewReport(
    requestId: string,
    doctorId: string,
    data: ReviewTestRequestRepoData
  ): Promise<ITestRequestDocument | null> {
    if (!Types.ObjectId.isValid(requestId) || !Types.ObjectId.isValid(doctorId)) {
      return null;
    }

    return await TestRequestModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(requestId),
        doctorId: new Types.ObjectId(doctorId),
        deletedAt: null,
        status: {
          $in: ["REPORT_SUBMITTED", "ADDITIONAL_INFO_REQUIRED", "REVIEWED"],
        },
      },
      {
        $set: {
          status: data.status,
          review: data.review,
        },
        $push: {
          reviewHistory: data.historyEntry,
        },
      },
      { new: true }
    ).populate(POPULATE_FIELDS);
  }
}
