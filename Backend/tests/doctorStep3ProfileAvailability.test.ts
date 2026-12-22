import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import cookieParser from 'cookie-parser';
import { Types } from 'mongoose';

import { DoctorService } from '../src/services/doctor/implementation/doctor.service.js';
import { DoctorController } from '../src/controllers/doctor/implementation/doctor.controller.js';
import { container } from '../src/container/index.js';
import { TYPES } from '../src/container/types.js';
import { isDoctor } from '../src/middleware/auth.middleware.js';
import {
  doctorProfileImageUpload,
  handleMulterError,
} from '../src/middleware/upload.middleware.js';
import { errorMiddleware } from '../src/middleware/error.middleware.js';
import { generateAccessToken } from '../src/utils/jwt.js';
import { doctorAvailabilitySchema } from '../src/validators/doctor.validator.js';
import { ValidationError } from '../src/shared/errors/AppError.js';
import type { IDoctorRepository } from '../src/repositories/doctor/interface/IDoctor.repository.js';
import type { IUserRepository } from '../src/repositories/auth/interface/IUser.repository.js';
import type {
  CreateAppointmentData,
  IAppointmentRepository,
} from '../src/repositories/appointment/interface/IAppointment.repository.js';
import type { IPrimaryDoctorRepository } from '../src/repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js';
import type { IDoctorReportRepository } from '../src/repositories/doctorReport/interface/IDoctorReport.repository.js';
import type { IStorageService } from '../src/services/storage/interface/IStorage.service.js';
import type {
  DoctorApplicationDocument,
  DoctorApplicationWithUser,
} from '../src/types/doctor.js';
import type { IAppointmentDocument } from '../src/models/appointment.model.js';
import type { IPrimaryDoctorRelationshipDocument } from '../src/models/primaryDoctorRelationship.model.js';
import type { userData } from '../src/types/user.js';

const getUpcomingUtcWeekdayDate = (targetUtcDay: number): Date => {
  const now = new Date();
  const baseUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  );
  const offset = (targetUtcDay - baseUtc.getUTCDay() + 7) % 7;
  baseUtc.setUTCDate(baseUtc.getUTCDate() + (offset === 0 ? 7 : offset));
  return baseUtc;
};

const VALID_PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);

const createStep3Harness = () => {
  const doctorAId = new Types.ObjectId();
  const doctorBId = new Types.ObjectId();
  const pendingDoctorId = new Types.ObjectId();
  const patientId = new Types.ObjectId();
  const doctorAAppId = new Types.ObjectId();
  const doctorBAppId = new Types.ObjectId();
  const pendingAppId = new Types.ObjectId();
  const relId = new Types.ObjectId();

  const usersMap = new Map<string, userData & { _id: Types.ObjectId }>([
    [
      doctorAId.toString(),
      {
        _id: doctorAId,
        name: 'Dr. Aditi Rao',
        fullName: 'Dr. Aditi Rao',
        email: 'aditi@pregnacare.test',
        phone: '+91 9876543210',
        password: 'hash',
        role: 'doctor',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: 'doctor',
        isOnboarded: true,
      },
    ],
    [
      doctorBId.toString(),
      {
        _id: doctorBId,
        name: 'Dr. Kavita Mehta',
        fullName: 'Dr. Kavita Mehta',
        email: 'kavita@pregnacare.test',
        phone: '+91 9811112222',
        password: 'hash',
        role: 'doctor',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: 'doctor',
        isOnboarded: true,
      },
    ],
    [
      pendingDoctorId.toString(),
      {
        _id: pendingDoctorId,
        name: 'Dr. Sneha Kulkarni',
        fullName: 'Dr. Sneha Kulkarni',
        email: 'sneha@pregnacare.test',
        password: 'hash',
        role: 'user',
        isBlocked: false,
        isVerified: true,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: 'doctor',
        isOnboarded: true,
      },
    ],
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
        createdAt: new Date(),
        updatedAt: new Date(),
        imageUrl: '',
        onboardingType: 'pregnant',
        isOnboarded: true,
      },
    ],
  ]);

  const applications: DoctorApplicationDocument[] = [
    {
      _id: doctorAAppId,
      userId: doctorAId,
      fullName: 'Dr. Aditi Rao',
      specialization: 'Obstetrics & Gynecology',
      qualification: 'MD OB-GYN',
      experience: 10,
      bio: 'Initial OB-GYN bio',
      registrationNumber: 'MCI-9011',
      consultationFee: 700,
      clinicName: 'CareWomb Clinic',
      clinicAddress: '12 MG Road, Bengaluru',
      profileImage: 'doctor-profiles/aditi-initial.png',
      availability: {
        days: ['Monday', 'Wednesday', 'Friday'],
        startTime: '09:00',
        endTime: '17:00',
      },
      degreeCertificateUrl: 'doctor-documents/aditi-degree.pdf',
      registrationCertificateUrl: 'doctor-documents/aditi-reg.pdf',
      governmentIdUrl: 'doctor-documents/aditi-gov.pdf',
      status: 'approved',
      verificationRemarks: 'Verified by Admin Panel',
      isBlocked: false,
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as DoctorApplicationDocument,
    {
      _id: doctorBAppId,
      userId: doctorBId,
      fullName: 'Dr. Kavita Mehta',
      specialization: 'Maternal-Fetal Medicine',
      qualification: 'DM',
      experience: 8,
      registrationNumber: 'MCI-9099',
      consultationFee: 900,
      clinicName: 'Nova Maternity',
      clinicAddress: '44 Park Street',
      profileImage: 'doctor-profiles/kavita.png',
      availability: {
        days: ['Tuesday', 'Thursday'],
        startTime: '10:00',
        endTime: '16:00',
      },
      degreeCertificateUrl: 'doctor-documents/kavita-degree.pdf',
      registrationCertificateUrl: 'doctor-documents/kavita-reg.pdf',
      governmentIdUrl: 'doctor-documents/kavita-gov.pdf',
      status: 'approved',
      isBlocked: false,
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as DoctorApplicationDocument,
    {
      _id: pendingAppId,
      userId: pendingDoctorId,
      fullName: 'Dr. Sneha Kulkarni',
      specialization: 'OB-GYN',
      qualification: 'MS OB-GYN',
      experience: 5,
      registrationNumber: 'MCI-9022',
      consultationFee: 600,
      clinicName: 'Asha Clinic',
      clinicAddress: '5 Park Street',
      profileImage: 'doctor-profiles/sneha.png',
      availability: {
        days: ['Tuesday'],
        startTime: '10:00',
        endTime: '18:00',
      },
      degreeCertificateUrl: 'doctor-documents/sneha-degree.pdf',
      registrationCertificateUrl: 'doctor-documents/sneha-reg.pdf',
      governmentIdUrl: 'doctor-documents/sneha-gov.pdf',
      status: 'pending',
      isBlocked: false,
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as DoctorApplicationDocument,
  ];

  const relationships: IPrimaryDoctorRelationshipDocument[] = [
    {
      _id: relId,
      patientId,
      doctorId: doctorAId,
      doctorApplicationId: doctorAAppId,
      status: 'active',
      sharePregnancyDetails: true,
      shareMedicalRecordsConsent: true,
      createdAt: new Date(),
    } as unknown as IPrimaryDoctorRelationshipDocument,
  ];

  const appointmentStore: Array<Record<string, unknown>> = [];
  const uploadedKeys: string[] = [];
  const deletedKeys: string[] = [];
  let failNextUpdate = false;

  const extractId = (val: unknown): string => {
    if (typeof val === 'object' && val !== null && '_id' in val) {
      return String((val as { _id: unknown })._id);
    }
    return String(val ?? '');
  };

  const hydrateAppointment = (doc: Record<string, unknown>): IAppointmentDocument => {
    const pId = extractId(doc.patientId);
    const dId = extractId(doc.doctorId);
    const docApp = applications.find((a) => a.userId.toString() === dId);
    return {
      ...doc,
      patientId: usersMap.get(pId) ?? doc.patientId,
      doctorId: usersMap.get(dId) ?? doc.doctorId,
      doctorApplicationId: docApp ?? doc.doctorApplicationId,
    } as unknown as IAppointmentDocument;
  };

  const storageService = {
    generateObjectKey: (folder: string, mimeType: string) =>
      `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${mimeType.includes('png') ? 'png' : 'jpg'}`,
    uploadPublicOrManagedObject: async (_buf: Buffer, key: string) => {
      uploadedKeys.push(key);
      return key;
    },
    getSignedUrl: async (key: string) => `https://signed.example/${key}`,
    deleteObjectStrict: async (key: string) => {
      deletedKeys.push(key);
    },
  } as unknown as IStorageService;

  const userRepository = {
    findById: async (id: string) => usersMap.get(id) ?? null,
    updateProfile: async (id: string, payload: Partial<userData>) => {
      if (failNextUpdate) {
        failNextUpdate = false;
        throw new Error('Simulated DB user profile update error');
      }
      const current = usersMap.get(id);
      if (!current) return null;
      const updated = { ...current, ...payload };
      usersMap.set(id, updated);
      return updated;
    },
  } as unknown as IUserRepository;

  const doctorRepository = {
    findApplicationByUserId: async (
      userId: string
    ): Promise<DoctorApplicationWithUser | null> => {
      const app = applications.find(
        (a) => a.userId.toString() === userId && !a.isDeleted
      );
      if (!app) return null;
      const user = usersMap.get(userId);
      if (!user || user.isDeleted) return null;
      return {
        application: app,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          fullName: user.fullName,
          phone: user.phone,
          imageUrl: user.imageUrl,
          isBlocked: user.isBlocked,
          isVerified: user.isVerified,
          isDeleted: user.isDeleted,
          role: user.role,
        },
      };
    },
    findApplicationById: async (id: string) =>
      applications.find((a) => a._id.toString() === id) ?? null,
    updateApplication: async (
      id: string,
      data: Partial<DoctorApplicationDocument>
    ) => {
      if (failNextUpdate) {
        failNextUpdate = false;
        throw new Error('Simulated DB application update error');
      }
      const idx = applications.findIndex((a) => a._id.toString() === id);
      if (idx >= 0) {
        applications[idx] = { ...applications[idx], ...data };
      }
    },
  } as unknown as IDoctorRepository;

  const appointmentRepository: IAppointmentRepository = {
    createAppointment: async (data: CreateAppointmentData) => {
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
        appointmentType: data.appointmentType ?? 'consultation',
        consultationMode: data.consultationMode ?? 'in_person',
        status: data.status ?? 'confirmed',
        initiatedBy: data.initiatedBy ?? 'doctor',
        reason: data.reason,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      appointmentStore.push(record);
      return hydrateAppointment(record);
    },
    findDoctorAppointments: async (doctorId: string) =>
      appointmentStore
        .filter((a) => extractId(a.doctorId) === doctorId)
        .map(hydrateAppointment),
    findPatientAppointments: async (patientIdStr: string) =>
      appointmentStore
        .filter((a) => extractId(a.patientId) === patientIdStr)
        .map(hydrateAppointment),
    findAppointmentById: async (id: string) => {
      const found = appointmentStore.find((a) => String(a._id) === id);
      return found ? hydrateAppointment(found) : null;
    },
    findPatientPendingSlot: async () => null,
    isSlotBooked: async (
      doctorId: string,
      appointmentDate: Date,
      timeSlot: string,
      excludeAppointmentId?: string
    ) => {
      const targetDay = appointmentDate.toISOString().slice(0, 10);
      return appointmentStore.some((a) => {
        if (excludeAppointmentId && String(a._id) === excludeAppointmentId) return false;
        if (extractId(a.doctorId) !== doctorId) return false;
        const st = String(a.status);
        if (!['pending', 'confirmed', 'scheduled', 'rescheduled'].includes(st)) {
          return false;
        }
        return (
          new Date(a.appointmentDate as Date).toISOString().slice(0, 10) === targetDay &&
          String(a.timeSlot) === timeSlot
        );
      });
    },
    respondToRequest: async () => null,
    rescheduleAppointment: async (id: string, payload) => {
      const found = appointmentStore.find((a) => String(a._id) === id);
      if (!found) return null;
      found.appointmentDate = payload.appointmentDate;
      found.timeSlot = payload.timeSlot;
      found.status = 'rescheduled';
      found.rescheduledAt = payload.rescheduledAt;
      return hydrateAppointment(found);
    },
    cancelAppointment: async () => null,
    completeAppointment: async () => null,
  };

  const primaryDoctorRepository = {
    findActiveRelationshipForDoctorAndPatient: async (
      doctorId: string,
      pId: string
    ) =>
      relationships.find(
        (r) =>
          extractId(r.doctorId) === doctorId &&
          extractId(r.patientId) === pId &&
          r.status === 'active'
      ) ?? null,
    findActiveRelationshipByPatient: async (pId: string) =>
      relationships.find(
        (r) => extractId(r.patientId) === pId && r.status === 'active'
      ) ?? null,
    findPatientsForDoctor: async () => [],
    findRequestsForDoctor: async () => [],
    findActiveRelationshipsByDoctor: async () => relationships,
  } as unknown as IPrimaryDoctorRepository;

  const doctorReportRepository = {
    createReport: async () => {
      throw new Error('Not used');
    },
    findByPatientId: async () => [],
    findByDoctorAndPatient: async () => [],
  } as unknown as IDoctorReportRepository;

  const doctorService = new DoctorService(
    doctorRepository,
    userRepository,
    appointmentRepository,
    primaryDoctorRepository,
    doctorReportRepository,
    storageService
  );
  const doctorController = new DoctorController(doctorService);

  const originalContainerGet = container.get.bind(container);
  container.get = ((serviceIdentifier: unknown) => {
    if (serviceIdentifier === TYPES.UserRepository) return userRepository;
    if (serviceIdentifier === TYPES.DoctorRepository) return doctorRepository;
    return originalContainerGet(serviceIdentifier as never);
  }) as typeof container.get;

  const app = express();
  app.use(cookieParser());
  app.use(express.json());
  app.patch(
    '/api/doctor/my-profile',
    isDoctor,
    doctorProfileImageUpload,
    handleMulterError,
    doctorController.updateMyProfile
  );
  app.use(errorMiddleware);

  return {
    doctorAId,
    doctorBId,
    pendingDoctorId,
    patientId,
    doctorAAppId,
    doctorBAppId,
    usersMap,
    applications,
    appointmentStore,
    uploadedKeys,
    deletedKeys,
    setFailNextUpdate: (flag: boolean) => {
      failNextUpdate = flag;
    },
    doctorService,
    app,
    restore: () => {
      container.get = originalContainerGet;
    },
  };
};

const withServer = async (
  app: express.Express,
  fn: (baseUrl: string) => Promise<void>
) => {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') {
    server.close();
    throw new Error('Failed to start test server');
  }
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
};

test('1. Approved doctor can update profile fields and clinic availability via PATCH /api/doctor/my-profile', async () => {
  const h = createStep3Harness();
  try {
    const token = generateAccessToken(h.doctorAId.toString(), 'doctor');

    await withServer(h.app, async (baseUrl) => {
      const form = new FormData();
      form.append('fullName', 'Dr. Aditi Rao Menon');
      form.append('specialization', 'High-Risk Obstetrics');
      form.append('qualification', 'MD, DNB OB-GYN');
      form.append('experience', '12');
      form.append('bio', 'Specialist in gestational diabetes and high-risk pregnancies.');
      form.append('consultationFee', '950');
      form.append('clinicName', 'Bloom Maternity Center');
      form.append('clinicAddress', '99 Indiranagar, Bengaluru');
      form.append('phone', '+91 9845001122');
      form.append(
        'availability',
        JSON.stringify({
          days: ['tue', 'Thursday', 'sat'],
          startTime: '10:00',
          endTime: '18:00',
        })
      );

      const res = await fetch(`${baseUrl}/api/doctor/my-profile`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });

      assert.equal(res.status, 200);
      const body = (await res.json()) as {
        success: boolean;
        data: {
          name: string;
          phone?: string;
          imageUrl?: string;
          application: {
            fullName: string;
            specialization: string;
            qualification: string;
            experience: number;
            bio?: string;
            consultationFee: number;
            clinicName: string;
            clinicAddress: string;
            profileImage?: string;
            availability: { days: string[]; startTime: string; endTime: string };
            status: string;
            registrationNumber: string;
          };
        };
        conflictingAppointments: unknown[];
      };

      assert.equal(body.success, true);
      assert.equal(body.data.name, 'Dr. Aditi Rao Menon');
      assert.equal(body.data.phone, '+91 9845001122');
      assert.equal(body.data.application.specialization, 'High-Risk Obstetrics');
      assert.equal(body.data.application.experience, 12);
      assert.equal(
        body.data.application.bio,
        'Specialist in gestational diabetes and high-risk pregnancies.'
      );
      assert.equal(body.data.application.consultationFee, 950);
      assert.deepEqual(body.data.application.availability.days, [
        'Tuesday',
        'Thursday',
        'Saturday',
      ]);
      assert.equal(body.data.application.availability.startTime, '10:00');
      assert.equal(body.data.application.availability.endTime, '18:00');
      assert.match(body.data.application.profileImage ?? '', /^https:\/\/signed\.example\//);
      assert.deepEqual(body.conflictingAppointments, []);

      // Verify both DB models updated and registration/verification untouched
      const userRecord = h.usersMap.get(h.doctorAId.toString());
      const appRecord = h.applications.find((a) => a._id.equals(h.doctorAAppId));
      assert.equal(userRecord?.name, 'Dr. Aditi Rao Menon');
      assert.equal(userRecord?.phone, '+91 9845001122');
      assert.equal(appRecord?.registrationNumber, 'MCI-9011');
      assert.equal(appRecord?.status, 'approved');
    });
  } finally {
    h.restore();
  }
});

test('2. Protected verification/system fields cannot be tampered with via profile update', async () => {
  const h = createStep3Harness();
  try {
    const token = generateAccessToken(h.doctorAId.toString(), 'doctor');

    await withServer(h.app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/doctor/my-profile`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fullName: 'Dr. Aditi Rao',
          specialization: 'Obstetrics',
          qualification: 'MD OB-GYN',
          experience: 11,
          consultationFee: 800,
          clinicName: 'CareWomb Clinic',
          clinicAddress: '12 MG Road',
          availability: { days: ['Monday'], startTime: '09:00', endTime: '17:00' },
          // Attempted mass-assignment privilege escalation fields
          status: 'rejected',
          verificationRemarks: 'Tampered remark',
          registrationNumber: 'FAKE-0000',
          isBlocked: true,
          isDeleted: true,
          role: 'admin',
        }),
      });

      assert.equal(res.status, 200);
      const userRecord = h.usersMap.get(h.doctorAId.toString());
      const appRecord = h.applications.find((a) => a._id.equals(h.doctorAAppId));
      assert.equal(userRecord?.role, 'doctor');
      assert.equal(userRecord?.isBlocked, false);
      assert.equal(appRecord?.status, 'approved');
      assert.equal(appRecord?.verificationRemarks, 'Verified by Admin Panel');
      assert.equal(appRecord?.registrationNumber, 'MCI-9011');
      assert.equal(appRecord?.isBlocked, false);
    });
  } finally {
    h.restore();
  }
});

test('3. Availability validation rejects invalid times, reversed intervals, invalid weekdays, and duplicate weekdays', () => {
  assert.equal(
    doctorAvailabilitySchema.safeParse({
      days: ['Monday', 'Mon'],
      startTime: '09:00',
      endTime: '17:00',
    }).success,
    false
  );
  assert.equal(
    doctorAvailabilitySchema.safeParse({
      days: ['Funday'],
      startTime: '09:00',
      endTime: '17:00',
    }).success,
    false
  );
  assert.equal(
    doctorAvailabilitySchema.safeParse({
      days: [],
      startTime: '09:00',
      endTime: '17:00',
    }).success,
    false
  );
  assert.equal(
    doctorAvailabilitySchema.safeParse({
      days: ['Monday'],
      startTime: '18:00',
      endTime: '10:00',
    }).success,
    false
  );
  assert.equal(
    doctorAvailabilitySchema.safeParse({
      days: ['Monday'],
      startTime: '25:99',
      endTime: '17:00',
    }).success,
    false
  );
});

test('4. Invalid HTTP profile/availability input returns 400 validation error', async () => {
  const h = createStep3Harness();
  try {
    const token = generateAccessToken(h.doctorAId.toString(), 'doctor');

    await withServer(h.app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/doctor/my-profile`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fullName: 'A',
          specialization: 'OB-GYN',
          qualification: 'MD',
          experience: -2,
          consultationFee: 500,
          clinicName: 'Clinic',
          clinicAddress: 'Address',
          availability: {
            days: ['Monday'],
            startTime: '17:00',
            endTime: '09:00',
          },
        }),
      });

      assert.equal(res.status, 400);
    });
  } finally {
    h.restore();
  }
});

test('5. Patients, pending doctors, unauthenticated callers, blocked doctors, and deleted doctors are rejected', async () => {
  const h = createStep3Harness();
  try {
    const validPayload = {
      fullName: 'Dr. Test',
      specialization: 'OB-GYN',
      qualification: 'MD OB-GYN',
      experience: 5,
      consultationFee: 500,
      clinicName: 'Clinic One',
      clinicAddress: '10 Street Road',
      availability: { days: ['Monday'], startTime: '09:00', endTime: '17:00' },
    };

    await withServer(h.app, async (baseUrl) => {
      // Unauthenticated -> 401
      const unauthRes = await fetch(`${baseUrl}/api/doctor/my-profile`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validPayload),
      });
      assert.equal(unauthRes.status, 401);

      // Patient token -> 403
      const patientToken = generateAccessToken(h.patientId.toString(), 'user');
      const patientRes = await fetch(`${baseUrl}/api/doctor/my-profile`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${patientToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(validPayload),
      });
      assert.equal(patientRes.status, 403);

      // Pending doctor -> 403
      const pendingToken = generateAccessToken(h.pendingDoctorId.toString(), 'user');
      const pendingRes = await fetch(`${baseUrl}/api/doctor/my-profile`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${pendingToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(validPayload),
      });
      assert.equal(pendingRes.status, 403);

      // Blocked doctor application -> 403
      const docToken = generateAccessToken(h.doctorAId.toString(), 'doctor');
      const appA = h.applications.find((a) => a._id.equals(h.doctorAAppId))!;
      appA.isBlocked = true;
      const blockedRes = await fetch(`${baseUrl}/api/doctor/my-profile`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${docToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(validPayload),
      });
      assert.equal(blockedRes.status, 403);
      appA.isBlocked = false;

      // Soft-deleted doctor user -> 401/403
      const docUser = h.usersMap.get(h.doctorAId.toString())!;
      docUser.isDeleted = true;
      const deletedRes = await fetch(`${baseUrl}/api/doctor/my-profile`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${docToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(validPayload),
      });
      assert.ok(deletedRes.status === 401 || deletedRes.status === 403);
      docUser.isDeleted = false;
    });
  } finally {
    h.restore();
  }
});

test('6. Updating Doctor A profile never alters Doctor B profile even if Doctor B ID is sent in payload', async () => {
  const h = createStep3Harness();
  try {
    const tokenA = generateAccessToken(h.doctorAId.toString(), 'doctor');
    await withServer(h.app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/doctor/my-profile`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${tokenA}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          doctorId: h.doctorBId.toString(),
          userId: h.doctorBId.toString(),
          fullName: 'Dr. Aditi Updated',
          specialization: 'Obstetrics',
          qualification: 'MD',
          experience: 11,
          consultationFee: 750,
          clinicName: 'CareWomb Clinic',
          clinicAddress: '12 MG Road',
          availability: { days: ['Monday'], startTime: '09:00', endTime: '17:00' },
        }),
      });
      assert.equal(res.status, 200);
      const appB = h.applications.find((a) => a._id.equals(h.doctorBAppId));
      assert.equal(appB?.fullName, 'Dr. Kavita Mehta');
      assert.deepEqual(appB?.availability.days, ['Tuesday', 'Thursday']);
    });
  } finally {
    h.restore();
  }
});

test('7. Availability updates warn on conflicting active upcoming appointments without modifying or cancelling them, and immediately govern scheduling & rescheduling', async () => {
  const h = createStep3Harness();
  try {
    const mondayDate = getUpcomingUtcWeekdayDate(1); // Monday
    const tuesdayDate = getUpcomingUtcWeekdayDate(2); // Tuesday
    const wednesdayDate = getUpcomingUtcWeekdayDate(3); // Wednesday

    // Create two upcoming appointments on Doctor A's initial availability (Mon & Wed 09:00-17:00)
    const mondayApt = await h.doctorService.scheduleDoctorAppointment(
      h.doctorAId.toString(),
      {
        patientId: h.patientId.toString(),
        appointmentDate: mondayDate.toISOString(),
        timeSlot: '10:00 AM',
        appointmentType: 'antenatal_checkup',
        reason: 'Routine Monday visit',
      }
    );

    const tuesdayFutureCancelledId = new Types.ObjectId();
    h.appointmentStore.push({
      _id: tuesdayFutureCancelledId,
      patientId: h.patientId,
      doctorId: h.doctorAId,
      doctorApplicationId: h.doctorAAppId,
      appointmentDate: wednesdayDate,
      timeSlot: '08:00 AM',
      status: 'cancelled',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Update Doctor A availability to ONLY Tuesday & Thursday, 12:00 - 16:00
    const updateResult = await h.doctorService.updateMyProfile(h.doctorAId.toString(), {
      fullName: 'Dr. Aditi Rao',
      specialization: 'Obstetrics & Gynecology',
      qualification: 'MD OB-GYN',
      experience: 10,
      consultationFee: 700,
      clinicName: 'CareWomb Clinic',
      clinicAddress: '12 MG Road',
      availability: {
        days: ['Tuesday', 'Thursday'],
        startTime: '12:00',
        endTime: '16:00',
      },
    });

    // Monday 10:00 AM active appointment must be flagged as conflicting, NOT deleted/cancelled
    assert.equal(updateResult.conflictingAppointments.length, 1);
    assert.equal(updateResult.conflictingAppointments[0].appointmentId, mondayApt.id);
    assert.equal(updateResult.conflictingAppointments[0].timeSlot, '10:00 AM');

    const storedMondayApt = h.appointmentStore.find(
      (a) => String(a._id) === mondayApt.id
    );
    assert.equal(storedMondayApt?.status, 'confirmed');

    // Scheduling on Wednesday (removed day) fails
    await assert.rejects(
      () =>
        h.doctorService.scheduleDoctorAppointment(h.doctorAId.toString(), {
          patientId: h.patientId.toString(),
          appointmentDate: wednesdayDate.toISOString(),
          timeSlot: '01:00 PM',
          appointmentType: 'follow_up',
        }),
      (err: unknown) => err instanceof ValidationError
    );

    // Rescheduling outside new hours (Tuesday 09:00 AM < 12:00) fails
    await assert.rejects(
      () =>
        h.doctorService.rescheduleAppointment(
          h.doctorAId.toString(),
          mondayApt.id,
          {
            appointmentDate: tuesdayDate.toISOString(),
            timeSlot: '09:00 AM',
          },
          'doctor'
        ),
      (err: unknown) => err instanceof ValidationError
    );

    // Rescheduling inside new hours (Tuesday 01:00 PM within 12:00-16:00) succeeds
    const rescheduled = await h.doctorService.rescheduleAppointment(
      h.doctorAId.toString(),
      mondayApt.id,
      {
        appointmentDate: tuesdayDate.toISOString(),
        timeSlot: '01:00 PM',
      },
      'doctor'
    );
    assert.equal(rescheduled.status, 'rescheduled');
    assert.equal(rescheduled.timeSlot, '01:00 PM');
  } finally {
    h.restore();
  }
});

test('8. Profile image upload deletes previous storage key on success and rolls back new upload if DB update fails', async () => {
  const h = createStep3Harness();
  try {
    const token = generateAccessToken(h.doctorAId.toString(), 'doctor');

    await withServer(h.app, async (baseUrl) => {
      // Simulate DB failure on first upload -> new uploaded key must be rolled back
      h.setFailNextUpdate(true);
      const failForm = new FormData();
      failForm.append('fullName', 'Dr. Aditi Rao');
      failForm.append('specialization', 'OB-GYN');
      failForm.append('qualification', 'MD');
      failForm.append('experience', '10');
      failForm.append('consultationFee', '700');
      failForm.append('clinicName', 'CareWomb Clinic');
      failForm.append('clinicAddress', '12 MG Road');
      failForm.append(
        'availability',
        JSON.stringify({ days: ['Monday'], startTime: '09:00', endTime: '17:00' })
      );
      failForm.append(
        'profileImage',
        new Blob([VALID_PNG_BYTES], { type: 'image/png' }),
        'avatar.png'
      );

      const failRes = await fetch(`${baseUrl}/api/doctor/my-profile`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: failForm,
      });
      assert.ok(failRes.status >= 400);
      assert.equal(h.uploadedKeys.length, 1);
      assert.ok(h.deletedKeys.includes(h.uploadedKeys[0]));

      // Now succeed -> old key 'doctor-profiles/aditi-initial.png' is deleted after DB persists new key
      const okForm = new FormData();
      okForm.append('fullName', 'Dr. Aditi Rao');
      okForm.append('specialization', 'OB-GYN');
      okForm.append('qualification', 'MD');
      okForm.append('experience', '10');
      okForm.append('consultationFee', '700');
      okForm.append('clinicName', 'CareWomb Clinic');
      okForm.append('clinicAddress', '12 MG Road');
      okForm.append(
        'availability',
        JSON.stringify({ days: ['Monday'], startTime: '09:00', endTime: '17:00' })
      );
      okForm.append(
        'profileImage',
        new Blob([VALID_PNG_BYTES], { type: 'image/png' }),
        'avatar-2.png'
      );

      const okRes = await fetch(`${baseUrl}/api/doctor/my-profile`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: okForm,
      });
      assert.equal(okRes.status, 200);
      assert.equal(h.uploadedKeys.length, 2);
      assert.ok(h.deletedKeys.includes('doctor-profiles/aditi-initial.png'));
    });
  } finally {
    h.restore();
  }
});
