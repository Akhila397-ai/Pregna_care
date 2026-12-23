import { IDoctorReportDocument } from "../../../models/doctorReport.model.js";
import type { AdminDoctorReportFilterQueryDTO, AdminDoctorReportSummaryCountsDTO, AdminDoctorReportsOverviewDTO } from "../../../dtos/doctor.dto.js";
import { CreateDoctorReportData, IDoctorReportRepository } from "../interface/IDoctorReport.repository.js";
export declare class DoctorReportRepository implements IDoctorReportRepository {
    createReport(data: CreateDoctorReportData): Promise<IDoctorReportDocument>;
    findAllReports(status?: string): Promise<IDoctorReportDocument[]>;
    findPaginatedForAdmin(query: AdminDoctorReportFilterQueryDTO): Promise<{
        items: IDoctorReportDocument[];
        total: number;
        summary: AdminDoctorReportSummaryCountsDTO;
    }>;
    findReportById(reportId: string): Promise<IDoctorReportDocument | null>;
    findReportsByPatientId(patientId: string): Promise<IDoctorReportDocument[]>;
    resolveReport(reportId: string, adminRemarks: string, adminUserId: string, status?: 'under_investigation' | 'resolved'): Promise<IDoctorReportDocument | null>;
    getAdminOverviewStats(): Promise<AdminDoctorReportsOverviewDTO>;
}
//# sourceMappingURL=doctorReport.repository.d.ts.map