import { injectable } from "inversify";
import { Types } from "mongoose";

import MedicalRecordModel, {
  IMedicalRecordDocument,
  MedicalRecordReviewStatus,
} from "../../../models/medicalRecord.model.js";
import { MedicalRecordSummaryDTO } from "../../../dtos/medicalRecord.dto.js";
import {
  CreateMedicalRecordRepoData,
  IMedicalRecordRepository,
  MedicalRecordPaginatedFilter,
} from "../interface/IMedicalRecord.repository.js";

const validIds = (...ids: string[]): boolean =>
  ids.every((id) => Types.ObjectId.isValid(id));

const escapeRegex = (input: string): string =>
  input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

@injectable()
export class MedicalRecordRepository implements IMedicalRecordRepository {
  async createRecord(
    data: CreateMedicalRecordRepoData
  ): Promise<IMedicalRecordDocument> {
    return await MedicalRecordModel.create({
      patientId: new Types.ObjectId(data.patientId),
      doctorId: data.doctorId ? new Types.ObjectId(data.doctorId) : null,
      testRequestId: data.testRequestId
        ? new Types.ObjectId(data.testRequestId)
        : null,
      reviewStatus: data.reviewStatus ?? null,
      title: data.title,
      category: data.category,
      description: data.description,
      documentDate: data.documentDate,
      fileName: data.fileName,
      originalFileName: data.originalFileName,
      mimeType: data.mimeType,
      fileSize: data.fileSize,
      storageKey: data.storageKey,
      storageProvider: data.storageProvider,
    });
  }

  async findById(recordId: string): Promise<IMedicalRecordDocument | null> {
    if (!validIds(recordId)) return null;
    return await MedicalRecordModel.findById(new Types.ObjectId(recordId));
  }

  async findByIdForPatient(
    recordId: string,
    patientId: string
  ): Promise<IMedicalRecordDocument | null> {
    if (!validIds(recordId, patientId)) return null;
    return await MedicalRecordModel.findOne({
      _id: new Types.ObjectId(recordId),
      patientId: new Types.ObjectId(patientId),
    });
  }

  async findPaginatedByPatient(
    patientId: string,
    filter: MedicalRecordPaginatedFilter
  ): Promise<{
    items: IMedicalRecordDocument[];
    total: number;
    summary: MedicalRecordSummaryDTO;
  }> {
    if (!validIds(patientId)) {
      return {
        items: [],
        total: 0,
        summary: {
          totalDocuments: 0,
          ultrasoundCount: 0,
          bloodTestCount: 0,
          recentUploadsCount: 0,
        },
      };
    }

    const patientObjectId = new Types.ObjectId(patientId);
    const mongoFilter: Record<string, unknown> = {
      patientId: patientObjectId,
    };

    if (filter.category) {
      mongoFilter.category = filter.category;
    }

    if (filter.startDate || filter.endDate) {
      const dateQuery: Record<string, Date> = {};
      if (filter.startDate) dateQuery.$gte = filter.startDate;
      if (filter.endDate) dateQuery.$lte = filter.endDate;
      mongoFilter.documentDate = dateQuery;
    }

    if (filter.search) {
      mongoFilter.title = {
        $regex: escapeRegex(filter.search),
        $options: "i",
      };
    }

    const sortSpec: Record<string, 1 | -1> =
      filter.sort === "oldest"
        ? { documentDate: 1, createdAt: 1 }
        : filter.sort === "upload_newest"
          ? { createdAt: -1 }
          : filter.sort === "upload_oldest"
            ? { createdAt: 1 }
            : { documentDate: -1, createdAt: -1 };

    const skip = (filter.page - 1) * filter.limit;
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [items, total, totalDocuments, ultrasoundCount, bloodTestCount, recentUploadsCount] =
      await Promise.all([
        MedicalRecordModel.find(mongoFilter)
          .sort(sortSpec)
          .skip(skip)
          .limit(filter.limit),
        MedicalRecordModel.countDocuments(mongoFilter),
        MedicalRecordModel.countDocuments({ patientId: patientObjectId }),
        MedicalRecordModel.countDocuments({
          patientId: patientObjectId,
          category: "ultrasound",
        }),
        MedicalRecordModel.countDocuments({
          patientId: patientObjectId,
          category: "blood_test",
        }),
        MedicalRecordModel.countDocuments({
          patientId: patientObjectId,
          createdAt: { $gte: sevenDaysAgo },
        }),
      ]);

    return {
      items,
      total,
      summary: {
        totalDocuments,
        ultrasoundCount,
        bloodTestCount,
        recentUploadsCount,
      },
    };
  }

  async deleteByIdForPatient(
    recordId: string,
    patientId: string
  ): Promise<IMedicalRecordDocument | null> {
    if (!validIds(recordId, patientId)) return null;

    return await MedicalRecordModel.findOneAndDelete({
      _id: new Types.ObjectId(recordId),
      patientId: new Types.ObjectId(patientId),
    });
  }

  async updateReviewStatusByTestRequest(
    testRequestId: string,
    reviewStatus: MedicalRecordReviewStatus
  ): Promise<void> {
    if (!Types.ObjectId.isValid(testRequestId)) return;

    await MedicalRecordModel.updateMany(
      { testRequestId: new Types.ObjectId(testRequestId) },
      { $set: { reviewStatus } }
    );
  }
}
