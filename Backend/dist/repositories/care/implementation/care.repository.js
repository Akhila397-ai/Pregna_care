var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { injectable } from "inversify";
import { Types } from "mongoose";
import ConsultationNoteModel from "../../../models/consultationNote.model.js";
import PrescriptionModel from "../../../models/prescription.model.js";
import FollowUpRecommendationModel from "../../../models/followUpRecommendation.model.js";
const toObjectId = (value) => Types.ObjectId.isValid(value) ? new Types.ObjectId(value) : value;
const buildUnsetAndSet = (data) => {
    const setFields = {};
    const unsetFields = {};
    const { auditEntry, ...restData } = data;
    for (const [key, value] of Object.entries(restData)) {
        if (value === undefined)
            continue;
        if (value === null) {
            unsetFields[key] = 1;
        }
        else {
            setFields[key] = value;
        }
    }
    const update = {};
    if (Object.keys(setFields).length > 0)
        update.$set = setFields;
    if (Object.keys(unsetFields).length > 0)
        update.$unset = unsetFields;
    if (auditEntry !== undefined) {
        update.$push = { auditHistory: auditEntry };
    }
    return update;
};
const DOCTOR_APP_CARE_POPULATE = "fullName specialization qualification registrationNumber clinicName clinicAddress";
let CareRepository = class CareRepository {
    // ── Consultation Notes ──────────────────────────────────
    async createConsultationNote(data) {
        const created = await ConsultationNoteModel.create({
            patientId: toObjectId(data.patientId),
            doctorId: toObjectId(data.doctorId),
            doctorApplicationId: data.doctorApplicationId
                ? toObjectId(data.doctorApplicationId)
                : null,
            appointmentId: data.appointmentId ? toObjectId(data.appointmentId) : null,
            consultationDate: data.consultationDate,
            consultationType: data.consultationType,
            pregnancyWeek: data.pregnancyWeek,
            trimester: data.trimester,
            chiefComplaints: data.chiefComplaints,
            summary: data.summary,
            symptomsOrConcerns: data.symptomsOrConcerns,
            relevantMedicalHistory: data.relevantMedicalHistory,
            clinicalObservations: data.clinicalObservations,
            examinationFindings: data.examinationFindings,
            assessment: data.assessment,
            diagnosis: data.diagnosis,
            treatmentPlan: data.treatmentPlan,
            recommendations: data.recommendations,
            patientInstructions: data.patientInstructions,
            additionalInstructions: data.additionalInstructions,
            followUpRecommended: data.followUpRecommended,
            followUpTimeframe: data.followUpTimeframe,
            additionalTestsRequired: data.additionalTestsRequired,
            privateNotes: data.privateNotes,
            status: data.status,
            finalizedAt: data.finalizedAt ?? null,
            visibility: data.visibility,
            sharedAt: data.sharedAt ?? null,
            sharedBy: data.sharedBy ? toObjectId(data.sharedBy) : null,
            auditHistory: data.auditHistory ?? [],
        });
        const populated = await this.findConsultationById(created._id.toString());
        return populated ?? created;
    }
    async findConsultationById(consultationId, options) {
        if (!Types.ObjectId.isValid(consultationId))
            return null;
        const query = {
            _id: new Types.ObjectId(consultationId),
            deletedAt: null,
        };
        if (options?.patientId) {
            query.patientId = toObjectId(options.patientId);
        }
        if (options?.sharedOnly) {
            query.visibility = "shared_with_patient";
        }
        const q = ConsultationNoteModel.findOne(query)
            .populate("patientId", "name fullName email")
            .populate("doctorId", "name fullName email")
            .populate("doctorApplicationId", DOCTOR_APP_CARE_POPULATE);
        if (options?.sharedOnly) {
            q.select("-privateNotes -auditHistory");
        }
        return await q;
    }
    async findConsultationsForPatientShared(patientId) {
        return await ConsultationNoteModel.find({
            patientId: toObjectId(patientId),
            visibility: "shared_with_patient",
            deletedAt: null,
        })
            .select("-privateNotes -auditHistory")
            .populate("doctorId", "name fullName")
            .populate("doctorApplicationId", DOCTOR_APP_CARE_POPULATE)
            .sort({ consultationDate: -1, createdAt: -1 });
    }
    async findConsultationsForDoctor(doctorId, filters) {
        const query = {
            doctorId: toObjectId(doctorId),
            deletedAt: null,
        };
        if (filters?.patientId) {
            query.patientId = toObjectId(filters.patientId);
        }
        if (filters?.visibility) {
            query.visibility = filters.visibility;
        }
        return await ConsultationNoteModel.find(query)
            .populate("patientId", "name fullName email")
            .populate("doctorId", "name fullName")
            .populate("doctorApplicationId", DOCTOR_APP_CARE_POPULATE)
            .sort({ consultationDate: -1, createdAt: -1 });
    }
    async updateConsultationById(consultationId, data) {
        if (!Types.ObjectId.isValid(consultationId))
            return null;
        const converted = { ...data };
        if (typeof data.appointmentId === "string") {
            converted.appointmentId = toObjectId(data.appointmentId);
        }
        if (typeof data.sharedBy === "string") {
            converted.sharedBy = toObjectId(data.sharedBy);
        }
        const update = buildUnsetAndSet(converted);
        return await ConsultationNoteModel.findOneAndUpdate({ _id: new Types.ObjectId(consultationId), deletedAt: null }, update, { new: true, runValidators: true })
            .populate("patientId", "name fullName email")
            .populate("doctorId", "name fullName")
            .populate("doctorApplicationId", DOCTOR_APP_CARE_POPULATE);
    }
    async softDeleteConsultationById(consultationId) {
        if (!Types.ObjectId.isValid(consultationId))
            return false;
        const res = await ConsultationNoteModel.updateOne({ _id: new Types.ObjectId(consultationId), deletedAt: null }, { $set: { deletedAt: new Date() } });
        return res.modifiedCount > 0;
    }
    // ── Prescriptions ──────────────────────────────────────
    async createPrescription(data) {
        const created = await PrescriptionModel.create({
            patientId: toObjectId(data.patientId),
            doctorId: toObjectId(data.doctorId),
            doctorApplicationId: data.doctorApplicationId
                ? toObjectId(data.doctorApplicationId)
                : null,
            appointmentId: data.appointmentId ? toObjectId(data.appointmentId) : null,
            consultationNoteId: data.consultationNoteId
                ? toObjectId(data.consultationNoteId)
                : null,
            prescriptionDate: data.prescriptionDate,
            medications: data.medications,
            generalInstructions: data.generalInstructions,
            status: data.status,
            doctorVerified: data.doctorVerified,
            verifiedAt: data.verifiedAt ?? null,
            visibility: data.visibility,
            sharedAt: data.sharedAt ?? null,
            sharedBy: data.sharedBy ? toObjectId(data.sharedBy) : null,
            auditHistory: data.auditHistory ?? [],
        });
        const populated = await this.findPrescriptionById(created._id.toString());
        return populated ?? created;
    }
    async findPrescriptionById(prescriptionId, options) {
        if (!Types.ObjectId.isValid(prescriptionId))
            return null;
        const query = {
            _id: new Types.ObjectId(prescriptionId),
            deletedAt: null,
        };
        if (options?.patientId) {
            query.patientId = toObjectId(options.patientId);
        }
        if (options?.sharedPublishedOnly) {
            query.visibility = "shared_with_patient";
            query.status = { $in: ["active", "completed", "cancelled"] };
        }
        const q = PrescriptionModel.findOne(query)
            .populate("patientId", "name fullName email")
            .populate("doctorId", "name fullName")
            .populate("doctorApplicationId", DOCTOR_APP_CARE_POPULATE);
        if (options?.sharedPublishedOnly) {
            q.select("-auditHistory");
        }
        return await q;
    }
    async findPrescriptionsForPatientShared(patientId) {
        return await PrescriptionModel.find({
            patientId: toObjectId(patientId),
            visibility: "shared_with_patient",
            status: { $in: ["active", "completed", "cancelled"] },
            deletedAt: null,
        })
            .select("-auditHistory")
            .populate("patientId", "name fullName")
            .populate("doctorId", "name fullName")
            .populate("doctorApplicationId", DOCTOR_APP_CARE_POPULATE)
            .sort({ prescriptionDate: -1, createdAt: -1 });
    }
    async findPrescriptionsForDoctor(doctorId, filters) {
        const query = {
            doctorId: toObjectId(doctorId),
            deletedAt: null,
        };
        if (filters?.patientId) {
            query.patientId = toObjectId(filters.patientId);
        }
        if (filters?.status) {
            query.status = filters.status;
        }
        if (filters?.visibility) {
            query.visibility = filters.visibility;
        }
        return await PrescriptionModel.find(query)
            .populate("patientId", "name fullName email")
            .populate("doctorId", "name fullName")
            .populate("doctorApplicationId", DOCTOR_APP_CARE_POPULATE)
            .sort({ prescriptionDate: -1, createdAt: -1 });
    }
    async updatePrescriptionById(prescriptionId, data) {
        if (!Types.ObjectId.isValid(prescriptionId))
            return null;
        const converted = { ...data };
        if (typeof data.appointmentId === "string") {
            converted.appointmentId = toObjectId(data.appointmentId);
        }
        if (typeof data.consultationNoteId === "string") {
            converted.consultationNoteId = toObjectId(data.consultationNoteId);
        }
        if (typeof data.sharedBy === "string") {
            converted.sharedBy = toObjectId(data.sharedBy);
        }
        const update = buildUnsetAndSet(converted);
        return await PrescriptionModel.findOneAndUpdate({ _id: new Types.ObjectId(prescriptionId), deletedAt: null }, update, { new: true, runValidators: true })
            .populate("patientId", "name fullName email")
            .populate("doctorId", "name fullName")
            .populate("doctorApplicationId", DOCTOR_APP_CARE_POPULATE);
    }
    async setPrescriptionDocument(prescriptionId, file) {
        if (!Types.ObjectId.isValid(prescriptionId))
            return null;
        return await PrescriptionModel.findOneAndUpdate({ _id: new Types.ObjectId(prescriptionId), deletedAt: null }, { $set: { document: file } }, { new: true, runValidators: true })
            .populate("patientId", "name fullName email")
            .populate("doctorId", "name fullName")
            .populate("doctorApplicationId", DOCTOR_APP_CARE_POPULATE);
    }
    async softDeletePrescriptionById(prescriptionId) {
        if (!Types.ObjectId.isValid(prescriptionId))
            return false;
        const res = await PrescriptionModel.updateOne({ _id: new Types.ObjectId(prescriptionId), deletedAt: null }, { $set: { deletedAt: new Date() } });
        return res.modifiedCount > 0;
    }
    // ── Follow-Up Recommendations ───────────────────────────
    async createFollowUp(data) {
        const created = await FollowUpRecommendationModel.create({
            patientId: toObjectId(data.patientId),
            doctorId: toObjectId(data.doctorId),
            doctorApplicationId: data.doctorApplicationId
                ? toObjectId(data.doctorApplicationId)
                : null,
            appointmentId: data.appointmentId ? toObjectId(data.appointmentId) : null,
            testRecordId: data.testRecordId ? toObjectId(data.testRecordId) : null,
            consultationNoteId: data.consultationNoteId
                ? toObjectId(data.consultationNoteId)
                : null,
            scheduleItemId: data.scheduleItemId
                ? toObjectId(data.scheduleItemId)
                : null,
            title: data.title,
            description: data.description,
            recommendedDate: data.recommendedDate ?? null,
            timeframe: data.timeframe,
            status: data.status,
            visibility: data.visibility,
            sharedAt: data.sharedAt ?? null,
            sharedBy: data.sharedBy ? toObjectId(data.sharedBy) : null,
            reminder: data.reminder,
        });
        const populated = await this.findFollowUpById(created._id.toString());
        return populated ?? created;
    }
    async findFollowUpById(followUpId, options) {
        if (!Types.ObjectId.isValid(followUpId))
            return null;
        const query = {
            _id: new Types.ObjectId(followUpId),
            deletedAt: null,
        };
        if (options?.patientId) {
            query.patientId = toObjectId(options.patientId);
        }
        if (options?.sharedOnly) {
            query.visibility = "shared_with_patient";
        }
        return await FollowUpRecommendationModel.findOne(query)
            .populate("patientId", "name fullName email")
            .populate("doctorId", "name fullName")
            .populate("doctorApplicationId", "fullName specialization clinicName")
            .populate("testRecordId", "testName");
    }
    async findFollowUpsForPatientShared(patientId) {
        return await FollowUpRecommendationModel.find({
            patientId: toObjectId(patientId),
            visibility: "shared_with_patient",
            deletedAt: null,
        })
            .populate("doctorId", "name fullName")
            .populate("doctorApplicationId", "fullName specialization clinicName")
            .populate("testRecordId", "testName")
            .sort({ recommendedDate: 1, createdAt: -1 });
    }
    async findFollowUpsForDoctor(doctorId, filters) {
        const query = {
            doctorId: toObjectId(doctorId),
            deletedAt: null,
        };
        if (filters?.patientId) {
            query.patientId = toObjectId(filters.patientId);
        }
        if (filters?.status) {
            query.status = filters.status;
        }
        if (filters?.visibility) {
            query.visibility = filters.visibility;
        }
        return await FollowUpRecommendationModel.find(query)
            .populate("patientId", "name fullName email")
            .populate("doctorId", "name fullName")
            .populate("doctorApplicationId", "fullName specialization clinicName")
            .populate("testRecordId", "testName")
            .sort({ createdAt: -1 });
    }
    async updateFollowUpById(followUpId, data) {
        if (!Types.ObjectId.isValid(followUpId))
            return null;
        const converted = { ...data };
        if (typeof data.appointmentId === "string") {
            converted.appointmentId = toObjectId(data.appointmentId);
        }
        if (typeof data.testRecordId === "string") {
            converted.testRecordId = toObjectId(data.testRecordId);
        }
        if (typeof data.consultationNoteId === "string") {
            converted.consultationNoteId = toObjectId(data.consultationNoteId);
        }
        if (typeof data.scheduleItemId === "string") {
            converted.scheduleItemId = toObjectId(data.scheduleItemId);
        }
        if (typeof data.sharedBy === "string") {
            converted.sharedBy = toObjectId(data.sharedBy);
        }
        const update = buildUnsetAndSet(converted);
        return await FollowUpRecommendationModel.findOneAndUpdate({ _id: new Types.ObjectId(followUpId), deletedAt: null }, update, { new: true, runValidators: true })
            .populate("patientId", "name fullName email")
            .populate("doctorId", "name fullName")
            .populate("doctorApplicationId", "fullName specialization clinicName")
            .populate("testRecordId", "testName");
    }
    async softDeleteFollowUpById(followUpId) {
        if (!Types.ObjectId.isValid(followUpId))
            return false;
        const res = await FollowUpRecommendationModel.updateOne({ _id: new Types.ObjectId(followUpId), deletedAt: null }, { $set: { deletedAt: new Date() } });
        return res.modifiedCount > 0;
    }
};
CareRepository = __decorate([
    injectable()
], CareRepository);
export { CareRepository };
//# sourceMappingURL=care.repository.js.map