import { Types } from "mongoose";
import { userData } from "../types/user.js";
import { IUserMappedData, IDoctorsMappedData, AdminAuthDTO, AdminTestRequestDTO, AdminTestRequestDetailDTO } from "../dtos/admin.dto.js";
import { DoctorApplicationWithUser } from "../types/doctor.js";
import type { ITestRequestDocument } from "../models/testRequest.model.js";
export declare const toAdminAuthDTO: (user: userData & {
    _id: Types.ObjectId;
}) => AdminAuthDTO;
export declare const toUserMappedData: (user: userData & {
    _id: Types.ObjectId;
    createdAt?: Date;
}) => IUserMappedData;
export declare const toDoctorsMappedData: ({ application, user }: DoctorApplicationWithUser) => IDoctorsMappedData;
export declare const toAdminTestRequestDTO: (doc: ITestRequestDocument) => AdminTestRequestDTO;
export declare const toAdminTestRequestDetailDTO: (doc: ITestRequestDocument) => AdminTestRequestDetailDTO;
//# sourceMappingURL=admin.mapper.d.ts.map