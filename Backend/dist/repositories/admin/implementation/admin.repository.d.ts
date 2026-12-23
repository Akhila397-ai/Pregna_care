import { Types } from "mongoose";
import { IAdminRepository } from "../interface/IAdmin.repository.js";
import { userData } from "../../../types/user.js";
import { DoctorApplicationWithUser, DoctorStatus } from "../../../types/doctor.js";
import { BaseRepository } from "../../base/base.repository.js";
import { AdminDashboardStatsDTO, AdminUserGrowthDTO, UserGrowthPeriod } from "../../../dtos/admin.dto.js";
export declare class AdminRepository extends BaseRepository<userData> implements IAdminRepository {
    constructor();
    findAdminByEmail(email: string): Promise<(userData & {
        _id: Types.ObjectId;
    }) | null>;
    getDashboardStats(): Promise<AdminDashboardStatsDTO>;
    getUserGrowthAnalytics(period: UserGrowthPeriod): Promise<AdminUserGrowthDTO>;
    findAllUsers(page: number, limit: number): Promise<{
        users: (userData & {
            _id: Types.ObjectId;
            createdAt?: Date;
        })[];
        total: number;
    }>;
    findUserById(id: string): Promise<(userData & {
        _id: Types.ObjectId;
    }) | null>;
    blockUser(id: string): Promise<void>;
    unblockUser(id: string): Promise<void>;
    softDeleteUser(id: string): Promise<void>;
    findAllDoctors(page: number, limit: number): Promise<{
        doctors: DoctorApplicationWithUser[];
        total: number;
    }>;
    verifyDoctor(id: string, status: DoctorStatus, adminId: string, remarks?: string): Promise<void>;
    findDoctorById(id: string): Promise<DoctorApplicationWithUser | null>;
    approveDoctor(id: string, adminId: string): Promise<void>;
    rejectDoctor(id: string, rejectionReason: string, adminId?: string): Promise<void>;
    blockDoctor(id: string): Promise<void>;
    unblockDoctor(id: string): Promise<void>;
    softDeleteDoctor(id: string): Promise<void>;
}
//# sourceMappingURL=admin.repository.d.ts.map