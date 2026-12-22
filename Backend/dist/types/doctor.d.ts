import { Types } from "mongoose";
import type { UserRole } from "./roles.js";
import type { StorageProvider } from "../utils/s3Upload.js";
export type DoctorStatus = "pending" | "under_review" | "approved" | "rejected" | "more_documents_required";
export interface Availability {
    days: string[];
    startTime: string;
    endTime: string;
}
export interface doctorApplicationData {
    userId: Types.ObjectId;
    fullName: string;
    specialization: string;
    qualification: string;
    experience: number;
    registrationNumber: string;
    consultationFee: number;
    clinicName: string;
    clinicAddress: string;
    bio?: string;
    availability: Availability;
    profileImage: string;
    profileImageProvider?: StorageProvider;
    degreeCertificateUrl: string;
    degreeCertificateProvider?: StorageProvider;
    registrationCertificateUrl: string;
    registrationCertificateProvider?: StorageProvider;
    governmentIdUrl: string;
    governmentIdProvider?: StorageProvider;
    status: DoctorStatus;
    verificationRemarks?: string;
    verifiedBy?: Types.ObjectId;
    verifiedAt?: Date;
    approvedBy?: Types.ObjectId;
    approvedAt?: Date;
    rejectionReason?: string;
    isBlocked: boolean;
    isDeleted: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}
export type DoctorApplicationDocument = doctorApplicationData & {
    _id: Types.ObjectId;
};
export type ApplicationStatusUpdate = {
    status: "approved" | "rejected" | "pending";
    approvedBy?: Types.ObjectId;
    approvedAt?: Date;
    rejectionReason?: string;
};
export interface DoctorApplicationWithUser {
    application: DoctorApplicationDocument;
    user: {
        _id: Types.ObjectId;
        name: string;
        email: string;
        fullName: string;
        phone?: string;
        imageUrl?: string;
        isBlocked: boolean;
        isVerified: boolean;
        isDeleted: boolean;
        role?: UserRole;
    };
}
export interface doctorProfileData {
    userId: Types.ObjectId;
    specialization: string;
    qualification: string;
    experience: number;
    registrationNumber: string;
    consultationFee: number;
    clinicName: string;
    clinicAddress: string;
    profileImage: string;
    documents: string[];
    availability: Availability;
    createdAt?: Date;
    updatedAt?: Date;
}
export type DoctorProfileDocument = doctorProfileData & {
    _id: Types.ObjectId;
};
//# sourceMappingURL=doctor.d.ts.map