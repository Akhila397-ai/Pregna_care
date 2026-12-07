import { ISymptomDocument, SymptomCategory, SymptomSeverity } from "../../../models/symptom.model.js";
import { SymptomSortOrder } from "../../../dtos/symptom.dto.js";
export interface CreateSymptomRepoData {
    patientId: string;
    symptomName: string;
    category: SymptomCategory;
    severity: SymptomSeverity;
    date: Date;
    time: string;
    notes?: string;
}
export interface UpdateSymptomRepoData {
    symptomName?: string;
    category?: SymptomCategory;
    severity?: SymptomSeverity;
    date?: Date;
    time?: string;
    notes?: string | null;
}
export interface SymptomPaginatedFilter {
    page: number;
    limit: number;
    startDate?: Date;
    endDate?: Date;
    category?: SymptomCategory;
    severity?: SymptomSeverity;
    sort: SymptomSortOrder;
}
export interface ISymptomRepository {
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
//# sourceMappingURL=ISymptom.repository.d.ts.map