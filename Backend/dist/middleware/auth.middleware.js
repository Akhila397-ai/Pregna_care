import mongoose from "mongoose";
import { verifyAccessToken } from "../utils/jwt.js";
import { HttpResponse } from "../constants/messages.constant.js";
import { HttpStatus } from "../constants/status.constant.js";
import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";
import { DoctorRepository } from "../repositories/doctor/implementation/doctor.repository.js";
import { UserRepository } from "../repositories/auth/implementation/user.repository.js";
const VALID_ROLES = new Set(["user", "admin", "doctor"]);
const extractToken = (req) => {
    return (req.cookies?.accessToken ||
        req.headers.authorization?.split(" ")[1] ||
        null);
};
export const authenticate = async (req, res, next) => {
    const token = extractToken(req);
    if (!token) {
        res.status(HttpStatus.UNAUTHORIZED).json({
            success: false,
            message: HttpResponse.UNAUTHORIZED,
            error: HttpResponse.UNAUTHORIZED,
        });
        return;
    }
    let decoded;
    try {
        decoded = verifyAccessToken(token);
    }
    catch {
        res.status(HttpStatus.UNAUTHORIZED).json({
            success: false,
            message: HttpResponse.UNAUTHORIZED,
            error: HttpResponse.UNAUTHORIZED,
        });
        return;
    }
    const role = decoded.role;
    if (!decoded.userId || !role || !VALID_ROLES.has(role)) {
        res.status(HttpStatus.UNAUTHORIZED).json({
            success: false,
            message: HttpResponse.UNAUTHORIZED,
            error: HttpResponse.UNAUTHORIZED,
        });
        return;
    }
    try {
        const userRepository = container.get(TYPES.UserRepository);
        const doctorRepository = container.get(TYPES.DoctorRepository);
        const isDbConnected = mongoose.connection.readyState === 1;
        const shouldVerifyDoctorDb = isDbConnected || !(doctorRepository instanceof DoctorRepository);
        const shouldVerifyUserDb = isDbConnected || !(userRepository instanceof UserRepository);
        if (decoded.role === "doctor" && shouldVerifyDoctorDb) {
            // Single lookup validates both User and DoctorApplication states
            const appWithUser = await doctorRepository.findApplicationByUserId(decoded.userId);
            if (!appWithUser ||
                appWithUser.user.isDeleted ||
                appWithUser.application.isDeleted) {
                res.status(HttpStatus.FORBIDDEN).json({
                    success: false,
                    message: "Your doctor account could not be found or has been removed.",
                    error: "Your doctor account could not be found or has been removed.",
                });
                return;
            }
            if (appWithUser.user.isBlocked || appWithUser.application.isBlocked) {
                res.status(HttpStatus.FORBIDDEN).json({
                    success: false,
                    message: HttpResponse.USER_BLOCKED,
                    error: HttpResponse.USER_BLOCKED,
                });
                return;
            }
            if (appWithUser.application.status !== "approved" ||
                (appWithUser.user.role && appWithUser.user.role !== "doctor")) {
                res.status(HttpStatus.FORBIDDEN).json({
                    success: false,
                    message: "This area is available only to verified doctors.",
                    error: "This area is available only to verified doctors.",
                });
                return;
            }
            req.verifiedUserChecked = true;
            req.verifiedDoctorChecked = true;
        }
        else if (shouldVerifyUserDb) {
            const liveUser = await userRepository.findById(decoded.userId);
            if (!liveUser || liveUser.isDeleted) {
                res.status(HttpStatus.UNAUTHORIZED).json({
                    success: false,
                    message: "Your account could not be found or has been removed.",
                    error: "Your account could not be found or has been removed.",
                });
                return;
            }
            if (liveUser.isBlocked) {
                res.status(HttpStatus.FORBIDDEN).json({
                    success: false,
                    message: HttpResponse.USER_BLOCKED,
                    error: HttpResponse.USER_BLOCKED,
                });
                return;
            }
            if (!VALID_ROLES.has(liveUser.role) || liveUser.role !== decoded.role) {
                res.status(HttpStatus.FORBIDDEN).json({
                    success: false,
                    message: HttpResponse.FORBIDDEN,
                    error: HttpResponse.FORBIDDEN,
                });
                return;
            }
            req.verifiedUserChecked = true;
        }
        req.user = decoded;
        next();
    }
    catch {
        res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: HttpResponse.SERVER_ERROR,
            error: HttpResponse.SERVER_ERROR,
        });
    }
};
export const authorizeRoles = (...roles) => {
    return async (req, res, next) => {
        if (!req.user || !req.user.role) {
            res.status(HttpStatus.UNAUTHORIZED).json({
                success: false,
                message: HttpResponse.UNAUTHORIZED,
                error: HttpResponse.UNAUTHORIZED,
            });
            return;
        }
        if (!roles.includes(req.user.role)) {
            let message = HttpResponse.FORBIDDEN;
            if (roles.length === 1 && roles[0] === "doctor") {
                message = "This area is available only to verified doctors.";
            }
            else if (roles.length === 1 && roles[0] === "admin") {
                message = "You don't have permission to access this area.";
            }
            res.status(HttpStatus.FORBIDDEN).json({
                success: false,
                message,
                error: message,
            });
            return;
        }
        if (req.user.role === "doctor" && !req.verifiedDoctorChecked) {
            try {
                const doctorRepository = container.get(TYPES.DoctorRepository);
                const shouldVerifyDb = mongoose.connection.readyState === 1 ||
                    !(doctorRepository instanceof DoctorRepository);
                if (shouldVerifyDb) {
                    const appWithUser = await doctorRepository.findApplicationByUserId(req.user.userId);
                    if (!appWithUser ||
                        appWithUser.user.isDeleted ||
                        appWithUser.application.isDeleted) {
                        res.status(HttpStatus.FORBIDDEN).json({
                            success: false,
                            message: "Your doctor account could not be found or has been removed.",
                            error: "Your doctor account could not be found or has been removed.",
                        });
                        return;
                    }
                    if (appWithUser.user.isBlocked || appWithUser.application.isBlocked) {
                        res.status(HttpStatus.FORBIDDEN).json({
                            success: false,
                            message: HttpResponse.USER_BLOCKED,
                            error: HttpResponse.USER_BLOCKED,
                        });
                        return;
                    }
                    if (appWithUser.application.status !== "approved" ||
                        (appWithUser.user.role && appWithUser.user.role !== "doctor")) {
                        res.status(HttpStatus.FORBIDDEN).json({
                            success: false,
                            message: "This area is available only to verified doctors.",
                            error: "This area is available only to verified doctors.",
                        });
                        return;
                    }
                }
            }
            catch {
                res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
                    success: false,
                    message: HttpResponse.SERVER_ERROR,
                    error: HttpResponse.SERVER_ERROR,
                });
                return;
            }
        }
        next();
    };
};
export const isUser = [authenticate, authorizeRoles("user")];
export const isAdmin = [authenticate, authorizeRoles("admin")];
export const isDoctor = [authenticate, authorizeRoles("doctor")];
export const isAdminOrDoctor = [authenticate, authorizeRoles("admin", "doctor")];
export const isAnyRole = [authenticate, authorizeRoles("user", "admin", "doctor")];
//# sourceMappingURL=auth.middleware.js.map