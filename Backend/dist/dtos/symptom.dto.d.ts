import { SymptomCategory, SymptomSeverity } from "../models/symptom.model.js";
export type SymptomSortOrder = "newest" | "oldest";
export interface SymptomDTO {
    id: string;
    symptomName: string;
    category: SymptomCategory;
    severity: SymptomSeverity;
    date: string;
    time: string;
    notes?: string;
    isUrgentWarning: boolean;
    urgentWarningMessage?: string;
    createdAt: string;
    updatedAt: string;
}
export interface CreateSymptomDTO {
    symptomName: string;
    category: SymptomCategory;
    severity: SymptomSeverity;
    date: string;
    time: string;
    notes?: string;
}
export interface UpdateSymptomDTO {
    symptomName?: string;
    category?: SymptomCategory;
    severity?: SymptomSeverity;
    date?: string;
    time?: string;
    notes?: string | null;
}
export interface SymptomFilterQueryDTO {
    page: number;
    limit: number;
    startDate?: string;
    endDate?: string;
    category?: SymptomCategory;
    severity?: SymptomSeverity;
    sort: SymptomSortOrder;
}
export interface SymptomPaginationDTO {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}
export interface PaginatedSymptomsDTO {
    items: SymptomDTO[];
    pagination: SymptomPaginationDTO;
}
export interface SymptomAnalyticsQueryDTO {
    startDate?: string;
    endDate?: string;
}
export interface SymptomFrequencyPointDTO {
    date: string;
    count: number;
    averageSeverity: number;
}
export interface SeverityDistributionItemDTO {
    severity: SymptomSeverity;
    count: number;
    percentage: number;
}
export interface CategoryDistributionItemDTO {
    category: SymptomCategory;
    count: number;
}
export interface SymptomAnalyticsDTO {
    totalSymptoms: number;
    symptomsThisWeek: number;
    mostFrequentSymptom: {
        name: string;
        count: number;
    } | null;
    averageSeverity: number;
    averageSeverityLabel: SymptomSeverity | null;
    highSeverityCount: number;
    frequencyOverTime: SymptomFrequencyPointDTO[];
    severityDistribution: SeverityDistributionItemDTO[];
    categoryDistribution: CategoryDistributionItemDTO[];
}
//# sourceMappingURL=symptom.dto.d.ts.map