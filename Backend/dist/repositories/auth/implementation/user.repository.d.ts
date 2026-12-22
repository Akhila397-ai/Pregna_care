import { Types } from "mongoose";
import { IUserRepository } from "../interface/IUser.repository.js";
import { EmergencyContactRelationship, onboardingType, userData } from "../../../types/user.js";
import { BaseRepository } from "../../base/base.repository.js";
export declare class UserRepository extends BaseRepository<userData> implements IUserRepository {
    constructor();
    findByEmail(email: string): Promise<(userData & {
        _id: Types.ObjectId;
    }) | null>;
    findByGoogleId(googleId: string): Promise<(userData & {
        _id: Types.ObjectId;
    }) | null>;
    updatePassword(id: string, hash: string): Promise<void>;
    setPasswordResetToken(id: string, tokenHash: string, expiresAt: Date): Promise<boolean>;
    getPasswordResetTokenState(id: string): Promise<{
        tokenHash: string | null;
        expiresAt: Date | null;
    } | null>;
    completePasswordResetAtomically(id: string, expectedTokenHash: string, newPasswordHash: string): Promise<boolean>;
    clearRefreshTokenHash(id: string): Promise<void>;
    updatePushNotificationPreference(id: string, enabled: boolean): Promise<boolean>;
    updateProfile(id: string, data: {
        name: string;
        fullName: string;
        phone?: string;
    }): Promise<(userData & {
        _id: Types.ObjectId;
    }) | null>;
    markVerified(id: string): Promise<void>;
    updateRole(id: string, role: string): Promise<void>;
    setRefreshTokenHash(id: string, tokenHash: string): Promise<boolean>;
    rotateRefreshTokenHash(id: string, currentHash: string, nextHash: string): Promise<boolean>;
    revokeRefreshTokenHash(tokenHash: string): Promise<boolean>;
    getRefreshToken(id: string): Promise<string | null>;
    setOnboarding(id: string, onboardingType: onboardingType): Promise<void>;
    setPregnancyLMP(id: string, lmpDate: Date): Promise<void>;
    setCycleInfo(id: string, periodStartDate: Date, cycleLength?: number, periodLength?: number): Promise<void>;
    addEmergencyContact(userId: string, contact: {
        name: string;
        phoneNumber: string;
        relationship: EmergencyContactRelationship;
    }): Promise<(userData & {
        _id: Types.ObjectId;
    }) | null>;
    updateEmergencyContact(userId: string, contactId: string, contact: {
        name: string;
        phoneNumber: string;
        relationship: EmergencyContactRelationship;
    }): Promise<(userData & {
        _id: Types.ObjectId;
    }) | null>;
    deleteEmergencyContact(userId: string, contactId: string): Promise<(userData & {
        _id: Types.ObjectId;
    }) | null>;
}
//# sourceMappingURL=user.repository.d.ts.map