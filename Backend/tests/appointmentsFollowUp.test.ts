import test from "node:test";
import assert from "node:assert/strict";
import * as http from "node:http";
import express from "express";
import { Types } from "mongoose";

import { DoctorService } from "../src/services/doctor/implementation/doctor.service.js";
import { ScheduleReminderService } from "../src/services/scheduleReminder/implementation/scheduleReminder.service.js";
import {
  appointmentIdParamSchema,
  doctorScheduleAppointmentSchema,
  requestAppointmentSchema,
  rescheduleAppointmentSchema,
  respondAppointmentRequestSchema,
} from "../src/validators/doctor.validator.js";
import { ACTIVE_BOOKED_APPOINTMENT_STATUSES } from "../src/models/appointment.model.js";
import type { IAppointmentDocument } from "../src/models/appointment.model.js";
import type { IPrimaryDoctorRelationshipDocument } from "../src/models/primaryDoctorRelationship.model.js";
import type { IScheduleItemDocument } from "../src/models/scheduleItem.model.js";
import type { ISubscriptionDocument } from "../src/models/subscription.model.js";
import type {
  CreateAppointmentData,
  IAppointmentRepository,
  RescheduleAppointmentRepoData,
} from "../src/repositories/appointment/interface/IAppointment.repository.js";
import type { IDoctorRepository } from "../src/repositories/doctor/interface/IDoctor.repository.js";
import type { IUserRepository } from "../src/repositories/auth/interface/IUser.repository.js";
import type { IPrimaryDoctorRepository } from "../src/repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js";
import type { IDoctorReportRepository } from "../src/repositories/doctorReport/interface/IDoctorReport.repository.js";
import type { IStorageService } from "../src/services/storage/interface/IStorage.service.js";
import type { IScheduleRepository } from "../src/repositories/schedule/interface/ISchedule.repository.js";
import type { IPushSubscriptionService } from "../src/services/pushSubscription/interface/IPushSubscription.service.js";
import type { ISubscriptionRepository } from "../src/repositories/subscription/interface/ISubscription.repository.js";
import type { ITestRecordRepository } from "../src/repositories/testRecord/interface/ITestRecord.repository.js";
import type { IMedicalRecordRepository } from "../src/repositories/medicalRecord/interface/IMedicalRecord.repository.js";
import type { ICareRepository } from "../src/repositories/care/interface/ICare.repository.js";
import type { ITestRequestRepository } from "../src/repositories/testRequest/interface/ITestRequest.repository.js";
import type { INotificationService } from "../src/services/notification/interface/INotification.service.js";
import { authenticate, authorizeRoles } from "../src/middleware/auth.middleware.js";
import { validateBody, validateParams } from "../src/middleware/validate.middleware.js";
import { errorMiddleware } from "../src/middleware/error.middleware.js";
import {
  ConflictError,
  ForbiddenError,
  ValidationError,
} from "../src/shared/errors/AppError.js";
import { generateAccessToken } from "../src/utils/jwt.js";
import { container } from "../src/container/index.js";
import { TYPES } from "../src/container/types.js";
import { DoctorController } from "../src/controllers/doctor/implementation/doctor.controller.js";
import type { IDoctorService } from "../src/services/doctor/interface/IDoctor.service.js";

const futureDateYmd = (daysAhead: number): string => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysAhead);
  return d.toISOString().slice(0, 10);
};

function makeHarness() {
  const premiumPatientId = new Types.ObjectId().toString();
  const freePatientId = new Types.ObjectId().toString();
  const unrelatedPatientId = new Types.ObjectId().toString();
  const doctorAId = new Types.ObjectId().toString();
  const doctorBId = new Types.ObjectId().toString();
  const doctorAAppId = new Types.ObjectId().toString();
  const doctorBAppId = new Types.ObjectId().toString();

  const relPremiumId = new Types.ObjectId().toString();
  const relFreeId = new Types.ObjectId().toString();

  const lmpPremium = new Date(Date.now() - 140 * 24 * 60 * 60 * 1000); // ~20w
  const lmpFree = new Date(Date.now() - 210 * 24 * 60 * 60 * 1000); // ~30w

  const users = new Map<string, Record<string, unknown>>([
    [
      premiumPatientId,
      {
        _id: premiumPatientId,
        name: "Ananya Sharma",
        fullName: "Ananya Sharma",
        email: "ananya@test.local",
        role: "user",
        onboardingType: "pregnant",
        lmpDate: lmpPremium,
      },
    ],
    [
      freePatientId,
      {
        _id: freePatientId,
        name: "Priya Nair",
        fullName: "Priya Nair",
        email: "priya@test.local",
        role: "user",
        onboardingType: "pregnant",
        lmpDate: lmpFree,
      },
    ],
    [
      unrelatedPatientId,
      {
        _id: unrelatedPatientId,
        name: "Kavya Menon",
        fullName: "Kavya Menon",
        email: "kavya@test.local",
        role: "user",
        onboardingType: "pregnant",
      },
    ],
    [
      doctorAId,
      {
        _id: doctorAId,
        name: "Dr. Meera Iyer",
        email: "meera@test.local",
        phone: "9999900001",
        role: "doctor",
      },
    ],
    [
      doctorBId,
      {
        _id: doctorBId,
        name: "Dr. Rohan Kapoor",
        email: "rohan@test.local",
        phone: "9999900002",
        role: "doctor",
      },
    ],
  ]);

  const doctorApps = new Map<
    string,
    {
      user: Record<string, unknown>;
      application: Record<string, unknown>;
    }
  >([
    [
      doctorAId,
      {
        user: users.get(doctorAId)!,
        application: {
          _id: new Types.ObjectId(doctorAAppId),
          userId: new Types.ObjectId(doctorAId),
          fullName: "Dr. Meera Iyer",
          specialization: "Obstetrics & Gynecology",
          qualification: "MD OB-GYN",
          experience: 11,
          registrationNumber: "MCI-1001",
          consultationFee: 700,
          clinicName: "CareWomb Clinic",
          clinicAddress: "12 MG Road",
          availability: {
            days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
            startTime: "09:00",
            endTime: "18:00",
          },
          status: "approved",
        },
      },
    ],
    [
      doctorBId,
      {
        user: users.get(doctorBId)!,
        application: {
          _id: new Types.ObjectId(doctorBAppId),
          userId: new Types.ObjectId(doctorBId),
          fullName: "Dr. Rohan Kapoor",
          specialization: "Maternal-Fetal Medicine",
          qualification: "DM",
          experience: 9,
          registrationNumber: "MCI-1002",
          consultationFee: 900,
          clinicName: "Nova Maternity",
          clinicAddress: "44 Park Ave",
          availability: { days: ["Tue", "Thu"], startTime: "10:00", endTime: "18:00" },
          status: "approved",
        },
      },
    ],
  ]);

  const relationships: Array<Record<string, unknown>> = [
    {
      _id: new Types.ObjectId(relPremiumId),
      patientId: new Types.ObjectId(premiumPatientId),
      doctorId: new Types.ObjectId(doctorAId),
      doctorApplicationId: doctorApps.get(doctorAId)!.application._id,
      status: "active",
      sharePregnancyDetails: true,
      shareMedicalRecordsConsent: true,
      createdAt: new Date("2026-10-01T00:00:00Z"),
    },
    {
      _id: new Types.ObjectId(relFreeId),
      patientId: new Types.ObjectId(freePatientId),
      doctorId: new Types.ObjectId(doctorAId),
      doctorApplicationId: doctorApps.get(doctorAId)!.application._id,
      status: "active",
      sharePregnancyDetails: true,
      shareMedicalRecordsConsent: true,
      createdAt: new Date("2026-10-02T00:00:00Z"),
    },
  ];

  const appointmentStore: Array<Record<string, unknown>> = [];
  const activePremiumUsers = new Set<string>([premiumPatientId]);

  const extractId = (val: unknown): string => {
    if (typeof val === "object" && val !== null && "_id" in val) {
      return String((val as { _id: unknown })._id);
    }
    return String(val ?? "");
  };

  const hydrateAppointment = (
    doc: Record<string, unknown>
  ): IAppointmentDocument => {
    const pId = extractId(doc.patientId);
    const dId = extractId(doc.doctorId);
    const docEntry = doctorApps.get(dId);
    return {
      ...doc,
      patientId: users.get(pId) ?? doc.patientId,
      doctorId: users.get(dId) ?? doc.doctorId,
      doctorApplicationId: docEntry?.application ?? doc.doctorApplicationId,
    } as unknown as IAppointmentDocument;
  };

  const appointmentRepository: IAppointmentRepository = {
    createAppointment: async (data: CreateAppointmentData) => {
      const now = new Date();
      const record: Record<string, unknown> = {
        _id: new Types.ObjectId(),
        patientId: new Types.ObjectId(String(data.patientId)),
        doctorId: new Types.ObjectId(String(data.doctorId)),
        doctorApplicationId: new Types.ObjectId(String(data.doctorApplicationId)),
        primaryDoctorRelationshipId: data.primaryDoctorRelationshipId
          ? new Types.ObjectId(String(data.primaryDoctorRelationshipId))
          : null,
        appointmentDate: data.appointmentDate,
        timeSlot: data.timeSlot.trim(),
        appointmentType: data.appointmentType ?? "consultation",
        consultationMode: data.consultationMode ?? "in_person",
        status: data.status ?? "pending",
        initiatedBy: data.initiatedBy ?? "patient",
        reason: data.reason?.trim(),
        followUpInstructions: data.followUpInstructions?.trim(),
        recommendedTestsOrReports: data.recommendedTestsOrReports?.trim(),
        additionalNotes: data.additionalNotes?.trim(),
        recommendedNextVisitDate: data.recommendedNextVisitDate ?? null,
        respondedAt: data.respondedAt ?? null,
        rescheduledAt: null,
        rescheduleHistory: [],
        createdAt: now,
        updatedAt: now,
      };
      appointmentStore.push(record);
      return hydrateAppointment(record);
    },

    findPatientAppointments: async (patientId: string) =>
      appointmentStore
        .filter((a) => extractId(a.patientId) === patientId)
        .sort(
          (a, b) =>
            new Date(b.appointmentDate as Date).getTime() -
            new Date(a.appointmentDate as Date).getTime()
        )
        .map(hydrateAppointment),

    findDoctorAppointments: async (doctorId: string) =>
      appointmentStore
        .filter((a) => extractId(a.doctorId) === doctorId)
        .sort(
          (a, b) =>
            new Date(b.appointmentDate as Date).getTime() -
            new Date(a.appointmentDate as Date).getTime()
        )
        .map(hydrateAppointment),

    findAppointmentById: async (appointmentId: string) => {
      const found = appointmentStore.find(
        (a) => String(a._id) === appointmentId
      );
      return found ? hydrateAppointment(found) : null;
    },

    isSlotBooked: async (
      doctorId: string,
      appointmentDate: Date,
      timeSlot: string,
      excludeAppointmentId?: string
    ) => {
      const dayKey = appointmentDate.toISOString().slice(0, 10);
      return appointmentStore.some(
        (a) =>
          extractId(a.doctorId) === doctorId &&
          String(a._id) !== excludeAppointmentId &&
          String(a.timeSlot) === timeSlot.trim() &&
          new Date(a.appointmentDate as Date).toISOString().slice(0, 10) ===
            dayKey &&
          ACTIVE_BOOKED_APPOINTMENT_STATUSES.includes(
            a.status as (typeof ACTIVE_BOOKED_APPOINTMENT_STATUSES)[number]
          )
      );
    },

    respondToRequest: async (appointmentId, data) => {
      const found = appointmentStore.find(
        (a) => String(a._id) === appointmentId && a.status === "pending"
      );
      if (!found) return null;
      found.status = data.status;
      found.respondedAt = data.respondedAt;
      if (data.status === "rejected" && data.rejectionReason) {
        found.rejectionReason = data.rejectionReason.trim();
      }
      found.updatedAt = new Date();
      return hydrateAppointment(found);
    },

    rescheduleAppointment: async (
      appointmentId: string,
      data: RescheduleAppointmentRepoData
    ) => {
      const found = appointmentStore.find(
        (a) =>
          String(a._id) === appointmentId &&
          ["pending", "confirmed", "scheduled", "rescheduled"].includes(
            String(a.status)
          )
      );
      if (!found) return null;
      found.appointmentDate = data.appointmentDate;
      found.timeSlot = data.timeSlot.trim();
      if (data.consultationMode !== undefined) {
        found.consultationMode = data.consultationMode;
      }
      if (data.reason !== undefined) found.reason = data.reason.trim();
      if (data.followUpInstructions !== undefined) {
        found.followUpInstructions = data.followUpInstructions.trim();
      }
      if (data.recommendedTestsOrReports !== undefined) {
        found.recommendedTestsOrReports = data.recommendedTestsOrReports.trim();
      }
      if (data.additionalNotes !== undefined) {
        found.additionalNotes = data.additionalNotes.trim();
      }
      found.status = "rescheduled";
      found.rescheduledAt = data.rescheduledAt;
      const history = Array.isArray(found.rescheduleHistory)
        ? (found.rescheduleHistory as unknown[])
        : [];
      history.push(data.historyEntry);
      found.rescheduleHistory = history;
      found.updatedAt = new Date();
      return hydrateAppointment(found);
    },

    completeAppointment: async (
      appointmentId,
      consultationNotes,
      prescription,
      consultationVisibility,
      prescriptionVisibility
    ) => {
      const found = appointmentStore.find(
        (a) =>
          String(a._id) === appointmentId &&
          ["scheduled", "confirmed", "rescheduled"].includes(String(a.status))
      );
      if (!found) return null;
      found.status = "completed";
      found.consultationNotes = consultationNotes?.trim();
      found.prescription = prescription?.trim();
      if (consultationVisibility) {
        found.consultationVisibility = consultationVisibility;
      }
      if (prescriptionVisibility) {
        found.prescriptionVisibility = prescriptionVisibility;
      }
      found.completedAt = new Date();
      return hydrateAppointment(found);
    },

    cancelAppointment: async (appointmentId, cancelReason, cancelledBy) => {
      const found = appointmentStore.find(
        (a) =>
          String(a._id) === appointmentId &&
          ["pending", "scheduled", "confirmed", "rescheduled"].includes(String(a.status))
      );
      if (!found) return null;
      found.status = "cancelled";
      found.cancelReason = cancelReason?.trim();
      found.cancelledAt = new Date();
      if (cancelledBy) found.cancelledBy = cancelledBy;
      return hydrateAppointment(found);
    },
  };

  const userRepository = {
    findById: async (id: string) => users.get(id) ?? null,
  } as unknown as IUserRepository;

  const doctorRepository = {
    findApplicationByUserId: async (userId: string) =>
      doctorApps.get(userId) ?? null,
    findVerifiedDoctors: async () => Array.from(doctorApps.values()),
  } as unknown as IDoctorRepository;

  const primaryDoctorRepository = {
    findActiveRelationship: async (patientId: string) => {
      const rel = relationships.find(
        (r) =>
          extractId(r.patientId) === patientId && r.status === "active"
      );
      return (rel ?? null) as unknown as IPrimaryDoctorRelationshipDocument | null;
    },
    findActiveRelationshipForDoctorAndPatient: async (
      doctorId: string,
      patientId: string
    ) => {
      const rel = relationships.find(
        (r) =>
          extractId(r.doctorId) === doctorId &&
          extractId(r.patientId) === patientId &&
          r.status === "active"
      );
      return (rel ?? null) as unknown as IPrimaryDoctorRelationshipDocument | null;
    },
    findPendingRelationship: async () => null,
    findPatientRelationshipHistory: async () => [],
    findRequestsForDoctor: async (doctorId: string, status?: string) =>
      relationships.filter(
        (r) =>
          extractId(r.doctorId) === doctorId &&
          (!status || r.status === status)
      ) as unknown as IPrimaryDoctorRelationshipDocument[],
  } as unknown as IPrimaryDoctorRepository;

  const subscriptionRepository = {
    findActiveByUser: async (userId: string) =>
      activePremiumUsers.has(userId)
        ? ({
            _id: new Types.ObjectId(),
            userId: new Types.ObjectId(userId),
            status: "active",
          } as unknown as ISubscriptionDocument)
        : null,
  } as unknown as ISubscriptionRepository;

  const notifications: Array<{
    userId: string;
    type: string;
    title: string;
    message: string;
    url: string;
  }> = [];

  const notificationService = {
    notifyUser: async (input: {
      userId: string;
      type: string;
      title: string;
      message: string;
      url: string;
    }) => {
      notifications.push(input);
      return null;
    },
  } as unknown as INotificationService;

  const doctorService = new DoctorService(
    doctorRepository,
    userRepository,
    appointmentRepository,
    primaryDoctorRepository,
    {} as IDoctorReportRepository,
    {} as IStorageService,
    undefined as unknown as ITestRecordRepository,
    undefined as unknown as IMedicalRecordRepository,
    undefined as unknown as ICareRepository,
    undefined as unknown as ITestRequestRepository,
    notificationService
  );

  return {
    premiumPatientId,
    freePatientId,
    unrelatedPatientId,
    doctorAId,
    doctorBId,
    appointmentStore,
    activePremiumUsers,
    notifications,
    doctorApps,
    doctorService,
    subscriptionRepository,
  };
}

test("1-4 & 14. Doctor schedules follow-ups for both premium and non-premium patients; patients see details without subscription; unrelated doctor blocked", async () => {
  const h = makeHarness();

  const date1 = futureDateYmd(7);
  const nextDate1 = futureDateYmd(28);
  const date2 = futureDateYmd(5);

  const premiumApt = await h.doctorService.scheduleDoctorAppointment(h.doctorAId, {
    patientId: h.premiumPatientId,
    appointmentDate: date1,
    timeSlot: "10:00 AM",
    appointmentType: "routine_antenatal_checkup",
    consultationMode: "in_person",
    reason: "20-week antenatal checkup",
    followUpInstructions: "Bring anomaly scan film and blood pressure log.",
    recommendedTestsOrReports: "CBC, Anomaly Scan",
    additionalNotes: "Doctor private note: check fundal height carefully.",
    recommendedNextVisitDate: nextDate1,
  });

  const freeApt = await h.doctorService.scheduleDoctorAppointment(h.doctorAId, {
    patientId: h.freePatientId,
    appointmentDate: date2,
    timeSlot: "11:00 AM",
    appointmentType: "report_review",
    consultationMode: "online",
    reason: "Review third-trimester glucose screening",
    followUpInstructions: "Continue balanced diet and monitor fasting sugars.",
    recommendedTestsOrReports: "OGTT Report",
    additionalNotes: "Internal doctor memo only.",
  });

  assert.equal(premiumApt.status, "confirmed");
  assert.equal(premiumApt.initiatedBy, "doctor");
  assert.equal(freeApt.status, "confirmed");
  assert.equal(freeApt.initiatedBy, "doctor");

  // Both patients read their full appointments + follow-up instructions, without private additionalNotes
  const premiumList = await h.doctorService.getPatientAppointments(h.premiumPatientId);
  const freeList = await h.doctorService.getPatientAppointments(h.freePatientId);

  assert.equal(premiumList.length, 1);
  assert.equal(
    premiumList[0].followUpInstructions,
    "Bring anomaly scan film and blood pressure log."
  );
  assert.equal(premiumList[0].recommendedTestsOrReports, "CBC, Anomaly Scan");
  assert.equal(premiumList[0].additionalNotes, undefined);
  assert.ok(premiumList[0].recommendedNextVisitDate);

  assert.equal(freeList.length, 1);
  assert.equal(freeList[0].doctorName, "Dr. Meera Iyer");
  assert.equal(freeList[0].additionalNotes, undefined);

  // Doctor can view private additionalNotes and non-premium history persists across calls
  const docList = await h.doctorService.getMyPatientAppointments(
    h.doctorAId,
    h.freePatientId
  );
  assert.equal(docList[0].additionalNotes, "Internal doctor memo only.");

  // Unauthorized doctor cannot schedule for an unrelated patient or Doctor A's patient
  await assert.rejects(
    () =>
      h.doctorService.scheduleDoctorAppointment(h.doctorBId, {
        patientId: h.freePatientId,
        appointmentDate: futureDateYmd(6),
        timeSlot: "02:00 PM",
        appointmentType: "pregnancy_follow_up",
      }),
    ForbiddenError
  );
  await assert.rejects(
    () =>
      h.doctorService.scheduleDoctorAppointment(h.doctorAId, {
        patientId: h.unrelatedPatientId,
        appointmentDate: futureDateYmd(6),
        timeSlot: "02:00 PM",
        appointmentType: "pregnancy_follow_up",
      }),
    ForbiddenError
  );
});

test("5-9. Non-premium patient requests appointment; doctor accepts, reschedules preserving history (no duplicates), rejects, and cancels", async () => {
  const h = makeHarness();

  const reqDate = futureDateYmd(4);
  const reschedDate = futureDateYmd(9);

  // Patient without subscription requests an appointment (defaults to primary doctor when omitted)
  const requested = await h.doctorService.requestAppointment(h.freePatientId, {
    appointmentDate: reqDate,
    timeSlot: "03:30 PM",
    appointmentType: "pregnancy_follow_up",
    consultationMode: "online",
    reason: "Mild lower back pain and medication question",
  });

  assert.equal(requested.status, "pending");
  assert.equal(requested.initiatedBy, "patient");
  assert.equal(requested.doctorId, h.doctorAId);

  // Duplicate pending request for same slot rejected
  await assert.rejects(
    () =>
      h.doctorService.requestAppointment(h.freePatientId, {
        appointmentDate: reqDate,
        timeSlot: "03:30 PM",
        reason: "Duplicate tap",
      }),
    ConflictError
  );

  // Past dates rejected
  await assert.rejects(
    () =>
      h.doctorService.requestAppointment(h.freePatientId, {
        appointmentDate: "2020-01-15",
        timeSlot: "03:30 PM",
        reason: "Past date test",
      }),
    ValidationError
  );

  // Doctor accepts request -> confirmed
  const confirmed = await h.doctorService.respondToAppointmentRequest(
    h.doctorAId,
    requested.id,
    { action: "accept" }
  );
  assert.equal(confirmed.status, "confirmed");
  assert.ok(confirmed.respondedAt);

  // Doctor reschedules appointment -> rescheduled with previous slot preserved in rescheduleHistory, single document
  const rescheduled = await h.doctorService.rescheduleAppointment(
    h.doctorAId,
    requested.id,
    {
      appointmentDate: reschedDate,
      timeSlot: "04:30 PM",
      reason: "Moved to review ultrasound report together",
      followUpInstructions: "Bring printed scan.",
    }
  );
  assert.equal(rescheduled.status, "rescheduled");
  assert.equal(rescheduled.rescheduleHistory?.length, 1);
  assert.equal(rescheduled.rescheduleHistory?.[0].previousTimeSlot, "03:30 PM");
  assert.equal(rescheduled.rescheduleHistory?.[0].changedBy, "doctor");
  assert.equal(
    h.appointmentStore.length,
    1,
    "Rescheduling must update in-place without creating duplicate appointments"
  );

  // Patient still sees full details across separate read without any push subscription
  const fetchedAgain = await h.doctorService.getPatientAppointments(h.freePatientId);
  assert.equal(fetchedAgain.length, 1);
  assert.equal(fetchedAgain[0].status, "rescheduled");
  assert.equal(fetchedAgain[0].rescheduleHistory?.length, 1);

  // Doctor can also reject a second request and cancel an appointment
  const secondReq = await h.doctorService.requestAppointment(h.freePatientId, {
    appointmentDate: futureDateYmd(10),
    timeSlot: "09:00 AM",
    reason: "Additional check",
  });
  const rejected = await h.doctorService.respondToAppointmentRequest(
    h.doctorAId,
    secondReq.id,
    { action: "reject", rejectionReason: "Clinic closed at 9 AM; please request afternoon slot." }
  );
  assert.equal(rejected.status, "rejected");
  assert.ok(rejected.rejectionReason?.includes("Clinic closed"));

  const cancelled = await h.doctorService.cancelAppointment(
    h.doctorAId,
    requested.id,
    { cancelReason: "Patient admitted earlier." },
    "doctor"
  );
  assert.equal(cancelled.status, "cancelled");
  assert.equal(cancelled.cancelledBy, "doctor");

  // Complete history accessible to non-premium patient (cancelled + rejected)
  const history = await h.doctorService.getPatientAppointments(h.freePatientId);
  assert.equal(history.length, 2);
});

test("11 & 12. ScheduleReminderService skips Pregnancy Planner push notifications for non-premium users while delivering for active subscribers", async () => {
  const h = makeHarness();

  const makeDueScheduleDoc = (
    userId: string,
    title: string,
    source: "patient" | "template" | "doctor"
  ) =>
    ({
      _id: new Types.ObjectId(),
      userId: new Types.ObjectId(userId),
      title,
      category: source === "doctor" ? "follow_up" : "medication",
      date: "2026-12-14",
      time: "09:00",
      isCompleted: false,
      source,
      deletedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      reminder: {
        enabled: true,
        reminderTime: "09:00",
        lastSentFor: null,
        deliveryStatus: "pending",
        attempts: 0,
        lastAttemptAt: null,
        nextRetryAt: null,
        sentAt: null,
        leaseExpiresAt: null,
        lastError: null,
      },
      recurrence: { frequency: "none" },
    }) as unknown as IScheduleItemDocument;

  const docs = [
    makeDueScheduleDoc(h.freePatientId, "Drink 2L water", "patient"),
    makeDueScheduleDoc(h.premiumPatientId, "Prenatal iron tablet", "patient"),
  ];

  const claimedIds: string[] = [];
  const pushedUserIds: string[] = [];

  const mockScheduleRepo = {
    recoverExpiredLeases: async () => 0,
    findDueReminders: async () => docs,
    claimReminder: async (itemId: string) => {
      claimedIds.push(itemId);
      const doc = docs.find((d) => d._id.toString() === itemId)!;
      return doc;
    },
    markReminderSent: async () => true,
    scheduleReminderRetry: async () => true,
    markReminderFailed: async () => true,
  } as unknown as IScheduleRepository;

  const mockPushService: IPushSubscriptionService = {
    subscribe: async () => {},
    getSubscriptions: async () => [],
    unsubscribe: async () => {},
    sendNotification: async (userId: string) => {
      pushedUserIds.push(userId);
      return { deliveredCount: 1, expiredRemovedCount: 0, failedCount: 0 };
    },
  };

  const reminderService = new ScheduleReminderService(
    mockScheduleRepo,
    mockPushService,
    h.subscriptionRepository
  );

  await reminderService.processDueReminders(new Date("2026-12-14T04:00:00.000Z"));

  assert.deepEqual(pushedUserIds, [h.premiumPatientId]);
  assert.equal(claimedIds.length, 1);
  assert.equal(claimedIds[0], docs[1]._id.toString());
});

test("10, 11 & 13. Express routes enforce strict separation: appointments work without subscription, /api/schedule stays gated, and /api/schedule/push is not blocked by isPremiumUser", async () => {
  const prevJwtSecret = process.env.JWT_ACCESS_SECRET;
  process.env.JWT_ACCESS_SECRET = "test-secret-for-appointments-suite";

  const h = makeHarness();

  // Rebind before dynamically importing app.ts so controllers resolve mock repositories cleanly
  container.snapshot();
  container
    .rebind<ISubscriptionRepository>(TYPES.SubscriptionRepository)
    .toConstantValue(h.subscriptionRepository);
  container
    .rebind<IDoctorService>(TYPES.DoctorService)
    .toConstantValue(h.doctorService);
  container
    .rebind(TYPES.DoctorController)
    .toConstantValue(new DoctorController(h.doctorService));

  const { default: app } = await import("../src/app.js");

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr !== "string");
  const base = `http://127.0.0.1:${addr.port}/api`;

  try {
    const freeToken = generateAccessToken(h.freePatientId, "user");
    const docAToken = generateAccessToken(h.doctorAId, "doctor");
    const docBToken = generateAccessToken(h.doctorBId, "doctor");

    // 1. Doctor schedules follow-up for non-premium patient over HTTP (no subscription gate)
    const schedAptRes = await fetch(`${base}/doctor/appointments/doctor-schedule`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${docAToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        patientId: h.freePatientId,
        appointmentDate: futureDateYmd(6),
        timeSlot: "10:00 AM",
        appointmentType: "routine_antenatal_checkup",
        consultationMode: "in_person",
        reason: "HTTP test scheduled visit",
        followUpInstructions: "Bring hemoglobin report.",
      }),
    });
    assert.equal(schedAptRes.status, 201);

    // Unauthorized doctor blocked (403 ForbiddenError)
    const unauthDocRes = await fetch(`${base}/doctor/appointments/doctor-schedule`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${docBToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        patientId: h.freePatientId,
        appointmentDate: futureDateYmd(8),
        timeSlot: "11:00 AM",
        appointmentType: "pregnancy_follow_up",
      }),
    });
    assert.equal(unauthDocRes.status, 403);

    // 2. Non-premium patient CAN request and fetch appointments over HTTP (no 403 SUBSCRIPTION_REQUIRED)
    const patReqRes = await fetch(`${base}/doctor/appointments/request`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${freeToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        appointmentDate: futureDateYmd(9),
        timeSlot: "02:00 PM",
        reason: "Question about iron supplements",
      }),
    });
    assert.equal(patReqRes.status, 201);

    const aptRes = await fetch(`${base}/doctor/appointments/patient`, {
      headers: { Authorization: `Bearer ${freeToken}` },
    });
    assert.equal(aptRes.status, 200);
    const aptPayload = (await aptRes.json()) as { data?: Array<{ status: string }> };
    assert.equal(aptPayload.data?.length, 2);

    // 3. Non-premium patient IS blocked on Pregnancy Planner (/api/schedule) with SUBSCRIPTION_REQUIRED
    const scheduleRes = await fetch(`${base}/schedule?date=2026-12-14`, {
      headers: { Authorization: `Bearer ${freeToken}` },
    });
    assert.equal(scheduleRes.status, 403);
    const scheduleBody = (await scheduleRes.json()) as { code?: string };
    assert.equal(scheduleBody.code, "SUBSCRIPTION_REQUIRED");

    // 4. /api/schedule/push/subscribe is NO LONGER blocked by isPremiumUser
    const pushRes = await fetch(`${base}/schedule/push/subscribe`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${freeToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    });
    assert.notEqual(pushRes.status, 403);
  } finally {
    container.restore();
    process.env.JWT_ACCESS_SECRET = prevJwtSecret;
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});

test("Validators reject invalid appointment types, empty request reasons, and invalid reschedule inputs", () => {
  const badDoctorSchedule = doctorScheduleAppointmentSchema.safeParse({
    patientId: "not-an-object-id",
    appointmentDate: "invalid-date",
    timeSlot: "",
    appointmentType: "unsupported_type",
  });
  assert.equal(badDoctorSchedule.success, false);

  const emptyRequestReason = requestAppointmentSchema.safeParse({
    appointmentDate: futureDateYmd(3),
    timeSlot: "10:00 AM",
    reason: "ok", // min 3 chars
  });
  assert.equal(emptyRequestReason.success, false);

  const validRespond = respondAppointmentRequestSchema.safeParse({
    action: "reject",
    rejectionReason: "Doctor unavailable at requested hour.",
  });
  assert.equal(validRespond.success, true);

  const badReschedule = rescheduleAppointmentSchema.safeParse({
    appointmentDate: "",
    timeSlot: "",
  });
  assert.equal(badReschedule.success, false);
});

test("Patient-initiated appointment rescheduling enforces ownership, preserves clinical fields, detects conflicts, and works over HTTP", async () => {
  const prevJwtSecret = process.env.JWT_ACCESS_SECRET;
  process.env.JWT_ACCESS_SECRET =
    prevJwtSecret || "test-access-secret-for-unit-tests";

  const h = makeHarness();

  // Schedule a doctor-created appointment with clinical instructions for freePatient
  const created = await h.doctorService.scheduleDoctorAppointment(h.doctorAId, {
    patientId: h.freePatientId,
    appointmentDate: futureDateYmd(5),
    timeSlot: "10:00 AM",
    appointmentType: "routine_antenatal_checkup",
    consultationMode: "in_person",
    reason: "Antenatal follow-up",
    followUpInstructions: "Bring fasting blood sugar log.",
    additionalNotes: "Private doctor note",
  });

  // Another confirmed appointment occupies 02:00 PM on target day for doctorA
  await h.doctorService.scheduleDoctorAppointment(h.doctorAId, {
    patientId: h.premiumPatientId,
    appointmentDate: futureDateYmd(7),
    timeSlot: "02:00 PM",
    appointmentType: "pregnancy_follow_up",
  });

  // Unrelated patient cannot reschedule freePatient's appointment
  await assert.rejects(
    () =>
      h.doctorService.rescheduleAppointment(
        h.unrelatedPatientId,
        created.id,
        {
          appointmentDate: futureDateYmd(7),
          timeSlot: "04:30 PM",
          reason: "Unauthorized attempt",
        },
        "patient"
      ),
    ForbiddenError
  );

  // Conflict check against doctor's calendar (doctorA, 02:00 PM already booked)
  await assert.rejects(
    () =>
      h.doctorService.rescheduleAppointment(
        h.freePatientId,
        created.id,
        {
          appointmentDate: futureDateYmd(7),
          timeSlot: "02:00 PM",
          reason: "Conflicting time slot",
        },
        "patient"
      ),
    ConflictError
  );

  // Patient reschedules cleanly; doctor clinical fields remain intact and masked
  const rescheduled = await h.doctorService.rescheduleAppointment(
    h.freePatientId,
    created.id,
    {
      appointmentDate: futureDateYmd(7),
      timeSlot: "04:30 PM",
      consultationMode: "online",
      reason: "Need evening online slot",
      followUpInstructions: "Tampered instruction",
      additionalNotes: "Tampered note",
    },
    "patient"
  );

  assert.equal(rescheduled.status, "rescheduled");
  assert.equal(rescheduled.timeSlot, "04:30 PM");
  assert.equal(rescheduled.consultationMode, "online");
  assert.equal(rescheduled.followUpInstructions, "Bring fasting blood sugar log.");
  assert.equal(rescheduled.additionalNotes, undefined);
  assert.equal(rescheduled.rescheduleHistory?.length, 1);
  assert.equal(rescheduled.rescheduleHistory?.[0].changedBy, "patient");
  assert.equal(rescheduled.rescheduleHistory?.[0].previousTimeSlot, "10:00 AM");
  assert.ok(
    h.notifications.some(
      (n) => n.userId === h.doctorAId && n.type === "APPOINTMENT_UPDATED"
    )
  );

  // Test HTTP PATCH /api/doctor/appointments/:appointmentId/reschedule as patient
  const controller = new DoctorController(h.doctorService);
  const testApp = express();
  testApp.use(express.json());
  testApp.patch(
    "/api/doctor/appointments/:appointmentId/reschedule",
    authenticate,
    authorizeRoles("user", "doctor"),
    validateParams(appointmentIdParamSchema),
    validateBody(rescheduleAppointmentSchema),
    controller.rescheduleAppointment
  );
  testApp.use(errorMiddleware);

  const server = http.createServer(testApp);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr !== "string");
  const base = `http://127.0.0.1:${addr.port}/api`;

  try {
    const freeToken = generateAccessToken(h.freePatientId, "user");
    const otherToken = generateAccessToken(h.unrelatedPatientId, "user");

    const unauthRes = await fetch(
      `${base}/doctor/appointments/${created.id}/reschedule`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointmentDate: futureDateYmd(8),
          timeSlot: "05:30 PM",
        }),
      }
    );
    assert.equal(unauthRes.status, 401);

    const invalidBodyRes = await fetch(
      `${base}/doctor/appointments/${created.id}/reschedule`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${freeToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          appointmentDate: "",
          timeSlot: "",
        }),
      }
    );
    assert.equal(invalidBodyRes.status, 400);

    const forbiddenRes = await fetch(
      `${base}/doctor/appointments/${created.id}/reschedule`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${otherToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          appointmentDate: futureDateYmd(8),
          timeSlot: "05:30 PM",
        }),
      }
    );
    assert.equal(forbiddenRes.status, 403);

    const httpOk = await fetch(
      `${base}/doctor/appointments/${created.id}/reschedule`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${freeToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          appointmentDate: futureDateYmd(8),
          timeSlot: "05:30 PM",
          consultationMode: "in_person",
          reason: "Confirmed follow-up window",
        }),
      }
    );
    assert.equal(httpOk.status, 200);
    const body = (await httpOk.json()) as {
      success: boolean;
      data?: { status: string; timeSlot: string; rescheduleHistory?: Array<{ changedBy: string }> };
    };
    assert.equal(body.success, true);
    assert.equal(body.data?.status, "rescheduled");
    assert.equal(body.data?.timeSlot, "05:30 PM");
    assert.equal(body.data?.rescheduleHistory?.length, 2);

    // Completed appointment cannot be rescheduled
    await h.doctorService.completeAppointment(h.doctorAId, created.id, {});
    await assert.rejects(
      () =>
        h.doctorService.rescheduleAppointment(
          h.freePatientId,
          created.id,
          { appointmentDate: futureDateYmd(10), timeSlot: "09:00 AM" },
          "patient"
        ),
      ValidationError
    );
  } finally {
    process.env.JWT_ACCESS_SECRET = prevJwtSecret;
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});

test("Doctor Workflow Step 2 (1-13): Lifecycle transitions, availability validation, concurrency slot lock, RBAC, and patient notifications", async () => {
  const prevJwtSecret = process.env.JWT_ACCESS_SECRET;
  process.env.JWT_ACCESS_SECRET =
    prevJwtSecret || "test-access-secret-for-unit-tests";

  const h = makeHarness();

  // Helper to find the next upcoming date matching a given UTC weekday (0=Sun..6=Sat)
  const nextWeekdayYmd = (targetDay: number, minDaysAhead = 2): string => {
    for (let offset = minDaysAhead; offset <= 14; offset++) {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() + offset);
      if (d.getUTCDay() === targetDay) {
        return d.toISOString().slice(0, 10);
      }
    }
    return futureDateYmd(minDaysAhead);
  };

  // Restrict doctorA availability to Mondays & Wednesdays, 09:00 - 17:00
  const docAApp = h.doctorApps.get(h.doctorAId)!.application;
  docAApp.availability = {
    days: ["Monday", "Wednesday"],
    startTime: "09:00",
    endTime: "17:00",
  };

  const mondayDate = nextWeekdayYmd(1, 2);
  const tuesdayDate = nextWeekdayYmd(2, 2);
  const wednesdayDate = nextWeekdayYmd(3, 2);

  // 1 & 13: Doctor accepts pending request and patient receives confirmation notification
  const reqPending = await h.doctorService.requestAppointment(h.freePatientId, {
    appointmentDate: mondayDate,
    timeSlot: "10:00 AM",
    reason: "First trimester check",
  });
  const accepted = await h.doctorService.respondToAppointmentRequest(
    h.doctorAId,
    reqPending.id,
    { action: "accept" }
  );
  assert.equal(accepted.status, "confirmed");
  assert.ok(
    h.notifications.some(
      (n) =>
        n.userId === h.freePatientId &&
        n.type === "APPOINTMENT_UPDATED" &&
        n.title.includes("Confirmed")
    )
  );

  // 9: Cannot accept/reject already confirmed appointment
  await assert.rejects(
    () =>
      h.doctorService.respondToAppointmentRequest(h.doctorAId, reqPending.id, {
        action: "reject",
        rejectionReason: "Too late",
      }),
    ConflictError
  );

  // 2 & 13: Doctor rejects a pending request with optional reason and notifies patient
  const reqToReject = await h.doctorService.requestAppointment(h.premiumPatientId, {
    appointmentDate: wednesdayDate,
    timeSlot: "11:00 AM",
    reason: "Evening request",
  });
  const rejected = await h.doctorService.respondToAppointmentRequest(
    h.doctorAId,
    reqToReject.id,
    { action: "reject", rejectionReason: "Clinic reserved for emergencies at 11 AM." }
  );
  assert.equal(rejected.status, "rejected");
  assert.ok(
    h.notifications.some(
      (n) =>
        n.userId === h.premiumPatientId &&
        n.title.includes("Declined") &&
        n.message.includes("emergencies")
    )
  );

  // 7: Another doctor (doctorB) cannot accept/reschedule/complete/cancel doctorA's appointment
  await assert.rejects(
    () =>
      h.doctorService.respondToAppointmentRequest(h.doctorBId, reqPending.id, {
        action: "accept",
      }),
    ForbiddenError
  );
  await assert.rejects(
    () =>
      h.doctorService.rescheduleAppointment(h.doctorBId, reqPending.id, {
        appointmentDate: wednesdayDate,
        timeSlot: "02:00 PM",
      }),
    ForbiddenError
  );
  await assert.rejects(
    () => h.doctorService.completeAppointment(h.doctorBId, reqPending.id, {}),
    ForbiddenError
  );
  await assert.rejects(
    () => h.doctorService.cancelAppointment(h.doctorBId, reqPending.id, {}, "doctor"),
    ForbiddenError
  );

  // 10: Past dates and unavailable slots (Tuesday or 07:30 PM outside 09:00-17:00) rejected
  await assert.rejects(
    () =>
      h.doctorService.scheduleDoctorAppointment(h.doctorAId, {
        patientId: h.freePatientId,
        appointmentDate: "2020-05-01",
        timeSlot: "10:00 AM",
        appointmentType: "pregnancy_follow_up",
      }),
    ValidationError
  );
  await assert.rejects(
    () =>
      h.doctorService.scheduleDoctorAppointment(h.doctorAId, {
        patientId: h.freePatientId,
        appointmentDate: tuesdayDate,
        timeSlot: "10:00 AM",
        appointmentType: "pregnancy_follow_up",
      }),
    ValidationError
  );
  await assert.rejects(
    () =>
      h.doctorService.scheduleDoctorAppointment(h.doctorAId, {
        patientId: h.freePatientId,
        appointmentDate: wednesdayDate,
        timeSlot: "07:30 PM",
        appointmentType: "pregnancy_follow_up",
      }),
    ValidationError
  );

  // 3, 11, 12: Concurrent scheduling attempts for exact same available slot -> only ONE succeeds!
  const concurrentResults = await Promise.allSettled([
    h.doctorService.scheduleDoctorAppointment(h.doctorAId, {
      patientId: h.freePatientId,
      appointmentDate: wednesdayDate,
      timeSlot: "02:00 PM",
      appointmentType: "routine_antenatal_checkup",
      reason: "Concurrent slot 1",
    }),
    h.doctorService.scheduleDoctorAppointment(h.doctorAId, {
      patientId: h.premiumPatientId,
      appointmentDate: wednesdayDate,
      timeSlot: "02:00 PM",
      appointmentType: "routine_antenatal_checkup",
      reason: "Concurrent slot 2",
    }),
  ]);
  const fulfilledCount = concurrentResults.filter(
    (r) => r.status === "fulfilled"
  ).length;
  const rejectedCount = concurrentResults.filter(
    (r) => r.status === "rejected"
  ).length;
  assert.equal(fulfilledCount, 1);
  assert.equal(rejectedCount, 1);
  const loser = concurrentResults.find((r) => r.status === "rejected") as PromiseRejectedResult;
  assert.ok(loser.reason instanceof ConflictError);

  const scheduledOk = (
    concurrentResults.find((r) => r.status === "fulfilled") as PromiseFulfilledResult<
      Awaited<ReturnType<typeof h.doctorService.scheduleDoctorAppointment>>
    >
  ).value;

  // 4 & 10 & 13: Reschedule rejects unavailable slot (Tuesday) and accepts valid Wednesday 03:30 PM
  await assert.rejects(
    () =>
      h.doctorService.rescheduleAppointment(h.doctorAId, reqPending.id, {
        appointmentDate: tuesdayDate,
        timeSlot: "03:30 PM",
      }),
    ValidationError
  );
  const rescheduledOk = await h.doctorService.rescheduleAppointment(
    h.doctorAId,
    reqPending.id,
    {
      appointmentDate: wednesdayDate,
      timeSlot: "03:30 PM",
      reason: "Moved to afternoon slot",
    },
    "doctor"
  );
  assert.equal(rescheduledOk.status, "rescheduled");
  assert.equal(rescheduledOk.rescheduleHistory?.length, 1);

  // 5, 6, 9, 13: Complete an appointment (blocks double-complete and blocks completing pending/cancelled)
  const completedOk = await h.doctorService.completeAppointment(
    h.doctorAId,
    rescheduledOk.id,
    { consultationNotes: "Normal fetal heart rate." }
  );
  assert.equal(completedOk.status, "completed");
  assert.ok(
    h.notifications.some(
      (n) =>
        n.userId === h.freePatientId &&
        n.title.includes("Consultation Completed")
    )
  );

  // Double-complete & cancelling already-completed rejected
  await assert.rejects(
    () => h.doctorService.completeAppointment(h.doctorAId, completedOk.id, {}),
    ConflictError
  );
  await assert.rejects(
    () =>
      h.doctorService.cancelAppointment(
        h.doctorAId,
        completedOk.id,
        { cancelReason: "Too late" },
        "doctor"
      ),
    ValidationError
  );

  // Cannot complete a pending request directly
  const stillPending = await h.doctorService.requestAppointment(h.freePatientId, {
    appointmentDate: mondayDate,
    timeSlot: "04:00 PM",
    reason: "Pending request check",
  });
  await assert.rejects(
    () => h.doctorService.completeAppointment(h.doctorAId, stillPending.id, {}),
    ValidationError
  );

  // 6 & 13: Cancel eligible appointment notifies patient, and double-cancel rejected
  const cancelledApt = await h.doctorService.cancelAppointment(
    h.doctorAId,
    scheduledOk.id,
    { cancelReason: "Doctor called for emergency" },
    "doctor"
  );
  assert.equal(cancelledApt.status, "cancelled");
  assert.ok(
    h.notifications.some(
      (n) => n.userId === scheduledOk.patientId && n.title.includes("Appointment Cancelled")
    )
  );
  await assert.rejects(
    () => h.doctorService.cancelAppointment(h.doctorAId, scheduledOk.id, {}, "doctor"),
    ValidationError
  );

  // 8: HTTP route rejects patient token calling doctor-only endpoints (403)
  const controller = new DoctorController(h.doctorService);
  const testApp = express();
  testApp.use(express.json());
  testApp.patch(
    "/api/doctor/appointments/:appointmentId/respond",
    authenticate,
    authorizeRoles("doctor"),
    validateParams(appointmentIdParamSchema),
    validateBody(respondAppointmentRequestSchema),
    controller.respondToAppointmentRequest
  );
  testApp.post(
    "/api/doctor/appointments/doctor-schedule",
    authenticate,
    authorizeRoles("doctor"),
    validateBody(doctorScheduleAppointmentSchema),
    controller.scheduleDoctorAppointment
  );
  testApp.patch(
    "/api/doctor/appointments/:appointmentId/complete",
    authenticate,
    authorizeRoles("doctor"),
    validateParams(appointmentIdParamSchema),
    controller.completeAppointment
  );
  testApp.use(errorMiddleware);

  const server = http.createServer(testApp);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr === "object");
  const base = `http://127.0.0.1:${addr.port}/api`;

  try {
    const patientToken = generateAccessToken(h.freePatientId, "user");

    const r1 = await fetch(
      `${base}/doctor/appointments/${stillPending.id}/respond`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${patientToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "accept" }),
      }
    );
    assert.equal(r1.status, 403);

    const r2 = await fetch(`${base}/doctor/appointments/doctor-schedule`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${patientToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        patientId: h.freePatientId,
        appointmentDate: mondayDate,
        timeSlot: "09:00 AM",
        appointmentType: "pregnancy_follow_up",
      }),
    });
    assert.equal(r2.status, 403);

    const r3 = await fetch(
      `${base}/doctor/appointments/${stillPending.id}/complete`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${patientToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      }
    );
    assert.equal(r3.status, 403);
  } finally {
    process.env.JWT_ACCESS_SECRET = prevJwtSecret;
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});
