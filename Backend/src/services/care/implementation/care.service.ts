import "reflect-metadata";
import { injectable, inject } from "inversify";
import path from "node:path";

import { TYPES } from "../../../container/types.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import {
  AppError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../../shared/errors/AppError.js";
import { logger } from "../../../shared/logger/logger.js";
import {
  generateS3Key,
  validateMedicalRecordFile,
} from "../../../utils/s3Upload.js";
import { toAppointmentDTO } from "../../../mapper/doctor.mapper.js";
import {
  toConsultationNoteDTO,
  toFollowUpRecommendationDTO,
  toPrescriptionDTO,
} from "../../../mapper/care.mapper.js";
import { RecordVisibility } from "../../../models/appointment.model.js";
import {
  FollowUpStatus,
  IFollowUpRecommendationDocument,
} from "../../../models/followUpRecommendation.model.js";
import { PrescriptionStatus } from "../../../models/prescription.model.js";
import type { ICareRepository } from "../../../repositories/care/interface/ICare.repository.js";
import type { IPrimaryDoctorRepository } from "../../../repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js";
import type { IAppointmentRepository } from "../../../repositories/appointment/interface/IAppointment.repository.js";
import type { IDoctorRepository } from "../../../repositories/doctor/interface/IDoctor.repository.js";
import type { ITestRecordRepository } from "../../../repositories/testRecord/interface/ITestRecord.repository.js";
import type { IScheduleRepository } from "../../../repositories/schedule/interface/ISchedule.repository.js";
import type { IUserRepository } from "../../../repositories/auth/interface/IUser.repository.js";
import type { IStorageService } from "../../storage/interface/IStorage.service.js";
import type { UploadedMedicalFile } from "../../medicalRecord/interface/IMedicalRecord.service.js";
import type {
  CareRequester,
  ICareService,
  PrescriptionDocumentStreamDTO,
} from "../interface/ICare.service.js";
import {
  CareDoctorSummaryDTO,
  CareHistoryItemDTO,
  ConsultationNoteDTO,
  CreateConsultationNoteDTO,
  CreateFollowUpDTO,
  CreatePrescriptionDTO,
  FollowUpRecommendationDTO,
  PatientCareOverviewDTO,
  PrescriptionDTO,
  UpdateConsultationNoteDTO,
  UpdateFollowUpDTO,
  UpdatePrescriptionDTO,
} from "../../../dtos/care.dto.js";
import { AppointmentDTO, VerifiedDoctorDTO } from "../../../dtos/doctor.dto.js";

const extractId = (ref: unknown): string => {
  if (typeof ref === "object" && ref !== null && "_id" in ref) {
    return String((ref as { _id: unknown })._id);
  }
  return String(ref ?? "");
};

const parseDateOnlyUTC = (dateStr: string): Date =>
  new Date(`${dateStr}T00:00:00.000Z`);

const toDateYmdUTC = (d: Date): string => d.toISOString().slice(0, 10);

const buildFollowUpScheduleTitle = (title: string): string => {
  const clean = title.trim();
  const prefixed = clean.toLowerCase().startsWith("follow-up")
    ? clean
    : `Follow-Up: ${clean}`;
  return prefixed.length > 100
    ? prefixed.slice(0, 97).trimEnd() + "..."
    : prefixed;
};

@injectable()
export class CareService implements ICareService {
  constructor(
    @inject(TYPES.CareRepository)
    private careRepository: ICareRepository,

    @inject(TYPES.PrimaryDoctorRepository)
    private primaryDoctorRepository: IPrimaryDoctorRepository,

    @inject(TYPES.AppointmentRepository)
    private appointmentRepository: IAppointmentRepository,

    @inject(TYPES.DoctorRepository)
    private doctorRepository: IDoctorRepository,

    @inject(TYPES.TestRecordRepository)
    private testRecordRepository: ITestRecordRepository,

    @inject(TYPES.ScheduleRepository)
    private scheduleRepository: IScheduleRepository,

    @inject(TYPES.UserRepository)
    private userRepository: IUserRepository,

    @inject(TYPES.StorageService)
    private storageService: IStorageService
  ) {}

  // ── Shared Authorization & Schedule Sync Helpers ─────────
  private async verifyDoctorPatientAccess(
    doctorId: string,
    patientId: string
  ): Promise<void> {
    const activePrimary =
      await this.primaryDoctorRepository.findActiveRelationship(patientId);
    if (activePrimary && extractId(activePrimary.doctorId) === doctorId) {
      return;
    }

    const appointments =
      await this.appointmentRepository.findDoctorAppointments(doctorId);
    const hasAppointment = appointments.some(
      (apt) =>
        extractId(apt.patientId) === patientId &&
        (apt.status === "scheduled" || apt.status === "completed")
    );

    if (!hasAppointment) {
      throw new ForbiddenError(HttpResponse.CARE_ACCESS_DENIED);
    }
  }

  private async ensurePatientExists(patientId: string): Promise<void> {
    const patient = await this.userRepository.findById(patientId);
    if (!patient) {
      throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
    }
  }

  private async getDoctorApplicationId(
    doctorId: string
  ): Promise<string | null> {
    const doctorApp = await this.doctorRepository
      .findApplicationByUserId(doctorId)
      .catch(() => null);
    return doctorApp?.application?._id?.toString() ?? null;
  }

  private async verifyLinkedIds(
    patientId: string,
    refs: {
      appointmentId?: string | null;
      testRecordId?: string | null;
      consultationNoteId?: string | null;
    }
  ): Promise<void> {
    if (refs.appointmentId) {
      const apt = await this.appointmentRepository.findAppointmentById(
        refs.appointmentId
      );
      if (!apt || extractId(apt.patientId) !== patientId) {
        throw new ValidationError(
          "Selected appointment does not belong to this patient."
        );
      }
    }

    if (refs.testRecordId) {
      const test = await this.testRecordRepository.findById(refs.testRecordId);
      if (!test || extractId(test.patientId) !== patientId) {
        throw new ValidationError(
          "Selected test record does not belong to this patient."
        );
      }
    }

    if (refs.consultationNoteId) {
      const note = await this.careRepository.findConsultationById(
        refs.consultationNoteId,
        { patientId }
      );
      if (!note) {
        throw new ValidationError(
          "Selected consultation note does not belong to this patient."
        );
      }
    }
  }

  private async syncFollowUpScheduleItem(
    existingScheduleId: string | undefined | null,
    patientId: string,
    params: {
      title: string;
      description?: string;
      recommendedDate?: Date | null;
      status: FollowUpStatus;
      visibility: RecordVisibility;
      reminder: { enabled: boolean; reminderTime?: string };
      resetReminderDelivery?: boolean;
    }
  ): Promise<string | null> {
    const isShared = params.visibility === "shared_with_patient";
    const scheduleDate = params.recommendedDate
      ? toDateYmdUTC(params.recommendedDate)
      : null;

    // Never leave active reminders for private or cancelled recommendations
    if (!isShared || params.status === "cancelled") {
      if (existingScheduleId) {
        await this.scheduleRepository
          .deleteItem(existingScheduleId, patientId)
          .catch((err) =>
            logger.warn("[CareService] Failed to delete follow-up schedule item", {
              existingScheduleId,
              error: err,
            })
          );
      }
      return null;
    }

    // If marked completed and an existing linked schedule item exists -> mark completed
    if (params.status === "completed") {
      if (existingScheduleId) {
        await this.scheduleRepository
          .setCompleted(existingScheduleId, patientId, true)
          .catch(() => {});
      }
      return existingScheduleId ?? null;
    }

    const shouldHaveSchedule =
      Boolean(scheduleDate) &&
      (params.status === "scheduled" || params.reminder.enabled);

    if (!shouldHaveSchedule) {
      if (existingScheduleId) {
        await this.scheduleRepository
          .deleteItem(existingScheduleId, patientId)
          .catch(() => {});
      }
      return null;
    }

    const reminderPayload = {
      enabled: params.reminder.enabled,
      reminderTime: params.reminder.enabled
        ? params.reminder.reminderTime || "09:00"
        : undefined,
    };

    if (existingScheduleId) {
      const updated = await this.scheduleRepository.updateItem(
        existingScheduleId,
        patientId,
        {
          title: buildFollowUpScheduleTitle(params.title),
          category: "follow_up",
          date: scheduleDate!,
          notes: params.description?.trim() || undefined,
          reminder: reminderPayload,
          resetReminderDelivery: params.resetReminderDelivery,
        }
      );
      if (updated) {
        await this.scheduleRepository
          .setCompleted(existingScheduleId, patientId, false)
          .catch(() => {});
        return existingScheduleId;
      }
    }

    const created = await this.scheduleRepository.createitem({
      userId: patientId,
      title: buildFollowUpScheduleTitle(params.title),
      category: "follow_up",
      date: scheduleDate!,
      notes: params.description?.trim() || undefined,
      reminder: reminderPayload,
      recurrence: { frequency: "none" },
      source: "doctor",
    });

    return created._id.toString();
  }

  // ── Patient Care Overview (Aggregated Read-Only + Patient Follow-up Actions) ──
  async getPatientCareOverview(
    patientId: string
  ): Promise<PatientCareOverviewDTO> {
    const [
      activePrimaryRel,
      pendingPrimaryRel,
      rawAppointments,
      sharedConsultations,
      sharedPrescriptions,
      sharedFollowUps,
      completedTestsResult,
    ] = await Promise.all([
      this.primaryDoctorRepository.findActiveRelationship(patientId),
      this.primaryDoctorRepository.findPendingRelationship(patientId),
      this.appointmentRepository.findPatientAppointments(patientId),
      this.careRepository.findConsultationsForPatientShared(patientId),
      this.careRepository.findPrescriptionsForPatientShared(patientId),
      this.careRepository.findFollowUpsForPatientShared(patientId),
      this.testRecordRepository.findPaginated({
        page: 1,
        limit: 50,
        patientId,
        bucket: "completed",
        sort: "newest",
      }),
    ]);

    const patientAppointments: AppointmentDTO[] = rawAppointments.map((apt) =>
      toAppointmentDTO(apt, { forPatient: true })
    );

    const startOfToday = new Date();
    startOfToday.setUTCHours(0, 0, 0, 0);

    const upcomingAppointments = patientAppointments
      .filter(
        (apt) =>
          apt.status === "scheduled" &&
          new Date(apt.appointmentDate).getTime() >= startOfToday.getTime()
      )
      .sort(
        (a, b) =>
          new Date(a.appointmentDate).getTime() -
            new Date(b.appointmentDate).getTime() ||
          a.timeSlot.localeCompare(b.timeSlot)
      );

    // Primary doctor + next upcoming appointment with that doctor
    let primaryDoctor: CareDoctorSummaryDTO | null = null;
    if (activePrimaryRel && activePrimaryRel.doctorApplicationId) {
      const docApp = activePrimaryRel.doctorApplicationId as unknown as {
        _id?: unknown;
        fullName: string;
        specialization: string;
        qualification?: string;
        experience?: number;
        consultationFee?: number;
        clinicName: string;
        clinicAddress?: string;
        profileImage?: string;
        availability?: VerifiedDoctorDTO["availability"];
      };
      const docUser = activePrimaryRel.doctorId as unknown as {
        _id?: unknown;
        name?: string;
        phone?: string;
      };
      const docUserId = docUser?._id
        ? docUser._id.toString()
        : extractId(activePrimaryRel.doctorId);

      primaryDoctor = {
        id: docApp._id ? docApp._id.toString() : "",
        userId: docUserId,
        name: docUser?.name || docApp.fullName,
        fullName: docApp.fullName,
        specialization: docApp.specialization,
        qualification: docApp.qualification || "",
        experience: docApp.experience || 0,
        clinicName: docApp.clinicName,
        clinicAddress: docApp.clinicAddress || "",
        profileImage: docApp.profileImage,
        phone: docUser?.phone,
        availability: docApp.availability,
        consultationFee: docApp.consultationFee,
        isPrimary: true,
        relationshipStatus: "active",
        upcomingAppointment:
          upcomingAppointments.find((apt) => apt.doctorId === docUserId) ?? null,
      };
    }

    let pendingPrimaryDoctor: PatientCareOverviewDTO["pendingPrimaryDoctor"] =
      null;
    if (!primaryDoctor && pendingPrimaryRel && pendingPrimaryRel.doctorApplicationId) {
      const docApp = pendingPrimaryRel.doctorApplicationId as unknown as {
        _id?: unknown;
        fullName: string;
        specialization: string;
        qualification?: string;
        experience?: number;
        consultationFee?: number;
        clinicName: string;
        clinicAddress?: string;
        profileImage?: string;
        availability?: VerifiedDoctorDTO["availability"];
      };
      const docUser = pendingPrimaryRel.doctorId as unknown as {
        _id?: unknown;
        name?: string;
        phone?: string;
      };
      const docUserId = docUser?._id
        ? docUser._id.toString()
        : extractId(pendingPrimaryRel.doctorId);

      pendingPrimaryDoctor = {
        relationshipId: pendingPrimaryRel._id.toString(),
        requestedAt: pendingPrimaryRel.requestedAt.toISOString(),
        doctor: {
          id: docApp._id ? docApp._id.toString() : "",
          userId: docUserId,
          name: docUser?.name || docApp.fullName,
          fullName: docApp.fullName,
          specialization: docApp.specialization,
          qualification: docApp.qualification || "",
          experience: docApp.experience || 0,
          registrationNumber: "",
          consultationFee: docApp.consultationFee || 0,
          clinicName: docApp.clinicName,
          clinicAddress: docApp.clinicAddress || "",
          profileImage: docApp.profileImage,
          availability: docApp.availability ?? {
            days: [],
            startTime: "",
            endTime: "",
          },
          isVerified: true,
          phone: docUser?.phone,
        },
      };
    }

    // Other treating doctors (scheduled/completed appointments, excluding active primary doctor)
    const treatingDoctorMap = new Map<string, CareDoctorSummaryDTO>();
    for (const apt of patientAppointments) {
      if (apt.status === "cancelled" || !apt.doctor) continue;
      if (primaryDoctor && apt.doctor.userId === primaryDoctor.userId) continue;
      if (treatingDoctorMap.has(apt.doctor.userId)) continue;

      treatingDoctorMap.set(apt.doctor.userId, {
        id: apt.doctor.id,
        userId: apt.doctor.userId,
        name: apt.doctor.name,
        fullName: apt.doctor.fullName,
        specialization: apt.doctor.specialization,
        qualification: apt.doctor.qualification,
        experience: apt.doctor.experience,
        clinicName: apt.doctor.clinicName,
        clinicAddress: apt.doctor.clinicAddress,
        profileImage: apt.doctor.profileImage,
        phone: apt.doctor.phone,
        availability: apt.doctor.availability,
        consultationFee: apt.doctor.consultationFee,
        isPrimary: false,
        relationshipStatus: "treating",
        upcomingAppointment:
          upcomingAppointments.find((u) => u.doctorId === apt.doctor!.userId) ??
          null,
      });
    }

    const consultationNotes = sharedConsultations.map((note) =>
      toConsultationNoteDTO(note, { includePrivateNotes: false })
    );
    const prescriptionDTOs = sharedPrescriptions.map(toPrescriptionDTO);
    const activePrescriptions = prescriptionDTOs.filter(
      (p) => p.status === "active"
    );
    const historicalPrescriptions = prescriptionDTOs.filter(
      (p) => p.status === "completed" || p.status === "cancelled"
    );
    const followUpRecommendations = sharedFollowUps.map(
      toFollowUpRecommendationDTO
    );

    // Unified Care History Timeline built dynamically from patient-visible records
    const careHistory: CareHistoryItemDTO[] = [];

    for (const apt of patientAppointments) {
      if (apt.status !== "completed") continue;
      const dateStr = (
        apt.completedAt ||
        apt.appointmentDate ||
        apt.createdAt
      ).toISOString();
      careHistory.push({
        id: `apt-${apt.id}`,
        eventType: "consultation_completed",
        title: `Completed ${apt.appointmentType === "follow_up" ? "Follow-up Visit" : apt.appointmentType === "antenatal_checkup" ? "Antenatal Checkup" : "Consultation"}`,
        date: dateStr,
        providerName: apt.doctorName || "Attending Doctor",
        providerSpecialization: apt.doctorSpecialization,
        description:
          apt.consultationNotes ||
          apt.reason ||
          `Completed visit at ${apt.doctorClinicName || "clinic"}.`,
        status: "completed",
        sourceId: apt.id,
        linkTarget: "appointments",
      });
    }

    for (const note of consultationNotes) {
      careHistory.push({
        id: `note-${note.id}`,
        eventType: "consultation_note",
        title: note.diagnosis
          ? `Consultation Summary: ${note.diagnosis}`
          : "Shared Consultation Summary",
        date: note.consultationDate,
        providerName: note.doctorName || "Attending Doctor",
        providerSpecialization: note.doctorSpecialization,
        description: note.summary,
        status: "shared_with_patient",
        sourceId: note.id,
        linkTarget: "care_consultations",
      });
    }

    for (const rx of prescriptionDTOs) {
      const medsLabel = rx.medications
        .map((m) => `${m.medicationName} (${m.dosage})`)
        .slice(0, 3)
        .join(", ");
      careHistory.push({
        id: `rx-${rx.id}`,
        eventType: "prescription",
        title: `Prescription (${rx.medications.length} medication${rx.medications.length === 1 ? "" : "s"})`,
        date: rx.prescriptionDate,
        providerName: rx.doctorName || "Prescribing Doctor",
        providerSpecialization: rx.doctorSpecialization,
        description: medsLabel || rx.generalInstructions || "Shared prescription.",
        status: rx.status,
        sourceId: rx.id,
        linkTarget: "care_prescriptions",
      });
    }

    for (const testDoc of completedTestsResult.items) {
      const docName =
        typeof testDoc.doctorId === "object" &&
        testDoc.doctorId !== null &&
        "name" in testDoc.doctorId
          ? String((testDoc.doctorId as { name?: string }).name || "Ordered Doctor")
          : "Ordered Doctor";

      const isResults = testDoc.status === "results_available";
      careHistory.push({
        id: `test-${testDoc._id.toString()}`,
        eventType: isResults ? "test_results" : "test_completed",
        title: isResults
          ? `Test Results Shared: ${testDoc.testName}`
          : `Test Completed: ${testDoc.testName}`,
        date: testDoc.testDate.toISOString(),
        providerName: docName,
        description:
          testDoc.resultsSummary ||
          `Performed at ${testDoc.hospitalName}.`,
        status: testDoc.status,
        sourceId: testDoc._id.toString(),
        linkTarget: "tests",
      });
    }

    for (const fu of followUpRecommendations) {
      careHistory.push({
        id: `fu-${fu.id}`,
        eventType: "follow_up",
        title: `Follow-Up: ${fu.title}`,
        date: fu.completedAt || fu.recommendedDate || fu.sharedAt || fu.createdAt,
        providerName: fu.doctorName || "Attending Doctor",
        providerSpecialization: fu.doctorSpecialization,
        description:
          fu.description ||
          (fu.timeframe ? `Recommended timeframe: ${fu.timeframe}` : "Follow-up guidance."),
        status: fu.status,
        sourceId: fu.id,
        linkTarget: "care_follow_ups",
      });
    }

    careHistory.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    return {
      primaryDoctor,
      pendingPrimaryDoctor,
      otherTreatingDoctors: Array.from(treatingDoctorMap.values()),
      upcomingAppointments,
      consultationNotes,
      prescriptions: {
        active: activePrescriptions,
        historical: historicalPrescriptions,
      },
      followUpRecommendations,
      careHistory,
    };
  }

  async getSharedConsultationForPatient(
    patientId: string,
    consultationId: string
  ): Promise<ConsultationNoteDTO> {
    const doc = await this.careRepository.findConsultationById(consultationId, {
      patientId,
      sharedOnly: true,
    });
    if (!doc) {
      throw new NotFoundError(HttpResponse.CARE_CONSULTATION_NOT_FOUND);
    }
    return toConsultationNoteDTO(doc, { includePrivateNotes: false });
  }

  async getSharedPrescriptionForPatient(
    patientId: string,
    prescriptionId: string
  ): Promise<PrescriptionDTO> {
    const doc = await this.careRepository.findPrescriptionById(prescriptionId, {
      patientId,
      sharedPublishedOnly: true,
    });
    if (!doc) {
      throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
    }
    return toPrescriptionDTO(doc);
  }

  async completeFollowUpAsPatient(
    patientId: string,
    followUpId: string
  ): Promise<FollowUpRecommendationDTO> {
    const existing = await this.careRepository.findFollowUpById(followUpId, {
      patientId,
      sharedOnly: true,
    });
    if (!existing) {
      throw new NotFoundError(HttpResponse.CARE_FOLLOWUP_NOT_FOUND);
    }
    if (existing.status === "cancelled") {
      throw new ValidationError(
        "Cancelled follow-up recommendations cannot be completed."
      );
    }

    if (existing.scheduleItemId) {
      await this.scheduleRepository
        .setCompleted(existing.scheduleItemId.toString(), patientId, true)
        .catch(() => {});
    }

    const updated = await this.careRepository.updateFollowUpById(followUpId, {
      status: "completed",
      completedAt: new Date(),
    });
    if (!updated) {
      throw new NotFoundError(HttpResponse.CARE_FOLLOWUP_NOT_FOUND);
    }

    return toFollowUpRecommendationDTO(updated);
  }

  async scheduleFollowUpAsPatient(
    patientId: string,
    followUpId: string
  ): Promise<FollowUpRecommendationDTO> {
    const existing = await this.careRepository.findFollowUpById(followUpId, {
      patientId,
      sharedOnly: true,
    });
    if (!existing) {
      throw new NotFoundError(HttpResponse.CARE_FOLLOWUP_NOT_FOUND);
    }
    if (existing.status === "cancelled" || existing.status === "completed") {
      throw new ValidationError(
        `Follow-up recommendations with status "${existing.status}" cannot be scheduled.`
      );
    }

    const fallbackDate =
      existing.recommendedDate ??
      new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const nextReminder = {
      enabled: existing.reminder?.enabled ?? true,
      reminderTime: existing.reminder?.reminderTime || "09:00",
    };

    const nextScheduleItemId = await this.syncFollowUpScheduleItem(
      existing.scheduleItemId?.toString(),
      patientId,
      {
        title: existing.title,
        description: existing.description,
        recommendedDate: fallbackDate,
        status: "scheduled",
        visibility: existing.visibility,
        reminder: nextReminder,
        resetReminderDelivery: true,
      }
    );

    const updated = await this.careRepository.updateFollowUpById(followUpId, {
      status: "scheduled",
      recommendedDate: fallbackDate,
      reminder: nextReminder,
      scheduleItemId: nextScheduleItemId,
    });
    if (!updated) {
      throw new NotFoundError(HttpResponse.CARE_FOLLOWUP_NOT_FOUND);
    }

    return toFollowUpRecommendationDTO(updated);
  }

  // ── Prescription Document Access (Patient + Authorized Doctor) ──
  private async findAuthorizedPrescriptionForFile(
    requester: CareRequester,
    prescriptionId: string
  ) {
    if (requester.role === "user") {
      const rx = await this.careRepository.findPrescriptionById(prescriptionId, {
        patientId: requester.userId,
        sharedPublishedOnly: true,
      });
      if (!rx) {
        throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
      }
      return rx;
    }

    if (requester.role === "doctor") {
      const rx = await this.careRepository.findPrescriptionById(prescriptionId);
      if (!rx) {
        throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
      }
      if (extractId(rx.doctorId) !== requester.userId) {
        await this.verifyDoctorPatientAccess(
          requester.userId,
          extractId(rx.patientId)
        );
      }
      return rx;
    }

    throw new ForbiddenError(HttpResponse.CARE_ACCESS_DENIED);
  }

  async getPrescriptionDocumentFile(
    requester: CareRequester,
    prescriptionId: string
  ): Promise<PrescriptionDocumentStreamDTO> {
    const rx = await this.findAuthorizedPrescriptionForFile(
      requester,
      prescriptionId
    );
    if (!rx.document?.fileKey) {
      throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_DOC_NOT_FOUND);
    }

    try {
      const stored = await this.storageService.getPrivateObjectStream(
        rx.document.fileKey,
        rx.document.storageProvider
      );

      return {
        stream: stored.stream,
        mimeType: rx.document.mimeType,
        fileName: rx.document.originalFileName || rx.document.fileName,
        fileSize: stored.contentLength ?? rx.document.fileSize,
      };
    } catch (error) {
      logger.error("[CareService] Failed to fetch prescription document", {
        prescriptionId,
        error,
      });
      throw new NotFoundError(HttpResponse.MEDICAL_RECORD_FILE_MISSING);
    }
  }

  async getPrescriptionDocumentSignedUrl(
    requester: CareRequester,
    prescriptionId: string,
    disposition: "inline" | "attachment"
  ): Promise<{ url: string; expiresIn: number }> {
    const rx = await this.findAuthorizedPrescriptionForFile(
      requester,
      prescriptionId
    );
    if (!rx.document?.fileKey) {
      throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_DOC_NOT_FOUND);
    }

    const fileName = rx.document.originalFileName || rx.document.fileName;
    const safeAscii = fileName.replace(/["\r\n\\]/g, "_") || "prescription";
    const expiresIn = 120;

    const url = await this.storageService.getSignedUrl(
      rx.document.fileKey,
      {
        expiresIn,
        contentDisposition: `${disposition}; filename="${safeAscii}"; filename*=UTF-8''${encodeURIComponent(safeAscii)}`,
        contentType: rx.document.mimeType,
      },
      rx.document.storageProvider
    );

    if (!url || rx.document.storageProvider === "local") {
      throw new AppError(
        "Signed URLs are only available when cloud storage is enabled.",
        HttpStatus.BAD_REQUEST
      );
    }

    return { url, expiresIn };
  }

  // ── Doctor Consultation Notes ───────────────────────────
  async getDoctorConsultations(
    doctorId: string,
    filters?: { patientId?: string; visibility?: RecordVisibility }
  ): Promise<ConsultationNoteDTO[]> {
    if (filters?.patientId) {
      await this.verifyDoctorPatientAccess(doctorId, filters.patientId);
    }
    const items = await this.careRepository.findConsultationsForDoctor(
      doctorId,
      filters
    );
    return items.map((doc) =>
      toConsultationNoteDTO(doc, { includePrivateNotes: true })
    );
  }

  async createConsultationNote(
    doctorId: string,
    dto: CreateConsultationNoteDTO
  ): Promise<ConsultationNoteDTO> {
    await this.ensurePatientExists(dto.patientId);
    await this.verifyDoctorPatientAccess(doctorId, dto.patientId);
    await this.verifyLinkedIds(dto.patientId, {
      appointmentId: dto.appointmentId,
    });

    const visibility: RecordVisibility = dto.visibility ?? "private";
    const isShared = visibility === "shared_with_patient";
    const doctorApplicationId = await this.getDoctorApplicationId(doctorId);

    const created = await this.careRepository.createConsultationNote({
      patientId: dto.patientId,
      doctorId,
      doctorApplicationId,
      appointmentId: dto.appointmentId,
      consultationDate: parseDateOnlyUTC(dto.consultationDate),
      summary: dto.summary.trim(),
      symptomsOrConcerns: dto.symptomsOrConcerns?.trim() || undefined,
      diagnosis: dto.diagnosis?.trim() || undefined,
      treatmentPlan: dto.treatmentPlan?.trim() || undefined,
      recommendations: dto.recommendations?.trim() || undefined,
      patientInstructions: dto.patientInstructions?.trim() || undefined,
      privateNotes: dto.privateNotes?.trim() || undefined,
      visibility,
      sharedAt: isShared ? new Date() : null,
      sharedBy: isShared ? doctorId : null,
    });

    return toConsultationNoteDTO(created, { includePrivateNotes: true });
  }

  async updateConsultationNote(
    doctorId: string,
    consultationId: string,
    dto: UpdateConsultationNoteDTO
  ): Promise<ConsultationNoteDTO> {
    const existing = await this.careRepository.findConsultationById(
      consultationId
    );
    if (!existing) {
      throw new NotFoundError(HttpResponse.CARE_CONSULTATION_NOT_FOUND);
    }

    const patientId = extractId(existing.patientId);
    if (extractId(existing.doctorId) !== doctorId) {
      await this.verifyDoctorPatientAccess(doctorId, patientId);
    }

    if (dto.appointmentId) {
      await this.verifyLinkedIds(patientId, {
        appointmentId: dto.appointmentId,
      });
    }

    const nextVisibility = dto.visibility ?? existing.visibility;
    let sharedAtUpdate: Date | null | undefined;
    let sharedByUpdate: string | null | undefined;
    if (dto.visibility !== undefined) {
      if (dto.visibility === "shared_with_patient") {
        sharedAtUpdate = existing.sharedAt ?? new Date();
        sharedByUpdate = doctorId;
      } else {
        sharedAtUpdate = null;
        sharedByUpdate = null;
      }
    }

    const normalizeNullable = (val?: string | null) =>
      val === null ? null : val !== undefined ? val.trim() || null : undefined;

    const updated = await this.careRepository.updateConsultationById(
      consultationId,
      {
        appointmentId: dto.appointmentId,
        consultationDate: dto.consultationDate
          ? parseDateOnlyUTC(dto.consultationDate)
          : undefined,
        summary: dto.summary?.trim(),
        symptomsOrConcerns: normalizeNullable(dto.symptomsOrConcerns),
        diagnosis: normalizeNullable(dto.diagnosis),
        treatmentPlan: normalizeNullable(dto.treatmentPlan),
        recommendations: normalizeNullable(dto.recommendations),
        patientInstructions: normalizeNullable(dto.patientInstructions),
        privateNotes: normalizeNullable(dto.privateNotes),
        visibility: nextVisibility,
        sharedAt: sharedAtUpdate,
        sharedBy: sharedByUpdate,
      }
    );

    if (!updated) {
      throw new NotFoundError(HttpResponse.CARE_CONSULTATION_NOT_FOUND);
    }

    return toConsultationNoteDTO(updated, { includePrivateNotes: true });
  }

  async shareConsultationNote(
    doctorId: string,
    consultationId: string
  ): Promise<ConsultationNoteDTO> {
    const existing = await this.careRepository.findConsultationById(
      consultationId
    );
    if (!existing) {
      throw new NotFoundError(HttpResponse.CARE_CONSULTATION_NOT_FOUND);
    }

    const patientId = extractId(existing.patientId);
    if (extractId(existing.doctorId) !== doctorId) {
      await this.verifyDoctorPatientAccess(doctorId, patientId);
    }

    const updated = await this.careRepository.updateConsultationById(
      consultationId,
      {
        visibility: "shared_with_patient",
        sharedAt: existing.sharedAt ?? new Date(),
        sharedBy: doctorId,
      }
    );
    if (!updated) {
      throw new NotFoundError(HttpResponse.CARE_CONSULTATION_NOT_FOUND);
    }

    return toConsultationNoteDTO(updated, { includePrivateNotes: true });
  }

  async deleteConsultationNote(
    doctorId: string,
    consultationId: string
  ): Promise<void> {
    const existing = await this.careRepository.findConsultationById(
      consultationId
    );
    if (!existing) {
      throw new NotFoundError(HttpResponse.CARE_CONSULTATION_NOT_FOUND);
    }

    if (extractId(existing.doctorId) !== doctorId) {
      await this.verifyDoctorPatientAccess(
        doctorId,
        extractId(existing.patientId)
      );
    }

    await this.careRepository.softDeleteConsultationById(consultationId);
  }

  // ── Doctor Prescriptions ────────────────────────────────
  async getDoctorPrescriptions(
    doctorId: string,
    filters?: {
      patientId?: string;
      status?: PrescriptionStatus;
      visibility?: RecordVisibility;
    }
  ): Promise<PrescriptionDTO[]> {
    if (filters?.patientId) {
      await this.verifyDoctorPatientAccess(doctorId, filters.patientId);
    }
    const items = await this.careRepository.findPrescriptionsForDoctor(
      doctorId,
      filters
    );
    return items.map(toPrescriptionDTO);
  }

  async createPrescription(
    doctorId: string,
    dto: CreatePrescriptionDTO
  ): Promise<PrescriptionDTO> {
    await this.ensurePatientExists(dto.patientId);
    await this.verifyDoctorPatientAccess(doctorId, dto.patientId);
    await this.verifyLinkedIds(dto.patientId, {
      appointmentId: dto.appointmentId,
      consultationNoteId: dto.consultationNoteId,
    });

    const status: PrescriptionStatus = dto.status ?? "draft";
    const visibility: RecordVisibility =
      status === "draft" ? "private" : (dto.visibility ?? "private");
    const isShared = visibility === "shared_with_patient";
    const doctorApplicationId = await this.getDoctorApplicationId(doctorId);

    const created = await this.careRepository.createPrescription({
      patientId: dto.patientId,
      doctorId,
      doctorApplicationId,
      appointmentId: dto.appointmentId,
      consultationNoteId: dto.consultationNoteId,
      prescriptionDate: parseDateOnlyUTC(dto.prescriptionDate),
      medications: dto.medications.map((m) => ({
        medicationName: m.medicationName.trim(),
        dosage: m.dosage.trim(),
        frequency: m.frequency.trim(),
        duration: m.duration.trim(),
        instructions: m.instructions?.trim() || undefined,
      })),
      generalInstructions: dto.generalInstructions?.trim() || undefined,
      status,
      visibility,
      sharedAt: isShared ? new Date() : null,
      sharedBy: isShared ? doctorId : null,
    });

    return toPrescriptionDTO(created);
  }

  async updatePrescription(
    doctorId: string,
    prescriptionId: string,
    dto: UpdatePrescriptionDTO
  ): Promise<PrescriptionDTO> {
    const existing = await this.careRepository.findPrescriptionById(
      prescriptionId
    );
    if (!existing) {
      throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
    }

    const patientId = extractId(existing.patientId);
    if (extractId(existing.doctorId) !== doctorId) {
      await this.verifyDoctorPatientAccess(doctorId, patientId);
    }

    await this.verifyLinkedIds(patientId, {
      appointmentId: dto.appointmentId,
      consultationNoteId: dto.consultationNoteId,
    });

    const nextStatus = dto.status ?? existing.status;
    let nextVisibility = dto.visibility ?? existing.visibility;
    if (nextStatus === "draft" && nextVisibility === "shared_with_patient") {
      if (dto.visibility === "shared_with_patient" && !dto.status) {
        throw new ValidationError(
          "Draft prescriptions cannot be shared. Publish to Active first."
        );
      }
      nextVisibility = "private";
    }

    let sharedAtUpdate: Date | null | undefined;
    let sharedByUpdate: string | null | undefined;
    if (nextVisibility === "shared_with_patient" && existing.visibility !== "shared_with_patient") {
      sharedAtUpdate = new Date();
      sharedByUpdate = doctorId;
    } else if (nextVisibility === "private" && existing.visibility === "shared_with_patient") {
      sharedAtUpdate = null;
      sharedByUpdate = null;
    }

    const updated = await this.careRepository.updatePrescriptionById(
      prescriptionId,
      {
        appointmentId: dto.appointmentId,
        consultationNoteId: dto.consultationNoteId,
        prescriptionDate: dto.prescriptionDate
          ? parseDateOnlyUTC(dto.prescriptionDate)
          : undefined,
        medications: dto.medications?.map((m) => ({
          medicationName: m.medicationName.trim(),
          dosage: m.dosage.trim(),
          frequency: m.frequency.trim(),
          duration: m.duration.trim(),
          instructions: m.instructions?.trim() || undefined,
        })),
        generalInstructions:
          dto.generalInstructions === null
            ? null
            : dto.generalInstructions !== undefined
              ? dto.generalInstructions.trim() || null
              : undefined,
        status: nextStatus,
        visibility: nextVisibility,
        sharedAt: sharedAtUpdate,
        sharedBy: sharedByUpdate,
      }
    );

    if (!updated) {
      throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
    }

    return toPrescriptionDTO(updated);
  }

  async sharePrescription(
    doctorId: string,
    prescriptionId: string
  ): Promise<PrescriptionDTO> {
    const existing = await this.careRepository.findPrescriptionById(
      prescriptionId
    );
    if (!existing) {
      throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
    }

    const patientId = extractId(existing.patientId);
    if (extractId(existing.doctorId) !== doctorId) {
      await this.verifyDoctorPatientAccess(doctorId, patientId);
    }

    const nextStatus: PrescriptionStatus =
      existing.status === "draft" ? "active" : existing.status;

    const updated = await this.careRepository.updatePrescriptionById(
      prescriptionId,
      {
        status: nextStatus,
        visibility: "shared_with_patient",
        sharedAt: existing.sharedAt ?? new Date(),
        sharedBy: doctorId,
      }
    );
    if (!updated) {
      throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
    }

    return toPrescriptionDTO(updated);
  }

  async uploadPrescriptionDocument(
    doctorId: string,
    prescriptionId: string,
    file?: UploadedMedicalFile
  ): Promise<PrescriptionDTO> {
    const existing = await this.careRepository.findPrescriptionById(
      prescriptionId
    );
    if (!existing) {
      throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
    }

    const patientId = extractId(existing.patientId);
    if (extractId(existing.doctorId) !== doctorId) {
      await this.verifyDoctorPatientAccess(doctorId, patientId);
    }

    const validation = validateMedicalRecordFile(file);
    if (
      !file ||
      !validation.valid ||
      !validation.normalizedMimeType ||
      !validation.sanitizedFileName
    ) {
      throw new ValidationError(
        validation.error || "Please select a valid PDF, JPG, or PNG file."
      );
    }

    const safePatientId = patientId.replace(/[^a-zA-Z0-9_-]/g, "");
    const fileKey = generateS3Key(
      `prescriptions/${safePatientId}`,
      validation.normalizedMimeType
    );

    const storageProvider = await this.storageService.uploadPrivateObject(
      file.buffer,
      fileKey,
      validation.normalizedMimeType
    );

    const previousDoc = existing.document;
    try {
      const updated = await this.careRepository.setPrescriptionDocument(
        prescriptionId,
        {
          fileName: path.basename(fileKey),
          originalFileName: validation.sanitizedFileName,
          fileKey,
          mimeType: validation.normalizedMimeType,
          fileSize: file.size,
          storageProvider,
          uploadedAt: new Date(),
        }
      );
      if (!updated) {
        throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
      }

      if (previousDoc?.fileKey && previousDoc.fileKey !== fileKey) {
        await this.storageService
          .deleteObjectStrict(previousDoc.fileKey, previousDoc.storageProvider)
          .catch(() => {});
      }

      return toPrescriptionDTO(updated);
    } catch (error) {
      await this.storageService
        .deleteObjectStrict(fileKey, storageProvider)
        .catch(() => {});
      throw error;
    }
  }

  async deletePrescription(
    doctorId: string,
    prescriptionId: string
  ): Promise<void> {
    const existing = await this.careRepository.findPrescriptionById(
      prescriptionId
    );
    if (!existing) {
      throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
    }

    if (extractId(existing.doctorId) !== doctorId) {
      await this.verifyDoctorPatientAccess(
        doctorId,
        extractId(existing.patientId)
      );
    }

    if (existing.document?.fileKey) {
      await this.storageService.deleteObjectStrict(
        existing.document.fileKey,
        existing.document.storageProvider
      );
    }

    await this.careRepository.softDeletePrescriptionById(prescriptionId);
  }

  // ── Doctor Follow-Up Recommendations ──────────────────────
  async getDoctorFollowUps(
    doctorId: string,
    filters?: {
      patientId?: string;
      status?: FollowUpStatus;
      visibility?: RecordVisibility;
    }
  ): Promise<FollowUpRecommendationDTO[]> {
    if (filters?.patientId) {
      await this.verifyDoctorPatientAccess(doctorId, filters.patientId);
    }
    const items = await this.careRepository.findFollowUpsForDoctor(
      doctorId,
      filters
    );
    return items.map(toFollowUpRecommendationDTO);
  }

  async createFollowUp(
    doctorId: string,
    dto: CreateFollowUpDTO
  ): Promise<FollowUpRecommendationDTO> {
    await this.ensurePatientExists(dto.patientId);
    await this.verifyDoctorPatientAccess(doctorId, dto.patientId);
    await this.verifyLinkedIds(dto.patientId, {
      appointmentId: dto.appointmentId,
      testRecordId: dto.testRecordId,
      consultationNoteId: dto.consultationNoteId,
    });

    const status: FollowUpStatus = dto.status ?? "pending";
    const visibility: RecordVisibility = dto.visibility ?? "private";
    const isShared = visibility === "shared_with_patient";
    const recommendedDate = dto.recommendedDate
      ? parseDateOnlyUTC(dto.recommendedDate)
      : null;

    const reminder =
      status === "cancelled"
        ? { enabled: false, reminderTime: undefined }
        : {
            enabled: dto.reminder?.enabled ?? false,
            reminderTime: dto.reminder?.enabled
              ? dto.reminder.reminderTime || "09:00"
              : undefined,
          };

    const doctorApplicationId = await this.getDoctorApplicationId(doctorId);

    const scheduleItemId = await this.syncFollowUpScheduleItem(
      null,
      dto.patientId,
      {
        title: dto.title,
        description: dto.description,
        recommendedDate,
        status,
        visibility,
        reminder,
        resetReminderDelivery: true,
      }
    );

    const created = await this.careRepository.createFollowUp({
      patientId: dto.patientId,
      doctorId,
      doctorApplicationId,
      appointmentId: dto.appointmentId,
      testRecordId: dto.testRecordId,
      consultationNoteId: dto.consultationNoteId,
      scheduleItemId,
      title: dto.title.trim(),
      description: dto.description?.trim() || undefined,
      recommendedDate,
      timeframe: dto.timeframe?.trim() || undefined,
      status,
      visibility,
      sharedAt: isShared ? new Date() : null,
      sharedBy: isShared ? doctorId : null,
      reminder,
    });

    return toFollowUpRecommendationDTO(created);
  }

  private async applyFollowUpUpdate(
    existing: IFollowUpRecommendationDocument,
    doctorId: string,
    dto: UpdateFollowUpDTO
  ): Promise<FollowUpRecommendationDTO> {
    const patientId = extractId(existing.patientId);
    await this.verifyLinkedIds(patientId, {
      appointmentId: dto.appointmentId,
      testRecordId: dto.testRecordId,
      consultationNoteId: dto.consultationNoteId,
    });

    const nextStatus = dto.status ?? existing.status;
    const nextVisibility = dto.visibility ?? existing.visibility;
    const nextTitle = dto.title?.trim() ?? existing.title;
    const nextDescription =
      dto.description === null
        ? undefined
        : dto.description !== undefined
          ? dto.description.trim() || undefined
          : existing.description;

    const nextDate =
      dto.recommendedDate === null
        ? null
        : dto.recommendedDate !== undefined
          ? parseDateOnlyUTC(dto.recommendedDate)
          : (existing.recommendedDate ?? null);

    const nextReminder =
      nextStatus === "cancelled"
        ? { enabled: false, reminderTime: undefined }
        : dto.reminder !== undefined
          ? {
              enabled: dto.reminder.enabled,
              reminderTime: dto.reminder.enabled
                ? dto.reminder.reminderTime ||
                  existing.reminder?.reminderTime ||
                  "09:00"
                : undefined,
            }
          : {
              enabled: Boolean(existing.reminder?.enabled),
              reminderTime: existing.reminder?.reminderTime,
            };

    const existingDateStr = existing.recommendedDate
      ? toDateYmdUTC(existing.recommendedDate)
      : null;
    const nextDateStr = nextDate ? toDateYmdUTC(nextDate) : null;
    const reminderScheduleChanged =
      nextDateStr !== existingDateStr ||
      nextReminder.enabled !== Boolean(existing.reminder?.enabled) ||
      nextReminder.reminderTime !== existing.reminder?.reminderTime;

    const nextScheduleItemId = await this.syncFollowUpScheduleItem(
      existing.scheduleItemId?.toString(),
      patientId,
      {
        title: nextTitle,
        description: nextDescription,
        recommendedDate: nextDate,
        status: nextStatus,
        visibility: nextVisibility,
        reminder: nextReminder,
        resetReminderDelivery: reminderScheduleChanged,
      }
    );

    let sharedAtUpdate: Date | null | undefined;
    let sharedByUpdate: string | null | undefined;
    if (nextVisibility === "shared_with_patient" && existing.visibility !== "shared_with_patient") {
      sharedAtUpdate = new Date();
      sharedByUpdate = doctorId;
    } else if (nextVisibility === "private" && existing.visibility === "shared_with_patient") {
      sharedAtUpdate = null;
      sharedByUpdate = null;
    }

    const completedAt =
      nextStatus === "completed"
        ? (existing.completedAt ?? new Date())
        : nextStatus === "pending" || nextStatus === "scheduled"
          ? null
          : undefined;
    const cancelledAt =
      nextStatus === "cancelled"
        ? (existing.cancelledAt ?? new Date())
        : nextStatus === "pending" || nextStatus === "scheduled"
          ? null
          : undefined;

    const updated = await this.careRepository.updateFollowUpById(
      existing._id.toString(),
      {
        appointmentId: dto.appointmentId,
        testRecordId: dto.testRecordId,
        consultationNoteId: dto.consultationNoteId,
        scheduleItemId: nextScheduleItemId,
        title: nextTitle,
        description:
          dto.description === null
            ? null
            : dto.description !== undefined
              ? dto.description.trim() || null
              : undefined,
        recommendedDate: nextDate,
        timeframe:
          dto.timeframe === null
            ? null
            : dto.timeframe !== undefined
              ? dto.timeframe.trim() || null
              : undefined,
        status: nextStatus,
        visibility: nextVisibility,
        sharedAt: sharedAtUpdate,
        sharedBy: sharedByUpdate,
        reminder: nextReminder,
        completedAt,
        cancelledAt,
      }
    );

    if (!updated) {
      throw new NotFoundError(HttpResponse.CARE_FOLLOWUP_NOT_FOUND);
    }

    return toFollowUpRecommendationDTO(updated);
  }

  async updateFollowUp(
    doctorId: string,
    followUpId: string,
    dto: UpdateFollowUpDTO
  ): Promise<FollowUpRecommendationDTO> {
    const existing = await this.careRepository.findFollowUpById(followUpId);
    if (!existing) {
      throw new NotFoundError(HttpResponse.CARE_FOLLOWUP_NOT_FOUND);
    }

    if (extractId(existing.doctorId) !== doctorId) {
      await this.verifyDoctorPatientAccess(
        doctorId,
        extractId(existing.patientId)
      );
    }

    return await this.applyFollowUpUpdate(existing, doctorId, dto);
  }

  async shareFollowUp(
    doctorId: string,
    followUpId: string
  ): Promise<FollowUpRecommendationDTO> {
    const existing = await this.careRepository.findFollowUpById(followUpId);
    if (!existing) {
      throw new NotFoundError(HttpResponse.CARE_FOLLOWUP_NOT_FOUND);
    }

    if (extractId(existing.doctorId) !== doctorId) {
      await this.verifyDoctorPatientAccess(
        doctorId,
        extractId(existing.patientId)
      );
    }

    return await this.applyFollowUpUpdate(existing, doctorId, {
      visibility: "shared_with_patient",
    });
  }

  async deleteFollowUp(doctorId: string, followUpId: string): Promise<void> {
    const existing = await this.careRepository.findFollowUpById(followUpId);
    if (!existing) {
      throw new NotFoundError(HttpResponse.CARE_FOLLOWUP_NOT_FOUND);
    }

    const patientId = extractId(existing.patientId);
    if (extractId(existing.doctorId) !== doctorId) {
      await this.verifyDoctorPatientAccess(doctorId, patientId);
    }

    if (existing.scheduleItemId) {
      await this.scheduleRepository
        .deleteItem(existing.scheduleItemId.toString(), patientId)
        .catch(() => {});
    }

    await this.careRepository.softDeleteFollowUpById(followUpId);
  }
}
