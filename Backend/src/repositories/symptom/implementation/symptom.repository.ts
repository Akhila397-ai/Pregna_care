import { injectable } from "inversify";
import { Types, UpdateQuery } from "mongoose";

import SymptomModel, { ISymptomDocument } from "../../../models/symptom.model.js";
import {
  CreateSymptomRepoData,
  ISymptomRepository,
  SymptomPaginatedFilter,
  UpdateSymptomRepoData,
} from "../interface/ISymptom.repository.js";

const validIds = (...ids: string[]): boolean =>
  ids.every((id) => Types.ObjectId.isValid(id));

const buildOwnerFilter = (symptomId: string, patientId: string) => ({
  _id: new Types.ObjectId(symptomId),
  patientId: new Types.ObjectId(patientId),
  deletedAt: null,
});

@injectable()
export class SymptomRepository implements ISymptomRepository {
  async createSymptom(data: CreateSymptomRepoData): Promise<ISymptomDocument> {
    return await SymptomModel.create({
      patientId: new Types.ObjectId(data.patientId),
      symptomName: data.symptomName,
      category: data.category,
      severity: data.severity,
      date: data.date,
      time: data.time,
      notes: data.notes,
      deletedAt: null,
    });
  }

  async findByIdForPatient(
    symptomId: string,
    patientId: string
  ): Promise<ISymptomDocument | null> {
    if (!validIds(symptomId, patientId)) return null;

    return await SymptomModel.findOne(buildOwnerFilter(symptomId, patientId));
  }

  async findPaginatedByPatient(
    patientId: string,
    filter: SymptomPaginatedFilter
  ): Promise<{ items: ISymptomDocument[]; total: number }> {
    if (!validIds(patientId)) {
      return { items: [], total: 0 };
    }

    const mongoFilter: Record<string, unknown> = {
      patientId: new Types.ObjectId(patientId),
      deletedAt: null,
    };

    if (filter.category) {
      mongoFilter.category = filter.category;
    }

    if (filter.severity) {
      mongoFilter.severity = filter.severity;
    }

    if (filter.startDate || filter.endDate) {
      const dateQuery: Record<string, Date> = {};
      if (filter.startDate) dateQuery.$gte = filter.startDate;
      if (filter.endDate) dateQuery.$lte = filter.endDate;
      mongoFilter.date = dateQuery;
    }

    const direction = filter.sort === "oldest" ? 1 : -1;
    const skip = (filter.page - 1) * filter.limit;

    const [items, total] = await Promise.all([
      SymptomModel.find(mongoFilter)
        .sort({ date: direction, time: direction, createdAt: direction })
        .skip(skip)
        .limit(filter.limit),
      SymptomModel.countDocuments(mongoFilter),
    ]);

    return { items, total };
  }

  async findForAnalytics(
    patientId: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<ISymptomDocument[]> {
    if (!validIds(patientId)) return [];

    const mongoFilter: Record<string, unknown> = {
      patientId: new Types.ObjectId(patientId),
      deletedAt: null,
    };

    if (startDate || endDate) {
      const dateQuery: Record<string, Date> = {};
      if (startDate) dateQuery.$gte = startDate;
      if (endDate) dateQuery.$lte = endDate;
      mongoFilter.date = dateQuery;
    }

    return await SymptomModel.find(mongoFilter).sort({
      date: 1,
      time: 1,
      createdAt: 1,
    });
  }

  async updateForPatient(
    symptomId: string,
    patientId: string,
    data: UpdateSymptomRepoData
  ): Promise<ISymptomDocument | null> {
    if (!validIds(symptomId, patientId)) return null;

    const $set: Record<string, unknown> = {};
    const $unset: Record<string, 1> = {};

    if (data.symptomName !== undefined) $set.symptomName = data.symptomName;
    if (data.category !== undefined) $set.category = data.category;
    if (data.severity !== undefined) $set.severity = data.severity;
    if (data.date !== undefined) $set.date = data.date;
    if (data.time !== undefined) $set.time = data.time;

    if (data.notes === null) {
      $unset.notes = 1;
    } else if (data.notes !== undefined) {
      $set.notes = data.notes;
    }

    const update: UpdateQuery<ISymptomDocument> = {};
    if (Object.keys($set).length > 0) update.$set = $set;
    if (Object.keys($unset).length > 0) update.$unset = $unset;

    if (Object.keys(update).length === 0) {
      return await SymptomModel.findOne(buildOwnerFilter(symptomId, patientId));
    }

    return await SymptomModel.findOneAndUpdate(
      buildOwnerFilter(symptomId, patientId),
      update,
      {
        new: true,
        runValidators: true,
      }
    );
  }

  async deleteForPatient(
    symptomId: string,
    patientId: string
  ): Promise<boolean> {
    if (!validIds(symptomId, patientId)) return false;

    const result = await SymptomModel.updateOne(
      buildOwnerFilter(symptomId, patientId),
      {
        $set: {
          deletedAt: new Date(),
        },
      }
    );

    return result.modifiedCount > 0;
  }
}
