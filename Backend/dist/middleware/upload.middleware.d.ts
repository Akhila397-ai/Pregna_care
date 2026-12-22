import multer from "multer";
export declare const uploadMIddleware: multer.Multer;
export declare const doctorDocumentUpload: import("express").RequestHandler<import("express-serve-static-core").ParamsDictionary, any, any, import("qs").ParsedQs, Record<string, any>>;
export declare const doctorProfileImageUpload: import("express").RequestHandler<import("express-serve-static-core").ParamsDictionary, any, any, import("qs").ParsedQs, Record<string, any>>;
export declare const handleMulterError: (err: any, req: any, res: any, next: any) => any;
export declare const medicalRecordUpload: import("express").RequestHandler<import("express-serve-static-core").ParamsDictionary, any, any, import("qs").ParsedQs, Record<string, any>>;
export declare const handleMedicalRecordMulterError: (err: any, req: any, res: any, next: any) => void;
export declare const testRequestReportUpload: import("express").RequestHandler<import("express-serve-static-core").ParamsDictionary, any, any, import("qs").ParsedQs, Record<string, any>>;
export declare const handleTestRequestMulterError: (err: any, req: any, res: any, next: any) => void;
//# sourceMappingURL=upload.middleware.d.ts.map