import 'reflect-metadata';
import { injectable, inject } from 'inversify';
import { Request, Response } from 'express';
import { ZodError } from 'zod';
import { TYPES } from '../../../container/types.js';
import type { IDoctorService } from '../../../services/doctor/interface/IDoctor.service.js';
import type { IDoctorController } from '../interface/IDoctor.controller.js';
import { HttpStatus } from '../../../constants/status.constant.js';
import { HttpResponse } from '../../../constants/messages.constant.js';
import { logger } from '../../../shared/logger/logger.js';
import {
  applyDoctorSchema,
  doctorDocumentTypeParamSchema,
  doctorPatientsQuerySchema,
  updateDoctorProfileSchema,
} from '../../../validators/doctor.validator.js';
import type { DoctorVerificationDocumentType } from '../../../services/doctor/implementation/doctor.service.js';
import { medicalRecordQuerySchema } from '../../../validators/medicalRecord.validator.js';
import { AppError } from '../../../shared/errors/AppError.js';

@injectable()
export class DoctorController implements IDoctorController {
  constructor(
    @inject(TYPES.DoctorService) private doctorService: IDoctorService
  ) {}

  apply = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      if (!req.user?.userId) {
        res.status(HttpStatus.UNAUTHORIZED).json({
          success: false,
          message: HttpResponse.UNAUTHORIZED,
          error: HttpResponse.UNAUTHORIZED,
          requestId,
        });
        return;
      }

      const files = req.files as {
        [fieldname: string]: Express.Multer.File[];
      };
      if (!files || Object.keys(files).length === 0) {
        res.status(HttpStatus.BAD_REQUEST).json({
          success: false,
          message: 'Please upload the required verification documents.',
          error: 'Please upload the required verification documents.',
          requestId,
        });
        return;
      }

      let availability;
      try {
        availability =
          typeof req.body.availability === 'string'
            ? JSON.parse(req.body.availability)
            : req.body.availability;
      } catch {
        res.status(HttpStatus.BAD_REQUEST).json({
          success: false,
          message: 'Invalid schedule availability format.',
          error: 'Invalid schedule availability format.',
          requestId,
        });
        return;
      }

      const bodyData = {
        fullName: req.body.fullName,
        specialization: req.body.specialization,
        qualification: req.body.qualification,
        experience: req.body.experience !== undefined ? Number(req.body.experience) : undefined,
        registrationNumber: req.body.registrationNumber,
        consultationFee: req.body.consultationFee !== undefined ? Number(req.body.consultationFee) : undefined,
        clinicName: req.body.clinicName,
        clinicAddress: req.body.clinicAddress,
        availability,
      };

      const validatedBody = applyDoctorSchema.parse(bodyData);

      const result = await this.doctorService.apply(
        req.user.userId,
        validatedBody,
        files
      );
      res.status(HttpStatus.CREATED).json(result);
    } catch (error: unknown) {
      logger.error('DoctorController.apply error:', error);

      if (error instanceof ZodError) {
        const firstErrorMessage = error.issues[0]?.message || 'Please check your application details.';
        const formattedErrors: Record<string, string> = {};
        for (const issue of error.issues) {
          const path = issue.path.join('.');
          if (path && !formattedErrors[path]) formattedErrors[path] = issue.message;
        }
        res.status(HttpStatus.BAD_REQUEST).json({
          success: false,
          message: firstErrorMessage,
          error: firstErrorMessage,
          errors: formattedErrors,
          requestId,
        });
        return;
      }

      if (error instanceof AppError) {
        res.status(error.statusCode).json({
          success: false,
          message: error.message,
          error: error.message,
          requestId,
        });
        return;
      }

      if (error instanceof Error) {
        const isInternal =
          error.message.includes('credentials') ||
          error.message.includes('ECONNREFUSED') ||
          error.message.includes('AWS');
        const userMessage = isInternal
          ? 'Unable to submit doctor application at the moment. Please try again later.'
          : error.message;

        res.status(HttpStatus.BAD_REQUEST).json({
          success: false,
          message: userMessage,
          error: userMessage,
          requestId,
        });
        return;
      }

      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: HttpResponse.SERVER_ERROR,
        error: HttpResponse.SERVER_ERROR,
        requestId,
      });
    }
  };

  getMyStatus = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;
      const result = await this.doctorService.getMyStatus(userId);
      res.status(HttpStatus.OK).json(result);
    } catch (error: unknown) {
      logger.error('DoctorController.getMyStatus error:', error);
      this._handleError(res, error, requestId);
    }
  };

  getMyDocumentFile = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;
      const { documentType } = doctorDocumentTypeParamSchema.parse({
        documentType: req.params.documentType,
      });

      const file = await this.doctorService.getMyVerificationDocumentFile(
        userId,
        documentType as DoctorVerificationDocumentType
      );

      res.setHeader('Content-Type', file.mimeType);
      res.setHeader('Content-Disposition', `inline; filename="${file.fileName}"`);
      if (file.fileSize !== undefined) {
        res.setHeader('Content-Length', String(file.fileSize));
      }
      res.setHeader('Cache-Control', 'private, no-store, max-age=0');
      res.setHeader('X-Content-Type-Options', 'nosniff');

      file.stream.on('error', (streamErr: unknown) => {
        logger.error('DoctorController.getMyDocumentFile stream error:', streamErr);
        if (!res.headersSent) {
          this._handleError(res, streamErr, requestId);
        } else {
          res.end();
        }
      });

      file.stream.pipe(res);
    } catch (error: unknown) {
      logger.error('DoctorController.getMyDocumentFile error:', error);
      this._handleError(res, error, requestId);
    }
  };

  resubmitDocuments = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;
      const files = (req.files || {}) as {
        [fieldname: string]: Express.Multer.File[];
      };
      const result = await this.doctorService.resubmitDocuments(userId, files);
      res.status(HttpStatus.OK).json({
        success: true,
        message: 'Updated documents submitted successfully for admin review.',
        ...result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.resubmitDocuments error:', error);
      this._handleError(res, error, requestId);
    }
  };

  getMyDashboard = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;
      const result = await this.doctorService.getMyDashboard(userId);
      res.status(HttpStatus.OK).json(result);
    } catch (error: unknown) {
      logger.error('DoctorController.getMyDashboard error:', error);
      this._handleError(res, error, requestId);
    }
  };

  updateMyProfile = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;

      let availability;
      try {
        availability =
          typeof req.body.availability === 'string'
            ? JSON.parse(req.body.availability)
            : req.body.availability;
      } catch {
        res.status(HttpStatus.BAD_REQUEST).json({
          success: false,
          message: 'Invalid schedule availability format.',
          error: 'Invalid schedule availability format.',
          requestId,
        });
        return;
      }

      const validatedBody = updateDoctorProfileSchema.parse({
        fullName: req.body.fullName,
        specialization: req.body.specialization,
        qualification: req.body.qualification,
        experience:
          req.body.experience !== undefined ? Number(req.body.experience) : undefined,
        bio: req.body.bio,
        consultationFee:
          req.body.consultationFee !== undefined
            ? Number(req.body.consultationFee)
            : undefined,
        clinicName: req.body.clinicName,
        clinicAddress: req.body.clinicAddress,
        phone: req.body.phone,
        availability,
      });

      const result = await this.doctorService.updateMyProfile(
        userId,
        validatedBody,
        req.file
      );

      res.status(HttpStatus.OK).json({
        success: true,
        message: 'Doctor profile and availability updated successfully.',
        data: result.dashboard,
        conflictingAppointments: result.conflictingAppointments,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.updateMyProfile error:', error);
      this._handleError(res, error, requestId);
    }
  };

  getVerifiedDoctors = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const result = await this.doctorService.getVerifiedDoctors();
      res.status(HttpStatus.OK).json(result);
    } catch (error: unknown) {
      logger.error('DoctorController.getVerifiedDoctors error:', error);
      if (error instanceof AppError) {
        res.status(error.statusCode).json({
          success: false,
          message: error.message,
          error: error.message,
          requestId,
        });
        return;
      }
      if (error instanceof Error) {
        res.status(HttpStatus.BAD_REQUEST).json({
          success: false,
          message: error.message,
          error: error.message,
          requestId,
        });
      } else {
        res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
          success: false,
          message: HttpResponse.SERVER_ERROR,
          error: HttpResponse.SERVER_ERROR,
          requestId,
        });
      }
    }
  };

  // ── Appointments ───────────────────────────

  bookAppointment = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;
      const result = await this.doctorService.bookAppointment(userId, req.body);
      res.status(HttpStatus.CREATED).json({
        success: true,
        message: 'Appointment request submitted successfully.',
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.bookAppointment error:', error);
      this._handleError(res, error, requestId);
    }
  };

  requestAppointment = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;
      const result = await this.doctorService.requestAppointment(userId, req.body);
      res.status(HttpStatus.CREATED).json({
        success: true,
        message: 'Appointment request submitted successfully.',
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.requestAppointment error:', error);
      this._handleError(res, error, requestId);
    }
  };

  scheduleDoctorAppointment = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const doctorId = req.user!.userId;
      const result = await this.doctorService.scheduleDoctorAppointment(doctorId, req.body);
      res.status(HttpStatus.CREATED).json({
        success: true,
        message: 'Appointment scheduled for patient successfully.',
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.scheduleDoctorAppointment error:', error);
      this._handleError(res, error, requestId);
    }
  };

  getPatientAppointments = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;
      const result = await this.doctorService.getPatientAppointments(userId);
      res.status(HttpStatus.OK).json({
        success: true,
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.getPatientAppointments error:', error);
      this._handleError(res, error, requestId);
    }
  };

  getDoctorAppointments = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;
      const result = await this.doctorService.getDoctorAppointments(userId);
      res.status(HttpStatus.OK).json({
        success: true,
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.getDoctorAppointments error:', error);
      this._handleError(res, error, requestId);
    }
  };

  respondToAppointmentRequest = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const doctorId = req.user!.userId;
      const appointmentId = req.params.appointmentId as string;
      const result = await this.doctorService.respondToAppointmentRequest(
        doctorId,
        appointmentId,
        req.body
      );
      res.status(HttpStatus.OK).json({
        success: true,
        message:
          req.body?.action === 'accept'
            ? 'Appointment request confirmed.'
            : 'Appointment request declined.',
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.respondToAppointmentRequest error:', error);
      this._handleError(res, error, requestId);
    }
  };

  rescheduleAppointment = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const actorId = req.user!.userId;
      const rescheduledBy = req.user?.role === 'doctor' ? 'doctor' : 'patient';
      const appointmentId = req.params.appointmentId as string;
      const result = await this.doctorService.rescheduleAppointment(
        actorId,
        appointmentId,
        req.body,
        rescheduledBy
      );
      res.status(HttpStatus.OK).json({
        success: true,
        message: 'Appointment rescheduled successfully.',
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.rescheduleAppointment error:', error);
      this._handleError(res, error, requestId);
    }
  };

  completeAppointment = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;
      const appointmentId = req.params.appointmentId as string;
      const result = await this.doctorService.completeAppointment(userId, appointmentId, req.body);
      res.status(HttpStatus.OK).json({
        success: true,
        message: 'Consultation marked as completed.',
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.completeAppointment error:', error);
      this._handleError(res, error, requestId);
    }
  };

  cancelAppointment = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;
      const role = req.user?.role;
      const cancelledBy = role === 'doctor' ? 'doctor' : role === 'admin' ? 'admin' : 'patient';
      const appointmentId = req.params.appointmentId as string;
      const result = await this.doctorService.cancelAppointment(
        userId,
        appointmentId,
        req.body,
        cancelledBy
      );
      res.status(HttpStatus.OK).json({
        success: true,
        message: 'Appointment cancelled successfully.',
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.cancelAppointment error:', error);
      this._handleError(res, error, requestId);
    }
  };

  // ── Primary Doctor Relationships ───────────

  getPatientPrimaryDoctor = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;
      const result = await this.doctorService.getPatientPrimaryDoctor(userId);
      res.status(HttpStatus.OK).json({
        success: true,
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.getPatientPrimaryDoctor error:', error);
      this._handleError(res, error, requestId);
    }
  };

  requestPrimaryDoctor = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;
      const { doctorId, sharePregnancyDetails, shareMedicalRecordsConsent } = req.body;
      const result = await this.doctorService.requestPrimaryDoctor(userId, doctorId, {
        sharePregnancyDetails,
        shareMedicalRecordsConsent,
      });
      res.status(HttpStatus.CREATED).json({
        success: true,
        message: 'Primary doctor request sent successfully.',
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.requestPrimaryDoctor error:', error);
      this._handleError(res, error, requestId);
    }
  };

  cancelPrimaryDoctorRequest = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;
      const result = await this.doctorService.cancelPrimaryDoctorRequest(userId);
      res.status(HttpStatus.OK).json({
        success: true,
        message: result.message,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.cancelPrimaryDoctorRequest error:', error);
      this._handleError(res, error, requestId);
    }
  };

  removePrimaryDoctor = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;
      const result = await this.doctorService.removePrimaryDoctor(userId);
      res.status(HttpStatus.OK).json({
        success: true,
        message: result.message,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.removePrimaryDoctor error:', error);
      this._handleError(res, error, requestId);
    }
  };

  updatePrimaryDoctorConsent = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;
      const result = await this.doctorService.updatePrimaryDoctorConsent(userId, req.body);
      res.status(HttpStatus.OK).json({
        success: true,
        message: 'Primary doctor sharing preferences updated.',
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.updatePrimaryDoctorConsent error:', error);
      this._handleError(res, error, requestId);
    }
  };

  getDoctorPrimaryRequests = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;
      const status = typeof req.query.status === 'string' ? req.query.status : 'pending';
      const result = await this.doctorService.getDoctorPrimaryRequests(userId, status);
      res.status(HttpStatus.OK).json({
        success: true,
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.getDoctorPrimaryRequests error:', error);
      this._handleError(res, error, requestId);
    }
  };

  respondToPrimaryRequest = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;
      const primaryRequestId = req.params.requestId as string;
      const result = await this.doctorService.respondToPrimaryRequest(
        userId,
        primaryRequestId,
        req.body
      );
      res.status(HttpStatus.OK).json({
        success: true,
        message: req.body.action === 'accept' ? 'Primary doctor request accepted.' : 'Primary doctor request declined.',
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.respondToPrimaryRequest error:', error);
      this._handleError(res, error, requestId);
    }
  };

  // ── Patient-Wise Doctor Dashboard ───────────

  getMyPrimaryPatients = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const doctorUserId = req.user!.userId;
      const parsedQuery = doctorPatientsQuerySchema.parse(req.query);
      const result = await this.doctorService.getMyPrimaryPatients(doctorUserId, parsedQuery);
      res.status(HttpStatus.OK).json({
        success: true,
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.getMyPrimaryPatients error:', error);
      this._handleError(res, error, requestId);
    }
  };

  getMyPatientOverview = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const doctorUserId = req.user!.userId;
      const patientId = req.params.patientId as string;
      const result = await this.doctorService.getMyPatientOverview(doctorUserId, patientId);
      res.status(HttpStatus.OK).json({
        success: true,
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.getMyPatientOverview error:', error);
      this._handleError(res, error, requestId);
    }
  };

  getMyPatientAppointments = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const doctorUserId = req.user!.userId;
      const patientId = req.params.patientId as string;
      const result = await this.doctorService.getMyPatientAppointments(doctorUserId, patientId);
      res.status(HttpStatus.OK).json({
        success: true,
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.getMyPatientAppointments error:', error);
      this._handleError(res, error, requestId);
    }
  };

  getMyPatientMedicalRecords = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const doctorUserId = req.user!.userId;
      const patientId = req.params.patientId as string;
      const parsedQuery = medicalRecordQuerySchema.parse(req.query);
      const result = await this.doctorService.getMyPatientMedicalRecords(
        doctorUserId,
        patientId,
        parsedQuery
      );
      res.status(HttpStatus.OK).json({
        success: true,
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.getMyPatientMedicalRecords error:', error);
      this._handleError(res, error, requestId);
    }
  };

  getMyPatientConsultations = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const doctorUserId = req.user!.userId;
      const patientId = req.params.patientId as string;
      const result = await this.doctorService.getMyPatientConsultations(doctorUserId, patientId);
      res.status(HttpStatus.OK).json({
        success: true,
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.getMyPatientConsultations error:', error);
      this._handleError(res, error, requestId);
    }
  };

  getMyPatientCareTimeline = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const doctorUserId = req.user!.userId;
      const patientId = req.params.patientId as string;
      const result = await this.doctorService.getMyPatientCareTimeline(doctorUserId, patientId);
      res.status(HttpStatus.OK).json({
        success: true,
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.getMyPatientCareTimeline error:', error);
      this._handleError(res, error, requestId);
    }
  };

  // ── Reporting ──────────────────────────────

  submitDoctorReport = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const userId = req.user!.userId;
      const result = await this.doctorService.submitDoctorReport(userId, req.body);
      res.status(HttpStatus.CREATED).json({
        success: true,
        message: 'Your report has been submitted to administration for review.',
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.submitDoctorReport error:', error);
      this._handleError(res, error, requestId);
    }
  };

  getDoctorReportsOverview = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const result = await this.doctorService.getDoctorReportsOverview();
      res.status(HttpStatus.OK).json({
        success: true,
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.getDoctorReportsOverview error:', error);
      this._handleError(res, error, requestId);
    }
  };

  getDoctorReports = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const { adminDoctorReportsQuerySchema } = await import('../../../validators/doctor.validator.js');
      const query = adminDoctorReportsQuerySchema.parse(req.query);
      const result = await this.doctorService.getDoctorReports(query);
      res.status(HttpStatus.OK).json({
        success: true,
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.getDoctorReports error:', error);
      this._handleError(res, error, requestId);
    }
  };

  getDoctorReportById = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const reportId = (Array.isArray(req.params.reportId) ? req.params.reportId[0] : req.params.reportId) as string;
      const result = await this.doctorService.getDoctorReportById(reportId);
      res.status(HttpStatus.OK).json({
        success: true,
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.getDoctorReportById error:', error);
      this._handleError(res, error, requestId);
    }
  };

  resolveDoctorReport = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || 'N/A';
    try {
      const adminUserId = req.user!.userId;
      const reportId = (Array.isArray(req.params.reportId) ? req.params.reportId[0] : req.params.reportId) as string;
      const { adminRemarks, status } = req.body as {
        adminRemarks: string;
        status?: 'under_investigation' | 'resolved';
      };
      const result = await this.doctorService.resolveDoctorReport(
        reportId,
        adminRemarks,
        adminUserId,
        status
      );
      res.status(HttpStatus.OK).json({
        success: true,
        message:
          status === 'under_investigation'
            ? 'Doctor report marked under investigation.'
            : 'Doctor report resolved successfully.',
        data: result,
      });
    } catch (error: unknown) {
      logger.error('DoctorController.resolveDoctorReport error:', error);
      this._handleError(res, error, requestId);
    }
  };

  private _handleError(res: Response, error: unknown, requestId: string): void {
    if (error instanceof ZodError) {
      const firstErrorMessage = error.issues[0]?.message || 'Validation error.';
      res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: firstErrorMessage,
        error: firstErrorMessage,
        requestId,
      });
      return;
    }
    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
        error: error.message,
        requestId,
      });
      return;
    }
    if (error instanceof Error) {
      res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message: error.message,
        error: error.message,
        requestId,
      });
      return;
    }
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: HttpResponse.SERVER_ERROR,
      error: HttpResponse.SERVER_ERROR,
      requestId,
    });
  }
}
