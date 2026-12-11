import { injectable } from "inversify";
import { Types, UpdateQuery } from "mongoose";

import TestRecordModel, {
  ITestRecordDocument,
  ITestReport,
  TEST_TYPES,
  TestType,
} from "../../../models/testRecord.model.js";
import { TestSummaryCountsDTO } from "../../../dtos/testRecord.dto.js";
import {
  CreateTestRecordRepoData,
  ITestRecordRepository,
  TestPaginatedFilter,
  UpdateTestRecordRepoData,
} from "../interface/ITestRecord.repository.js";

const POPULATE_FIELDS = [
  { path: "patientId", select: "name fullName email" },
  { path: "doctorId", select: "name fullName" },
];

@injectable()
export class TestRecordRepository implements ITestRecordRepository {
  async createTest(
    data: CreateTestRecordRepoData
  ): Promise<ITestRecordDocument> {
    const created = await TestRecordModel.create({
      patientId: new Types.ObjectId(data.patientId),
      doctorId: new Types.ObjectId(data.doctorId),
      appointmentId: data.appointmentId
        ? new Types.ObjectId(data.appointmentId)
        : null,
      scheduleItemId: data.scheduleItemId
        ? new Types.ObjectId(data.scheduleItemId)
        : null,
      testName: data.testName,
      testType: data.testType,
      testDate: data.testDate,
      testTime: data.testTime,
      hospitalName: data.hospitalName,
      description: data.description,
      instructions: data.instructions,
      resultsSummary: data.resultsSummary,
      status: data.status,
      reminder: {
        enabled: data.reminder.enabled,
        reminderTime: data.reminder.reminderTime,
      },
      notes: data.notes,
      deletedAt: null,
    });

    const populated = await TestRecordModel.findById(created._id).populate(
      POPULATE_FIELDS
    );
    return populated || created;
  }

  async findById(testId: string): Promise<ITestRecordDocument | null> {
    if (!Types.ObjectId.isValid(testId)) return null;

    return await TestRecordModel.findOne({
      _id: new Types.ObjectId(testId),
      deletedAt: null,
    }).populate(POPULATE_FIELDS);
  }

  async findPaginated(filter: TestPaginatedFilter): Promise<{
    items: ITestRecordDocument[];
    total: number;
    summary: TestSummaryCountsDTO;
  }> {
    const baseScope: Record<string, unknown> = { deletedAt: null };
    if (filter.patientId) {
      if (!Types.ObjectId.isValid(filter.patientId)) {
        return {
          items: [],
          total: 0,
          summary: {
            total: 0,
            upcoming: 0,
            completed: 0,
            resultsAvailable: 0,
            cancelled: 0,
          },
        };
      }
      baseScope.patientId = new Types.ObjectId(filter.patientId);
    }

    if (filter.doctorId) {
      if (!Types.ObjectId.isValid(filter.doctorId)) {
        return {
          items: [],
          total: 0,
          summary: {
            total: 0,
            upcoming: 0,
            completed: 0,
            resultsAvailable: 0,
            cancelled: 0,
          },
        };
      }
      baseScope.doctorId = new Types.ObjectId(filter.doctorId);
    }

    const queryFilter: Record<string, unknown> = { ...baseScope };

    if (filter.testType) {
      queryFilter.testType = filter.testType;
    }

    if (filter.status) {
      queryFilter.status = filter.status;
    } else if (filter.bucket === "upcoming") {
      queryFilter.status = "scheduled";
    } else if (filter.bucket === "completed") {
      queryFilter.status = { $in: ["completed", "results_available"] };
    }

    if (filter.startDate || filter.endDate) {
      const dateQuery: Record<string, Date> = {};
      if (filter.startDate) dateQuery.$gte = filter.startDate;
      if (filter.endDate) dateQuery.$lte = filter.endDate;
      queryFilter.testDate = dateQuery;
    }

    const direction = filter.sort === "oldest" ? 1 : -1;
    const skip = (filter.page - 1) * filter.limit;

    const [
      items,
      total,
      summaryTotal,
      upcoming,
      completed,
      resultsAvailable,
      cancelled,
    ] = await Promise.all([
      TestRecordModel.find(queryFilter)
        .populate(POPULATE_FIELDS)
        .sort({ testDate: direction, createdAt: direction })
        .skip(skip)
        .limit(filter.limit),
      TestRecordModel.countDocuments(queryFilter),
      TestRecordModel.countDocuments(baseScope),
      TestRecordModel.countDocuments({ ...baseScope, status: "scheduled" }),
      TestRecordModel.countDocuments({ ...baseScope, status: "completed" }),
      TestRecordModel.countDocuments({
        ...baseScope,
        status: "results_available",
      }),
      TestRecordModel.countDocuments({ ...baseScope, status: "cancelled" }),
    ]);

    return {
      items,
      total,
      summary: {
        total: summaryTotal,
        upcoming,
        completed,
        resultsAvailable,
        cancelled,
      },
    };
  }

  async updateById(
    testId: string,
    data: UpdateTestRecordRepoData
  ): Promise<ITestRecordDocument | null> {
    if (!Types.ObjectId.isValid(testId)) return null;

    const $set: Record<string, unknown> = {};
    const $unset: Record<string, 1> = {};

    if (data.testName !== undefined) $set.testName = data.testName;
    if (data.testType !== undefined) $set.testType = data.testType;
    if (data.testDate !== undefined) $set.testDate = data.testDate;
    if (data.hospitalName !== undefined) $set.hospitalName = data.hospitalName;
    if (data.status !== undefined) $set.status = data.status;

    if (data.scheduleItemId === null) {
      $set.scheduleItemId = null;
    } else if (data.scheduleItemId !== undefined) {
      $set.scheduleItemId = new Types.ObjectId(data.scheduleItemId);
    }

    const nullableTextFields: Array<
      ["testTime" | "description" | "instructions" | "resultsSummary" | "notes", string | null | undefined]
    > = [
      ["testTime", data.testTime],
      ["description", data.description],
      ["instructions", data.instructions],
      ["resultsSummary", data.resultsSummary],
      ["notes", data.notes],
    ];

    for (const [field, value] of nullableTextFields) {
      if (value === null) {
        $unset[field] = 1;
      } else if (value !== undefined) {
        $set[field] = value;
      }
    }

    if (data.reminder !== undefined) {
      $set["reminder.enabled"] = data.reminder.enabled;
      if (data.reminder.reminderTime !== undefined) {
        $set["reminder.reminderTime"] = data.reminder.reminderTime;
      } else if (!data.reminder.enabled) {
        $unset["reminder.reminderTime"] = 1;
      }
    }

    const update: UpdateQuery<ITestRecordDocument> = {};
    if (Object.keys($set).length > 0) update.$set = $set;
    if (Object.keys($unset).length > 0) update.$unset = $unset;

    if (Object.keys(update).length === 0) {
      return await this.findById(testId);
    }

    return await TestRecordModel.findOneAndUpdate(
      { _id: new Types.ObjectId(testId), deletedAt: null },
      update,
      { new: true, runValidators: true }
    ).populate(POPULATE_FIELDS);
  }

  async setReport(
    testId: string,
    report: ITestReport
  ): Promise<ITestRecordDocument | null> {
    if (!Types.ObjectId.isValid(testId)) return null;

    return await TestRecordModel.findOneAndUpdate(
      { _id: new Types.ObjectId(testId), deletedAt: null },
      { $set: { report } },
      { new: true, runValidators: true }
    ).populate(POPULATE_FIELDS);
  }

  async softDeleteById(testId: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(testId)) return false;

    const result = await TestRecordModel.updateOne(
      { _id: new Types.ObjectId(testId), deletedAt: null },
      {
        $set: {
          deletedAt: new Date(),
          scheduleItemId: null,
          report: null,
          "reminder.enabled": false,
        },
      }
    );

    return result.modifiedCount > 0;
  }

  async getAdminOverview(limit = 15): Promise<{
    summary: TestSummaryCountsDTO;
    byType: Array<{ testType: TestType; count: number }>;
    recentRecords: ITestRecordDocument[];
  }> {
    const baseScope = { deletedAt: null };

    const [
      total,
      upcoming,
      completed,
      resultsAvailable,
      cancelled,
      typeAgg,
      recentRecords,
    ] = await Promise.all([
      TestRecordModel.countDocuments(baseScope),
      TestRecordModel.countDocuments({ ...baseScope, status: "scheduled" }),
      TestRecordModel.countDocuments({ ...baseScope, status: "completed" }),
      TestRecordModel.countDocuments({
        ...baseScope,
        status: "results_available",
      }),
      TestRecordModel.countDocuments({ ...baseScope, status: "cancelled" }),
      TestRecordModel.aggregate<{ _id: TestType; count: number }>([
        { $match: baseScope },
        { $group: { _id: "$testType", count: { $sum: 1 } } },
      ]),
      TestRecordModel.find(baseScope)
        .select("testType testDate hospitalName status report.fileKey resultsSummary createdAt")
        .sort({ createdAt: -1 })
        .limit(limit),
    ]);

    const typeCountMap = new Map<TestType, number>(
      TEST_TYPES.map((t) => [t, 0])
    );
    for (const row of typeAgg) {
      if (typeCountMap.has(row._id)) {
        typeCountMap.set(row._id, row.count);
      }
    }

    const byType = Array.from(typeCountMap.entries())
      .map(([testType, count]) => ({ testType, count }))
      .filter((entry) => entry.count > 0)
      .sort((a, b) => b.count - a.count);

    return {
      summary: {
        total,
        upcoming,
        completed,
        resultsAvailable,
        cancelled,
      },
      byType,
      recentRecords,
    };
  }
}
