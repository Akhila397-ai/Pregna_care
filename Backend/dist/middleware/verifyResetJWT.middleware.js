import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { HttpStatus } from "../constants/status.constant.js";
import { HttpResponse } from "../constants/messages.constant.js";
import { verifyResetToken, getJwtResetSecret } from "../utils/jwt.js";
import { hashRefreshToken } from "../utils/hashRefreshToken.js";
import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";
import { UserRepository } from "../repositories/auth/implementation/user.repository.js";
export const verifyResetJWT = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        res.status(HttpStatus.UNAUTHORIZED).json({
            success: false,
            message: HttpResponse.RESET_TOKEN_MISSING,
            error: HttpResponse.RESET_TOKEN_MISSING,
        });
        return;
    }
    const token = authHeader.split(" ")[1]?.trim();
    if (!token) {
        res.status(HttpStatus.UNAUTHORIZED).json({
            success: false,
            message: HttpResponse.RESET_TOKEN_MISSING,
            error: HttpResponse.RESET_TOKEN_MISSING,
        });
        return;
    }
    try {
        getJwtResetSecret();
    }
    catch {
        res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: "Password reset service is temporarily unavailable.",
            error: "Password reset service is temporarily unavailable.",
        });
        return;
    }
    let decoded;
    try {
        decoded = verifyResetToken(token);
    }
    catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            res.status(HttpStatus.UNAUTHORIZED).json({
                success: false,
                message: "Reset token expired",
                error: "Reset token expired",
            });
            return;
        }
        res.status(HttpStatus.UNAUTHORIZED).json({
            success: false,
            message: HttpResponse.INVALID_RESET_TOKEN,
            error: HttpResponse.INVALID_RESET_TOKEN,
        });
        return;
    }
    if (!decoded.userId || decoded.purpose !== "password-reset") {
        res.status(HttpStatus.UNAUTHORIZED).json({
            success: false,
            message: HttpResponse.INVALID_RESET_TOKEN,
            error: HttpResponse.INVALID_RESET_TOKEN,
        });
        return;
    }
    try {
        const userRepository = container.get(TYPES.UserRepository);
        const shouldVerifyDb = mongoose.connection.readyState === 1 ||
            !(userRepository instanceof UserRepository);
        const tokenHash = hashRefreshToken(token);
        if (shouldVerifyDb) {
            const user = await userRepository.findById(decoded.userId);
            if (!user || user.isDeleted) {
                res.status(HttpStatus.UNAUTHORIZED).json({
                    success: false,
                    message: HttpResponse.INVALID_RESET_TOKEN,
                    error: HttpResponse.INVALID_RESET_TOKEN,
                });
                return;
            }
            if (user.isBlocked) {
                res.status(HttpStatus.FORBIDDEN).json({
                    success: false,
                    message: HttpResponse.USER_BLOCKED,
                    error: HttpResponse.USER_BLOCKED,
                });
                return;
            }
            if (typeof userRepository.getPasswordResetTokenState === "function") {
                const state = await userRepository.getPasswordResetTokenState(decoded.userId);
                if (!state ||
                    !state.tokenHash ||
                    state.tokenHash !== tokenHash ||
                    !state.expiresAt ||
                    state.expiresAt.getTime() <= Date.now()) {
                    res.status(HttpStatus.UNAUTHORIZED).json({
                        success: false,
                        message: "Reset token is invalid, expired, or has already been used.",
                        error: "Reset token is invalid, expired, or has already been used.",
                    });
                    return;
                }
            }
        }
        req.user = decoded;
        req.resetTokenHash = tokenHash;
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
//# sourceMappingURL=verifyResetJWT.middleware.js.map