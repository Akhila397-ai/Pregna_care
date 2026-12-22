import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
export const getJwtResetSecret = () => {
    const runtimeOverride = process.env.JWT_RESET_SECRET;
    const secret = runtimeOverride !== undefined
        ? runtimeOverride.trim()
        : env.JWT_RESET_SECRET.trim();
    if (!secret) {
        throw new Error("JWT_RESET_SECRET is not configured.");
    }
    return secret;
};
export const generateAccessToken = (userId, role) => {
    const options = { expiresIn: "15m" };
    return jwt.sign({ userId, role: role }, env.JWT_SECRET, options);
};
export const generateRefreshToken = (userId) => {
    const options = { expiresIn: "7d" };
    return jwt.sign({ userId }, env.JWT_REFRESH_SECRET, options);
};
export const generateResetToken = (userId, jti = randomUUID()) => {
    const options = { expiresIn: "10m" };
    return jwt.sign({
        userId,
        purpose: "password-reset",
        jti,
    }, getJwtResetSecret(), options);
};
export const verifyAccessToken = (token) => {
    return jwt.verify(token, env.JWT_SECRET);
};
export const verifyRefreshToken = (token) => {
    return jwt.verify(token, env.JWT_REFRESH_SECRET);
};
export const verifyResetToken = (token) => {
    return jwt.verify(token, getJwtResetSecret());
};
//# sourceMappingURL=jwt.js.map