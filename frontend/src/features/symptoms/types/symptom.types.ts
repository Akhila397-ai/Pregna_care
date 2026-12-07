export type SymptomCategory =
  | 'digestive'
  | 'physical'
  | 'emotional'
  | 'pregnancy_related'
  | 'other';

export type SymptomSeverity =
  | 'mild'
  | 'moderate'
  | 'severe'
  | 'very_severe';

export type SymptomSortOrder = 'newest' | 'oldest';

export interface SymptomEntry {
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

export interface CreateSymptomPayload {
  symptomName: string;
  category: SymptomCategory;
  severity: SymptomSeverity;
  date: string;
  time: string;
  notes?: string;
}

export interface UpdateSymptomPayload {
  symptomName?: string;
  category?: SymptomCategory;
  severity?: SymptomSeverity;
  date?: string;
  time?: string;
  notes?: string | null;
}

export interface SymptomFilterParams {
  page: number;
  limit: number;
  startDate?: string;
  endDate?: string;
  category?: SymptomCategory | '';
  severity?: SymptomSeverity | '';
  sort: SymptomSortOrder;
}

export interface SymptomPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedSymptomsResponse {
  items: SymptomEntry[];
  pagination: SymptomPagination;
}

export interface SymptomFrequencyPoint {
  date: string;
  count: number;
  averageSeverity: number;
}

export interface SeverityDistributionItem {
  severity: SymptomSeverity;
  count: number;
  percentage: number;
}

export interface CategoryDistributionItem {
  category: SymptomCategory;
  count: number;
}

export interface SymptomAnalytics {
  totalSymptoms: number;
  symptomsThisWeek: number;
  mostFrequentSymptom: {
    name: string;
    count: number;
  } | null;
  averageSeverity: number;
  averageSeverityLabel: SymptomSeverity | null;
  highSeverityCount: number;
  frequencyOverTime: SymptomFrequencyPoint[];
  severityDistribution: SeverityDistributionItem[];
  categoryDistribution: CategoryDistributionItem[];
}
