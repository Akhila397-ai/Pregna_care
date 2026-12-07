import { ISymptomDocument } from "../../../models/symptom.model.js";
import { CreateSymptomRepoData, ISymptomRepository, SymptomPaginatedFilter, UpdateSymptomRepoData } from "../interface/ISymptom.repository.js";
export declare class SymptomRepository implements ISymptomRepository {
    createSymptom(data: CreateSymptomRepoData): Promise<ISymptomDocument>;
    findByIdForPatient(symptomId: string, patientId: string): Promise<ISymptomDocument | null>;
    findPaginatedByPatient(patientId: string, filter: SymptomPaginatedFilter): Promise<{
        items: ISymptomDocument[];
        total: number;
    }>;
    findForAnalytics(patientId: string, startDate?: Date, endDate?: Date): Promise<ISymptomDocument[]>;
    updateForPatient(symptomId: string, patientId: string, data: UpdateSymptomRepoData): Promise<ISymptomDocument | null>;
    deleteForPatient(symptomId: string, patientId: string): Promise<boolean>;
}
//# sourceMappingURL=symptom.repository.d.ts.map