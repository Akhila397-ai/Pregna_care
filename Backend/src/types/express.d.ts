import { JWTPayload } from "./roles.ts";

declare global {
    namespace Express {
        interface Request {
            user?: JWTPayload;
            verifiedUserChecked?: boolean;
            verifiedDoctorChecked?: boolean;
            resetTokenHash?: string;
        }
    }
}

export {};