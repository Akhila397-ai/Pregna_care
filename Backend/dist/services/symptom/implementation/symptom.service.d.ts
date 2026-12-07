import "reflect-metadata";
import type { ISymptomRepository } from "../../../repositories/symptom/interface/ISymptom.repository.js";
import type { ISymptomService } from "../interface/ISymptom.service.js";
import { CreateSymptomDTO, PaginatedSymptomsDTO, SymptomAnalyticsDTO, SymptomAnalyticsQueryDTO, SymptomDTO, SymptomFilterQueryDTO, UpdateSymptomDTO } from "../../../dtos/symptom.dto.js";
export declare class SymptomService implements ISymptomService {
    private symptomRepository;
    constructor(symptomRepository: ISymptomRepository);
    createSymptom(patientId: string, dto: CreateSymptomDTO): Promise<SymptomDTO>;
    getSymptoms(patientId: string, query: SymptomFilterQueryDTO): Promise<PaginatedSymptomsDTO>;
    getSymptomById(patientId: string, symptomId: string): Promise<SymptomDTO>;
    updateSymptom(patientId: string, symptomId: string, dto: UpdateSymptomDTO): Promise<SymptomDTO>;
    deleteSymptom(patientId: string, symptomId: string): Promise<void>;
    getAnalytics(patientId: string, query?: SymptomAnalyticsQueryDTO, now?: Date): Promise<SymptomAnalyticsDTO>;
}
//# sourceMappingURL=symptom.service.d.ts.map