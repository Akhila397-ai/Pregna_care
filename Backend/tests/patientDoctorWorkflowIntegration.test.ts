import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { Types } from 'mongoose';

import { DoctorService } from '../src/services/doctor/implementation/doctor.service.js';
import { TestRequestService } from '../src/services/testRequest/implementation/testRequest.service.js';
import { CareService } from '../src/services/care/implementation/care.service.js';
import { NotificationService } from '../src/services/notification/implementation/notification.service.js';
import { MedicalRecordService } from '../src/services/medicalRecord/implementation/medicalRecord.service.js';
import type { IUserRepository } from '../src/repositories/auth/interface/IUser.repository.js';
import type { IDoctorRepository } from '../src/repositories/doctor/interface/IDoctor.repository.js';
import type { IPrimaryDoctorRepository } from '../src/repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js';
import type { IAppointmentRepository } from '../src/repositories/appointment/interface/IAppointment.repository.js';
import type { ITestRequestRepository } from '../src/repositories/testRequest/interface/ITestRequest.repository.js';
import type { IMedicalRecordRepository } from '../src/repositories/medicalRecord/interface/IMedicalRecord.repository.js';
import type { ICareRepository } from '../src/repositories/care/interface/ICare.repository.js';
import type { INotificationRepository } from '../src/repositories/notification/interface/INotification.repository.js';
import type { IPushSubscriptionService } from '../src/services/pushSubscription/interface/IPushSubscription.service.js';
import type { IStorageService } from '../src/services/storage/interface/IStorage.service.js';
import type { INotificationDocument } from '../src/models/notification.model.js';
import type { ITestRequestDocument } from '../src/models/testRequest.model.js';
import type { IMedicalRecordDocument } from '../src/models/medicalRecord.model.js';
import type { IFollowUpRecommendationDocument } from '../src/models/followUpRecommendation.model.js';
import type { DoctorApplicationWithUser } from '../src/types/doctor.js';
import type { userData } from '../src/types/user.js';

type StoredUser = userData & { _id: Types.ObjectId };

const createIntegrationHarness = () => {
  const patientId = new Types.ObjectId();
  const otherPatientId = new Types.ObjectId();
  const doctor1Id = new Types.ObjectId();
  const doctor1AppId = new Types.ObjectId();
  const doctor2Id = new Types.ObjectId();
  const doctor2AppId = new Types.ObjectId();

  const users = new Map<string, StoredUser>([
    [
      patientId.toString(),
      {
        _id: patientId,
        name: 'Ananya Nair',
        fullName: 'Ananya Nair',
        email: 'ananya@pregnacare.test',
        password: 'hash',
        role: 'user',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        pushNotificationsEnabled: true,
        onboardingType: 'pregnant',
        isOnboarded: true,
        pregnancyLmpDate: new Date('2026-08-01T00:00:00.000Z'),
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
      },
    ],
    [
      otherPatientId.toString(),
      {
        _id: otherPatientId,
        name: 'Unrelated Patient',
        fullName: 'Unrelated Patient',
        email: 'other@pregnacare.test',
        password: 'hash',
        role: 'user',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        pushNotificationsEnabled: false,
        onboardingType: 'pregnant',
        isOnboarded: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
      },
    ],
    [
      doctor1Id.toString(),
      {
        _id: doctor1Id,
        name: 'Dr. Priya Menon',
        fullName: 'Dr. Priya Menon',
        email: 'priya@pregnacare.test',
        password: 'hash',
        role: 'doctor',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: null,
        isOnboarded: true,
      },
    ],
    [
      doctor2Id.toString(),
      {
        _id: doctor2Id,
        name: 'Dr. Neha Kapoor',
        fullName: 'Dr. Neha Kapoor',
        email: 'neha@pregnacare.test',
        password: 'hash',
        role: 'doctor',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: null,
        isOnboarded: true,
      },
    ],
  ]);

  const makeDoctorEntry = (
    docUserId: Types.ObjectId,
    appId: Types.ObjectId,
    fullName: string
  ): DoctorApplicationWithUser => ({
    application: {
      _id: appId,
      userId: docUserId,
      fullName,
      specialization: 'Obstetrics & Gynecology',
      qualification: 'MD',
      experience: 9,
      registrationNumber: `REG-${appId.toString().slice(-4)}`,
      consultationFee: 750,
      clinicName: 'Care Clinic',
      clinicAddress: 'Kochi',
      availability: {
        days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        startTime: '09:00',
        endTime: '18:00',
      },
      profileImage: 'doctor-profiles/doc.jpg',
      degreeCertificateUrl: 'doctor-docs/deg.pdf',
      registrationCertificateUrl: 'doctor-docs/reg.pdf',
      governmentIdUrl: 'doctor-docs/gov.pdf',
      status: 'approved',
      isBlocked: false,
      isDeleted: false,
    },
    user: {
      _id: docUserId,
      name: fullName,
      fullName,
      email: `${fullName.toLowerCase().replace(/[^a-z]/g, '')}@pregnacare.test`,
      isBlocked: false,
      isVerified: true,
      isDeleted: false,
    },
  });

  const doctorApps = new Map<string, DoctorApplicationWithUser>([
    [doctor1Id.toString(), makeDoctorEntry(doctor1Id, doctor1AppId, 'Dr. Priya Menon')],
    [doctor2Id.toString(), makeDoctorEntry(doctor2Id, doctor2AppId, 'Dr. Neha Kapoor')],
  ]);

  const notifications: Array<Record<string, unknown>> = [];
  const pushDeliveries: Array<{ userId: string; title: string }> = [];

  const notificationRepository = {
    async create(data: {
      userId: Types.ObjectId | string;
      type: string;
      title: string;
      message: string;
      url: string;
      metadata?: Record<string, unknown>;
    }) {
      const doc = {
        _id: new Types.ObjectId(),
        userId: new Types.ObjectId(String(data.userId)),
        type: data.type,
        title: data.title,
        message: data.message,
        url: data.url,
        metadata: data.metadata,
        isRead: false,
        readAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      notifications.push(doc);
      return doc as unknown as INotificationDocument;
    },
    async findByUserId(userId: string) {
      return notifications.filter(
        (n) => String(n.userId) === userId
      ) as unknown as INotificationDocument[];
    },
    async countUnreadByUserId(userId: string) {
      return notifications.filter(
        (n) => String(n.userId) === userId && !n.isRead
      ).length;
    },
    async markAsRead() {
      return null;
    },
    async markAllAsRead() {
      return 0;
    },
  } as unknown as INotificationRepository;

  const userRepository = {
    async findById(id: string) {
      return users.get(id) ?? null;
    },
    async updatePushNotificationPreference(id: string, enabled: boolean) {
      const u = users.get(id);
      if (!u) return false;
      u.pushNotificationsEnabled = enabled;
      return true;
    },
  } as unknown as IUserRepository;

  const pushSubscriptionService = {
    async sendNotification(userId: string, payload: { title: string }) {
      pushDeliveries.push({ userId, title: payload.title });
      return 1;
    },
  } as unknown as IPushSubscriptionService;

  const notificationService = new NotificationService(
    notificationRepository,
    pushSubscriptionService,
    userRepository
  );

  const relationships: Array<Record<string, unknown>> = [];

  const hydrateRelationship = (rel: Record<string, unknown>) => {
    const pUser = users.get(String(rel.patientId));
    const dUser = users.get(String(rel.doctorId));
    const dApp = doctorApps.get(String(rel.doctorId))?.application;
    return {
      ...rel,
      patientId: pUser
        ? {
            _id: pUser._id,
            name: pUser.name,
            fullName: pUser.fullName,
            email: pUser.email,
            pregnancyLmpDate: pUser.pregnancyLmpDate,
          }
        : rel.patientId,
      doctorId: dUser
        ? { _id: dUser._id, name: dUser.name, fullName: dUser.fullName, email: dUser.email }
        : rel.doctorId,
      doctorApplicationId: dApp ?? rel.doctorApplicationId,
    };
  };

  const primaryDoctorRepository = {
    async findActiveRelationship(pId: string) {
      const found = relationships.find(
        (r) => String(r.patientId) === pId && r.status === 'active'
      );
      return found ? hydrateRelationship(found) : null;
    },
    async findPendingRelationship(pId: string) {
      const found = relationships.find(
        (r) => String(r.patientId) === pId && r.status === 'pending'
      );
      return found ? hydrateRelationship(found) : null;
    },
    async findRelationshipById(id: string) {
      const found = relationships.find((r) => String(r._id) === id);
      return found ? hydrateRelationship(found) : null;
    },
    async findActiveRelationshipForDoctorAndPatient(dId: string, pId: string) {
      const found = relationships.find(
        (r) =>
          String(r.doctorId) === dId &&
          String(r.patientId) === pId &&
          r.status === 'active'
      );
      return found ? hydrateRelationship(found) : null;
    },
    async findLatestRelationshipForPatient(pId: string) {
      const matches = relationships.filter((r) => String(r.patientId) === pId);
      const latest = matches[matches.length - 1];
      return latest ? hydrateRelationship(latest) : null;
    },
    async findPatientRelationshipHistory(pId: string) {
      return relationships
        .filter((r) => String(r.patientId) === pId)
        .map(hydrateRelationship);
    },
    async createRequest(
      pId: string,
      dId: string,
      dAppId: string,
      options?: { sharePregnancyDetails?: boolean; shareMedicalRecordsConsent?: boolean }
    ) {
      const created = {
        _id: new Types.ObjectId(),
        patientId: new Types.ObjectId(pId),
        doctorId: new Types.ObjectId(dId),
        doctorApplicationId: new Types.ObjectId(dAppId),
        status: 'pending',
        sharePregnancyDetails: options?.sharePregnancyDetails ?? true,
        shareMedicalRecordsConsent: options?.shareMedicalRecordsConsent ?? false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      relationships.push(created);
      return created;
    },
    async updateStatus(id: string, status: string) {
      const found = relationships.find((r) => String(r._id) === id);
      if (found) found.status = status;
      return found ?? null;
    },
    async acceptPendingRequestAtomically(id: string) {
      const found = relationships.find(
        (r) => String(r._id) === id && r.status === 'pending'
      );
      if (!found) return null;
      found.status = 'active';
      found.acceptedAt = new Date();
      return hydrateRelationship(found);
    },
    async declinePendingRequestAtomically(id: string, _dId: string, reason?: string) {
      const found = relationships.find(
        (r) => String(r._id) === id && r.status === 'pending'
      );
      if (!found) return null;
      found.status = 'declined';
      found.declineReason = reason;
      return hydrateRelationship(found);
    },
    async findActivePatientsForDoctor(dId: string) {
      return relationships
        .filter((r) => String(r.doctorId) === dId && r.status === 'active')
        .map(hydrateRelationship);
    },
  } as unknown as IPrimaryDoctorRepository;

  const doctorRepository = {
    async findApplicationByUserId(docUserId: string) {
      return doctorApps.get(docUserId) ?? null;
    },
    async findVerifiedDoctorById(id: string) {
      for (const entry of doctorApps.values()) {
        if (
          entry.application._id.toString() === id ||
          entry.user._id.toString() === id
        ) {
          return entry;
        }
      }
      return null;
    },
  } as unknown as IDoctorRepository;

  const appointments: Array<Record<string, unknown>> = [];
  const appointmentRepository = {
    async findDoctorAppointments(dId: string) {
      return appointments.filter((a) => String(a.doctorId) === dId);
    },
    async findPatientAppointments(pId: string) {
      return appointments.filter((a) => String(a.patientId) === pId);
    },
    async findDoctorAppointmentsInRange() {
      return [];
    },
    async isSlotBooked() {
      return false;
    },
    async findAppointmentById(id: string) {
      return appointments.find((a) => String(a._id) === id) ?? null;
    },
    async createAppointment(data: Record<string, unknown>) {
      const apt = {
        _id: new Types.ObjectId(),
        ...data,
        patientId: {
          _id: new Types.ObjectId(String(data.patientId)),
          name: users.get(String(data.patientId))?.name,
          fullName: users.get(String(data.patientId))?.fullName,
        },
        doctorId: {
          _id: new Types.ObjectId(String(data.doctorId)),
          name: users.get(String(data.doctorId))?.name,
          fullName: users.get(String(data.doctorId))?.fullName,
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      appointments.push(apt);
      return apt;
    },
  } as unknown as IAppointmentRepository;

  const testRequests: Array<Record<string, unknown>> = [];
  const testRequestRepository: ITestRequestRepository = {
    async createMany(items) {
      const created = items.map((item) => ({
        _id: new Types.ObjectId(),
        ...item,
        patientId: {
          _id: new Types.ObjectId(item.patientId),
          name: users.get(item.patientId)?.name,
          fullName: users.get(item.patientId)?.fullName,
        },
        doctorId: {
          _id: new Types.ObjectId(item.doctorId),
          name: users.get(item.doctorId)?.name,
          fullName: users.get(item.doctorId)?.fullName,
        },
        submittedReports: [],
        medicalRecordIds: [],
        reviewHistory: [],
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      testRequests.push(...created);
      return created as unknown as ITestRequestDocument[];
    },
    async findById(id: string) {
      return (testRequests.find((r) => String(r._id) === id) ??
        null) as unknown as ITestRequestDocument | null;
    },
    async findByIdempotencyKey() {
      return [];
    },
    async findActiveDuplicate() {
      return null;
    },
    async findPaginated(filter) {
      const filtered = testRequests.filter((r) => {
        const pid = String((r.patientId as { _id: Types.ObjectId })._id);
        const did = String((r.doctorId as { _id: Types.ObjectId })._id);
        if (filter.patientId && pid !== filter.patientId) return false;
        if (filter.doctorId && did !== filter.doctorId) return false;
        return true;
      });
      return {
        items: filtered as unknown as ITestRequestDocument[],
        total: filtered.length,
        summary: {
          total: filtered.length,
          requested: filtered.filter((r) => r.status === 'REQUESTED').length,
          reportSubmitted: filtered.filter((r) => r.status === 'REPORT_SUBMITTED').length,
          additionalInfoRequired: 0,
          reviewed: filtered.filter((r) => r.status === 'REVIEWED').length,
          urgent: 0,
          cancelled: 0,
        },
      };
    },
    async cancelRequest() {
      return null;
    },
    async markReportSubmitted(requestId, pId, data) {
      const found = testRequests.find(
        (r) =>
          String(r._id) === requestId &&
          String((r.patientId as { _id: Types.ObjectId })._id) === pId
      );
      if (!found) return null;
      found.status = 'REPORT_SUBMITTED';
      found.medicalRecordId = new Types.ObjectId(data.medicalRecordId);
      found.medicalRecordIds = data.medicalRecordIds.map((id) => new Types.ObjectId(id));
      found.submittedReport = data.submittedReport;
      found.submittedReports = data.submittedReports;
      return found as unknown as ITestRequestDocument;
    },
    async reviewReport(requestId, dId, data) {
      const found = testRequests.find(
        (r) =>
          String(r._id) === requestId &&
          String((r.doctorId as { _id: Types.ObjectId })._id) === dId
      );
      if (!found) return null;
      found.status = data.status;
      found.review = data.review;
      found.reviewHistory = [
        ...((found.reviewHistory as unknown[]) ?? []),
        data.historyEntry,
      ];
      return found as unknown as ITestRequestDocument;
    },
  };

  const medicalRecords = new Map<string, IMedicalRecordDocument>();
  const medicalRecordRepository = {
    async createRecord(data: Record<string, unknown>) {
      const rec = {
        _id: new Types.ObjectId(),
        ...data,
        patientId: new Types.ObjectId(String(data.patientId)),
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as IMedicalRecordDocument;
      medicalRecords.set(String(rec._id), rec);
      return rec;
    },
    async findById(id: string) {
      return medicalRecords.get(id) ?? null;
    },
  } as unknown as IMedicalRecordRepository;

  const storageService = {
    isCloudConfigured: () => false,
    generateObjectKey: (folder: string) => `${folder}/report-${Date.now()}.pdf`,
    uploadPrivateObject: async () => 'local' as const,
    getPrivateObjectStream: async (key: string) => ({
      stream: Readable.from([Buffer.from(`%PDF-1.4:${key}`)]),
      contentType: 'application/pdf',
      contentLength: 24,
    }),
    getSignedUrl: async () => '',
    deleteObjectStrict: async () => {},
  } as unknown as IStorageService;

  const medicalRecordService = new MedicalRecordService(
    medicalRecordRepository,
    primaryDoctorRepository,
    appointmentRepository,
    storageService
  );

  const followUps: Array<Record<string, unknown>> = [];
  const careRepository = {
    async findFollowUpsForPatientShared(pId: string) {
      return followUps.filter(
        (f) => String(f.patientId) === pId && f.visibility === 'shared_with_patient'
      ) as unknown as IFollowUpRecommendationDocument[];
    },
    async createFollowUp(data: Record<string, unknown>) {
      const doc = {
        _id: new Types.ObjectId(),
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      followUps.push(doc);
      return doc as unknown as IFollowUpRecommendationDocument;
    },
    async findConsultationsForPatientShared() {
      return [];
    },
    async findPrescriptionsForPatientShared() {
      return [];
    },
  } as unknown as ICareRepository;

  const doctorService = new DoctorService(
    doctorRepository,
    userRepository,
    appointmentRepository,
    primaryDoctorRepository,
    {} as never,
    storageService,
    undefined,
    medicalRecordRepository,
    careRepository,
    testRequestRepository,
    notificationService
  );

  const testRequestService = new TestRequestService(
    testRequestRepository,
    primaryDoctorRepository,
    userRepository,
    pushSubscriptionService,
    medicalRecordService,
    notificationService,
    medicalRecordRepository
  );

  const careService = new CareService(
    careRepository,
    primaryDoctorRepository,
    appointmentRepository,
    doctorRepository,
    {} as never,
    {} as never,
    userRepository,
    storageService,
    notificationService
  );

  return {
    patientId,
    otherPatientId,
    doctor1Id,
    doctor2Id,
    notifications,
    pushDeliveries,
    doctorService,
    testRequestService,
    careService,
    medicalRecordService,
    notificationService,
  };
};

test('Patient-Doctor Integration: primary doctor assignment, reassignment, notifications, and unrelated patient isolation', async () => {
  const harness = createIntegrationHarness();

  // 1. Patient requests Doctor 1 -> Doctor 1 notified
  const req1 = await harness.doctorService.requestPrimaryDoctor(
    harness.patientId.toString(),
    harness.doctor1Id.toString(),
    { sharePregnancyDetails: true, shareMedicalRecordsConsent: true }
  );
  assert.equal(req1.status, 'pending');
  assert.equal(
    harness.notifications.some(
      (n) =>
        String(n.userId) === harness.doctor1Id.toString() &&
        n.type === 'PRIMARY_DOCTOR_REQUEST'
    ),
    true
  );

  // 2. Doctor 1 accepts -> Patient notified
  const accepted1 = await harness.doctorService.respondToPrimaryRequest(
    harness.doctor1Id.toString(),
    req1.id,
    { action: 'accept' }
  );
  assert.equal(accepted1.status, 'active');
  assert.equal(
    harness.notifications.some(
      (n) =>
        String(n.userId) === harness.patientId.toString() &&
        n.title === 'Primary Doctor Request Accepted'
    ),
    true
  );

  // 3. Doctor 1 cannot access unrelated patient overview
  await assert.rejects(
    () =>
      harness.doctorService.getMyPatientOverview(
        harness.doctor1Id.toString(),
        harness.otherPatientId.toString()
      ),
    /permission|authorized|primary/i
  );

  // 4. Patient ends Doctor 1 and reassigns to Doctor 2
  await harness.doctorService.removePrimaryDoctor(harness.patientId.toString());
  const req2 = await harness.doctorService.requestPrimaryDoctor(
    harness.patientId.toString(),
    harness.doctor2Id.toString(),
    { sharePregnancyDetails: true, shareMedicalRecordsConsent: true }
  );
  const accepted2 = await harness.doctorService.respondToPrimaryRequest(
    harness.doctor2Id.toString(),
    req2.id,
    { action: 'accept' }
  );
  assert.equal(accepted2.status, 'active');

  const statusAfterSwitch = await harness.doctorService.getPatientPrimaryDoctor(
    harness.patientId.toString()
  );
  assert.equal(statusAfterSwitch.relationship?.doctorId, harness.doctor2Id.toString());
});

test('Patient-Doctor Integration: test request -> patient upload -> doctor access & review -> follow-up & push preferences', async () => {
  const harness = createIntegrationHarness();

  // Assign Doctor 1 as primary doctor with medical record consent
  const rel = await harness.doctorService.requestPrimaryDoctor(
    harness.patientId.toString(),
    harness.doctor1Id.toString(),
    { sharePregnancyDetails: true, shareMedicalRecordsConsent: true }
  );
  await harness.doctorService.respondToPrimaryRequest(
    harness.doctor1Id.toString(),
    rel.id,
    { action: 'accept' }
  );

  // 1. Doctor creates a test request -> patient sees it and receives TEST_REQUESTED notification
  const createdOrder = await harness.testRequestService.createTestRequests(
    harness.doctor1Id.toString(),
    {
      patientId: harness.patientId.toString(),
      items: [
        {
          testName: 'Glucose Tolerance Test (GTT)',
          category: 'blood_test',
          priority: 'urgent',
          fastingRequired: true,
          instructions: '8-hour overnight fast required.',
          requestedDate: '2026-12-23',
        },
      ],
    }
  );
  assert.equal(createdOrder.requests.length, 1);
  const requestId = createdOrder.requests[0].id;

  const patientVisible = await harness.testRequestService.getTestRequests(
    { userId: harness.patientId.toString(), role: 'user' },
    { page: 1, limit: 10, sort: 'newest' }
  );
  assert.equal(patientVisible.items.length, 1);
  assert.equal(patientVisible.items[0].instructions, '8-hour overnight fast required.');

  // 2. Unrelated patient cannot upload a report to this request
  const fakePdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
  await assert.rejects(
    () =>
      harness.testRequestService.submitReport(
        harness.otherPatientId.toString(),
        requestId,
        { reportDate: '2026-12-23' },
        [
          {
            originalname: 'gtt.pdf',
            mimetype: 'application/pdf',
            size: fakePdf.length,
            buffer: fakePdf,
          },
        ]
      ),
    {
      name: 'ForbiddenError',
      message: /own requested investigations/i,
    }
  );

  // 3. Assigned patient uploads report -> linked to TestRequest & MedicalRecord; doctor notified
  const submitted = await harness.testRequestService.submitReport(
    harness.patientId.toString(),
    requestId,
    { reportDate: '2026-12-23', patientNotes: 'Completed fasting lab.' },
    [
      {
        originalname: 'gtt-results.pdf',
        mimetype: 'application/pdf',
        size: fakePdf.length,
        buffer: fakePdf,
      },
    ]
  );
  assert.equal(submitted.status, 'REPORT_SUBMITTED');
  assert.ok(submitted.medicalRecordId);

  // 4. Assigned doctor can securely stream the uploaded report; unrelated Doctor 2 is denied
  const doctor1File = await harness.medicalRecordService.getRecordFile(
    { userId: harness.doctor1Id.toString(), role: 'doctor' },
    submitted.medicalRecordId
  );
  assert.equal(doctor1File.fileName, 'gtt-results.pdf');

  await assert.rejects(
    () =>
      harness.medicalRecordService.getRecordFile(
        { userId: harness.doctor2Id.toString(), role: 'doctor' },
        submitted.medicalRecordId!
      ),
    /permission/i
  );

  // 5. Doctor reviews the report -> patient sees REVIEWED status & receives REPORT_REVIEWED notification
  const reviewed = await harness.testRequestService.reviewTestRequest(
    harness.doctor1Id.toString(),
    requestId,
    {
      action: 'mark_reviewed',
      clinicalObservations: 'Normal 2-hour glucose tolerance values.',
      sharedWithPatient: true,
    }
  );
  assert.equal(reviewed.status, 'REVIEWED');

  // 6. Doctor records follow-up & schedules next visit -> patient notified & visible
  const followUp = await harness.careService.createFollowUp(
    harness.doctor1Id.toString(),
    {
      patientId: harness.patientId.toString(),
      title: 'Third Trimester Glucose Review',
      recommendedDate: '2027-01-05',
      visibility: 'shared_with_patient',
    }
  );
  assert.equal(followUp.visibility, 'shared_with_patient');
  assert.equal(
    harness.notifications.some(
      (n) =>
        String(n.userId) === harness.patientId.toString() &&
        n.type === 'FOLLOW_UP_RECOMMENDED'
    ),
    true
  );

  const apt = await harness.doctorService.scheduleDoctorAppointment(
    harness.doctor1Id.toString(),
    {
      patientId: harness.patientId.toString(),
      appointmentDate: '2027-01-05',
      timeSlot: '10:30 AM',
      appointmentType: 'follow_up',
      reason: 'GTT follow-up consultation',
      recommendedNextVisitDate: '2027-01-19',
    }
  );
  assert.equal(apt.status, 'confirmed');

  // 7. Push preference is respected: disabling push suppresses Web Push while keeping in-app notification
  const pushCountBeforeDisable = harness.pushDeliveries.filter(
    (p) => p.userId === harness.patientId.toString()
  ).length;
  assert.ok(pushCountBeforeDisable >= 4);

  await harness.notificationService.updateNotificationPreferences(
    harness.patientId.toString(),
    false
  );
  await harness.careService.createFollowUp(harness.doctor1Id.toString(), {
    patientId: harness.patientId.toString(),
    title: 'BP Check Follow-Up',
    recommendedDate: '2027-01-12',
    visibility: 'shared_with_patient',
  });
  const pushCountAfterDisable = harness.pushDeliveries.filter(
    (p) => p.userId === harness.patientId.toString()
  ).length;
  assert.equal(pushCountAfterDisable, pushCountBeforeDisable);
});
