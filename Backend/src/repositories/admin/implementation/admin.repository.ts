import { injectable } from "inversify";
import { Types } from "mongoose";
import { IAdminRepository } from "../interface/IAdmin.repository.js";
import UserModel from "../../../models/User.model.js";
import { userData } from "../../../types/user.js";
import doctorApplicationModel from "../../../models/doctorApplication.model.js";
import { DoctorApplicationDocument, DoctorApplicationWithUser, DoctorStatus } from "../../../types/doctor.js";
import { BaseRepository } from "../../base/base.repository.js";
import { AdminDashboardStatsDTO, AdminUserGrowthDTO, UserGrowthPeriod, UserGrowthPointDTO } from "../../../dtos/admin.dto.js";
@injectable()
export class AdminRepository extends BaseRepository<userData> implements IAdminRepository {
  constructor() {
    super(UserModel);
  }

  async findAdminByEmail(email: string): Promise<(userData & { _id: Types.ObjectId }) | null> {
    return await this.findOne({
      email,
      role: "admin",
      isDeleted: false,
    });
  }

  async getDashboardStats(): Promise<AdminDashboardStatsDTO> {
    const [
      totalUsers,
      totalDoctors,
      pendingDoctors,
      approvedDoctors,
    ] = await Promise.all([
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
    ])
    return {
      totalUsers,
      totalDoctors,
      pendingDoctors,
      approvedDoctors,
    }
  }

  async getUserGrowthAnalytics(period: UserGrowthPeriod): Promise<AdminUserGrowthDTO> {
    const now = new Date();
    const buckets: Array<{ dateKey: string; label: string }> = [];
    let startDate: Date;
    let dateFormat: string;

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
    } else if (period === "monthly") {
      dateFormat = "%Y-%m-%d";
      startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 29, 0, 0, 0, 0));
      for (let i = 0; i < 30; i++) {
        const d = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate() + i));
        buckets.push({
          dateKey: d.toISOString().slice(0, 10),
          label: d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
        });
      }
    } else {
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
      UserModel.aggregate<{ _id: string; count: number }>([
        { $match: { isDeleted: false, role: { $in: ["user", "doctor"] } } },
        { $group: { _id: "$role", count: { $sum: 1 } } },
      ]),
      UserModel.aggregate<{ _id: { bucket: string; role: string }; count: number }>([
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
      if (row._id === "user") totalPatients = row.count;
      if (row._id === "doctor") totalDoctors = row.count;
    }

    const bucketMap = new Map<string, { patients: number; doctors: number }>();
    for (const row of bucketAgg) {
      const entry = bucketMap.get(row._id.bucket) ?? { patients: 0, doctors: 0 };
      if (row._id.role === "user") entry.patients += row.count;
      if (row._id.role === "doctor") entry.doctors += row.count;
      bucketMap.set(row._id.bucket, entry);
    }

    let periodNewPatients = 0;
    let periodNewDoctors = 0;
    const series: UserGrowthPointDTO[] = buckets.map((b) => {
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
  async findAllUsers(
    page: number,
    limit: number
  ): Promise<{ users: (userData & { _id: Types.ObjectId; createdAt?: Date })[]; total: number }> {
    const skip = (page - 1) * limit;
    const query = { role: "user", isDeleted: false };
    const total = await this.count(query);
    const users = await this.findMany(query, skip, limit, { createdAt: -1 });

    return { users, total };
  }

  async findUserById(id: string): Promise<(userData & { _id: Types.ObjectId }) | null> {
    return await this.findOne({
      _id: Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id,
      role: "user",
      isDeleted: false,
    });
  }

  async blockUser(id: string): Promise<void> {
    const objectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
    await UserModel.findByIdAndUpdate(objectId, {
      $set: { isBlocked: true },
      $unset: { refreshTokenHash: "" },
    });
  }

  async unblockUser(id: string): Promise<void> {
    const objectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
    await UserModel.findByIdAndUpdate(objectId, { $set: { isBlocked: false } });
  }

  async softDeleteUser(id: string): Promise<void> {
    const objectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
    await UserModel.findByIdAndUpdate(objectId, {
      $set: { isDeleted: true },
      $unset: { refreshTokenHash: "" },
    });
  }

  // Doctor Management
  async findAllDoctors(
    page: number,
    limit: number
  ): Promise<{ doctors: DoctorApplicationWithUser[]; total: number }> {
    const skip = (page - 1) * limit;
    const total = await doctorApplicationModel.countDocuments({ isDeleted: false });
    const applications = (await doctorApplicationModel
      .find({ isDeleted: false })
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 })
      .lean()) as DoctorApplicationDocument[];

    const userIds = applications.map((app) => app.userId);
    const users = await UserModel.find({ _id: { $in: userIds } }).lean();
    const userMap = new Map(users.map((u) => [u._id.toString(), u]));

    const items = applications
      .map((app): DoctorApplicationWithUser | null => {
        const user = userMap.get(app.userId.toString());
        if (!user) return null;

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
      .filter((item): item is DoctorApplicationWithUser => item !== null);

    return {
      doctors: items,
      total,
    };
  }

  async verifyDoctor(id: string, status: DoctorStatus, adminId: string, remarks?: string): Promise<void> {
    const docObjectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
    const mappedStatus: DoctorStatus =
      (status as string) === "approve"
        ? "approved"
        : (status as string) === "reject"
        ? "rejected"
        : status;

    const trimmedRemarks = remarks?.trim() ?? "";
    const updateFields: Record<string, unknown> = {
      status: mappedStatus,
      verifiedBy: new Types.ObjectId(adminId),
      verifiedAt: new Date(),
      verificationRemarks: trimmedRemarks,
    };

    if (mappedStatus === "approved") {
      updateFields.approvedBy = new Types.ObjectId(adminId);
      updateFields.approvedAt = new Date();
      updateFields.rejectionReason = "";
    } else if (mappedStatus === "rejected") {
      updateFields.rejectionReason = trimmedRemarks;
    } else {
      updateFields.rejectionReason = "";
    }

    const app = await doctorApplicationModel
      .findOneAndUpdate(
        { $or: [{ _id: docObjectId }, { userId: docObjectId }], isDeleted: false },
        {
          $set: updateFields,
        },
        { new: true }
      )
      .lean();

    if (mappedStatus === "approved" && app) {
      await UserModel.findByIdAndUpdate(app.userId, { $set: { role: "doctor", isVerified: true } });
    } else if (mappedStatus === "rejected" && app) {
      await UserModel.findByIdAndUpdate(app.userId, { $set: { role: "user" } });
    }
  }

  async findDoctorById(id: string): Promise<DoctorApplicationWithUser | null> {
    const docObjectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
    const app = (await doctorApplicationModel
      .findOne({ $or: [{ _id: docObjectId }, { userId: docObjectId }], isDeleted: false })
      .lean()) as DoctorApplicationDocument | null;

    if (!app) return null;

    const user = await UserModel.findById(app.userId).lean();
    if (!user) return null;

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

  async approveDoctor(id: string, adminId: string): Promise<void> {
    const docObjectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
    const app = await doctorApplicationModel
      .findOneAndUpdate(
        { $or: [{ _id: docObjectId }, { userId: docObjectId }] },
        {
          $set: {
            status: "approved",
            approvedBy: new Types.ObjectId(adminId),
            approvedAt: new Date(),
          },
        },
        { new: true }
      )
      .lean();

    if (app) {
      await UserModel.findByIdAndUpdate(app.userId, { $set: { role: "doctor", isVerified: true } });
    }
  }

  async rejectDoctor(id: string, rejectionReason: string, adminId?: string): Promise<void> {
    const docObjectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
    const trimmedReason = rejectionReason.trim();
    const updateFields: Record<string, unknown> = {
      status: "rejected",
      rejectionReason: trimmedReason,
      verificationRemarks: trimmedReason,
      verifiedAt: new Date(),
    };
    if (adminId && Types.ObjectId.isValid(adminId)) {
      updateFields.verifiedBy = new Types.ObjectId(adminId);
    }

    const app = await doctorApplicationModel.findOneAndUpdate(
      { $or: [{ _id: docObjectId }, { userId: docObjectId }], isDeleted: false },
      {
        $set: updateFields,
      },
      { new: true }
    );
    if (app) {
      await UserModel.findByIdAndUpdate(app.userId, { $set: { role: "user" } });
    }
  }

  async blockDoctor(id: string): Promise<void> {
    const docObjectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
    const app = await doctorApplicationModel
      .findOneAndUpdate(
        { $or: [{ _id: docObjectId }, { userId: docObjectId }], isDeleted: false },
        { $set: { isBlocked: true } },
        { new: true }
      )
      .lean();

    if (app) {
      try {
        await UserModel.findByIdAndUpdate(app.userId, {
          $set: { isBlocked: true },
          $unset: { refreshTokenHash: "" },
        });
      } catch (err) {
        await doctorApplicationModel.findByIdAndUpdate(app._id, {
          $set: { isBlocked: false },
        });
        throw err;
      }
    }
  }

  async unblockDoctor(id: string): Promise<void> {
    const docObjectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
    const app = await doctorApplicationModel
      .findOneAndUpdate(
        { $or: [{ _id: docObjectId }, { userId: docObjectId }], isDeleted: false },
        { $set: { isBlocked: false } },
        { new: true }
      )
      .lean();

    if (app) {
      try {
        await UserModel.findByIdAndUpdate(app.userId, { $set: { isBlocked: false } });
      } catch (err) {
        await doctorApplicationModel.findByIdAndUpdate(app._id, {
          $set: { isBlocked: true },
        });
        throw err;
      }
    }
  }

  async softDeleteDoctor(id: string): Promise<void> {
    const docObjectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
    const app = await doctorApplicationModel
      .findOneAndUpdate(
        { $or: [{ _id: docObjectId }, { userId: docObjectId }], isDeleted: false },
        { $set: { isDeleted: true } },
        { new: true }
      )
      .lean();

    if (app) {
      try {
        await UserModel.findByIdAndUpdate(app.userId, {
          $set: { isDeleted: true },
          $unset: { refreshTokenHash: "" },
        });
      } catch (err) {
        await doctorApplicationModel.findByIdAndUpdate(app._id, {
          $set: { isDeleted: false },
        });
        throw err;
      }
    }
  }
}