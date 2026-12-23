import "reflect-metadata";
import { injectable, inject, optional } from "inversify";
import fs from "node:fs/promises";
import path from "node:path";
import { TYPES } from "../../../container/types.js";
import type { IAdminService, AdminDocumentStreamDTO } from "../interface/IAdmin.service.js";
import type { IAdminRepository } from "../../../repositories/admin/interface/IAdmin.repository.js";
import type { ITestRequestRepository } from "../../../repositories/testRequest/interface/ITestRequest.repository.js";
import type { IMedicalRecordRepository } from "../../../repositories/medicalRecord/interface/IMedicalRecord.repository.js";
import type { ISubscriptionPlanRepository } from "../../../repositories/subscriptionPlan/interface/ISubscriptionPlan.repository.js";
import type { ISubscriptionRepository } from "../../../repositories/subscription/interface/ISubscription.repository.js";
import {
  toUserMappedData,
  toDoctorsMappedData,
  toAdminTestRequestDTO,
  toAdminTestRequestDetailDTO,
} from "../../../mapper/admin.mapper.js";
import { toSubscriptionPlanDTO } from "../../../mapper/subscription.mapper.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { MessageResponseDTO } from "../../../dtos/auth.dto.js";
import type { SubscriptionPlanDTO } from "../../../dtos/subscription.dto.js";
import {
  AdminDashboardStatsDTO,
  AdminPremiumOverviewDTO,
  AdminSubscriptionsQueryDTO,
  AdminTestRequestDetailDTO,
  AdminTestRequestFilterQueryDTO,
  AdminUserGrowthDTO,
  CreateSubscriptionPlanDTO,
  DocumentPresignedUrlDTO,
  GetMappedDoctorsResponse,
  GetMappedUsersResponse,
  PaginatedAdminSubscriptionsDTO,
  PaginatedAdminTestRequestsDTO,
  UpdateSubscriptionPlanDTO,
  UserGrowthPeriod,
  VerifyDoctorDTO,
} from "../../../dtos/admin.dto.js";
import type { IStorageService } from "../../storage/interface/IStorage.service.js";
import {
  resolvePrivateLocalPath,
  resolvePublicLocalPath,
  type StorageProvider,
} from "../../../utils/s3Upload.js";
import { DocumentType } from "../interface/IAdmin.service.js";
import { ForbiddenError, NotFoundError, ValidationError } from "../../../shared/errors/AppError.js";
import type { DoctorStatus } from "../../../types/doctor.js";

@injectable()
export class AdminService implements IAdminService {
  constructor(
    @inject(TYPES.AdminRepository) private adminRepository: IAdminRepository,
    @inject(TYPES.StorageService) private storageService: IStorageService,
    @inject(TYPES.TestRequestRepository)
    @optional()
    private testRequestRepository?: ITestRequestRepository,
    @inject(TYPES.MedicalRecordRepository)
    @optional()
    private medicalRecordRepository?: IMedicalRecordRepository,
    @inject(TYPES.SubscriptionPlanRepository)
    @optional()
    private subscriptionPlanRepository?: ISubscriptionPlanRepository,
    @inject(TYPES.SubscriptionRepository)
    @optional()
    private subscriptionRepository?: ISubscriptionRepository
  ) { }

  async getAllUsers(page: number, limit: number): Promise<GetMappedUsersResponse> {
    const { users, total } = await this.adminRepository.findAllUsers(page, limit);
    return {
      users: users.map(toUserMappedData),
      totalUsers: total,
      totalPages: Math.ceil(total / limit),
    };
  }

  async blockUser(userId: string): Promise<MessageResponseDTO> {
    const user = await this.adminRepository.findUserById(userId);
    if (!user) throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
    await this.adminRepository.blockUser(userId);
    return { message: HttpResponse.USER_BLOCKED };
  }

  async unblockUser(userId: string): Promise<MessageResponseDTO> {
    const user = await this.adminRepository.findUserById(userId);
    if (!user) throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
    await this.adminRepository.unblockUser(userId);
    return { message: HttpResponse.USER_UNBLOCK_SUCCESS };
  }

  async deleteUser(userId: string): Promise<MessageResponseDTO> {
    const user = await this.adminRepository.findUserById(userId);
    if (!user) throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
    await this.adminRepository.softDeleteUser(userId);
    return { message: HttpResponse.USER_DELETE_SUCCESS };
  }

  // Doctor Management
  async getAllDoctors(
    page: number,
    limit: number
  ): Promise<GetMappedDoctorsResponse> {
    const { doctors, total } =
      await this.adminRepository.findAllDoctors(page, limit);

    const mappedDoctors = await Promise.all(
      doctors.map(async (doctor) => {
        const mappedDoctor = toDoctorsMappedData(doctor);
        const profileImageKey = doctor.application.profileImage;

        if (!profileImageKey) {
          return mappedDoctor;
        }

        const profileImageUrl = await this.storageService.getSignedUrl(
          profileImageKey,
          { expiresIn: 600 }
        );

        return {
          ...mappedDoctor,
          profileImage: profileImageUrl,
        };
      })
    );

    const totalPages = Math.ceil(total / limit);

    return {
      doctors: mappedDoctors,
      totalDoctors: total,
      totalPages,
      doctorPages: totalPages,
    };
  }
  async verifyDoctor(
    doctorId: string,
    adminId: string,
    dto: VerifyDoctorDTO
  ): Promise<MessageResponseDTO> {
    const doctor = await this.adminRepository.findDoctorById(doctorId);
    if (!doctor) throw new NotFoundError(HttpResponse.DOCTOR_NOT_FOUND);

    const trimmedRemarks = dto.remarks?.trim();
    if (
      (dto.action === "reject" || dto.action === "more_documents_required") &&
      (!trimmedRemarks || trimmedRemarks.length < 3)
    ) {
      throw new ValidationError(
        dto.action === "reject"
          ? "Rejection reason must be at least 3 characters."
          : "Please specify the required documents (at least 3 characters)."
      );
    }

    const actionToStatus: Record<VerifyDoctorDTO["action"], DoctorStatus> = {
      approve: "approved",
      reject: "rejected",
      more_documents_required: "more_documents_required",
      under_review: "under_review",
    };

    await this.adminRepository.verifyDoctor(
      doctorId,
      actionToStatus[dto.action],
      adminId,
      trimmedRemarks
    );

    const messageMap: Record<VerifyDoctorDTO["action"], string> = {
      approve: HttpResponse.DOCTOR_APPROVED,
      reject: HttpResponse.DOCTOR_REJECTED,
      more_documents_required: "Requested more documents from doctor",
      under_review: "Application moved to under review",
    };

    return {
      message: messageMap[dto.action] || "Doctor status updated",
    };
  }

  async approveDoctor(doctorId: string, adminId: string): Promise<MessageResponseDTO> {
    const doctor = await this.adminRepository.findDoctorById(doctorId);
    if (!doctor) throw new NotFoundError(HttpResponse.DOCTOR_NOT_FOUND);

    await this.adminRepository.approveDoctor(doctorId, adminId);
    return { message: HttpResponse.DOCTOR_APPROVED };
  }

  async rejectDoctor(
    doctorId: string,
    adminId: string,
    rejectionReason?: string
  ): Promise<MessageResponseDTO> {
    const doctor = await this.adminRepository.findDoctorById(doctorId);
    if (!doctor) throw new NotFoundError(HttpResponse.DOCTOR_NOT_FOUND);

    const trimmedReason = rejectionReason?.trim();
    if (!trimmedReason || trimmedReason.length < 3) {
      throw new ValidationError("Rejection reason must be at least 3 characters.");
    }

    await this.adminRepository.rejectDoctor(doctorId, trimmedReason, adminId);
    return { message: HttpResponse.DOCTOR_REJECTED };
  }

  async blockDoctor(doctorId: string): Promise<MessageResponseDTO> {
    const doctor = await this.adminRepository.findDoctorById(doctorId);
    if (!doctor) throw new NotFoundError(HttpResponse.DOCTOR_NOT_FOUND);
    await this.adminRepository.blockDoctor(doctorId);
    return { message: HttpResponse.DOCTOR_BLOCK_SUCCESS };
  }

  async unblockDoctor(doctorId: string): Promise<MessageResponseDTO> {
    const doctor = await this.adminRepository.findDoctorById(doctorId);
    if (!doctor) throw new NotFoundError(HttpResponse.DOCTOR_NOT_FOUND);
    await this.adminRepository.unblockDoctor(doctorId);
    return { message: HttpResponse.DOCTOR_UNBLOCK_SUCCESS };
  }

  async deleteDoctor(doctorId: string): Promise<MessageResponseDTO> {
    const doctor = await this.adminRepository.findDoctorById(doctorId);
    if (!doctor) throw new NotFoundError(HttpResponse.DOCTOR_NOT_FOUND);
    await this.adminRepository.softDeleteDoctor(doctorId);
    return { message: HttpResponse.DOCTOR_DELETE_SUCCESS };
  }

  private async _resolveDocumentProvider(
    explicitProvider: StorageProvider | undefined,
    key: string
  ): Promise<StorageProvider> {
    if (explicitProvider) return explicitProvider;

    const localCandidates = [resolvePrivateLocalPath, resolvePublicLocalPath];
    for (const resolver of localCandidates) {
      try {
        await fs.access(resolver(key));
        return "local";
      } catch {
        // Not at this local path
      }
    }

    return this.storageService.isCloudConfigured() ? "b2" : "local";
  }

  private _inferMimeType(key: string): string {
    const ext = path.extname(key).toLowerCase();
    if (ext === ".pdf") return "application/pdf";
    if (ext === ".png") return "image/png";
    if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
    return "application/octet-stream";
  }

  private async _resolveDoctorDocumentKeyAndProvider(
    doctorId: string,
    documentType: DocumentType
  ): Promise<{ key: string; provider: StorageProvider }> {
    const result = await this.adminRepository.findDoctorById(doctorId);
    if (!result) throw new NotFoundError(HttpResponse.DOCTOR_NOT_FOUND);

    const { application } = result;

    const docMap: Record<
      DocumentType,
      { key?: string; provider?: StorageProvider }
    > = {
      degreeCertificate: {
        key: application.degreeCertificateUrl,
        provider: application.degreeCertificateProvider,
      },
      registrationCertificate: {
        key: application.registrationCertificateUrl,
        provider: application.registrationCertificateProvider,
      },
      governmentId: {
        key: application.governmentIdUrl,
        provider: application.governmentIdProvider,
      },
    };

    const entry = docMap[documentType];
    if (!entry?.key) {
      throw new NotFoundError(`Document "${documentType}" not found for this application.`);
    }

    const provider = await this._resolveDocumentProvider(entry.provider, entry.key);
    return { key: entry.key, provider };
  }

  async getDoctorDocumentUrl(
    doctorId: string,
    documentType: DocumentType
  ): Promise<DocumentPresignedUrlDTO> {
    const { key, provider } = await this._resolveDoctorDocumentKeyAndProvider(
      doctorId,
      documentType
    );

    const EXPIRY_SECONDS = 600; // 10 minutes
    if (provider === "local") {
      return {
        url: `/api/admin/doctors/${doctorId}/document/${documentType}/file`,
        expiresIn: EXPIRY_SECONDS,
        storageMode: "stream",
      };
    }

    const url = await this.storageService.getSignedUrl(
      key,
      { expiresIn: EXPIRY_SECONDS },
      provider
    );

    return {
      url: url || `/api/admin/doctors/${doctorId}/document/${documentType}/file`,
      expiresIn: EXPIRY_SECONDS,
      storageMode: url ? "signed" : "stream",
    };
  }

  async getDoctorDocumentFile(
    doctorId: string,
    documentType: DocumentType
  ): Promise<AdminDocumentStreamDTO> {
    const { key, provider } = await this._resolveDoctorDocumentKeyAndProvider(
      doctorId,
      documentType
    );
    const stored = await this.storageService.getPrivateObjectStream(key, provider);
    const mimeType = stored.contentType || this._inferMimeType(key);
    const fileName = `${documentType}${path.extname(key) || ".pdf"}`;

    return {
      stream: stored.stream,
      mimeType,
      fileName,
      fileSize: stored.contentLength,
    };
  }

  async getDashboardStats(): Promise<AdminDashboardStatsDTO> {
    return this.adminRepository.getDashboardStats();
  }

  async getTestRequests(
    query: AdminTestRequestFilterQueryDTO
  ): Promise<PaginatedAdminTestRequestsDTO> {
    if (!this.testRequestRepository?.findPaginatedForAdmin) {
      throw new Error("TestRequest monitoring repository is not configured.");
    }

    const { items, total, summary } =
      await this.testRequestRepository.findPaginatedForAdmin({
        page: query.page,
        limit: query.limit,
        search: query.search,
        status: query.status,
        reportStatus: query.reportStatus,
        sort: query.sort,
      });

    const totalPages = Math.max(1, Math.ceil(total / query.limit));

    return {
      items: items.map(toAdminTestRequestDTO),
      pagination: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages,
        hasNextPage: query.page < totalPages,
        hasPrevPage: query.page > 1,
      },
      summary,
    };
  }

  async getTestRequestById(
    requestId: string
  ): Promise<AdminTestRequestDetailDTO> {
    if (!this.testRequestRepository) {
      throw new Error("TestRequest monitoring repository is not configured.");
    }

    const doc = await this.testRequestRepository.findById(requestId);
    if (!doc) {
      throw new NotFoundError(HttpResponse.TEST_REQUEST_NOT_FOUND);
    }

    return toAdminTestRequestDetailDTO(doc);
  }

  async getTestRequestReportFile(
    _requestId: string,
    _recordId: string
  ): Promise<AdminDocumentStreamDTO> {
    throw new ForbiddenError(
      "Administrators are not permitted to view, stream, or download patient medical report files."
    );
  }

  async getPremiumOverview(): Promise<AdminPremiumOverviewDTO> {
    if (!this.subscriptionRepository?.getAdminOverviewStats) {
      throw new Error("Subscription repository is not configured.");
    }
    return this.subscriptionRepository.getAdminOverviewStats();
  }

  async getAllPlans(): Promise<SubscriptionPlanDTO[]> {
    if (!this.subscriptionPlanRepository?.findAllPlans) {
      throw new Error("Subscription plan repository is not configured.");
    }
    const plans = await this.subscriptionPlanRepository.findAllPlans();
    return plans.map(toSubscriptionPlanDTO);
  }

  async createPlan(dto: CreateSubscriptionPlanDTO): Promise<SubscriptionPlanDTO> {
    if (!this.subscriptionPlanRepository) {
      throw new Error("Subscription plan repository is not configured.");
    }
    const created = await this.subscriptionPlanRepository.createPlan({
      name: dto.name.trim(),
      description: dto.description?.trim() || undefined,
      price: dto.price,
      currency: dto.currency.trim().toUpperCase(),
      durationDays: dto.durationDays,
      features: dto.features.map((f) => f.trim()).filter(Boolean),
      isActive: dto.isActive ?? true,
    });
    return toSubscriptionPlanDTO(created);
  }

  async updatePlan(
    planId: string,
    dto: UpdateSubscriptionPlanDTO
  ): Promise<SubscriptionPlanDTO> {
    if (!this.subscriptionPlanRepository) {
      throw new Error("Subscription plan repository is not configured.");
    }
    const existing = await this.subscriptionPlanRepository.findPlanById(planId);
    if (!existing) {
      throw new NotFoundError("Subscription plan not found.");
    }

    const updatePayload: Partial<CreateSubscriptionPlanDTO> = {};
    if (dto.name !== undefined) updatePayload.name = dto.name.trim();
    if (dto.description !== undefined) updatePayload.description = dto.description.trim();
    if (dto.price !== undefined) updatePayload.price = dto.price;
    if (dto.currency !== undefined) updatePayload.currency = dto.currency.trim().toUpperCase();
    if (dto.durationDays !== undefined) updatePayload.durationDays = dto.durationDays;
    if (dto.features !== undefined) {
      updatePayload.features = dto.features.map((f) => f.trim()).filter(Boolean);
    }
    if (dto.isActive !== undefined) updatePayload.isActive = dto.isActive;

    const updated = await this.subscriptionPlanRepository.updatePlan(planId, updatePayload);
    if (!updated) {
      throw new NotFoundError("Subscription plan not found.");
    }
    return toSubscriptionPlanDTO(updated);
  }

  async getSubscriptions(
    query: AdminSubscriptionsQueryDTO
  ): Promise<PaginatedAdminSubscriptionsDTO> {
    if (!this.subscriptionRepository?.findPaginatedForAdmin) {
      throw new Error("Subscription repository is not configured.");
    }
    const { items, total } = await this.subscriptionRepository.findPaginatedForAdmin(query);
    const totalPages = Math.max(1, Math.ceil(total / query.limit));
    return {
      items,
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

  async getUserGrowthAnalytics(period: UserGrowthPeriod): Promise<AdminUserGrowthDTO> {
    if (!this.adminRepository.getUserGrowthAnalytics) {
      throw new Error("User growth analytics repository is not configured.");
    }
    return this.adminRepository.getUserGrowthAnalytics(period);
  }
}
