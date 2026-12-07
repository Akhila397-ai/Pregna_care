var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { injectable } from "inversify";
import { Types } from "mongoose";
import SymptomModel from "../../../models/symptom.model.js";
const validIds = (...ids) => ids.every((id) => Types.ObjectId.isValid(id));
const buildOwnerFilter = (symptomId, patientId) => ({
    _id: new Types.ObjectId(symptomId),
    patientId: new Types.ObjectId(patientId),
    deletedAt: null,
});
let SymptomRepository = class SymptomRepository {
    async createSymptom(data) {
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
    async findByIdForPatient(symptomId, patientId) {
        if (!validIds(symptomId, patientId))
            return null;
        return await SymptomModel.findOne(buildOwnerFilter(symptomId, patientId));
    }
    async findPaginatedByPatient(patientId, filter) {
        if (!validIds(patientId)) {
            return { items: [], total: 0 };
        }
        const mongoFilter = {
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
            const dateQuery = {};
            if (filter.startDate)
                dateQuery.$gte = filter.startDate;
            if (filter.endDate)
                dateQuery.$lte = filter.endDate;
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
    async findForAnalytics(patientId, startDate, endDate) {
        if (!validIds(patientId))
            return [];
        const mongoFilter = {
            patientId: new Types.ObjectId(patientId),
            deletedAt: null,
        };
        if (startDate || endDate) {
            const dateQuery = {};
            if (startDate)
                dateQuery.$gte = startDate;
            if (endDate)
                dateQuery.$lte = endDate;
            mongoFilter.date = dateQuery;
        }
        return await SymptomModel.find(mongoFilter).sort({
            date: 1,
            time: 1,
            createdAt: 1,
        });
    }
    async updateForPatient(symptomId, patientId, data) {
        if (!validIds(symptomId, patientId))
            return null;
        const $set = {};
        const $unset = {};
        if (data.symptomName !== undefined)
            $set.symptomName = data.symptomName;
        if (data.category !== undefined)
            $set.category = data.category;
        if (data.severity !== undefined)
            $set.severity = data.severity;
        if (data.date !== undefined)
            $set.date = data.date;
        if (data.time !== undefined)
            $set.time = data.time;
        if (data.notes === null) {
            $unset.notes = 1;
        }
        else if (data.notes !== undefined) {
            $set.notes = data.notes;
        }
        const update = {};
        if (Object.keys($set).length > 0)
            update.$set = $set;
        if (Object.keys($unset).length > 0)
            update.$unset = $unset;
        if (Object.keys(update).length === 0) {
            return await SymptomModel.findOne(buildOwnerFilter(symptomId, patientId));
        }
        return await SymptomModel.findOneAndUpdate(buildOwnerFilter(symptomId, patientId), update, {
            new: true,
            runValidators: true,
        });
    }
    async deleteForPatient(symptomId, patientId) {
        if (!validIds(symptomId, patientId))
            return false;
        const result = await SymptomModel.updateOne(buildOwnerFilter(symptomId, patientId), {
            $set: {
                deletedAt: new Date(),
            },
        });
        return result.modifiedCount > 0;
    }
};
SymptomRepository = __decorate([
    injectable()
], SymptomRepository);
export { SymptomRepository };
//# sourceMappingURL=symptom.repository.js.map