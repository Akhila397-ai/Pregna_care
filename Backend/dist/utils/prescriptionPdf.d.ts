import { PrescriptionDTO } from "../dtos/care.dto.js";
/**
 * Builds a standards-compliant multi-page PDF 1.4 prescription document
 * with zero external dependencies. Never fabricates doctor credentials or signatures.
 */
export declare const buildPrescriptionPdfBuffer: (rx: PrescriptionDTO) => Buffer;
//# sourceMappingURL=prescriptionPdf.d.ts.map