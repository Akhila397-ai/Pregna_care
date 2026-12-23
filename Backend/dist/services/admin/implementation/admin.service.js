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
import { injectable, inject, optional } from "inversify";
import fs from "node:fs/promises";
import path from "node:path";
import { TYPES } from "../../../container/types.js";
import { toUserMappedData, toDoctorsMappedData, toAdminTestRequestDTO, toAdminTestRequestDetailDTO, } from "../../../mapper/admin.mapper.js";
import { toSubscriptionPlanDTO } from "../../../mapper/subscription.mapper.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { resolvePrivateLocalPath, resolvePublicLocalPath, } from "../../../utils/s3Upload.js";
import { ForbiddenError, NotFoundError, ValidationError } from "../../../shared/errors/AppError.js";
let AdminService = class AdminService {
    adminRepository;
    storageService;
    testRequestRepository;
    medicalRecordRepository;
    subscriptionPlanRepository;
    subscriptionRepository;
    constructor(adminRepository, storageService, testRequestRepository, medicalRecordRepository, subscriptionPlanRepository, subscriptionRepository) {
        this.adminRepository = adminRepository;
        this.storageService = storageService;
        this.testRequestRepository = testRequestRepository;
        this.medicalRecordRepository = medicalRecordRepository;
        this.subscriptionPlanRepository = subscriptionPlanRepository;
        this.subscriptionRepository = subscriptionRepository;
    }
    async getAllUsers(page, limit) {
        const { users, total } = await this.adminRepository.findAllUsers(page, limit);
        return {
            users: users.map(toUserMappedData),
            totalUsers: total,
            totalPages: Math.ceil(total / limit),
        };
    }
    async blockUser(userId) {
        const user = await this.adminRepository.findUserById(userId);
        if (!user)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        await this.adminRepository.blockUser(userId);
        return { message: HttpResponse.USER_BLOCKED };
    }
    async unblockUser(userId) {
        const user = await this.adminRepository.findUserById(userId);
        if (!user)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        await this.adminRepository.unblockUser(userId);
        return { message: HttpResponse.USER_UNBLOCK_SUCCESS };
    }
    async deleteUser(userId) {
        const user = await this.adminRepository.findUserById(userId);
        if (!user)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        await this.adminRepository.softDeleteUser(userId);
        return { message: HttpResponse.USER_DELETE_SUCCESS };
    }
    // Doctor Management
    async getAllDoctors(page, limit) {
        const { doctors, total } = await this.adminRepository.findAllDoctors(page, limit);
        const mappedDoctors = await Promise.all(doctors.map(async (doctor) => {
            const mappedDoctor = toDoctorsMappedData(doctor);
            const profileImageKey = doctor.application.profileImage;
            if (!profileImageKey) {
                return mappedDoctor;
            }
            const profileImageUrl = await this.storageService.getSignedUrl(profileImageKey, { expiresIn: 600 });
            return {
                ...mappedDoctor,
                profileImage: profileImageUrl,
            };
        }));
        const totalPages = Math.ceil(total / limit);
        return {
            doctors: mappedDoctors,
            totalDoctors: total,
            totalPages,
            doctorPages: totalPages,
        };
    }
    async verifyDoctor(doctorId, adminId, dto) {
        const doctor = await this.adminRepository.findDoctorById(doctorId);
        if (!doctor)
            throw new NotFoundError(HttpResponse.DOCTOR_NOT_FOUND);
        const trimmedRemarks = dto.remarks?.trim();
        if ((dto.action === "reject" || dto.action === "more_documents_required") &&
            (!trimmedRemarks || trimmedRemarks.length < 3)) {
            throw new ValidationError(dto.action === "reject"
                ? "Rejection reason must be at least 3 characters."
                : "Please specify the required documents (at least 3 characters).");
        }
        const actionToStatus = {
            approve: "approved",
            reject: "rejected",
            more_documents_required: "more_documents_required",
            under_review: "under_review",
        };
        await this.adminRepository.verifyDoctor(doctorId, actionToStatus[dto.action], adminId, trimmedRemarks);
        const messageMap = {
            approve: HttpResponse.DOCTOR_APPROVED,
            reject: HttpResponse.DOCTOR_REJECTED,
            more_documents_required: "Requested more documents from doctor",
            under_review: "Application moved to under review",
        };
        return {
            message: messageMap[dto.action] || "Doctor status updated",
        };
    }
    async approveDoctor(doctorId, adminId) {
        const doctor = await this.adminRepository.findDoctorById(doctorId);
        if (!doctor)
            throw new NotFoundError(HttpResponse.DOCTOR_NOT_FOUND);
        await this.adminRepository.approveDoctor(doctorId, adminId);
        return { message: HttpResponse.DOCTOR_APPROVED };
    }
    async rejectDoctor(doctorId, adminId, rejectionReason) {
        const doctor = await this.adminRepository.findDoctorById(doctorId);
        if (!doctor)
            throw new NotFoundError(HttpResponse.DOCTOR_NOT_FOUND);
        const trimmedReason = rejectionReason?.trim();
        if (!trimmedReason || trimmedReason.length < 3) {
            throw new ValidationError("Rejection reason must be at least 3 characters.");
        }
        await this.adminRepository.rejectDoctor(doctorId, trimmedReason, adminId);
        return { message: HttpResponse.DOCTOR_REJECTED };
    }
    async blockDoctor(doctorId) {
        const doctor = await this.adminRepository.findDoctorById(doctorId);
        if (!doctor)
            throw new NotFoundError(HttpResponse.DOCTOR_NOT_FOUND);
        await this.adminRepository.blockDoctor(doctorId);
        return { message: HttpResponse.DOCTOR_BLOCK_SUCCESS };
    }
    async unblockDoctor(doctorId) {
        const doctor = await this.adminRepository.findDoctorById(doctorId);
        if (!doctor)
            throw new NotFoundError(HttpResponse.DOCTOR_NOT_FOUND);
        await this.adminRepository.unblockDoctor(doctorId);
        return { message: HttpResponse.DOCTOR_UNBLOCK_SUCCESS };
    }
    async deleteDoctor(doctorId) {
        const doctor = await this.adminRepository.findDoctorById(doctorId);
        if (!doctor)
            throw new NotFoundError(HttpResponse.DOCTOR_NOT_FOUND);
        await this.adminRepository.softDeleteDoctor(doctorId);
        return { message: HttpResponse.DOCTOR_DELETE_SUCCESS };
    }
    async _resolveDocumentProvider(explicitProvider, key) {
        if (explicitProvider)
            return explicitProvider;
        const localCandidates = [resolvePrivateLocalPath, resolvePublicLocalPath];
        for (const resolver of localCandidates) {
            try {
                await fs.access(resolver(key));
                return "local";
            }
            catch {
                // Not at this local path
            }
        }
        return this.storageService.isCloudConfigured() ? "b2" : "local";
    }
    _inferMimeType(key) {
        const ext = path.extname(key).toLowerCase();
        if (ext === ".pdf")
            return "application/pdf";
        if (ext === ".png")
            return "image/png";
        if (ext === ".jpg" || ext === ".jpeg")
            return "image/jpeg";
        return "application/octet-stream";
    }
    async _resolveDoctorDocumentKeyAndProvider(doctorId, documentType) {
        const result = await this.adminRepository.findDoctorById(doctorId);
        if (!result)
            throw new NotFoundError(HttpResponse.DOCTOR_NOT_FOUND);
        const { application } = result;
        const docMap = {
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
    async getDoctorDocumentUrl(doctorId, documentType) {
        const { key, provider } = await this._resolveDoctorDocumentKeyAndProvider(doctorId, documentType);
        const EXPIRY_SECONDS = 600; // 10 minutes
        if (provider === "local") {
            return {
                url: `/api/admin/doctors/${doctorId}/document/${documentType}/file`,
                expiresIn: EXPIRY_SECONDS,
                storageMode: "stream",
            };
        }
        const url = await this.storageService.getSignedUrl(key, { expiresIn: EXPIRY_SECONDS }, provider);
        return {
            url: url || `/api/admin/doctors/${doctorId}/document/${documentType}/file`,
            expiresIn: EXPIRY_SECONDS,
            storageMode: url ? "signed" : "stream",
        };
    }
    async getDoctorDocumentFile(doctorId, documentType) {
        const { key, provider } = await this._resolveDoctorDocumentKeyAndProvider(doctorId, documentType);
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
    async getDashboardStats() {
        return this.adminRepository.getDashboardStats();
    }
    async getTestRequests(query) {
        if (!this.testRequestRepository?.findPaginatedForAdmin) {
            throw new Error("TestRequest monitoring repository is not configured.");
        }
        const { items, total, summary } = await this.testRequestRepository.findPaginatedForAdmin({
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
    async getTestRequestById(requestId) {
        if (!this.testRequestRepository) {
            throw new Error("TestRequest monitoring repository is not configured.");
        }
        const doc = await this.testRequestRepository.findById(requestId);
        if (!doc) {
            throw new NotFoundError(HttpResponse.TEST_REQUEST_NOT_FOUND);
        }
        return toAdminTestRequestDetailDTO(doc);
    }
    async getTestRequestReportFile(_requestId, _recordId) {
        throw new ForbiddenError("Administrators are not permitted to view, stream, or download patient medical report files.");
    }
    async getPremiumOverview() {
        if (!this.subscriptionRepository?.getAdminOverviewStats) {
            throw new Error("Subscription repository is not configured.");
        }
        return this.subscriptionRepository.getAdminOverviewStats();
    }
    async getAllPlans() {
        if (!this.subscriptionPlanRepository?.findAllPlans) {
            throw new Error("Subscription plan repository is not configured.");
        }
        const plans = await this.subscriptionPlanRepository.findAllPlans();
        return plans.map(toSubscriptionPlanDTO);
    }
    async createPlan(dto) {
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
    async updatePlan(planId, dto) {
        if (!this.subscriptionPlanRepository) {
            throw new Error("Subscription plan repository is not configured.");
        }
        const existing = await this.subscriptionPlanRepository.findPlanById(planId);
        if (!existing) {
            throw new NotFoundError("Subscription plan not found.");
        }
        const updatePayload = {};
        if (dto.name !== undefined)
            updatePayload.name = dto.name.trim();
        if (dto.description !== undefined)
            updatePayload.description = dto.description.trim();
        if (dto.price !== undefined)
            updatePayload.price = dto.price;
        if (dto.currency !== undefined)
            updatePayload.currency = dto.currency.trim().toUpperCase();
        if (dto.durationDays !== undefined)
            updatePayload.durationDays = dto.durationDays;
        if (dto.features !== undefined) {
            updatePayload.features = dto.features.map((f) => f.trim()).filter(Boolean);
        }
        if (dto.isActive !== undefined)
            updatePayload.isActive = dto.isActive;
        const updated = await this.subscriptionPlanRepository.updatePlan(planId, updatePayload);
        if (!updated) {
            throw new NotFoundError("Subscription plan not found.");
        }
        return toSubscriptionPlanDTO(updated);
    }
    async getSubscriptions(query) {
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
    async getUserGrowthAnalytics(period) {
        if (!this.adminRepository.getUserGrowthAnalytics) {
            throw new Error("User growth analytics repository is not configured.");
        }
        return this.adminRepository.getUserGrowthAnalytics(period);
    }
};
AdminService = __decorate([
    injectable(),
    __param(0, inject(TYPES.AdminRepository)),
    __param(1, inject(TYPES.StorageService)),
    __param(2, inject(TYPES.TestRequestRepository)),
    __param(2, optional()),
    __param(3, inject(TYPES.MedicalRecordRepository)),
    __param(3, optional()),
    __param(4, inject(TYPES.SubscriptionPlanRepository)),
    __param(4, optional()),
    __param(5, inject(TYPES.SubscriptionRepository)),
    __param(5, optional()),
    __metadata("design:paramtypes", [Object, Object, Object, Object, Object, Object])
], AdminService);
export { AdminService };
//# sourceMappingURL=admin.service.js.map