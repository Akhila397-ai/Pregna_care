import { IDoctorReportDocument, DoctorReportReason } from "../../../models/doctorReport.model.js";
import type { AdminDoctorReportFilterQueryDTO, AdminDoctorReportSummaryCountsDTO, AdminDoctorReportsOverviewDTO } from "../../../dtos/doctor.dto.js";
export interface CreateDoctorReportData {
    patientId: string;
    doctorId: string;
    appointmentId?: string;
    reason: DoctorReportReason;
    description: string;
}
export interface IDoctorReportRepository {
    createReport(data: CreateDoctorReportData): Promise<IDoctorReportDocument>;
    findAllReports(status?: string): Promise<IDoctorReportDocument[]>;
    findPaginatedForAdmin?(query: AdminDoctorReportFilterQueryDTO): Promise<{
        items: IDoctorReportDocument[];
        total: number;
        summary: AdminDoctorReportSummaryCountsDTO;
    }>;
    getAdminOverviewStats(): Promise<AdminDoctorReportsOverviewDTO>;
    findReportById(reportId: string): Promise<IDoctorReportDocument | null>;
    findReportsByPatientId(patientId: string): Promise<IDoctorReportDocument[]>;
    resolveReport(reportId: string, adminRemarks: string, adminUserId: string, status?: 'under_investigation' | 'resolved'): Promise<IDoctorReportDocument | null>;
}
//# sourceMappingURL=IDoctorReport.repository.d.ts.map