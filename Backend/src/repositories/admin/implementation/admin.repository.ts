import { injectable } from "inversify";
import { Types } from "mongoose";
import { IAdminRepository } from "../interface/IAdmin.repository.js";
import UserModel from "../../../models/User.model.js";
import { userData } from "../../../types/user.js";
import doctorApplicationModel from "../../../models/doctorApplication.model.js";
import { DoctorApplicationDocument, DoctorApplicationWithUser, DoctorStatus } from "../../../types/doctor.js";
import { BaseRepository } from "../../base/base.repository.js";
import { AdminDashboardStatsDTO } from "../../../dtos/admin.dto.js";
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