import { IPrimaryDoctorRelationshipDocument, RelationshipEvent } from "../../../models/primaryDoctorRelationship.model.js";
import { IPrimaryDoctorRepository, PrimaryDoctorConsentOptions } from "../interface/IPrimaryDoctor.repository.js";
export declare class PrimaryDoctorRepository implements IPrimaryDoctorRepository {
    createRequest(patientId: string, doctorId: string, doctorApplicationId: string, consent?: PrimaryDoctorConsentOptions): Promise<IPrimaryDoctorRelationshipDocument>;
    findActiveRelationship(patientId: string): Promise<IPrimaryDoctorRelationshipDocument | null>;
    findActiveRelationshipForDoctorAndPatient(doctorId: string, patientId: string): Promise<IPrimaryDoctorRelationshipDocument | null>;
    findPendingRelationship(patientId: string): Promise<IPrimaryDoctorRelationshipDocument | null>;
    findRelationshipById(relationshipId: string): Promise<IPrimaryDoctorRelationshipDocument | null>;
    findRequestsForDoctor(doctorId: string, status?: string): Promise<IPrimaryDoctorRelationshipDocument[]>;
    findPatientRelationshipHistory(patientId: string): Promise<IPrimaryDoctorRelationshipDocument[]>;
    acceptPendingRequestAtomically(relationshipId: string, doctorId: string): Promise<IPrimaryDoctorRelationshipDocument | null>;
    declinePendingRequestAtomically(relationshipId: string, doctorId: string, reason?: string): Promise<IPrimaryDoctorRelationshipDocument | null>;
    updateConsent(relationshipId: string, patientId: string, consent: PrimaryDoctorConsentOptions): Promise<IPrimaryDoctorRelationshipDocument | null>;
    updateStatus(relationshipId: string, status: 'pending' | 'active' | 'declined' | 'cancelled' | 'ended', event: RelationshipEvent, note?: string, rejectionReason?: string): Promise<IPrimaryDoctorRelationshipDocument | null>;
    endActiveRelationshipsForPatient(patientId: string, newDoctorName?: string): Promise<void>;
}
//# sourceMappingURL=primaryDoctor.repository.d.ts.map