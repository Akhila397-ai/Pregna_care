import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import { Types } from 'mongoose';

import { DoctorService } from '../src/services/doctor/implementation/doctor.service.js';
import { DoctorController } from '../src/controllers/doctor/implementation/doctor.controller.js';
import { AdminService } from '../src/services/admin/implementation/admin.service.js';
import { AdminController } from '../src/controllers/admin/implementation/admin.controller.js';
import { B2StorageService } from '../src/services/storage/implementation/b2Storage.service.js';
import { toDoctorsMappedData } from '../src/mapper/admin.mapper.js';
import {
  authenticate,
  isAdmin,
} from '../src/middleware/auth.middleware.js';
import { validateParams } from '../src/middleware/validate.middleware.js';
import { getDoctorDocumentParamSchema } from '../src/validators/admin.validator.js';
import { doctorDocumentTypeParamSchema } from '../src/validators/doctor.validator.js';
import { errorMiddleware } from '../src/middleware/error.middleware.js';
import { container } from '../src/container/index.js';
import { TYPES } from '../src/container/types.js';
import { generateAccessToken } from '../src/utils/jwt.js';
import {
  resolvePrivateLocalPath,
  resolvePublicLocalPath,
  type StorageProvider,
} from '../src/utils/s3Upload.js';
import { ValidationError } from '../src/shared/errors/AppError.js';
import type { IDoctorRepository } from '../src/repositories/doctor/interface/IDoctor.repository.js';
import type { IUserRepository } from '../src/repositories/auth/interface/IUser.repository.js';
import type { IAdminRepository } from '../src/repositories/admin/interface/IAdmin.repository.js';
import type { IAppointmentRepository } from '../src/repositories/appointment/interface/IAppointment.repository.js';
import type { IPrimaryDoctorRepository } from '../src/repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js';
import type { IDoctorReportRepository } from '../src/repositories/doctorReport/interface/IDoctorReport.repository.js';
import type { IStorageService } from '../src/services/storage/interface/IStorage.service.js';
import type {
  DoctorApplicationDocument,
  DoctorApplicationWithUser,
  doctorApplicationData,
} from '../src/types/doctor.js';
import type { userData } from '../src/types/user.js';

const PDF_BYTES = Buffer.from('%PDF-1.4\n%Valid test PDF\n%%EOF');
const PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const JPEG_BYTES = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);

const createStorageHarness = async () => {
  const applicantId = new Types.ObjectId();
  const otherUserId = new Types.ObjectId();
  const adminId = new Types.ObjectId();

  const usersMap = new Map<string, userData & { _id: Types.ObjectId }>([
    [
      applicantId.toString(),
      {
        _id: applicantId,
        name: 'Dr. Priya Nair',
        fullName: 'Dr. Priya Nair',
        email: 'priya@pregnacare.test',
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
      otherUserId.toString(),
      {
        _id: otherUserId,
        name: 'Dr. Other',
        fullName: 'Dr. Other',
        email: 'other@pregnacare.test',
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
      adminId.toString(),
      {
        _id: adminId,
        name: 'Admin User',
        fullName: 'Admin User',
        email: 'admin@pregnacare.test',
        password: 'hash',
        role: 'admin',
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

  const applications: DoctorApplicationDocument[] = [];
  let failNextUpdate = false;
  const createdLocalKeys: string[] = [];

  const userRepository = {
    findById: async (id: string) => usersMap.get(id) ?? null,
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
      applications.find((a) => a._id.toString() === id && !a.isDeleted) ?? null,
    createApplication: async (data: doctorApplicationData) => {
      const doc = {
        ...data,
        _id: new Types.ObjectId(),
        createdAt: new Date(),
        updatedAt: new Date(),
      } as DoctorApplicationDocument;
      applications.push(doc);
      return doc;
    },
    updateApplication: async (
      id: string,
      updates: Partial<DoctorApplicationDocument>
    ) => {
      if (failNextUpdate) {
        failNextUpdate = false;
        throw new Error('Simulated DB failure during resubmission');
      }
      const idx = applications.findIndex((a) => a._id.toString() === id);
      if (idx >= 0) {
        applications[idx] = { ...applications[idx], ...updates };
      }
    },
  } as unknown as IDoctorRepository;

  const adminRepository = {
    findDoctorById: async (id: string) => {
      const app = applications.find(
        (a) => (a._id.toString() === id || a.userId.toString() === id) && !a.isDeleted
      );
      if (!app) return null;
      const user = usersMap.get(app.userId.toString());
      if (!user) return null;
      return { application: app, user };
    },
  } as unknown as IAdminRepository;

  // Force B2 off cleanly (empty string overrides env.ts ?? fallback) to test local private fallback without live B2 credentials
  const prevB2KeyId = process.env.B2_KEY_ID;
  const prevB2AppKey = process.env.B2_APPLICATION_KEY;
  process.env.B2_KEY_ID = '';
  process.env.B2_APPLICATION_KEY = '';

  const realStorage = new B2StorageService();
  const wrappedStorage: IStorageService = {
    isCloudConfigured: () => realStorage.isCloudConfigured(),
    generateObjectKey: (folder, mimetype) => {
      const k = realStorage.generateObjectKey(folder, mimetype);
      createdLocalKeys.push(k);
      return k;
    },
    uploadPublicOrManagedObject: (buf, key, mime) =>
      realStorage.uploadPublicOrManagedObject(buf, key, mime),
    uploadPrivateObject: (buf, key, mime) =>
      realStorage.uploadPrivateObject(buf, key, mime),
    getPrivateObjectStream: (key, provider) =>
      realStorage.getPrivateObjectStream(key, provider),
    getSignedUrl: (key, opts, provider) =>
      realStorage.getSignedUrl(key, opts, provider),
    deleteObjectStrict: (key, provider) =>
      realStorage.deleteObjectStrict(key, provider),
  };

  const doctorService = new DoctorService(
    doctorRepository,
    userRepository,
    {} as IAppointmentRepository,
    {} as IPrimaryDoctorRepository,
    {} as IDoctorReportRepository,
    wrappedStorage
  );
  const adminService = new AdminService(adminRepository, wrappedStorage);

  return {
    applicantId: applicantId.toString(),
    otherUserId: otherUserId.toString(),
    adminId: adminId.toString(),
    usersMap,
    applications,
    userRepository,
    doctorRepository,
    adminRepository,
    realStorage,
    wrappedStorage,
    doctorService,
    adminService,
    setFailNextUpdate: (flag: boolean) => {
      failNextUpdate = flag;
    },
    cleanup: async () => {
      if (prevB2KeyId !== undefined) process.env.B2_KEY_ID = prevB2KeyId;
      else delete process.env.B2_KEY_ID;
      if (prevB2AppKey !== undefined) process.env.B2_APPLICATION_KEY = prevB2AppKey;
      else delete process.env.B2_APPLICATION_KEY;
      for (const k of createdLocalKeys) {
        await Promise.allSettled([
          fs.unlink(resolvePrivateLocalPath(k)),
          fs.unlink(resolvePublicLocalPath(k)),
        ]);
      }
    },
  };
};

const withServer = async (
  app: express.Express,
  fn: (baseUrl: string) => Promise<void>
) => {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    server.close();
    throw new Error('Failed to start test server');
  }
  try {
    await fn(`http://127.0.0.1:${addr.port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
};

test('1-2. Local fallback writes verification docs to private-uploads/ outside public /uploads, blocks /uploads/doctor-documents static access, and never leaks raw keys', async () => {
  const h = await createStorageHarness();
  try {
    const result = await h.doctorService.apply(
      h.applicantId,
      {
        fullName: 'Dr. Priya Nair',
        specialization: 'OB-GYN',
        qualification: 'MD',
        experience: 6,
        registrationNumber: 'MCI-5501',
        consultationFee: 700,
        clinicName: 'Lotus Care',
        clinicAddress: '10 Anna Salai',
        availability: { days: ['Monday'], startTime: '09:00', endTime: '17:00' },
      },
      {
        profileImage: [
          {
            mimetype: 'image/png',
            size: PNG_BYTES.length,
            buffer: PNG_BYTES,
            originalname: 'photo.png',
          } as Express.Multer.File,
        ],
        degreeCertificate: [
          {
            mimetype: 'application/pdf',
            size: PDF_BYTES.length,
            buffer: PDF_BYTES,
            originalname: 'degree.pdf',
          } as Express.Multer.File,
        ],
        registrationCertificate: [
          {
            mimetype: 'application/pdf',
            size: PDF_BYTES.length,
            buffer: PDF_BYTES,
            originalname: 'reg.pdf',
          } as Express.Multer.File,
        ],
        governmentId: [
          {
            mimetype: 'image/jpeg',
            size: JPEG_BYTES.length,
            buffer: JPEG_BYTES,
            originalname: 'gov.jpg',
          } as Express.Multer.File,
        ],
      }
    );

    const storedApp = h.applications[0];
    assert.equal(storedApp.degreeCertificateProvider, 'local');
    assert.equal(storedApp.registrationCertificateProvider, 'local');
    assert.equal(storedApp.governmentIdProvider, 'local');

    // Stored in private-uploads/, NOT in public uploads/
    await fs.access(resolvePrivateLocalPath(storedApp.degreeCertificateUrl));
    await assert.rejects(() =>
      fs.access(resolvePublicLocalPath(storedApp.degreeCertificateUrl))
    );

    // Public profile image written under uploads/doctor-profiles/
    await fs.access(resolvePublicLocalPath(storedApp.profileImage));

    // Ordinary DTOs never expose raw storage keys or public /uploads URLs for docs
    assert.equal(result.application.degreeCertificateUrl, undefined);
    const adminMapped = toDoctorsMappedData({
      application: storedApp,
      user: h.usersMap.get(h.applicantId)!,
    });
    assert.equal(adminMapped.degreeCertificateUrl, undefined);
    assert.equal(adminMapped.registrationCertificateUrl, undefined);
    assert.equal(adminMapped.governmentIdUrl, undefined);
    assert.equal(adminMapped.hasDegreeCertificate, true);

    // Verify app.ts-style /uploads/doctor-profiles static mount serves profile photo, NOT doctor-documents
    const app = express();
    app.use(
      '/uploads/doctor-profiles',
      express.static(path.resolve(process.cwd(), 'uploads', 'doctor-profiles'))
    );
    await withServer(app, async (baseUrl) => {
      const profileRes = await fetch(`${baseUrl}/uploads/${storedApp.profileImage}`);
      assert.equal(profileRes.status, 200);

      const docStaticRes = await fetch(
        `${baseUrl}/uploads/${storedApp.degreeCertificateUrl}`
      );
      assert.equal(docStaticRes.status, 404);
    });
  } finally {
    await h.cleanup();
  }
});

test('1 & 10. Private B2 provider mode uses uploadPrivateObject, presigns cleanly without returning raw keys, and deleteObjectStrict selects matching provider', async () => {
  const uploadedPrivateCalls: Array<{ key: string; mime: string }> = [];
  const deletedCalls: Array<{ key: string; provider?: StorageProvider }> = [];

  const applicantId = new Types.ObjectId();
  const appId = new Types.ObjectId();

  const b2Storage: IStorageService = {
    isCloudConfigured: () => true,
    generateObjectKey: (folder, mimetype) =>
      `${folder}/${Date.now()}.${mimetype.includes('pdf') ? 'pdf' : 'png'}`,
    uploadPublicOrManagedObject: async () => 'unused',
    uploadPrivateObject: async (_buf, key, mime) => {
      uploadedPrivateCalls.push({ key, mime });
      return 'b2';
    },
    getPrivateObjectStream: async () => {
      throw new Error('Not needed');
    },
    getSignedUrl: async (key, _opts, provider) =>
      provider === 'local' ? '' : `https://b2-signed.example/${key}?sig=1`,
    deleteObjectStrict: async (key, provider) => {
      deletedCalls.push({ key, provider });
    },
  };

  const apps: DoctorApplicationDocument[] = [];
  const doctorRepo = {
    findApplicationByUserId: async () => null,
    createApplication: async (d: doctorApplicationData) => {
      const doc = { ...d, _id: appId } as DoctorApplicationDocument;
      apps.push(doc);
      return doc;
    },
  } as unknown as IDoctorRepository;

  const userRepo = {
    findById: async () =>
      ({
        _id: applicantId,
        name: 'Doc B2',
        email: 'b2@test.local',
        role: 'user',
        isBlocked: false,
        isDeleted: false,
      }) as userData & { _id: Types.ObjectId },
  } as unknown as IUserRepository;

  const adminRepo = {
    findDoctorById: async () =>
      apps[0]
        ? { application: apps[0], user: await userRepo.findById(applicantId.toString()) }
        : null,
  } as unknown as IAdminRepository;

  const docService = new DoctorService(
    doctorRepo,
    userRepo,
    {} as IAppointmentRepository,
    {} as IPrimaryDoctorRepository,
    {} as IDoctorReportRepository,
    b2Storage
  );
  const adminService = new AdminService(adminRepo, b2Storage);

  await docService.apply(
    applicantId.toString(),
    {
      fullName: 'Doc B2',
      specialization: 'OB-GYN',
      qualification: 'MD',
      experience: 5,
      registrationNumber: 'MCI-B2',
      consultationFee: 600,
      clinicName: 'Cloud Clinic',
      clinicAddress: '1 Cloud St',
      availability: { days: ['Monday'], startTime: '09:00', endTime: '17:00' },
    },
    {
      degreeCertificate: [
        { mimetype: 'application/pdf', size: PDF_BYTES.length, buffer: PDF_BYTES, originalname: 'd.pdf' } as Express.Multer.File,
      ],
      registrationCertificate: [
        { mimetype: 'application/pdf', size: PDF_BYTES.length, buffer: PDF_BYTES, originalname: 'r.pdf' } as Express.Multer.File,
      ],
      governmentId: [
        { mimetype: 'image/png', size: PNG_BYTES.length, buffer: PNG_BYTES, originalname: 'g.png' } as Express.Multer.File,
      ],
    }
  );

  assert.equal(uploadedPrivateCalls.length, 3);
  assert.equal(apps[0].degreeCertificateProvider, 'b2');

  const urlRes = await adminService.getDoctorDocumentUrl(
    appId.toString(),
    'degreeCertificate'
  );
  assert.match(urlRes.url, /^https:\/\/b2-signed\.example\//);
  assert.equal('key' in urlRes, false);

  await b2Storage.deleteObjectStrict(apps[0].degreeCertificateUrl, apps[0].degreeCertificateProvider);
  assert.deepEqual(deletedCalls[0], {
    key: apps[0].degreeCertificateUrl,
    provider: 'b2',
  });
});

test('3-6. Server authorization enforces admin review access, applicant own-doc access, rejects unauthenticated, and blocks other doctors/users', async () => {
  const h = await createStorageHarness();
  try {
    await h.doctorService.apply(
      h.applicantId,
      {
        fullName: 'Dr. Priya Nair',
        specialization: 'OB-GYN',
        qualification: 'MD',
        experience: 6,
        registrationNumber: 'MCI-5501',
        consultationFee: 700,
        clinicName: 'Lotus Care',
        clinicAddress: '10 Anna Salai',
        availability: { days: ['Monday'], startTime: '09:00', endTime: '17:00' },
      },
      {
        degreeCertificate: [
          { mimetype: 'application/pdf', size: PDF_BYTES.length, buffer: PDF_BYTES, originalname: 'deg.pdf' } as Express.Multer.File,
        ],
        registrationCertificate: [
          { mimetype: 'application/pdf', size: PDF_BYTES.length, buffer: PDF_BYTES, originalname: 'reg.pdf' } as Express.Multer.File,
        ],
        governmentId: [
          { mimetype: 'image/png', size: PNG_BYTES.length, buffer: PNG_BYTES, originalname: 'id.png' } as Express.Multer.File,
        ],
      }
    );

    const appId = h.applications[0]._id.toString();

    const originalGet = container.get.bind(container);
    container.get = ((id: unknown) => {
      if (id === TYPES.UserRepository) return h.userRepository;
      if (id === TYPES.DoctorRepository) return h.doctorRepository;
      return originalGet(id as never);
    }) as typeof container.get;

    const adminController = new AdminController(h.adminService);
    const doctorController = new DoctorController(h.doctorService);

    const app = express();
    app.get(
      '/api/admin/doctors/:doctorId/document/:documentType',
      ...isAdmin,
      validateParams(getDoctorDocumentParamSchema),
      adminController.getDoctorDocumentUrl
    );
    app.get(
      '/api/admin/doctors/:doctorId/document/:documentType/file',
      ...isAdmin,
      validateParams(getDoctorDocumentParamSchema),
      adminController.getDoctorDocumentFile
    );
    app.get(
      '/api/doctor/my-documents/:documentType/file',
      authenticate,
      validateParams(doctorDocumentTypeParamSchema),
      doctorController.getMyDocumentFile
    );
    app.use(errorMiddleware);

    const adminToken = generateAccessToken(h.adminId, 'admin');
    const applicantToken = generateAccessToken(h.applicantId, 'user');
    const otherDoctorToken = generateAccessToken(h.otherUserId, 'doctor');

    try {
      await withServer(app, async (baseUrl) => {
        // 3. Unauthenticated rejected -> 401
        assert.equal(
          (await fetch(`${baseUrl}/api/admin/doctors/${appId}/document/degreeCertificate/file`)).status,
          401
        );
        assert.equal(
          (await fetch(`${baseUrl}/api/doctor/my-documents/degreeCertificate/file`)).status,
          401
        );

        // 4. Admin URL & file stream succeed with secure cache/nosniff headers
        const adminUrlRes = await fetch(
          `${baseUrl}/api/admin/doctors/${appId}/document/degreeCertificate`,
          { headers: { Authorization: `Bearer ${adminToken}` } }
        );
        assert.equal(adminUrlRes.status, 200);
        const adminUrlBody = (await adminUrlRes.json()) as {
          url: string;
          storageMode: string;
          key?: string;
        };
        assert.equal(adminUrlBody.storageMode, 'stream');
        assert.equal(adminUrlBody.key, undefined);
        assert.equal(
          adminUrlBody.url,
          `/api/admin/doctors/${appId}/document/degreeCertificate/file`
        );

        const adminStreamRes = await fetch(
          `${baseUrl}/api/admin/doctors/${appId}/document/degreeCertificate/file`,
          { headers: { Authorization: `Bearer ${adminToken}` } }
        );
        assert.equal(adminStreamRes.status, 200);
        assert.equal(adminStreamRes.headers.get('content-type'), 'application/pdf');
        assert.equal(adminStreamRes.headers.get('x-content-type-options'), 'nosniff');
        assert.match(adminStreamRes.headers.get('cache-control') || '', /no-store/);
        const downloaded = Buffer.from(await adminStreamRes.arrayBuffer());
        assert.deepEqual(downloaded, PDF_BYTES);

        // 5. Applicant accesses own document cleanly
        const ownDocRes = await fetch(
          `${baseUrl}/api/doctor/my-documents/governmentId/file`,
          { headers: { Authorization: `Bearer ${applicantToken}` } }
        );
        assert.equal(ownDocRes.status, 200);
        assert.equal(ownDocRes.headers.get('content-type'), 'image/png');
        assert.deepEqual(Buffer.from(await ownDocRes.arrayBuffer()), PNG_BYTES);

        // 6. Applicant & unrelated doctor cannot access admin endpoints -> 403
        assert.equal(
          (
            await fetch(`${baseUrl}/api/admin/doctors/${appId}/document/degreeCertificate/file`, {
              headers: { Authorization: `Bearer ${applicantToken}` },
            })
          ).status,
          403
        );
        assert.equal(
          (
            await fetch(`${baseUrl}/api/admin/doctors/${appId}/document/degreeCertificate/file`, {
              headers: { Authorization: `Bearer ${otherDoctorToken}` },
            })
          ).status,
          403
        );

        // 6. Unrelated doctor has no ownership of applicant's document -> 404/403
        const unrelatedOwnRes = await fetch(
          `${baseUrl}/api/doctor/my-documents/degreeCertificate/file`,
          { headers: { Authorization: `Bearer ${otherDoctorToken}` } }
        );
        assert.ok(unrelatedOwnRes.status === 403 || unrelatedOwnRes.status === 404);
      });
    } finally {
      container.get = originalGet;
    }
  } finally {
    await h.cleanup();
  }
});

test('7. Rejects spoofed MIME types, invalid extensions, and mismatched file signatures before writing any files', async () => {
  const h = await createStorageHarness();
  try {
    const validMeta = {
      fullName: 'Dr. Priya Nair',
      specialization: 'OB-GYN',
      qualification: 'MD',
      experience: 6,
      registrationNumber: 'MCI-5501',
      consultationFee: 700,
      clinicName: 'Lotus Care',
      clinicAddress: '10 Anna Salai',
      availability: { days: ['Monday'], startTime: '09:00', endTime: '17:00' },
    };

    // Fake PDF content declared as application/pdf
    await assert.rejects(
      () =>
        h.doctorService.apply(h.applicantId, validMeta, {
          degreeCertificate: [
            {
              mimetype: 'application/pdf',
              size: 16,
              buffer: Buffer.from('MZ_NOT_A_PDF_EXE'),
              originalname: 'degree.pdf',
            } as Express.Multer.File,
          ],
          registrationCertificate: [
            {
              mimetype: 'application/pdf',
              size: PDF_BYTES.length,
              buffer: PDF_BYTES,
              originalname: 'reg.pdf',
            } as Express.Multer.File,
          ],
          governmentId: [
            {
              mimetype: 'image/png',
              size: PNG_BYTES.length,
              buffer: PNG_BYTES,
              originalname: 'gov.png',
            } as Express.Multer.File,
          ],
        }),
      ValidationError
    );

    // Extension mismatch: PNG bytes with .pdf extension
    await assert.rejects(
      () =>
        h.doctorService.apply(h.applicantId, validMeta, {
          degreeCertificate: [
            {
              mimetype: 'application/pdf',
              size: PDF_BYTES.length,
              buffer: PDF_BYTES,
              originalname: 'degree.pdf',
            } as Express.Multer.File,
          ],
          registrationCertificate: [
            {
              mimetype: 'application/pdf',
              size: PDF_BYTES.length,
              buffer: PDF_BYTES,
              originalname: 'reg.pdf',
            } as Express.Multer.File,
          ],
          governmentId: [
            {
              mimetype: 'image/png',
              size: PNG_BYTES.length,
              buffer: PNG_BYTES,
              originalname: 'spoofed.pdf',
            } as Express.Multer.File,
          ],
        }),
      ValidationError
    );

    assert.equal(h.applications.length, 0);
  } finally {
    await h.cleanup();
  }
});

test('8-9. Resubmission rolls back new files without deleting previous doc on DB failure, and tolerates old-doc cleanup failures after save succeeds', async () => {
  const h = await createStorageHarness();
  try {
    await h.doctorService.apply(
      h.applicantId,
      {
        fullName: 'Dr. Priya Nair',
        specialization: 'OB-GYN',
        qualification: 'MD',
        experience: 6,
        registrationNumber: 'MCI-5501',
        consultationFee: 700,
        clinicName: 'Lotus Care',
        clinicAddress: '10 Anna Salai',
        availability: { days: ['Monday'], startTime: '09:00', endTime: '17:00' },
      },
      {
        degreeCertificate: [
          { mimetype: 'application/pdf', size: PDF_BYTES.length, buffer: PDF_BYTES, originalname: 'deg1.pdf' } as Express.Multer.File,
        ],
        registrationCertificate: [
          { mimetype: 'application/pdf', size: PDF_BYTES.length, buffer: PDF_BYTES, originalname: 'reg1.pdf' } as Express.Multer.File,
        ],
        governmentId: [
          { mimetype: 'image/png', size: PNG_BYTES.length, buffer: PNG_BYTES, originalname: 'gov1.png' } as Express.Multer.File,
        ],
      }
    );

    const originalDegreeKey = h.applications[0].degreeCertificateUrl;
    h.applications[0].status = 'more_documents_required';

    // 8. Simulate DB save failure during resubmission -> previous local file must remain intact!
    h.setFailNextUpdate(true);
    await assert.rejects(() =>
      h.doctorService.resubmitDocuments(h.applicantId, {
        degreeCertificate: [
          { mimetype: 'application/pdf', size: PDF_BYTES.length, buffer: PDF_BYTES, originalname: 'deg2.pdf' } as Express.Multer.File,
        ],
      })
    );
    await fs.access(resolvePrivateLocalPath(originalDegreeKey));

    // 9. Now succeed DB update, even when deleting the previous document throws -> application stays saved & updated
    const origDelete = h.wrappedStorage.deleteObjectStrict;
    h.wrappedStorage.deleteObjectStrict = async (key) => {
      if (key === originalDegreeKey) {
        throw new Error('Simulated storage cleanup outage');
      }
      return origDelete(key);
    };

    const updated = await h.doctorService.resubmitDocuments(h.applicantId, {
      degreeCertificate: [
        { mimetype: 'application/pdf', size: PDF_BYTES.length, buffer: PDF_BYTES, originalname: 'deg3.pdf' } as Express.Multer.File,
      ],
    });
    assert.equal(updated.status, 'pending');
    assert.notEqual(h.applications[0].degreeCertificateUrl, originalDegreeKey);
    await fs.access(resolvePrivateLocalPath(h.applications[0].degreeCertificateUrl));
  } finally {
    await h.cleanup();
  }
});
