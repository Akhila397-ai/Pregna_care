var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import "reflect-metadata";
import { injectable, inject } from "inversify";
import { TYPES } from "../../../container/types.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { NotFoundError, ValidationError } from "../../../shared/errors/AppError.js";
import { SEVERITY_SCORE_MAP, SYMPTOM_CATEGORIES, SYMPTOM_SEVERITIES, } from "../../../models/symptom.model.js";
import { formatDateOnlyUTC, toSymptomDTO } from "../../../mapper/symptom.mapper.js";
const parseDateOnlyUTC = (dateStr) => new Date(`${dateStr}T00:00:00.000Z`);
const parseEndOfDateUTC = (dateStr) => new Date(`${dateStr}T23:59:59.999Z`);
const getIstDateKey = (now) => new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
}).format(now);
const shiftDateKeyUTC = (dateKey, days) => {
    const d = parseDateOnlyUTC(dateKey);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
};
const scoreToSeverityLabel = (score) => {
    if (score < 1.5)
        return "mild";
    if (score < 2.5)
        return "moderate";
    if (score < 3.5)
        return "severe";
    return "very_severe";
};
let SymptomService = class SymptomService {
    symptomRepository;
    constructor(symptomRepository) {
        this.symptomRepository = symptomRepository;
    }
    async createSymptom(patientId, dto) {
        const trimmedNotes = dto.notes?.trim();
        const created = await this.symptomRepository.createSymptom({
            patientId,
            symptomName: dto.symptomName.trim(),
            category: dto.category,
            severity: dto.severity,
            date: parseDateOnlyUTC(dto.date),
            time: dto.time,
            notes: trimmedNotes || undefined,
        });
        return toSymptomDTO(created);
    }
    async getSymptoms(patientId, query) {
        if (query.startDate && query.endDate && query.startDate > query.endDate) {
            throw new ValidationError("Start date cannot be after end date.");
        }
        const { items, total } = await this.symptomRepository.findPaginatedByPatient(patientId, {
            page: query.page,
            limit: query.limit,
            startDate: query.startDate ? parseDateOnlyUTC(query.startDate) : undefined,
            endDate: query.endDate ? parseEndOfDateUTC(query.endDate) : undefined,
            category: query.category,
            severity: query.severity,
            sort: query.sort,
        });
        const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);
        return {
            items: items.map(toSymptomDTO),
            pagination: {
                total,
                page: query.page,
                limit: query.limit,
                totalPages,
                hasNextPage: query.page < totalPages,
                hasPrevPage: query.page > 1,
            },
        };
    }
    async getSymptomById(patientId, symptomId) {
        const symptom = await this.symptomRepository.findByIdForPatient(symptomId, patientId);
        if (!symptom) {
            throw new NotFoundError(HttpResponse.SYMPTOM_NOT_FOUND);
        }
        return toSymptomDTO(symptom);
    }
    async updateSymptom(patientId, symptomId, dto) {
        const existing = await this.symptomRepository.findByIdForPatient(symptomId, patientId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.SYMPTOM_NOT_FOUND);
        }
        let normalizedNotes;
        if (dto.notes === null) {
            normalizedNotes = null;
        }
        else if (dto.notes !== undefined) {
            const trimmed = dto.notes.trim();
            normalizedNotes = trimmed === "" ? null : trimmed;
        }
        const updated = await this.symptomRepository.updateForPatient(symptomId, patientId, {
            symptomName: dto.symptomName?.trim(),
            category: dto.category,
            severity: dto.severity,
            date: dto.date ? parseDateOnlyUTC(dto.date) : undefined,
            time: dto.time,
            notes: normalizedNotes,
        });
        if (!updated) {
            throw new NotFoundError(HttpResponse.SYMPTOM_NOT_FOUND);
        }
        return toSymptomDTO(updated);
    }
    async deleteSymptom(patientId, symptomId) {
        const deleted = await this.symptomRepository.deleteForPatient(symptomId, patientId);
        if (!deleted) {
            throw new NotFoundError(HttpResponse.SYMPTOM_NOT_FOUND);
        }
    }
    async getAnalytics(patientId, query, now = new Date()) {
        if (query?.startDate && query?.endDate && query.startDate > query.endDate) {
            throw new ValidationError("Start date cannot be after end date.");
        }
        const entries = await this.symptomRepository.findForAnalytics(patientId, query?.startDate ? parseDateOnlyUTC(query.startDate) : undefined, query?.endDate ? parseEndOfDateUTC(query.endDate) : undefined);
        const totalSymptoms = entries.length;
        const todayIst = getIstDateKey(now);
        const weekStartIst = shiftDateKeyUTC(todayIst, -6);
        let symptomsThisWeek = 0;
        let totalSeverityScore = 0;
        let highSeverityCount = 0;
        const symptomFrequency = new Map();
        const severityCounts = new Map(SYMPTOM_SEVERITIES.map((sev) => [sev, 0]));
        const categoryCounts = new Map(SYMPTOM_CATEGORIES.map((cat) => [cat, 0]));
        const dailyMap = new Map();
        for (const entry of entries) {
            const dateKey = formatDateOnlyUTC(entry.date);
            const score = SEVERITY_SCORE_MAP[entry.severity];
            if (dateKey >= weekStartIst && dateKey <= todayIst) {
                symptomsThisWeek += 1;
            }
            totalSeverityScore += score;
            if (entry.severity === "severe" || entry.severity === "very_severe") {
                highSeverityCount += 1;
            }
            const normalizedName = entry.symptomName.trim().toLowerCase();
            const prevFreq = symptomFrequency.get(normalizedName);
            if (prevFreq) {
                prevFreq.count += 1;
            }
            else {
                symptomFrequency.set(normalizedName, {
                    name: entry.symptomName.trim(),
                    count: 1,
                });
            }
            severityCounts.set(entry.severity, (severityCounts.get(entry.severity) ?? 0) + 1);
            categoryCounts.set(entry.category, (categoryCounts.get(entry.category) ?? 0) + 1);
            const dayBucket = dailyMap.get(dateKey) ?? { count: 0, totalScore: 0 };
            dayBucket.count += 1;
            dayBucket.totalScore += score;
            dailyMap.set(dateKey, dayBucket);
        }
        let mostFrequentSymptom = null;
        for (const item of symptomFrequency.values()) {
            if (!mostFrequentSymptom ||
                item.count > mostFrequentSymptom.count ||
                (item.count === mostFrequentSymptom.count &&
                    item.name.localeCompare(mostFrequentSymptom.name) < 0)) {
                mostFrequentSymptom = { name: item.name, count: item.count };
            }
        }
        const averageSeverity = totalSymptoms > 0
            ? Number((totalSeverityScore / totalSymptoms).toFixed(2))
            : 0;
        const averageSeverityLabel = totalSymptoms > 0 ? scoreToSeverityLabel(averageSeverity) : null;
        const frequencyOverTime = Array.from(dailyMap.entries())
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([date, bucket]) => ({
            date,
            count: bucket.count,
            averageSeverity: Number((bucket.totalScore / bucket.count).toFixed(2)),
        }));
        const severityDistribution = SYMPTOM_SEVERITIES.map((severity) => {
            const count = severityCounts.get(severity) ?? 0;
            const percentage = totalSymptoms > 0 ? Math.round((count / totalSymptoms) * 100) : 0;
            return { severity, count, percentage };
        });
        const categoryDistribution = SYMPTOM_CATEGORIES.map((category) => ({
            category,
            count: categoryCounts.get(category) ?? 0,
        })).sort((a, b) => b.count - a.count);
        return {
            totalSymptoms,
            symptomsThisWeek,
            mostFrequentSymptom,
            averageSeverity,
            averageSeverityLabel,
            highSeverityCount,
            frequencyOverTime,
            severityDistribution,
            categoryDistribution,
        };
    }
};
SymptomService = __decorate([
    injectable(),
    __param(0, inject(TYPES.SymptomRepository)),
    __metadata("design:paramtypes", [Object])
], SymptomService);
export { SymptomService };
//# sourceMappingURL=symptom.service.js.map