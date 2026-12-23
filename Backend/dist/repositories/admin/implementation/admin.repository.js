var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { injectable } from "inversify";
import { Types } from "mongoose";
import UserModel from "../../../models/User.model.js";
import doctorApplicationModel from "../../../models/doctorApplication.model.js";
import { BaseRepository } from "../../base/base.repository.js";
let AdminRepository = class AdminRepository extends BaseRepository {
    constructor() {
        super(UserModel);
    }
    async findAdminByEmail(email) {
        return await this.findOne({
            email,
            role: "admin",
            isDeleted: false,
        });
    }
    async getDashboardStats() {
        const [totalUsers, totalDoctors, pendingDoctors, approvedDoctors,] = await Promise.all([
            UserModel.countDocuments({
                role: "user",
                isDeleted: false,
            }),
            doctorApplicationModel.countDocuments({
                isDeleted: false
            }),
            doctorApplicationModel.countDocuments({
                isDeleted: false,
                status: "pending"
            }),
            doctorApplicationModel.countDocuments({
                isDeleted: false,
                status: "approved"
            })
        ]);
        return {
            totalUsers,
            totalDoctors,
            pendingDoctors,
            approvedDoctors,
        };
    }
    async getUserGrowthAnalytics(period) {
        const now = new Date();
        const buckets = [];
        let startDate;
        let dateFormat;
        if (period === "weekly") {
            dateFormat = "%Y-%m-%d";
            startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6, 0, 0, 0, 0));
            for (let i = 0; i < 7; i++) {
                const d = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate() + i));
                buckets.push({
                    dateKey: d.toISOString().slice(0, 10),
                    label: d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
                });
            }
        }
        else if (period === "monthly") {
            dateFormat = "%Y-%m-%d";
            startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 29, 0, 0, 0, 0));
            for (let i = 0; i < 30; i++) {
                const d = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate() + i));
                buckets.push({
                    dateKey: d.toISOString().slice(0, 10),
                    label: d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
                });
            }
        }
        else {
            dateFormat = "%Y-%m";
            startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1, 0, 0, 0, 0));
            for (let i = 0; i < 12; i++) {
                const d = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth() + i, 1));
                buckets.push({
                    dateKey: d.toISOString().slice(0, 7),
                    label: d.toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" }),
                });
            }
        }
        const [totalsAgg, bucketAgg] = await Promise.all([
            UserModel.aggregate([
                { $match: { isDeleted: false, role: { $in: ["user", "doctor"] } } },
                { $group: { _id: "$role", count: { $sum: 1 } } },
            ]),
            UserModel.aggregate([
                {
                    $match: {
                        isDeleted: false,
                        role: { $in: ["user", "doctor"] },
                        createdAt: { $gte: startDate, $lte: now },
                    },
                },
                {
                    $group: {
                        _id: {
                            bucket: {
                                $dateToString: {
                                    format: dateFormat,
                                    date: "$createdAt",
                                    timezone: "UTC",
                                },
                            },
                            role: "$role",
                        },
                        count: { $sum: 1 },
                    },
                },
            ]),
        ]);
        let totalPatients = 0;
        let totalDoctors = 0;
        for (const row of totalsAgg) {
            if (row._id === "user")
                totalPatients = row.count;
            if (row._id === "doctor")
                totalDoctors = row.count;
        }
        const bucketMap = new Map();
        for (const row of bucketAgg) {
            const entry = bucketMap.get(row._id.bucket) ?? { patients: 0, doctors: 0 };
            if (row._id.role === "user")
                entry.patients += row.count;
            if (row._id.role === "doctor")
                entry.doctors += row.count;
            bucketMap.set(row._id.bucket, entry);
        }
        let periodNewPatients = 0;
        let periodNewDoctors = 0;
        const series = buckets.map((b) => {
            const counts = bucketMap.get(b.dateKey) ?? { patients: 0, doctors: 0 };
            periodNewPatients += counts.patients;
            periodNewDoctors += counts.doctors;
            return {
                dateKey: b.dateKey,
                label: b.label,
                total: counts.patients + counts.doctors,
                patients: counts.patients,
                doctors: counts.doctors,
            };
        });
        return {
            period,
            startDate: startDate.toISOString(),
            endDate: now.toISOString(),
            totalRegisteredUsers: totalPatients + totalDoctors,
            totalPatients,
            totalDoctors,
            periodNewRegistrations: periodNewPatients + periodNewDoctors,
            periodNewPatients,
            periodNewDoctors,
            series,
        };
    }
    // User Management
    async findAllUsers(page, limit) {
        const skip = (page - 1) * limit;
        const query = { role: "user", isDeleted: false };
        const total = await this.count(query);
        const users = await this.findMany(query, skip, limit, { createdAt: -1 });
        return { users, total };
    }
    async findUserById(id) {
        return await this.findOne({
            _id: Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id,
            role: "user",
            isDeleted: false,
        });
    }
    async blockUser(id) {
        const objectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        await UserModel.findByIdAndUpdate(objectId, {
            $set: { isBlocked: true },
            $unset: { refreshTokenHash: "" },
        });
    }
    async unblockUser(id) {
        const objectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        await UserModel.findByIdAndUpdate(objectId, { $set: { isBlocked: false } });
    }
    async softDeleteUser(id) {
        const objectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        await UserModel.findByIdAndUpdate(objectId, {
            $set: { isDeleted: true },
            $unset: { refreshTokenHash: "" },
        });
    }
    // Doctor Management
    async findAllDoctors(page, limit) {
        const skip = (page - 1) * limit;
        const total = await doctorApplicationModel.countDocuments({ isDeleted: false });
        const applications = (await doctorApplicationModel
            .find({ isDeleted: false })
            .skip(skip)
            .limit(limit)
            .sort({ createdAt: -1 })
            .lean());
        const userIds = applications.map((app) => app.userId);
        const users = await UserModel.find({ _id: { $in: userIds } }).lean();
        const userMap = new Map(users.map((u) => [u._id.toString(), u]));
        const items = applications
            .map((app) => {
            const user = userMap.get(app.userId.toString());
            if (!user)
                return null;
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
                },
            };
        })
            .filter((item) => item !== null);
        return {
            doctors: items,
            total,
        };
    }
    async verifyDoctor(id, status, adminId, remarks) {
        const docObjectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        const mappedStatus = status === "approve"
            ? "approved"
            : status === "reject"
                ? "rejected"
                : status;
        const trimmedRemarks = remarks?.trim() ?? "";
        const updateFields = {
            status: mappedStatus,
            verifiedBy: new Types.ObjectId(adminId),
            verifiedAt: new Date(),
            verificationRemarks: trimmedRemarks,
        };
        if (mappedStatus === "approved") {
            updateFields.approvedBy = new Types.ObjectId(adminId);
            updateFields.approvedAt = new Date();
            updateFields.rejectionReason = "";
        }
        else if (mappedStatus === "rejected") {
            updateFields.rejectionReason = trimmedRemarks;
        }
        else {
            updateFields.rejectionReason = "";
        }
        const app = await doctorApplicationModel
            .findOneAndUpdate({ $or: [{ _id: docObjectId }, { userId: docObjectId }], isDeleted: false }, {
            $set: updateFields,
        }, { new: true })
            .lean();
        if (mappedStatus === "approved" && app) {
            await UserModel.findByIdAndUpdate(app.userId, { $set: { role: "doctor", isVerified: true } });
        }
        else if (mappedStatus === "rejected" && app) {
            await UserModel.findByIdAndUpdate(app.userId, { $set: { role: "user" } });
        }
    }
    async findDoctorById(id) {
        const docObjectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        const app = (await doctorApplicationModel
            .findOne({ $or: [{ _id: docObjectId }, { userId: docObjectId }], isDeleted: false })
            .lean());
        if (!app)
            return null;
        const user = await UserModel.findById(app.userId).lean();
        if (!user)
            return null;
        return {
            application: app,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                fullName: user.fullName,
                imageUrl: user.imageUrl,
                isBlocked: user.isBlocked,
                isVerified: user.isVerified,
                isDeleted: user.isDeleted,
            },
        };
    }
    async approveDoctor(id, adminId) {
        const docObjectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        const app = await doctorApplicationModel
            .findOneAndUpdate({ $or: [{ _id: docObjectId }, { userId: docObjectId }] }, {
            $set: {
                status: "approved",
                approvedBy: new Types.ObjectId(adminId),
                approvedAt: new Date(),
            },
        }, { new: true })
            .lean();
        if (app) {
            await UserModel.findByIdAndUpdate(app.userId, { $set: { role: "doctor", isVerified: true } });
        }
    }
    async rejectDoctor(id, rejectionReason, adminId) {
        const docObjectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        const trimmedReason = rejectionReason.trim();
        const updateFields = {
            status: "rejected",
            rejectionReason: trimmedReason,
            verificationRemarks: trimmedReason,
            verifiedAt: new Date(),
        };
        if (adminId && Types.ObjectId.isValid(adminId)) {
            updateFields.verifiedBy = new Types.ObjectId(adminId);
        }
        const app = await doctorApplicationModel.findOneAndUpdate({ $or: [{ _id: docObjectId }, { userId: docObjectId }], isDeleted: false }, {
            $set: updateFields,
        }, { new: true });
        if (app) {
            await UserModel.findByIdAndUpdate(app.userId, { $set: { role: "user" } });
        }
    }
    async blockDoctor(id) {
        const docObjectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        const app = await doctorApplicationModel
            .findOneAndUpdate({ $or: [{ _id: docObjectId }, { userId: docObjectId }], isDeleted: false }, { $set: { isBlocked: true } }, { new: true })
            .lean();
        if (app) {
            try {
                await UserModel.findByIdAndUpdate(app.userId, {
                    $set: { isBlocked: true },
                    $unset: { refreshTokenHash: "" },
                });
            }
            catch (err) {
                await doctorApplicationModel.findByIdAndUpdate(app._id, {
                    $set: { isBlocked: false },
                });
                throw err;
            }
        }
    }
    async unblockDoctor(id) {
        const docObjectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        const app = await doctorApplicationModel
            .findOneAndUpdate({ $or: [{ _id: docObjectId }, { userId: docObjectId }], isDeleted: false }, { $set: { isBlocked: false } }, { new: true })
            .lean();
        if (app) {
            try {
                await UserModel.findByIdAndUpdate(app.userId, { $set: { isBlocked: false } });
            }
            catch (err) {
                await doctorApplicationModel.findByIdAndUpdate(app._id, {
                    $set: { isBlocked: true },
                });
                throw err;
            }
        }
    }
    async softDeleteDoctor(id) {
        const docObjectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        const app = await doctorApplicationModel
            .findOneAndUpdate({ $or: [{ _id: docObjectId }, { userId: docObjectId }], isDeleted: false }, { $set: { isDeleted: true } }, { new: true })
            .lean();
        if (app) {
            try {
                await UserModel.findByIdAndUpdate(app.userId, {
                    $set: { isDeleted: true },
                    $unset: { refreshTokenHash: "" },
                });
            }
            catch (err) {
                await doctorApplicationModel.findByIdAndUpdate(app._id, {
                    $set: { isDeleted: false },
                });
                throw err;
            }
        }
    }
};
AdminRepository = __decorate([
    injectable(),
    __metadata("design:paramtypes", [])
], AdminRepository);
export { AdminRepository };
//# sourceMappingURL=admin.repository.js.map