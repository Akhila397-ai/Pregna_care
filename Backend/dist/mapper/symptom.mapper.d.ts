import { ISymptomDocument, SymptomSeverity } from "../models/symptom.model.js";
import { SymptomDTO } from "../dtos/symptom.dto.js";
export declare const evaluateSymptomSafety: (symptomName: string, severity: SymptomSeverity, notes?: string) => {
    isUrgentWarning: boolean;
    urgentWarningMessage?: string;
};
export declare const formatDateOnlyUTC: (date: Date) => string;
export declare const toSymptomDTO: (doc: ISymptomDocument) => SymptomDTO;
//# sourceMappingURL=symptom.mapper.d.ts.map