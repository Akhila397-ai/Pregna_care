import type { IAppointmentDocument } from "../../../models/appointment.model.js";
import type { IConsultationNoteDocument } from "../../../models/consultationNote.model.js";
import type { IFollowUpRecommendationDocument } from "../../../models/followUpRecommendation.model.js";
import type { IMedicalRecordDocument } from "../../../models/medicalRecord.model.js";
import type { IPrescriptionDocument } from "../../../models/prescription.model.js";
import type { IPrimaryDoctorRelationshipDocument } from "../../../models/primaryDoctorRelationship.model.js";
import type { ITestRecordDocument } from "../../../models/testRecord.model.js";
import type { ITestRequestDocument } from "../../../models/testRequest.model.js";
import { type CareTimelineQueryDTO, type CareTimelineResponseDTO } from "../../../dtos/care.dto.js";
export interface BuildTimelineSourceData {
    viewer: "patient" | "doctor";
    patientId: string;
    lmpDate?: Date | string | null;
    sharePregnancyDetails: boolean;
    shareMedicalRecordsConsent: boolean;
    relationships: IPrimaryDoctorRelationshipDocument[];
    appointments: IAppointmentDocument[];
    consultations: IConsultationNoteDocument[];
    testRequests: ITestRequestDocument[];
    testRecords: ITestRecordDocument[];
    medicalRecords: IMedicalRecordDocument[];
    prescriptions: IPrescriptionDocument[];
    followUps: IFollowUpRecommendationDocument[];
    now?: Date;
}
export declare const buildUnifiedCareTimeline: (sources: BuildTimelineSourceData, query: CareTimelineQueryDTO) => CareTimelineResponseDTO;
//# sourceMappingURL=careTimeline.helper.d.ts.map