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
import { injectable, inject } from "inversify";
import { TYPES } from "../../../container/types.js";
import { toUserAuthDTO } from "../../../mapper/user.mapper.js";
import { hashPassword, comparePassword } from "../../../utils/hashPassword.js";
import { generateOTP } from "../../../utils/generateOtp.js";
import { calculatePregnancyDetails, parseDateOnlyUtc, } from "../../../utils/pregnancyCalculator.js";
import { generateAccessToken, generateRefreshToken, generateResetToken, verifyRefreshToken } from "../../../utils/jwt.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { OTP_EXPIRY_MS } from "../../../constants/otp.constant.js";
import { OAuth2Client } from "google-auth-library";
import { ConflictError, UnauthorizedError, ForbiddenError, NotFoundError, ValidationError, } from "../../../shared/errors/AppError.js";
import { ROLE_PORTAL_NAMES } from "../../../types/roles.js";
import { toEmergencyContactDTO } from "../../../mapper/user.mapper.js";
import { hashRefreshToken } from "../../../utils/hashRefreshToken.js";
import { randomBytes } from "node:crypto";
let AuthService = class AuthService {
    userRepository;
    otpRepository;
    emailService;
    doctorRepository;
    constructor(userRepository, otpRepository, emailService, doctorRepository) {
        this.userRepository = userRepository;
        this.otpRepository = otpRepository;
        this.emailService = emailService;
        this.doctorRepository = doctorRepository;
    }
    googleClient = new OAuth2Client();
    async register(name, email, password) {
        const existing = await this.userRepository.findByEmail(email);
        if (existing)
            throw new ConflictError(HttpResponse.EMAIL_ALREADY_EXISTS);
        const hashedPassword = await hashPassword(password);
        const newUser = await this.userRepository.create({
            name,
            email,
            password: hashedPassword,
            isBlocked: false,
            isVerified: false,
        });
        await this._sendOTP(newUser._id.toString(), email, "signup");
        return { message: HttpResponse.REGISTER_SUCCESS, expiresIn: 300 };
    }
    async verifyOtp(email, otp, purpose) {
        const user = await this.userRepository.findByEmail(email);
        if (!user || user.isDeleted) {
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        }
        if (user.isBlocked) {
            throw new ForbiddenError(HttpResponse.USER_BLOCKED);
        }
        await this._verifyOtp(user._id.toString(), purpose, otp);
        if (purpose === "signup") {
            await this.userRepository.markVerified(user._id.toString());
            const userId = user._id.toString();
            const accessToken = generateAccessToken(userId, user.role);
            const refreshToken = generateRefreshToken(userId);
            const stored = await this.userRepository.setRefreshTokenHash(userId, hashRefreshToken(refreshToken));
            if (!stored) {
                throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
            }
            return {
                user: toUserAuthDTO(user),
                token: accessToken,
                refreshToken,
            };
        }
        if (purpose === "forgot_password") {
            const userId = user._id.toString();
            const resetToken = generateResetToken(userId);
            if (typeof this.userRepository.setPasswordResetToken === "function") {
                const tokenHash = hashRefreshToken(resetToken);
                const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
                const stored = await this.userRepository.setPasswordResetToken(userId, tokenHash, expiresAt);
                if (!stored) {
                    throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
                }
            }
            return {
                token: resetToken,
            };
        }
        throw new ValidationError("Invalid verification purpose specified.");
    }
    async login(data) {
        const { email, password, expectedRole } = data;
        const user = await this.userRepository.findByEmail(email);
        if (!user || user.isDeleted) {
            throw new UnauthorizedError(HttpResponse.INVALID_CREDENTIALS);
        }
        if (user.isBlocked) {
            throw new ForbiddenError(HttpResponse.USER_BLOCKED);
        }
        if (!user.isVerified) {
            throw new UnauthorizedError(HttpResponse.VERIFY_YOUR_ACCOUNT);
        }
        const isMatch = await comparePassword(password, user.password);
        if (!isMatch) {
            throw new UnauthorizedError(HttpResponse.INVALID_CREDENTIALS);
        }
        // Role & Portal Access Validation
        if (expectedRole === "doctor") {
            const doctorAppWithUser = await this.doctorRepository.findApplicationByUserId(user._id.toString());
            if (!doctorAppWithUser) {
                const portalMessage = this._getPortalErrorMessage(user.role, expectedRole);
                throw new ForbiddenError(portalMessage);
            }
            const appStatus = doctorAppWithUser.application.status;
            if (appStatus === "approved") {
                if (doctorAppWithUser.application.isBlocked) {
                    throw new ForbiddenError(HttpResponse.USER_BLOCKED);
                }
                if (user.role !== "doctor") {
                    await this.userRepository.updateRole(user._id.toString(), "doctor");
                    user.role = "doctor";
                }
            }
            else if (appStatus === "rejected") {
                throw new ForbiddenError("Access denied. Your doctor application has been rejected.");
            }
            else {
                // 'pending', 'under_review', 'more_documents_required'
                throw new ForbiddenError("Access denied. Your doctor application is awaiting admin review.");
            }
        }
        else {
            // If user has an approved doctor application and tries to log in via patient login
            if (expectedRole === "user" && user.role !== "doctor") {
                const doctorAppWithUser = await this.doctorRepository.findApplicationByUserId(user._id.toString());
                if (doctorAppWithUser?.application.status === "approved") {
                    await this.userRepository.updateRole(user._id.toString(), "doctor");
                    user.role = "doctor";
                }
            }
            if (user.role !== expectedRole) {
                const portalMessage = this._getPortalErrorMessage(user.role, expectedRole);
                throw new ForbiddenError(portalMessage);
            }
        }
        const accessToken = generateAccessToken(user._id.toString(), user.role);
        const refreshToken = generateRefreshToken(user._id.toString());
        const stored = await this.userRepository.setRefreshTokenHash(user._id.toString(), hashRefreshToken(refreshToken));
        if (!stored) {
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        }
        return {
            user: toUserAuthDTO(user),
            token: accessToken,
            refreshToken,
        };
    }
    async googleLogin(idToken) {
        const clientId = process.env.GOOGLE_CLIENT_ID;
        if (!clientId) {
            throw new Error('Google OAuth is not configured');
        }
        let payload;
        try {
            const ticket = await this.googleClient.verifyIdToken({
                idToken,
                audience: clientId,
            });
            payload = ticket.getPayload();
        }
        catch {
            throw new UnauthorizedError(HttpResponse.INVALID_CREDENTIALS);
        }
        if (!payload?.sub || !payload.email || payload.email_verified !== true) {
            throw new UnauthorizedError(HttpResponse.INVALID_CREDENTIALS);
        }
        const googleId = payload.sub;
        const email = payload.email.trim().toLowerCase();
        let user = await this.userRepository.findByGoogleId(googleId);
        if (!user) {
            const existingUser = await this.userRepository.findByEmail(email);
            if (existingUser) {
                if (existingUser.isDeleted) {
                    throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
                }
                if (existingUser.isBlocked) {
                    throw new ForbiddenError(HttpResponse.USER_BLOCKED);
                }
                if (existingUser.role === 'admin') {
                    throw new ForbiddenError("Google login is not enabled for this admin account");
                }
                if (existingUser.googleId && existingUser.googleId !== googleId) {
                    throw new ConflictError("This email is linked tp another Google account");
                }
                await this.userRepository.update(existingUser._id.toString(), {
                    googleId,
                    isVerified: true,
                    ...(payload.picture ? { imageUrl: payload.picture } : {})
                });
                user = await this.userRepository.findByGoogleId(googleId);
            }
            else {
                const randomPassword = randomBytes(32).toString("hex");
                const hashedPassword = await hashPassword(randomPassword);
                const name = payload.name?.trim() || email.split("@")[0];
                user = await this.userRepository.create({
                    name,
                    fullName: name,
                    email,
                    googleId,
                    password: hashedPassword,
                    role: "user",
                    isBlocked: false,
                    isVerified: true,
                    isDeleted: false,
                    imageUrl: payload.picture ?? "",
                });
            }
        }
        if (!user || user.isDeleted) {
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        }
        if (user.isBlocked) {
            throw new ForbiddenError(HttpResponse.USER_BLOCKED);
        }
        if (user.role === "admin") {
            throw new ForbiddenError("Google login is not enabled for this admin account");
        }
        const userId = user._id.toString();
        const doctorAppWithUser = await this.doctorRepository.findApplicationByUserId(userId);
        if (user.role === "doctor") {
            if (!doctorAppWithUser ||
                doctorAppWithUser.application.isDeleted ||
                doctorAppWithUser.user.isDeleted) {
                throw new ForbiddenError("Your doctor account could not be found or has been removed.");
            }
            if (doctorAppWithUser.application.isBlocked ||
                doctorAppWithUser.user.isBlocked) {
                throw new ForbiddenError(HttpResponse.USER_BLOCKED);
            }
            if (doctorAppWithUser.application.status === "rejected") {
                throw new ForbiddenError("Access denied. Your doctor application has been rejected.");
            }
            if (doctorAppWithUser.application.status !== "approved") {
                throw new ForbiddenError("Access denied. Your doctor application is awaiting admin review.");
            }
        }
        else if (doctorAppWithUser) {
            if (doctorAppWithUser.application.isDeleted) {
                throw new ForbiddenError("Your doctor account could not be found or has been removed.");
            }
            if (doctorAppWithUser.application.isBlocked) {
                throw new ForbiddenError(HttpResponse.USER_BLOCKED);
            }
            if (doctorAppWithUser.application.status === "rejected") {
                throw new ForbiddenError("Access denied. Your doctor application has been rejected.");
            }
            if (doctorAppWithUser.application.status !== "approved") {
                throw new ForbiddenError("Access denied. Your doctor application is awaiting admin review.");
            }
            await this.userRepository.updateRole(userId, "doctor");
            user.role = "doctor";
        }
        const accessToken = generateAccessToken(userId, user.role);
        const refreshToken = generateRefreshToken(userId);
        const stored = await this.userRepository.setRefreshTokenHash(userId, hashRefreshToken(refreshToken));
        if (!stored) {
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        }
        return {
            user: toUserAuthDTO(user),
            token: accessToken,
            refreshToken
        };
    }
    _getPortalErrorMessage(actualRole, expectedRole) {
        const correctPortal = ROLE_PORTAL_NAMES[actualRole] || "appropriate login portal";
        if (expectedRole === "admin") {
            return `Access denied. Admin portal is for administrators only. Please use the ${correctPortal}.`;
        }
        if (expectedRole === "doctor") {
            return `Access denied. Doctor portal is for verified doctors only. Please use the ${correctPortal}.`;
        }
        if (expectedRole === "user") {
            return `Access denied. This portal is for patients only. Please use the ${correctPortal}.`;
        }
        return HttpResponse.FORBIDDEN;
    }
    async forgotPassword(email) {
        const user = await this.userRepository.findByEmail(email);
        if (!user || user.isDeleted) {
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        }
        if (user.isBlocked) {
            throw new ForbiddenError(HttpResponse.USER_BLOCKED);
        }
        await this._sendOTP(user._id.toString(), email, "forgot_password");
        return {
            message: HttpResponse.FORGOT_PASSWORD_SENT,
            expiresIn: 300,
        };
    }
    async resetPassword(userId, newPassword, resetTokenHash) {
        const user = await this.userRepository.findById(userId);
        if (!user || user.isDeleted) {
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        }
        if (user.isBlocked) {
            throw new ForbiddenError(HttpResponse.USER_BLOCKED);
        }
        const hash = await hashPassword(newPassword);
        if (resetTokenHash &&
            typeof this.userRepository.completePasswordResetAtomically === "function") {
            const completed = await this.userRepository.completePasswordResetAtomically(userId, resetTokenHash, hash);
            if (!completed) {
                throw new UnauthorizedError("Reset token is invalid, expired, or has already been used.");
            }
        }
        else {
            await this.userRepository.updatePassword(userId, hash);
            if (typeof this.userRepository.clearRefreshTokenHash === "function") {
                await this.userRepository.clearRefreshTokenHash(userId);
            }
        }
        return {
            message: HttpResponse.PASSWORD_RESET_SUCCESSFUL,
        };
    }
    async resendOtp(email, purpose) {
        const user = await this.userRepository.findByEmail(email);
        if (!user || user.isDeleted) {
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        }
        if (user.isBlocked) {
            throw new ForbiddenError(HttpResponse.USER_BLOCKED);
        }
        await this._sendOTP(user._id.toString(), email, purpose);
        return {
            message: HttpResponse.OTP_RESENT,
            expiresIn: 300,
        };
    }
    async refreshToken(refreshTokenValue) {
        let decoded;
        try {
            decoded = verifyRefreshToken(refreshTokenValue);
        }
        catch {
            throw new UnauthorizedError(HttpResponse.UNAUTHORIZED);
        }
        const userId = decoded.userId;
        const user = await this.userRepository.findById(userId);
        if (!user || user.isDeleted || !user.isVerified) {
            throw new UnauthorizedError(HttpResponse.UNAUTHORIZED);
        }
        if (user.isBlocked) {
            throw new ForbiddenError(HttpResponse.USER_BLOCKED);
        }
        if (user.role === "doctor") {
            const doctorApp = await this.doctorRepository.findApplicationByUserId(userId);
            if (!doctorApp || doctorApp.application.isDeleted) {
                throw new UnauthorizedError(HttpResponse.UNAUTHORIZED);
            }
            if (doctorApp.application.isBlocked) {
                throw new ForbiddenError(HttpResponse.USER_BLOCKED);
            }
            if (doctorApp.application.status !== "approved") {
                throw new ForbiddenError("Access denied. Your doctor application is not approved.");
            }
        }
        const currentHash = hashRefreshToken(refreshTokenValue);
        const storedHash = await this.userRepository.getRefreshToken(userId);
        if (!storedHash || storedHash !== currentHash) {
            throw new UnauthorizedError(HttpResponse.UNAUTHORIZED);
        }
        const nextRefreshToken = generateRefreshToken(userId);
        const nextHash = hashRefreshToken(nextRefreshToken);
        const rotated = await this.userRepository.rotateRefreshTokenHash(userId, currentHash, nextHash);
        if (!rotated) {
            throw new UnauthorizedError(HttpResponse.UNAUTHORIZED);
        }
        const accessToken = generateAccessToken(userId, user.role);
        return {
            user: toUserAuthDTO(user),
            token: accessToken,
            refreshToken: nextRefreshToken
        };
    }
    async setOnboarding(userId, onboardingType) {
        const user = await this.userRepository.findById(userId);
        if (!user)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        await this.userRepository.setOnboarding(userId, onboardingType);
        return { message: "Onboarding journey updated successfully." };
    }
    async getMe(userId) {
        const user = await this.userRepository.findById(userId);
        if (!user)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        if (user.isBlocked)
            throw new ForbiddenError(HttpResponse.USER_BLOCKED);
        if (user.isDeleted)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        if (user.role === "doctor") {
            const doctorApp = await this.doctorRepository.findApplicationByUserId(userId);
            if (!doctorApp || doctorApp.application.isDeleted) {
                throw new ForbiddenError("Your doctor account could not be found or has been removed.");
            }
            if (doctorApp.application.isBlocked) {
                throw new ForbiddenError(HttpResponse.USER_BLOCKED);
            }
        }
        return toUserAuthDTO(user);
    }
    async updateProfile(userId, data) {
        const user = await this.userRepository.findById(userId);
        if (!user || user.isDeleted)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        if (user.isBlocked)
            throw new ForbiddenError(HttpResponse.USER_BLOCKED);
        const trimmedName = data.name.trim();
        if (trimmedName.length < 2) {
            throw new ValidationError("Full name must contain at least 2 characters.");
        }
        const trimmedPhone = data.phone !== undefined ? data.phone.trim() : (user.phone || "");
        const updated = await this.userRepository.updateProfile(userId, {
            name: trimmedName,
            fullName: trimmedName,
            phone: trimmedPhone,
        });
        if (!updated)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        return toUserAuthDTO(updated);
    }
    async changePassword(userId, data) {
        const user = await this.userRepository.findById(userId);
        if (!user || user.isDeleted)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        if (user.isBlocked)
            throw new ForbiddenError(HttpResponse.USER_BLOCKED);
        if (user.role === "doctor") {
            const doctorApp = await this.doctorRepository.findApplicationByUserId(userId);
            if (!doctorApp ||
                doctorApp.application.isDeleted ||
                doctorApp.application.isBlocked ||
                doctorApp.application.status !== "approved") {
                throw new ForbiddenError(HttpResponse.USER_BLOCKED);
            }
        }
        const matches = await comparePassword(data.currentPassword, user.password);
        if (!matches) {
            throw new ValidationError("Current password is incorrect.");
        }
        if (data.currentPassword === data.newPassword) {
            throw new ValidationError("New password must be different from your current password.");
        }
        const hashed = await hashPassword(data.newPassword);
        await this.userRepository.updatePassword(userId, hashed);
        if (typeof this.userRepository.clearRefreshTokenHash === "function") {
            await this.userRepository.clearRefreshTokenHash(userId);
        }
        return { message: "Password updated successfully." };
    }
    async setPregnancyLMP(userId, lmpDateStr) {
        if (!lmpDateStr || !lmpDateStr.trim()) {
            throw new ValidationError("Please enter your last menstrual period date.");
        }
        const { utcTimestamp, date: parsedDate } = parseDateOnlyUtc(lmpDateStr);
        const now = new Date();
        const currentUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
        if (utcTimestamp > currentUtc) {
            throw new ValidationError("LMP cannot be a future date.");
        }
        const maxPastTime = 42 * 7 * 24 * 60 * 60 * 1000;
        if (currentUtc - utcTimestamp > maxPastTime) {
            throw new ValidationError("LMP date cannot be more than 42 weeks ago.");
        }
        const user = await this.userRepository.findById(userId);
        if (!user)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        await this.userRepository.setPregnancyLMP(userId, parsedDate);
        return calculatePregnancyDetails(parsedDate);
    }
    async getPregnancyDetails(userId) {
        const user = await this.userRepository.findById(userId);
        if (!user)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        if (!user.lmpDate)
            return null;
        return calculatePregnancyDetails(user.lmpDate);
    }
    async setCycleInfo(userId, periodStartDateStr, cycleLength = 28, periodLength = 5) {
        if (!periodStartDateStr)
            throw new ValidationError("Last period start date is required.");
        const parsedDate = new Date(periodStartDateStr);
        if (isNaN(parsedDate.getTime()))
            throw new ValidationError("Invalid period date format.");
        const now = new Date();
        if (parsedDate > now)
            throw new ValidationError("Period start date cannot be in the future.");
        const maxPastTime = 90 * 24 * 60 * 60 * 1000;
        if (now.getTime() - parsedDate.getTime() > maxPastTime) {
            throw new ValidationError("Period start date cannot be more than 90 days ago.");
        }
        const validCycleLength = Math.max(20, Math.min(50, cycleLength || 28));
        const validPeriodLength = Math.max(2, Math.min(12, periodLength || 5));
        const user = await this.userRepository.findById(userId);
        if (!user)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        await this.userRepository.setCycleInfo(userId, parsedDate, validCycleLength, validPeriodLength);
        return this._calculateCycleDetails(parsedDate, validCycleLength, validPeriodLength);
    }
    async getCycleDetails(userId) {
        const user = await this.userRepository.findById(userId);
        if (!user)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        if (!user.periodStartDate)
            return null;
        return this._calculateCycleDetails(user.periodStartDate, user.cycleLength || 28, user.periodLength || 5);
    }
    async getEmergencyContacts(userId) {
        const user = await this.userRepository.findById(userId);
        if (!user)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        return (user.emergencyContacts || []).map(toEmergencyContactDTO);
    }
    async addEmergencyContact(userId, data) {
        if (!data.name || !data.name.trim())
            throw new ValidationError("Contact name is required.");
        if (!data.phoneNumber || !data.phoneNumber.trim())
            throw new ValidationError("Phone number is required.");
        const validRelationships = [
            'Parent',
            'Husband / Spouse',
            'Partner',
            'Family Member',
            'Friend',
            'Other',
        ];
        if (!validRelationships.includes(data.relationship)) {
            throw new ValidationError("Please select a valid relationship.");
        }
        const updatedUser = await this.userRepository.addEmergencyContact(userId, {
            name: data.name.trim(),
            phoneNumber: data.phoneNumber.trim(),
            relationship: data.relationship,
        });
        if (!updatedUser)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        return (updatedUser.emergencyContacts || []).map(toEmergencyContactDTO);
    }
    async updateEmergencyContact(userId, contactId, data) {
        if (!contactId)
            throw new ValidationError("Contact ID is required.");
        if (!data.name || !data.name.trim())
            throw new ValidationError("Contact name is required.");
        if (!data.phoneNumber || !data.phoneNumber.trim())
            throw new ValidationError("Phone number is required.");
        const validRelationships = [
            'Parent',
            'Husband / Spouse',
            'Partner',
            'Family Member',
            'Friend',
            'Other',
        ];
        if (!validRelationships.includes(data.relationship)) {
            throw new ValidationError("Please select a valid relationship.");
        }
        const updatedUser = await this.userRepository.updateEmergencyContact(userId, contactId, {
            name: data.name.trim(),
            phoneNumber: data.phoneNumber.trim(),
            relationship: data.relationship,
        });
        if (!updatedUser)
            throw new NotFoundError("Contact not found or could not be updated.");
        return (updatedUser.emergencyContacts || []).map(toEmergencyContactDTO);
    }
    async deleteEmergencyContact(userId, contactId) {
        if (!contactId)
            throw new ValidationError("Contact ID is required.");
        const updatedUser = await this.userRepository.deleteEmergencyContact(userId, contactId);
        if (!updatedUser)
            throw new NotFoundError("Contact not found or could not be deleted.");
        return (updatedUser.emergencyContacts || []).map(toEmergencyContactDTO);
    }
    _calculatePregnancyDetails(lmpDate) {
        return calculatePregnancyDetails(lmpDate);
    }
    _calculateCycleDetails(periodStartDate, cycleLength = 28, periodLength = 5) {
        const currentDate = new Date();
        const start = new Date(periodStartDate);
        const diffTime = Math.max(0, currentDate.getTime() - start.getTime());
        const daysSincePeriod = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        const currentCycleDay = (daysSincePeriod % cycleLength) + 1;
        const ovulationDay = Math.max(1, cycleLength - 14);
        const fertileWindowStart = Math.max(1, ovulationDay - 4);
        const fertileWindowEnd = Math.min(cycleLength, ovulationDay + 1);
        const isFertile = currentCycleDay >= fertileWindowStart && currentCycleDay <= fertileWindowEnd;
        const daysUntilNextPeriod = cycleLength - currentCycleDay + 1;
        const nextPeriodDate = new Date(currentDate.getTime() + daysUntilNextPeriod * 24 * 60 * 60 * 1000);
        const currentCycleStartOffset = Math.floor(daysSincePeriod / cycleLength) * cycleLength;
        const fertileStartDate = new Date(start.getTime() + (currentCycleStartOffset + fertileWindowStart - 1) * 24 * 60 * 60 * 1000);
        const fertileEndDate = new Date(start.getTime() + (currentCycleStartOffset + fertileWindowEnd - 1) * 24 * 60 * 60 * 1000);
        return {
            periodStartDate: start,
            cycleLength,
            periodLength,
            currentCycleDay,
            ovulationDay,
            isFertile,
            daysUntilNextPeriod,
            nextPeriodDate,
            fertileStartDate,
            fertileEndDate,
        };
    }
    async logout(refreshTokenValue) {
        if (refreshTokenValue) {
            const tokenHash = hashRefreshToken(refreshTokenValue);
            await this.userRepository.revokeRefreshTokenHash(tokenHash);
        }
        return { message: "Logged out successfully" };
    }
    async _sendOTP(userId, email, purpose) {
        await this.otpRepository.invalidateAllOTPs(userId, purpose);
        const rawOtp = generateOTP();
        const otpHash = await hashPassword(rawOtp);
        await this.otpRepository.createOtp({
            userId,
            otpHash,
            purpose,
        });
        await this.emailService.sendOtp(email, rawOtp, purpose);
    }
    async _verifyOtp(userId, purpose, submittedOtp) {
        const otp = await this.otpRepository.findActiveOtp(userId, purpose);
        if (!otp)
            throw new ValidationError(HttpResponse.OTP_EXPIRED_OR_INVALID);
        if (Date.now() - otp.createdAt.getTime() >= OTP_EXPIRY_MS) {
            throw new ValidationError(HttpResponse.OTP_EXPIRED_OR_INVALID);
        }
        const updated = await this.otpRepository.incrementOTPAttempts(otp._id.toString());
        if (!updated) {
            throw new ValidationError(HttpResponse.OTP_EXPIRED_OR_INVALID);
        }
        if (Date.now() - updated.createdAt.getTime() >= OTP_EXPIRY_MS) {
            throw new ValidationError(HttpResponse.OTP_EXPIRED_OR_INVALID);
        }
        if (updated.attempts > 3) {
            await this.otpRepository.markOtpAsUsed(otp._id.toString());
            throw new ValidationError(HttpResponse.OTP_MAX_ATTEMPTS);
        }
        const valid = await comparePassword(submittedOtp, otp.otpHash);
        if (!valid) {
            const left = 3 - updated.attempts;
            throw new ValidationError(`Invalid verification code. ${left} attempt${left === 1 ? '' : 's'} remaining.`);
        }
        await this.otpRepository.markOtpAsUsed(otp._id.toString());
    }
};
AuthService = __decorate([
    injectable(),
    __param(0, inject(TYPES.UserRepository)),
    __param(1, inject(TYPES.OtpRepository)),
    __param(2, inject(TYPES.EmailService)),
    __param(3, inject(TYPES.DoctorRepository)),
    __metadata("design:paramtypes", [Object, Object, Object, Object])
], AuthService);
export { AuthService };
//# sourceMappingURL=auth.service.js.map