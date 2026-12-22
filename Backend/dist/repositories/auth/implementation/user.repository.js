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
import userModel from "../../../models/User.model.js";
import { BaseRepository } from "../../base/base.repository.js";
let UserRepository = class UserRepository extends BaseRepository {
    constructor() {
        super(userModel);
    }
    async findByEmail(email) {
        return await this.findOne({ email });
    }
    async findByGoogleId(googleId) {
        return await this.findOne({ googleId });
    }
    async updatePassword(id, hash) {
        const objectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        await this.model.findByIdAndUpdate(objectId, {
            $set: { password: hash },
            $unset: {
                refreshTokenHash: "",
                passwordResetTokenHash: "",
                passwordResetExpiresAt: "",
            },
        });
    }
    async setPasswordResetToken(id, tokenHash, expiresAt) {
        const objectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        const result = await this.model.updateOne({ _id: objectId, isDeleted: { $ne: true }, isBlocked: { $ne: true } }, {
            $set: {
                passwordResetTokenHash: tokenHash,
                passwordResetExpiresAt: expiresAt,
            },
        });
        return result.matchedCount > 0;
    }
    async getPasswordResetTokenState(id) {
        const objectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        const user = await this.model
            .findById(objectId)
            .select("+passwordResetTokenHash +passwordResetExpiresAt")
            .lean();
        if (!user)
            return null;
        return {
            tokenHash: user.passwordResetTokenHash ?? null,
            expiresAt: user.passwordResetExpiresAt ?? null,
        };
    }
    async completePasswordResetAtomically(id, expectedTokenHash, newPasswordHash) {
        const objectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        const result = await this.model.updateOne({
            _id: objectId,
            isDeleted: { $ne: true },
            isBlocked: { $ne: true },
            passwordResetTokenHash: expectedTokenHash,
            passwordResetExpiresAt: { $gt: new Date() },
        }, {
            $set: { password: newPasswordHash },
            $unset: {
                passwordResetTokenHash: "",
                passwordResetExpiresAt: "",
                refreshTokenHash: "",
            },
        });
        return result.modifiedCount > 0;
    }
    async clearRefreshTokenHash(id) {
        const objectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        await this.model.updateOne({ _id: objectId }, { $unset: { refreshTokenHash: "" } });
    }
    async updatePushNotificationPreference(id, enabled) {
        const objectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        const result = await this.model.updateOne({ _id: objectId, isDeleted: { $ne: true } }, { $set: { pushNotificationsEnabled: enabled } });
        return result.matchedCount > 0;
    }
    async updateProfile(id, data) {
        const objectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        return await this.model.findByIdAndUpdate(objectId, {
            $set: {
                name: data.name,
                fullName: data.fullName,
                phone: data.phone ?? "",
            },
        }, { new: true });
    }
    async markVerified(id) {
        const objectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        await this.model.findByIdAndUpdate(objectId, { $set: { isVerified: true } });
    }
    async updateRole(id, role) {
        const objectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        await this.model.findByIdAndUpdate(objectId, { $set: { role } });
    }
    async setRefreshTokenHash(id, tokenHash) {
        const objectId = Types.ObjectId.isValid(id)
            ? new Types.ObjectId(id)
            : id;
        const result = await this.model.updateOne({ _id: objectId }, { $set: { refreshTokenHash: tokenHash } });
        return result.matchedCount > 0;
    }
    async rotateRefreshTokenHash(id, currentHash, nextHash) {
        const objectId = Types.ObjectId.isValid(id)
            ? new Types.ObjectId(id)
            : id;
        const result = await this.model.updateOne({ _id: objectId, refreshTokenHash: currentHash }, { $set: { refreshTokenHash: nextHash } });
        return result.modifiedCount > 0;
    }
    async revokeRefreshTokenHash(tokenHash) {
        const result = await this.model.updateOne({ refreshTokenHash: tokenHash }, { $unset: { refreshTokenHash: "" } });
        return result.modifiedCount > 0;
    }
    async getRefreshToken(id) {
        const objectId = Types.ObjectId.isValid(id)
            ? new Types.ObjectId(id)
            : id;
        const user = await this.model
            .findById(objectId)
            .select('+refreshTokenHash')
            .lean();
        return user?.refreshTokenHash ?? null;
    }
    async setOnboarding(id, onboardingType) {
        const objectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        await this.model.findByIdAndUpdate(objectId, {
            $set: {
                onboardingType,
                isOnboarded: true,
            },
        });
    }
    async setPregnancyLMP(id, lmpDate) {
        const objectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        await this.model.findByIdAndUpdate(objectId, {
            $set: {
                lmpDate,
                onboardingType: 'pregnant',
                isOnboarded: true,
            },
        });
    }
    async setCycleInfo(id, periodStartDate, cycleLength = 28, periodLength = 5) {
        const objectId = Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
        await this.model.findByIdAndUpdate(objectId, {
            $set: {
                periodStartDate,
                cycleLength,
                periodLength,
                onboardingType: 'trying',
                isOnboarded: true,
            },
        });
    }
    async addEmergencyContact(userId, contact) {
        const objectId = Types.ObjectId.isValid(userId) ? new Types.ObjectId(userId) : userId;
        return await this.model.findByIdAndUpdate(objectId, {
            $push: {
                emergencyContacts: {
                    name: contact.name,
                    phoneNumber: contact.phoneNumber,
                    relationship: contact.relationship,
                    createdAt: new Date(),
                },
            },
        }, { new: true });
    }
    async updateEmergencyContact(userId, contactId, contact) {
        const userObjectId = Types.ObjectId.isValid(userId) ? new Types.ObjectId(userId) : userId;
        const contactObjectId = Types.ObjectId.isValid(contactId) ? new Types.ObjectId(contactId) : contactId;
        return await this.model.findOneAndUpdate({ _id: userObjectId, "emergencyContacts._id": contactObjectId }, {
            $set: {
                "emergencyContacts.$.name": contact.name,
                "emergencyContacts.$.phoneNumber": contact.phoneNumber,
                "emergencyContacts.$.relationship": contact.relationship,
            },
        }, { new: true });
    }
    async deleteEmergencyContact(userId, contactId) {
        const userObjectId = Types.ObjectId.isValid(userId) ? new Types.ObjectId(userId) : userId;
        const contactObjectId = Types.ObjectId.isValid(contactId) ? new Types.ObjectId(contactId) : contactId;
        return await this.model.findByIdAndUpdate(userObjectId, {
            $pull: {
                emergencyContacts: { _id: contactObjectId },
            },
        }, { new: true });
    }
};
UserRepository = __decorate([
    injectable(),
    __metadata("design:paramtypes", [])
], UserRepository);
export { UserRepository };
//# sourceMappingURL=user.repository.js.map