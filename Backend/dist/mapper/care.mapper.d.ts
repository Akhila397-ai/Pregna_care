import { IConsultationNoteDocument } from "../models/consultationNote.model.js";
import { IFollowUpRecommendationDocument } from "../models/followUpRecommendation.model.js";
import { IPrescriptionDocument } from "../models/prescription.model.js";
import { ConsultationNoteDTO, FollowUpRecommendationDTO, PrescriptionDTO } from "../dtos/care.dto.js";
export declare const toConsultationNoteDTO: (doc: IConsultationNoteDocument, options?: {
    includePrivateNotes?: boolean;
    includeAuditHistory?: boolean;
}) => ConsultationNoteDTO;
export declare const toPrescriptionDTO: (doc: IPrescriptionDocument, options?: {
    includeAuditHistory?: boolean;
}) => PrescriptionDTO;
export declare const toFollowUpRecommendationDTO: (doc: IFollowUpRecommendationDocument) => FollowUpRecommendationDTO;
//# sourceMappingURL=care.mapper.d.ts.map