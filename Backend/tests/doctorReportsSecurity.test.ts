import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { Readable } from 'node:stream';
import { Types } from 'mongoose';

import app from '../src/app.js';
import { container } from '../src/container/index.js';
import { TYPES } from '../src/container/types.js';
import { generateAccessToken } from '../src/utils/jwt.js';
import { DoctorReportRepository } from '../src/repositories/doctorReport/implementation/doctorReport.repository.js';
import { MedicalRecordRepository } from '../src/repositories/medicalRecord/implementation/medicalRecord.repository.js';
import { PrimaryDoctorRepository } from '../src/repositories/primaryDoctor/implementation/primaryDoctor.repository.js';
import { AppointmentRepository } from '../src/repositories/appointment/implementation/appointment.repository.js';
import { B2StorageService } from '../src/services/storage/implementation/b2Storage.service.js';
import type { IMedicalRecordDocument } from '../src/models/medicalRecord.model.js';
import type { IPrimaryDoctorRelationshipDocument } from '../src/models/primaryDoctorRelationship.model.js';
import type { DoctorApplicationWithUser } from '../src/types/doctor.js';
import type { userData } from '../src/types/user.js';

type StoredUser = userData & { _id: Types.ObjectId };

const withServer = async (
  run: (baseUrl: string) => Promise<void>
): Promise<void> => {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address();
  if (!address || typeof address === 'string') {
    server.close();
    throw new Error('Failed to bind ephemeral port.');
  }
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    await run(baseUrl);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
};

test('Production Router Security: enforces admin aggregate-only Doctor Reports access, blocks admin report downloads, and preserves doctor consent RBAC', async () => {
  const adminId = new Types.ObjectId();
  const patientId = new Types.ObjectId();
  const otherPatientId = new Types.ObjectId();
  const primaryDoctorId = new Types.ObjectId();
  const unrelatedDoctorId = new Types.ObjectId();
  const primaryDoctorAppId = new Types.ObjectId();
  const unrelatedDoctorAppId = new Types.ObjectId();
  const recordId = new Types.ObjectId();
  const testRequestId = new Types.ObjectId();
  const testRecordId = new Types.ObjectId();
  const reportId = new Types.ObjectId();

  const users = new Map<string, StoredUser>([
    [
      adminId.toString(),
      {
        _id: adminId,
        name: 'System Admin',
        fullName: 'System Admin',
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
    [
      patientId.toString(),
      {
        _id: patientId,
        name: 'Meera Nair',
        fullName: 'Meera Nair',
        email: 'meera@pregnacare.test',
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
    [
      otherPatientId.toString(),
      {
        _id: otherPatientId,
        name: 'Anjali Menon',
        fullName: 'Anjali Menon',
        email: 'anjali@pregnacare.test',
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
    [
      primaryDoctorId.toString(),
      {
        _id: primaryDoctorId,
        name: 'Dr. Kavya Menon',
        fullName: 'Dr. Kavya Menon',
        email: 'kavya@pregnacare.test',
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
      unrelatedDoctorId.toString(),
      {
        _id: unrelatedDoctorId,
        name: 'Dr. Rohan Verma',
        fullName: 'Dr. Rohan Verma',
        email: 'rohan@pregnacare.test',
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

  const doctorApps = new Map<string, DoctorApplicationWithUser>([
    [
      primaryDoctorId.toString(),
      {
        application: {
          _id: primaryDoctorAppId,
          fullName: 'Dr. Kavya Menon',
          specialization: 'Obstetrics & Gynecology',
          qualification: 'MBBS, MD',
          experience: 10,
          registrationNumber: 'KMC-55123',
          consultationFee: 600,
          clinicName: 'Care Clinic',
          clinicAddress: 'Kochi',
          availability: { days: ['Monday'], startTime: '09:00', endTime: '17:00' },
          profileImage: '',
          degreeCertificate: 'private/deg.pdf',
          registrationCertificate: 'private/reg.pdf',
          governmentId: 'private/gov.pdf',
          status: 'approved',
          isBlocked: false,
          isDeleted: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        user: users.get(primaryDoctorId.toString())!,
      } as unknown as DoctorApplicationWithUser,
    ],
    [
      unrelatedDoctorId.toString(),
      {
        application: {
          _id: unrelatedDoctorAppId,
          fullName: 'Dr. Rohan Verma',
          specialization: 'Obstetrics & Gynecology',
          qualification: 'MBBS, MS',
          experience: 6,
          registrationNumber: 'KMC-99881',
          consultationFee: 500,
          clinicName: 'City Clinic',
          clinicAddress: 'Kochi',
          availability: { days: ['Tuesday'], startTime: '10:00', endTime: '18:00' },
          profileImage: '',
          degreeCertificate: 'private/deg2.pdf',
          registrationCertificate: 'private/reg2.pdf',
          governmentId: 'private/gov2.pdf',
          status: 'approved',
          isBlocked: false,
          isDeleted: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        user: users.get(unrelatedDoctorId.toString())!,
      } as unknown as DoctorApplicationWithUser,
    ],
  ]);

  let shareConsent = true;
  const storedMedicalRecord = {
    _id: recordId,
    patientId,
    title: 'Sensitive Anomaly Scan',
    category: 'scan_report',
    recordDate: '2026-06-01',
    fileKey: 'private/records/sensitive-scan.pdf',
    originalFileName: 'Anomaly_Scan_Meera.pdf',
    mimeType: 'application/pdf',
    fileSize: 4096,
    storageProvider: 'b2',
    isDeleted: false,
  } as unknown as IMedicalRecordDocument;

  const originalContainerGet = container.get.bind(container);
  const mocks = [
    // Ensure auth middleware sees mock repositories (not mongoose instance check skip)
    mock.method(container, 'get', (serviceIdentifier: unknown) => {
      if (serviceIdentifier === TYPES.UserRepository) {
        return { findById: async (id: string) => users.get(id) ?? null };
      }
      if (serviceIdentifier === TYPES.DoctorRepository) {
        return { findApplicationByUserId: async (id: string) => doctorApps.get(id) ?? null };
      }
      return originalContainerGet(serviceIdentifier as never);
    }),
    mock.method(DoctorReportRepository.prototype, 'getAdminOverviewStats', async () => ({
      totalReports: 2,
      submittedCount: 1,
      underInvestigationCount: 0,
      resolvedCount: 1,
      byReason: [
        { reason: 'missed_appointment', count: 1 },
        { reason: 'billing_issue', count: 1 },
      ],
      trends: [
        { dateKey: '2026-12-22', label: 'Dec 22', count: 1 },
        { dateKey: '2026-12-23', label: 'Dec 23', count: 1 },
      ],
    })),
    mock.method(
      MedicalRecordRepository.prototype,
      'findById',
      async (id: string) => (id === recordId.toString() ? storedMedicalRecord : null)
    ),
    mock.method(PrimaryDoctorRepository.prototype, 'findActiveRelationship', async (pId: string) => {
      if (pId === patientId.toString()) {
        return {
          _id: new Types.ObjectId(),
          patientId,
          doctorId: primaryDoctorId,
          status: 'active',
          shareMedicalRecordsConsent: shareConsent,
        } as unknown as IPrimaryDoctorRelationshipDocument;
      }
      return null;
    }),
    mock.method(AppointmentRepository.prototype, 'findDoctorAppointments', async () => []),
    mock.method(B2StorageService.prototype, 'getPrivateObjectStream', async () => {
      const pdfBytes = Buffer.from('%PDF-1.4\n%SENSITIVE_REPORT\n');
      return {
        stream: Readable.from(pdfBytes),
        contentType: 'application/pdf',
        contentLength: pdfBytes.length,
      };
    }),
  ];

  const adminToken = generateAccessToken(adminId.toString(), 'admin');
  const patientToken = generateAccessToken(patientId.toString(), 'user');
  const otherPatientToken = generateAccessToken(otherPatientId.toString(), 'user');
  const primaryDoctorToken = generateAccessToken(primaryDoctorId.toString(), 'doctor');
  const unrelatedDoctorToken = generateAccessToken(unrelatedDoctorId.toString(), 'doctor');

  try {
    await withServer(async (baseUrl) => {
      // 1. Admin can retrieve aggregate Doctor Reports Overview
      const overviewRes = await fetch(`${baseUrl}/api/admin/doctor-reports/overview`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(overviewRes.status, 200);
      const overviewRaw = await overviewRes.text();
      assert.equal(overviewRaw.includes('fileKey'), false);
      assert.equal(overviewRaw.includes('signedUrl'), false);
      assert.equal(overviewRaw.includes('description'), false);
      assert.equal(overviewRaw.includes('patientId'), false);
      const overviewJson = JSON.parse(overviewRaw) as {
        success: boolean;
        data: {
          totalReports: number;
          submittedCount: number;
          underInvestigationCount: number;
          resolvedCount: number;
          byReason: Array<{ reason: string; count: number }>;
          trends: Array<{ dateKey: string; label: string; count: number }>;
        };
      };
      assert.equal(overviewJson.success, true);
      assert.equal(overviewJson.data.totalReports, 2);
      assert.equal(overviewJson.data.submittedCount, 1);
      assert.equal(overviewJson.data.resolvedCount, 1);

      // 2. Admin receives 403 when requesting detailed doctor reports endpoints
      const listRes = await fetch(`${baseUrl}/api/admin/doctor-reports`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(listRes.status, 403);

      const detailRes = await fetch(`${baseUrl}/api/admin/doctor-reports/${reportId.toString()}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(detailRes.status, 403);

      const resolveRes = await fetch(
        `${baseUrl}/api/admin/doctor-reports/${reportId.toString()}/resolve`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ adminRemarks: 'Attempted admin resolution', status: 'resolved' }),
        }
      );
      assert.equal(resolveRes.status, 403);

      // 3. Admin receives 403 when attempting medical report streaming or downloads on all endpoints
      const adminTestReqStreamRes = await fetch(
        `${baseUrl}/api/admin/test-requests/${testRequestId.toString()}/reports/${recordId.toString()}/file`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      assert.equal(adminTestReqStreamRes.status, 403);

      const adminViewRes = await fetch(
        `${baseUrl}/api/medical-records/${recordId.toString()}/view`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      assert.equal(adminViewRes.status, 403);

      const adminDownloadRes = await fetch(
        `${baseUrl}/api/medical-records/${recordId.toString()}/download`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      assert.equal(adminDownloadRes.status, 403);

      const adminTestReportRes = await fetch(
        `${baseUrl}/api/tests/${testRecordId.toString()}/report`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      assert.equal(adminTestReportRes.status, 403);

      // 4. Another patient and unrelated doctor cannot access patient's medical record
      const otherPatientViewRes = await fetch(
        `${baseUrl}/api/medical-records/${recordId.toString()}/view`,
        { headers: { Authorization: `Bearer ${otherPatientToken}` } }
      );
      assert.equal(otherPatientViewRes.status, 404);

      const unrelatedDoctorViewRes = await fetch(
        `${baseUrl}/api/medical-records/${recordId.toString()}/view`,
        { headers: { Authorization: `Bearer ${unrelatedDoctorToken}` } }
      );
      assert.equal(unrelatedDoctorViewRes.status, 403);

      // 5. Authorized primary doctor retains access when consent is active
      const doctorViewRes = await fetch(
        `${baseUrl}/api/medical-records/${recordId.toString()}/view`,
        { headers: { Authorization: `Bearer ${primaryDoctorToken}` } }
      );
      assert.equal(doctorViewRes.status, 200);
      const pdfBody = await doctorViewRes.text();
      assert.ok(pdfBody.includes('%PDF-1.4'));

      // 6. Revoked consent blocks primary doctor access
      shareConsent = false;
      const revokedConsentRes = await fetch(
        `${baseUrl}/api/medical-records/${recordId.toString()}/view`,
        { headers: { Authorization: `Bearer ${primaryDoctorToken}` } }
      );
      assert.equal(revokedConsentRes.status, 403);

      // 7. Unauthenticated & non-admin users cannot access admin endpoints
      const unauthOverviewRes = await fetch(`${baseUrl}/api/admin/doctor-reports/overview`);
      assert.equal(unauthOverviewRes.status, 401);

      const unauthListRes = await fetch(`${baseUrl}/api/admin/doctor-reports`);
      assert.equal(unauthListRes.status, 401);

      const patientOverviewRes = await fetch(`${baseUrl}/api/admin/doctor-reports/overview`, {
        headers: { Authorization: `Bearer ${patientToken}` },
      });
      assert.equal(patientOverviewRes.status, 403);

      const doctorOverviewRes = await fetch(`${baseUrl}/api/admin/doctor-reports/overview`, {
        headers: { Authorization: `Bearer ${primaryDoctorToken}` },
      });
      assert.equal(doctorOverviewRes.status, 403);
    });
  } finally {
    for (const m of mocks) {
      m.mock.restore();
    }
  }
});
