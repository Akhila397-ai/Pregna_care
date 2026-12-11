import test from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";
import express from "express";
import http from "node:http";
import { Readable } from "node:stream";

import { IConsultationNoteDocument } from "../src/models/consultationNote.model.js";
import { IPrescriptionDocument } from "../src/models/prescription.model.js";
import { IFollowUpRecommendationDocument } from "../src/models/followUpRecommendation.model.js";
import { IAppointmentDocument } from "../src/models/appointment.model.js";
import { ITestRecordDocument } from "../src/models/testRecord.model.js";
import { IScheduleItemDocument } from "../src/models/scheduleItem.model.js";
import { toAppointmentDTO } from "../src/mapper/doctor.mapper.js";
import { CareService } from "../src/services/care/implementation/care.service.js";
import {
  createConsultationNoteSchema,
  createFollowUpSchema,
  createPrescriptionSchema,
} from "../src/validators/care.validator.js";
import { generateAccessToken } from "../src/utils/jwt.js";
import { errorMiddleware } from "../src/middleware/error.middleware.js";
import patientCareRoutes from "../src/routes/patientCare.routes.js";
import doctorCareRoutes from "../src/routes/doctorCare.routes.js";
import {
  ForbiddenError,
  NotFoundError,
} from "../src/shared/errors/AppError.js";
import type { ICareRepository } from "../src/repositories/care/interface/ICare.repository.js";
import type { IPrimaryDoctorRepository } from "../src/repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js";
import type { IAppointmentRepository } from "../src/repositories/appointment/interface/IAppointment.repository.js";
import type { IDoctorRepository } from "../src/repositories/doctor/interface/IDoctor.repository.js";
import type { ITestRecordRepository } from "../src/repositories/testRecord/interface/ITestRecord.repository.js";
import type { IScheduleRepository } from "../src/repositories/schedule/interface/ISchedule.repository.js";
import type { IUserRepository } from "../src/repositories/auth/interface/IUser.repository.js";
import type { IStorageService } from "../src/services/storage/interface/IStorage.service.js";

const PDF_BUFFER = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF");

const makeCareHarness = (opts?: {
  hasPrimaryDoctor?: boolean;
  doctorAuthorized?: boolean;
  appointments?: IAppointmentDocument[];
  tests?: ITestRecordDocument[];
  patientId?: Types.ObjectId;
  primaryDoctorId?: Types.ObjectId;
  primaryDoctorAppId?: Types.ObjectId;
}) => {
  const patientId = opts?.patientId ?? new Types.ObjectId();
  const otherPatientId = new Types.ObjectId();
  const primaryDoctorId = opts?.primaryDoctorId ?? new Types.ObjectId();
  const otherDoctorId = new Types.ObjectId();
  const unauthorizedDoctorId = new Types.ObjectId();
  const primaryDoctorAppId = opts?.primaryDoctorAppId ?? new Types.ObjectId();

  const consultationStore = new Map<string, IConsultationNoteDocument>();
  const prescriptionStore = new Map<string, IPrescriptionDocument>();
  const followUpStore = new Map<string, IFollowUpRecommendationDocument>();

  const scheduleCreates: Array<Record<string, unknown>> = [];
  const scheduleUpdates: Array<{ itemId: string; userId: string; data: Record<string, unknown> }> = [];
  const scheduleCompletions: Array<{ itemId: string; userId: string; isCompleted: boolean }> = [];
  const scheduleDeletes: Array<{ itemId: string; userId: string }> = [];

  const careRepository: ICareRepository = {
    async createConsultationNote(data) {
      const doc = {
        _id: new Types.ObjectId(),
        patientId: new Types.ObjectId(data.patientId),
        doctorId: { _id: new Types.ObjectId(data.doctorId), name: "Dr. Elena Carter" },
        doctorApplicationId: {
          _id: primaryDoctorAppId,
          fullName: "Dr. Elena Carter",
          specialization: "OB-GYN",
          clinicName: "Bloom Maternal Clinic",
        },
        appointmentId: data.appointmentId ? new Types.ObjectId(data.appointmentId) : null,
        consultationDate: data.consultationDate,
        summary: data.summary,
        symptomsOrConcerns: data.symptomsOrConcerns,
        diagnosis: data.diagnosis,
        treatmentPlan: data.treatmentPlan,
        recommendations: data.recommendations,
        patientInstructions: data.patientInstructions,
        privateNotes: data.privateNotes,
        visibility: data.visibility,
        sharedAt: data.sharedAt ?? null,
        sharedBy: data.sharedBy ? new Types.ObjectId(data.sharedBy) : null,
        deletedAt: null,
        createdAt: new Date("2026-12-08T05:00:00.000Z"),
        updatedAt: new Date("2026-12-08T05:00:00.000Z"),
      } as unknown as IConsultationNoteDocument;
      consultationStore.set(doc._id.toString(), doc);
      return doc;
    },
    async findConsultationById(id, options) {
      const doc = consultationStore.get(id);
      if (!doc || doc.deletedAt) return null;
      if (options?.patientId && String(doc.patientId) !== options.patientId) return null;
      if (options?.sharedOnly && doc.visibility !== "shared_with_patient") return null;
      return doc;
    },
    async findConsultationsForPatientShared(pid) {
      return Array.from(consultationStore.values()).filter(
        (d) => !d.deletedAt && String(d.patientId) === pid && d.visibility === "shared_with_patient"
      );
    },
    async findConsultationsForDoctor(did, filters) {
      return Array.from(consultationStore.values()).filter((d) => {
        if (d.deletedAt) return false;
        const docId =
          typeof d.doctorId === "object" && d.doctorId !== null && "_id" in d.doctorId
            ? String((d.doctorId as { _id: unknown })._id)
            : String(d.doctorId);
        if (docId !== did) return false;
        if (filters?.patientId && String(d.patientId) !== filters.patientId) return false;
        if (filters?.visibility && d.visibility !== filters.visibility) return false;
        return true;
      });
    },
    async updateConsultationById(id, data) {
      const doc = consultationStore.get(id);
      if (!doc || doc.deletedAt) return null;
      const mut = doc as unknown as Record<string, unknown>;
      Object.entries(data).forEach(([k, v]) => {
        if (v !== undefined) mut[k] = v === null ? undefined : v;
      });
      return doc;
    },
    async softDeleteConsultationById(id) {
      const doc = consultationStore.get(id);
      if (!doc || doc.deletedAt) return false;
      (doc as unknown as { deletedAt: Date }).deletedAt = new Date();
      return true;
    },
    async createPrescription(data) {
      const doc = {
        _id: new Types.ObjectId(),
        patientId: new Types.ObjectId(data.patientId),
        doctorId: { _id: new Types.ObjectId(data.doctorId), name: "Dr. Elena Carter" },
        doctorApplicationId: {
          _id: primaryDoctorAppId,
          fullName: "Dr. Elena Carter",
          specialization: "OB-GYN",
          clinicName: "Bloom Maternal Clinic",
        },
        appointmentId: data.appointmentId ? new Types.ObjectId(data.appointmentId) : null,
        consultationNoteId: data.consultationNoteId
          ? new Types.ObjectId(data.consultationNoteId)
          : null,
        prescriptionDate: data.prescriptionDate,
        medications: data.medications,
        generalInstructions: data.generalInstructions,
        status: data.status,
        visibility: data.visibility,
        sharedAt: data.sharedAt ?? null,
        sharedBy: data.sharedBy ? new Types.ObjectId(data.sharedBy) : null,
        document: null,
        deletedAt: null,
        createdAt: new Date("2026-12-08T05:10:00.000Z"),
        updatedAt: new Date("2026-12-08T05:10:00.000Z"),
      } as unknown as IPrescriptionDocument;
      prescriptionStore.set(doc._id.toString(), doc);
      return doc;
    },
    async findPrescriptionById(id, options) {
      const doc = prescriptionStore.get(id);
      if (!doc || doc.deletedAt) return null;
      if (options?.patientId && String(doc.patientId) !== options.patientId) return null;
      if (
        options?.sharedPublishedOnly &&
        (doc.visibility !== "shared_with_patient" || doc.status === "draft")
      ) {
        return null;
      }
      return doc;
    },
    async findPrescriptionsForPatientShared(pid) {
      return Array.from(prescriptionStore.values()).filter(
        (d) =>
          !d.deletedAt &&
          String(d.patientId) === pid &&
          d.visibility === "shared_with_patient" &&
          d.status !== "draft"
      );
    },
    async findPrescriptionsForDoctor(did, filters) {
      return Array.from(prescriptionStore.values()).filter((d) => {
        if (d.deletedAt) return false;
        const docId =
          typeof d.doctorId === "object" && d.doctorId !== null && "_id" in d.doctorId
            ? String((d.doctorId as { _id: unknown })._id)
            : String(d.doctorId);
        if (docId !== did) return false;
        if (filters?.patientId && String(d.patientId) !== filters.patientId) return false;
        if (filters?.status && d.status !== filters.status) return false;
        if (filters?.visibility && d.visibility !== filters.visibility) return false;
        return true;
      });
    },
    async updatePrescriptionById(id, data) {
      const doc = prescriptionStore.get(id);
      if (!doc || doc.deletedAt) return null;
      const mut = doc as unknown as Record<string, unknown>;
      Object.entries(data).forEach(([k, v]) => {
        if (v !== undefined) mut[k] = v === null ? undefined : v;
      });
      return doc;
    },
    async setPrescriptionDocument(id, file) {
      const doc = prescriptionStore.get(id);
      if (!doc || doc.deletedAt) return null;
      (doc as unknown as { document: typeof file }).document = file;
      return doc;
    },
    async softDeletePrescriptionById(id) {
      const doc = prescriptionStore.get(id);
      if (!doc || doc.deletedAt) return false;
      (doc as unknown as { deletedAt: Date }).deletedAt = new Date();
      return true;
    },
    async createFollowUp(data) {
      const doc = {
        _id: new Types.ObjectId(),
        patientId: new Types.ObjectId(data.patientId),
        doctorId: { _id: new Types.ObjectId(data.doctorId), name: "Dr. Elena Carter" },
        doctorApplicationId: {
          _id: primaryDoctorAppId,
          fullName: "Dr. Elena Carter",
          specialization: "OB-GYN",
          clinicName: "Bloom Maternal Clinic",
        },
        appointmentId: data.appointmentId ? new Types.ObjectId(data.appointmentId) : null,
        testRecordId: data.testRecordId ? new Types.ObjectId(data.testRecordId) : null,
        consultationNoteId: data.consultationNoteId
          ? new Types.ObjectId(data.consultationNoteId)
          : null,
        scheduleItemId: data.scheduleItemId ? new Types.ObjectId(data.scheduleItemId) : null,
        title: data.title,
        description: data.description,
        recommendedDate: data.recommendedDate ?? null,
        timeframe: data.timeframe,
        status: data.status,
        visibility: data.visibility,
        sharedAt: data.sharedAt ?? null,
        sharedBy: data.sharedBy ? new Types.ObjectId(data.sharedBy) : null,
        reminder: data.reminder,
        completedAt: null,
        cancelledAt: null,
        deletedAt: null,
        createdAt: new Date("2026-12-08T05:20:00.000Z"),
        updatedAt: new Date("2026-12-08T05:20:00.000Z"),
      } as unknown as IFollowUpRecommendationDocument;
      followUpStore.set(doc._id.toString(), doc);
      return doc;
    },
    async findFollowUpById(id, options) {
      const doc = followUpStore.get(id);
      if (!doc || doc.deletedAt) return null;
      if (options?.patientId && String(doc.patientId) !== options.patientId) return null;
      if (options?.sharedOnly && doc.visibility !== "shared_with_patient") return null;
      return doc;
    },
    async findFollowUpsForPatientShared(pid) {
      return Array.from(followUpStore.values()).filter(
        (d) => !d.deletedAt && String(d.patientId) === pid && d.visibility === "shared_with_patient"
      );
    },
    async findFollowUpsForDoctor(did, filters) {
      return Array.from(followUpStore.values()).filter((d) => {
        if (d.deletedAt) return false;
        const docId =
          typeof d.doctorId === "object" && d.doctorId !== null && "_id" in d.doctorId
            ? String((d.doctorId as { _id: unknown })._id)
            : String(d.doctorId);
        if (docId !== did) return false;
        if (filters?.patientId && String(d.patientId) !== filters.patientId) return false;
        if (filters?.status && d.status !== filters.status) return false;
        if (filters?.visibility && d.visibility !== filters.visibility) return false;
        return true;
      });
    },
    async updateFollowUpById(id, data) {
      const doc = followUpStore.get(id);
      if (!doc || doc.deletedAt) return null;
      const mut = doc as unknown as Record<string, unknown>;
      Object.entries(data).forEach(([k, v]) => {
        if (v !== undefined) mut[k] = v === null ? undefined : v;
      });
      return doc;
    },
    async softDeleteFollowUpById(id) {
      const doc = followUpStore.get(id);
      if (!doc || doc.deletedAt) return false;
      (doc as unknown as { deletedAt: Date }).deletedAt = new Date();
      return true;
    },
  };

  const primaryDoctorRepository = {
    async findActiveRelationship(pid: string) {
      if (opts?.hasPrimaryDoctor === false || opts?.doctorAuthorized === false) return null;
      if (pid !== patientId.toString()) return null;
      return {
        _id: new Types.ObjectId(),
        patientId,
        doctorId: { _id: primaryDoctorId, name: "Dr. Elena Carter", phone: "+91-9800001111" },
        doctorApplicationId: {
          _id: primaryDoctorAppId,
          fullName: "Dr. Elena Carter",
          specialization: "OB-GYN & Fetal Medicine",
          qualification: "MD OB-GYN",
          experience: 12,
          clinicName: "Bloom Maternal Clinic",
          clinicAddress: "12 Residency Road",
          consultationFee: 800,
          availability: { days: ["Mon", "Wed", "Fri"], startTime: "09:00", endTime: "14:00" },
        },
        status: "active",
      };
    },
    async findPendingRelationship() {
      return null;
    },
  } as unknown as IPrimaryDoctorRepository;

  const appointmentList = opts?.appointments ?? [];

  const appointmentRepository = {
    async findPatientAppointments(pid: string) {
      return pid === patientId.toString() ? appointmentList : [];
    },
    async findDoctorAppointments() {
      return [];
    },
    async findAppointmentById(aid: string) {
      return appointmentList.find((a) => String(a._id) === aid) ?? null;
    },
  } as unknown as IAppointmentRepository;

  const doctorRepository = {
    async findApplicationByUserId(uid: string) {
      if (uid === primaryDoctorId.toString()) {
        return { application: { _id: primaryDoctorAppId } };
      }
      return null;
    },
  } as unknown as IDoctorRepository;

  const testList = opts?.tests ?? [];
  const testRecordRepository = {
    async findPaginated() {
      return {
        items: testList,
        total: testList.length,
        summary: { total: testList.length, scheduled: 0, completed: 0, resultsAvailable: 0, cancelled: 0 },
      };
    },
    async findById(id: string) {
      return testList.find((t) => String(t._id) === id) ?? null;
    },
  } as unknown as ITestRecordRepository;

  const scheduleRepository = {
    async createitem(data: Record<string, unknown>) {
      scheduleCreates.push(data);
      return { _id: new Types.ObjectId() } as unknown as IScheduleItemDocument;
    },
    async updateItem(itemId: string, userId: string, data: Record<string, unknown>) {
      scheduleUpdates.push({ itemId, userId, data });
      return { _id: new Types.ObjectId(itemId) } as unknown as IScheduleItemDocument;
    },
    async setCompleted(itemId: string, userId: string, isCompleted: boolean) {
      scheduleCompletions.push({ itemId, userId, isCompleted });
      return { _id: new Types.ObjectId(itemId), isCompleted } as unknown as IScheduleItemDocument;
    },
    async deleteItem(itemId: string, userId: string) {
      scheduleDeletes.push({ itemId, userId });
      return true;
    },
  } as unknown as IScheduleRepository;

  const userRepository = {
    async findById(id: string) {
      if (id === patientId.toString()) return { _id: patientId, name: "Maya Verma", role: "user" };
      if (id === otherPatientId.toString()) return { _id: otherPatientId, name: "Other Patient", role: "user" };
      return null;
    },
  } as unknown as IUserRepository;

  const storageService: IStorageService = {
    async uploadPrivateObject(_buffer, _key) {
      return "b2";
    },
    async getPrivateObjectStream() {
      return {
        stream: Readable.from(PDF_BUFFER),
        contentType: "application/pdf",
        contentLength: PDF_BUFFER.length,
      };
    },
    async getSignedUrl(key) {
      return `https://signed.example.com/${encodeURIComponent(key)}`;
    },
    async deleteObjectStrict() {},
    async checkConnectivity() {
      return { ok: true, provider: "b2" };
    },
  };

  const service = new CareService(
    careRepository,
    primaryDoctorRepository,
    appointmentRepository,
    doctorRepository,
    testRecordRepository,
    scheduleRepository,
    userRepository,
    storageService
  );

  return {
    patientId: patientId.toString(),
    otherPatientId: otherPatientId.toString(),
    primaryDoctorId: primaryDoctorId.toString(),
    otherDoctorId: otherDoctorId.toString(),
    unauthorizedDoctorId: unauthorizedDoctorId.toString(),
    primaryDoctorAppId: primaryDoctorAppId.toString(),
    service,
    scheduleCreates,
    scheduleUpdates,
    scheduleCompletions,
    scheduleDeletes,
  };
};

test("Care validators reject draft+shared prescriptions and invalid consultation payloads", () => {
  const draftShared = createPrescriptionSchema.safeParse({
    patientId: new Types.ObjectId().toString(),
    prescriptionDate: "2026-12-08",
    medications: [
      {
        medicationName: "Folic Acid",
        dosage: "5 mg",
        frequency: "Once daily",
        duration: "30 days",
      },
    ],
    status: "draft",
    visibility: "shared_with_patient",
  });
  assert.equal(draftShared.success, false);

  const validNote = createConsultationNoteSchema.safeParse({
    patientId: new Types.ObjectId().toString(),
    consultationDate: "2026-12-08",
    summary: "Routine second-trimester checkup with healthy vitals.",
    privateNotes: "Internal clinician differential follow-up note.",
    visibility: "private",
  });
  assert.equal(validNote.success, true);

  const invalidFollowUp = createFollowUpSchema.safeParse({
    patientId: new Types.ObjectId().toString(),
    title: "Monitor BP",
    reminder: { enabled: true },
  });
  assert.equal(invalidFollowUp.success, false);
});

test("Patient Care Overview distinguishes primary doctor vs treating doctors and handles empty/populated states", async () => {
  const futureDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const pastDate = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);

  const patientObjId = new Types.ObjectId();
  const primaryDoctorObjId = new Types.ObjectId();
  const primaryDoctorAppObjId = new Types.ObjectId();
  const otherDocId = new Types.ObjectId();
  const appointments = [
    {
      _id: new Types.ObjectId(),
      patientId: patientObjId,
      doctorId: { _id: primaryDoctorObjId, name: "Dr. Elena Carter", phone: "+91-9800001111" },
      doctorApplicationId: {
        _id: primaryDoctorAppObjId,
        fullName: "Dr. Elena Carter",
        specialization: "OB-GYN & Fetal Medicine",
        qualification: "MD OB-GYN",
        experience: 12,
        clinicName: "Bloom Maternal Clinic",
        clinicAddress: "12 Residency Road",
      },
      appointmentDate: futureDate,
      timeSlot: "10:00 AM",
      appointmentType: "antenatal_checkup",
      consultationMode: "in_person",
      status: "scheduled",
      createdAt: new Date(),
    } as unknown as IAppointmentDocument,
    {
      _id: new Types.ObjectId(),
      patientId: patientObjId,
      doctorId: { _id: otherDocId, name: "Dr. Kabir Sen" },
      doctorApplicationId: {
        _id: new Types.ObjectId(),
        fullName: "Dr. Kabir Sen",
        specialization: "Endocrinologist",
        qualification: "DM Endo",
        experience: 9,
        clinicName: "Metabolic Care",
        clinicAddress: "44 Park St",
      },
      appointmentDate: pastDate,
      timeSlot: "04:00 PM",
      appointmentType: "consultation",
      consultationMode: "online",
      status: "completed",
      consultationNotes: "Private internal remark",
      consultationVisibility: "private",
      completedAt: pastDate,
      createdAt: pastDate,
    } as unknown as IAppointmentDocument,
  ];

  // With primary doctor & multiple appointments
  const h = makeCareHarness({
    hasPrimaryDoctor: true,
    appointments,
    patientId: patientObjId,
    primaryDoctorId: primaryDoctorObjId,
    primaryDoctorAppId: primaryDoctorAppObjId,
  });
  const overview = await h.service.getPatientCareOverview(h.patientId);
  assert.ok(overview.primaryDoctor);
  assert.equal(overview.primaryDoctor?.isPrimary, true);
  assert.ok(overview.primaryDoctor?.upcomingAppointment);
  assert.equal(overview.otherTreatingDoctors.length, 1);
  assert.equal(overview.otherTreatingDoctors[0].isPrimary, false);
  assert.equal(overview.upcomingAppointments.length, 1);

  // Patient-mapped AppointmentDTO hides private consultationNotes
  const mappedPast = toAppointmentDTO(appointments[1], { forPatient: true });
  assert.equal(mappedPast.consultationNotes, undefined);

  // Without primary doctor & no upcoming appointments
  const emptyHarness = makeCareHarness({ hasPrimaryDoctor: false, appointments: [] });
  const emptyOverview = await emptyHarness.service.getPatientCareOverview(emptyHarness.patientId);
  assert.equal(emptyOverview.primaryDoctor, null);
  assert.equal(emptyOverview.upcomingAppointments.length, 0);
});

test("Visibility controls keep private consultation notes, privateNotes, and draft prescriptions hidden until shared", async () => {
  const h = makeCareHarness();

  // Private consultation note + internal privateNotes
  const privateNote = await h.service.createConsultationNote(h.primaryDoctorId, {
    patientId: h.patientId,
    consultationDate: "2026-12-08",
    summary: "Mild anemia workup discussed.",
    diagnosis: "Gestational iron deficiency",
    privateNotes: "Internal doctor differential check for ferritin lab.",
    visibility: "private",
  });
  assert.equal(privateNote.visibility, "private");
  assert.ok(privateNote.privateNotes);

  // Patient cannot see private note in overview or direct lookup
  const beforeShare = await h.service.getPatientCareOverview(h.patientId);
  assert.equal(beforeShare.consultationNotes.length, 0);
  await assert.rejects(
    () => h.service.getSharedConsultationForPatient(h.patientId, privateNote.id),
    NotFoundError
  );

  // Share consultation note -> patient sees it without privateNotes
  const sharedNote = await h.service.shareConsultationNote(
    h.primaryDoctorId,
    privateNote.id
  );
  assert.equal(sharedNote.visibility, "shared_with_patient");
  assert.ok(sharedNote.sharedAt);
  assert.equal(sharedNote.sharedBy, h.primaryDoctorId);

  const patientNote = await h.service.getSharedConsultationForPatient(
    h.patientId,
    privateNote.id
  );
  assert.equal(patientNote.summary, "Mild anemia workup discussed.");
  assert.equal(patientNote.privateNotes, undefined);

  // Draft prescription -> hidden from patient overview & direct access
  const draftRx = await h.service.createPrescription(h.primaryDoctorId, {
    patientId: h.patientId,
    prescriptionDate: "2026-12-08",
    medications: [
      {
        medicationName: "Ferrous Sulfate",
        dosage: "100 mg",
        frequency: "Once daily",
        duration: "60 days",
      },
    ],
    status: "draft",
  });
  assert.equal(draftRx.status, "draft");
  assert.equal(draftRx.visibility, "private");

  await assert.rejects(
    () => h.service.getSharedPrescriptionForPatient(h.patientId, draftRx.id),
    NotFoundError
  );

  // Publish & share prescription -> patient sees under active
  const sharedRx = await h.service.sharePrescription(
    h.primaryDoctorId,
    draftRx.id
  );
  assert.equal(sharedRx.status, "active");
  assert.equal(sharedRx.visibility, "shared_with_patient");

  const afterShare = await h.service.getPatientCareOverview(h.patientId);
  assert.equal(afterShare.prescriptions.active.length, 1);
  assert.equal(afterShare.prescriptions.historical.length, 0);

  // Unauthorized doctor blocked
  await assert.rejects(
    () =>
      h.service.createConsultationNote(h.unauthorizedDoctorId, {
        patientId: h.patientId,
        consultationDate: "2026-12-08",
        summary: "Unauthorized entry",
      }),
    ForbiddenError
  );

  // Another patient cannot access patient's shared records
  await assert.rejects(
    () => h.service.getSharedPrescriptionForPatient(h.otherPatientId, draftRx.id),
    NotFoundError
  );
});

test("Follow-up recommendations sync with Schedule without duplicates, reflect completion/cancellation, and Care History sorts newest first", async () => {
  const completedTest = {
    _id: new Types.ObjectId(),
    patientId: new Types.ObjectId(),
    doctorId: { _id: new Types.ObjectId(), name: "Dr. Elena Carter" },
    testName: "Hemoglobin & Ferritin Panel",
    testType: "blood_test",
    testDate: new Date("2026-12-05T00:00:00.000Z"),
    hospitalName: "Metro Labs",
    resultsSummary: "Hemoglobin 11.4 g/dL",
    status: "results_available",
  } as unknown as ITestRecordDocument;

  const h = makeCareHarness({ tests: [completedTest] });

  // Doctor creates private follow-up -> hidden from patient & no ScheduleItem
  const fu = await h.service.createFollowUp(h.primaryDoctorId, {
    patientId: h.patientId,
    title: "Return for antenatal checkup after two weeks",
    description: "Recheck BP and hemoglobin trend.",
    recommendedDate: "2026-12-22",
    timeframe: "After 2 weeks",
    visibility: "private",
    reminder: { enabled: true, reminderTime: "09:00" },
  });
  assert.equal(h.scheduleCreates.length, 0);

  // Share with patient -> creates 1 linked ScheduleItem
  const sharedFu = await h.service.shareFollowUp(h.primaryDoctorId, fu.id);
  assert.equal(sharedFu.visibility, "shared_with_patient");
  assert.ok(sharedFu.scheduleItemId);
  assert.equal(h.scheduleCreates.length, 1);
  assert.equal(h.scheduleCreates[0].category, "follow_up");

  // Patient marks completed -> updates ScheduleItem, does NOT create duplicate
  const completedFu = await h.service.completeFollowUpAsPatient(h.patientId, fu.id);
  assert.equal(completedFu.status, "completed");
  assert.equal(h.scheduleCompletions.length, 1);
  assert.equal(h.scheduleCompletions[0].isCompleted, true);
  assert.equal(h.scheduleCreates.length, 1);

  // Cancelled follow-up deletes schedule reminder cleanly
  const fu2 = await h.service.createFollowUp(h.primaryDoctorId, {
    patientId: h.patientId,
    title: "Repeat Urine Culture",
    recommendedDate: "2026-12-25",
    status: "scheduled",
    visibility: "shared_with_patient",
    reminder: { enabled: true, reminderTime: "08:30" },
  });
  const cancelledFu2 = await h.service.updateFollowUp(h.primaryDoctorId, fu2.id, {
    status: "cancelled",
  });
  assert.equal(cancelledFu2.status, "cancelled");
  assert.equal(cancelledFu2.scheduleItemId, undefined);
  assert.equal(h.scheduleDeletes.length, 1);

  // Care History combines test results + follow-ups sorted newest first
  const overview = await h.service.getPatientCareOverview(h.patientId);
  assert.ok(overview.careHistory.length >= 3);
  for (let i = 1; i < overview.careHistory.length; i++) {
    assert.ok(
      new Date(overview.careHistory[i - 1].date).getTime() >=
        new Date(overview.careHistory[i].date).getTime()
    );
  }
  assert.equal(
    overview.careHistory.some((e) => e.eventType === "test_results"),
    true
  );
  assert.equal(
    overview.careHistory.some((e) => e.eventType === "follow_up" && e.status === "cancelled"),
    true
  );
});

test("Patient and Doctor Care routes enforce authentication, strict RBAC, and validation", async () => {
  const app = express();
  app.use(express.json());
  app.use("/api/patient/care-overview", patientCareRoutes);
  app.use("/api/doctor/care", doctorCareRoutes);
  app.use(errorMiddleware);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;

  const patientBase = `http://127.0.0.1:${port}/api/patient/care-overview`;
  const doctorBase = `http://127.0.0.1:${port}/api/doctor/care`;

  const patientToken = generateAccessToken(new Types.ObjectId().toString(), "user");
  const doctorToken = generateAccessToken(new Types.ObjectId().toString(), "doctor");
  const adminToken = generateAccessToken(new Types.ObjectId().toString(), "admin");
  const validId = new Types.ObjectId().toString();

  try {
    // Unauthenticated
    assert.equal((await fetch(patientBase)).status, 401);
    assert.equal((await fetch(`${doctorBase}/consultations`)).status, 401);

    // Doctor & Admin blocked from patient care-overview endpoints
    assert.equal(
      (await fetch(patientBase, { headers: { Authorization: `Bearer ${doctorToken}` } })).status,
      403
    );
    assert.equal(
      (await fetch(patientBase, { headers: { Authorization: `Bearer ${adminToken}` } })).status,
      403
    );

    // Patient & Admin blocked from doctor clinical management endpoints
    assert.equal(
      (await fetch(`${doctorBase}/consultations`, { headers: { Authorization: `Bearer ${patientToken}` } })).status,
      403
    );
    assert.equal(
      (await fetch(`${doctorBase}/prescriptions`, { headers: { Authorization: `Bearer ${adminToken}` } })).status,
      403
    );

    // Invalid IDs rejected with 400
    assert.equal(
      (await fetch(`${patientBase}/consultations/bad-id`, { headers: { Authorization: `Bearer ${patientToken}` } })).status,
      400
    );
    assert.equal(
      (
        await fetch(`${doctorBase}/prescriptions/${validId}/document`, {
          method: "POST",
          headers: { Authorization: `Bearer ${doctorToken}` },
          body: (() => {
            const fd = new FormData();
            fd.append("file", new Blob(["<html/>"], { type: "text/html" }), "bad.html");
            return fd;
          })(),
        })
      ).status,
      400
    );
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});
