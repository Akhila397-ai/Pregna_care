var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import 'reflect-metadata';
import { injectable, inject, optional } from 'inversify';
import { Types } from 'mongoose';
import { TYPES } from '../../../container/types.js';
import { toDoctorApplicationDTO, toDoctorStatusDTO, toDoctorDashboardDTO, toVerifiedDoctorDTO, toAppointmentDTO, toPrimaryDoctorRelationshipDTO, toDoctorReportDTO, } from '../../../mapper/doctor.mapper.js';
import { toMedicalRecordDTO } from '../../../mapper/medicalRecord.mapper.js';
import { toConsultationNoteDTO, toFollowUpRecommendationDTO, toPrescriptionDTO, } from '../../../mapper/care.mapper.js';
import { calculatePregnancyDetails } from '../../../utils/pregnancyCalculator.js';
import { ACTIVE_BOOKED_APPOINTMENT_STATUSES } from '../../../models/appointment.model.js';
import { HttpResponse } from '../../../constants/messages.constant.js';
import { validateFile, PDF_ONLY, ALLOWED_MIME_TYPES, IMAGE_ONLY, } from '../../../utils/s3Upload.js';
import { ValidationError, NotFoundError, ForbiddenError, ConflictError, } from '../../../shared/errors/AppError.js';
let DoctorService = class DoctorService {
    doctorRepository;
    userRepository;
    appointmentRepository;
    primaryDoctorRepository;
    doctorReportRepository;
    storageService;
    testRecordRepository;
    medicalRecordRepository;
    careRepository;
    testRequestRepository;
    notificationService;
    constructor(doctorRepository, userRepository, appointmentRepository, primaryDoctorRepository, doctorReportRepository, storageService, testRecordRepository, medicalRecordRepository, careRepository, testRequestRepository, notificationService) {
        this.doctorRepository = doctorRepository;
        this.userRepository = userRepository;
        this.appointmentRepository = appointmentRepository;
        this.primaryDoctorRepository = primaryDoctorRepository;
        this.doctorReportRepository = doctorReportRepository;
        this.storageService = storageService;
        this.testRecordRepository = testRecordRepository;
        this.medicalRecordRepository = medicalRecordRepository;
        this.careRepository = careRepository;
        this.testRequestRepository = testRequestRepository;
        this.notificationService = notificationService;
    }
    async apply(userId, data, files) {
        const user = await this.userRepository.findById(userId);
        if (!user)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        const existing = await this.doctorRepository.findApplicationByUserId(userId);
        if (existing) {
            if (existing.application.status === 'pending' ||
                existing.application.status === 'under_review') {
                throw new ValidationError('You already have a pending application.');
            }
            if (existing.application.status === 'approved') {
                throw new ValidationError('Your application is already approved.');
            }
        }
        // ── Validate files ────────────────────────
        const profileImageFile = files.profileImage?.[0];
        const degreeFile = files.degreeCertificate?.[0];
        const regFile = files.registrationCertificate?.[0];
        const govFile = files.governmentId?.[0];
        if (!degreeFile || !regFile || !govFile) {
            throw new ValidationError('All three documents are required.');
        }
        let profileKey = '';
        const uploadPromises = [];
        if (profileImageFile) {
            const profileValidation = validateFile(profileImageFile.mimetype, profileImageFile.size, IMAGE_ONLY);
            if (!profileValidation.valid) {
                throw new ValidationError(`Profile Image: ${profileValidation.error}`);
            }
            profileKey = this.storageService.generateObjectKey('doctor-profiles', profileImageFile.mimetype);
            uploadPromises.push(this.storageService.uploadPublicOrManagedObject(profileImageFile.buffer, profileKey, profileImageFile.mimetype));
        }
        // degree — PDF only
        const degreeValidation = validateFile(degreeFile.mimetype, degreeFile.size, PDF_ONLY);
        if (!degreeValidation.valid) {
            throw new ValidationError(`Degree Certificate: ${degreeValidation.error}`);
        }
        // registration — PDF only
        const regValidation = validateFile(regFile.mimetype, regFile.size, PDF_ONLY);
        if (!regValidation.valid) {
            throw new ValidationError(`Registration Certificate: ${regValidation.error}`);
        }
        // government ID — PDF/JPG/PNG
        const govValidation = validateFile(govFile.mimetype, govFile.size, ALLOWED_MIME_TYPES);
        if (!govValidation.valid) {
            throw new ValidationError(`Government ID: ${govValidation.error}`);
        }
        const degreeKey = this.storageService.generateObjectKey('doctor-documents', degreeFile.mimetype);
        const regKey = this.storageService.generateObjectKey('doctor-documents', regFile.mimetype);
        const govKey = this.storageService.generateObjectKey('doctor-documents', govFile.mimetype);
        uploadPromises.push(this.storageService.uploadPublicOrManagedObject(degreeFile.buffer, degreeKey, degreeFile.mimetype), this.storageService.uploadPublicOrManagedObject(regFile.buffer, regKey, regFile.mimetype), this.storageService.uploadPublicOrManagedObject(govFile.buffer, govKey, govFile.mimetype));
        await Promise.all(uploadPromises);
        const docApp = await this.doctorRepository.createApplication({
            userId: new Types.ObjectId(userId),
            fullName: data.fullName,
            specialization: data.specialization,
            qualification: data.qualification,
            experience: data.experience,
            registrationNumber: data.registrationNumber,
            consultationFee: data.consultationFee,
            clinicName: data.clinicName,
            clinicAddress: data.clinicAddress,
            profileImage: profileKey,
            availability: data.availability,
            degreeCertificateUrl: degreeKey,
            registrationCertificateUrl: regKey,
            governmentIdUrl: govKey,
            status: 'pending',
            isBlocked: false,
            isDeleted: false,
        });
        return {
            message: HttpResponse.DOCTOR_APPLICATION_SENT,
            application: toDoctorApplicationDTO(docApp),
        };
    }
    async getMyStatus(userId) {
        const data = await this.doctorRepository.findApplicationByUserId(userId);
        if (!data)
            throw new NotFoundError(HttpResponse.DOCTOR_PROFILE_NOT_FOUND);
        const presignedUrls = await this._resolvePresignedUrls(data.application);
        return toDoctorStatusDTO(data, presignedUrls);
    }
    async getMyDashboard(userId) {
        const data = await this.doctorRepository.findApplicationByUserId(userId);
        if (!data)
            throw new NotFoundError(HttpResponse.DOCTOR_PROFILE_NOT_FOUND);
        if (data.application.status !== 'approved') {
            throw new ForbiddenError(HttpResponse.FORBIDDEN);
        }
        const presignedUrls = await this._resolvePresignedUrls(data.application);
        return toDoctorDashboardDTO(data, presignedUrls);
    }
    async getVerifiedDoctors() {
        const verifiedDoctors = await this.doctorRepository.findVerifiedDoctors();
        const doctorsWithUrls = await Promise.all(verifiedDoctors.map(async (doc) => {
            let profileUrl;
            if (doc.application.profileImage) {
                try {
                    profileUrl = await this.storageService.getSignedUrl(doc.application.profileImage, { expiresIn: 600 });
                }
                catch {
                    profileUrl = undefined;
                }
            }
            return toVerifiedDoctorDTO(doc, profileUrl);
        }));
        return {
            doctors: doctorsWithUrls,
            total: doctorsWithUrls.length,
        };
    }
    // ── Appointments ───────────────────────────
    _parseAppointmentDateNotInPast(dateStr, label = 'appointment date') {
        const parsed = new Date(dateStr);
        if (isNaN(parsed.getTime())) {
            throw new ValidationError(`Please enter a valid ${label}.`);
        }
        const now = new Date();
        const startOfTodayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
        const dateUtc = Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate());
        if (dateUtc < startOfTodayUtc) {
            throw new ValidationError(`The ${label} cannot be in the past.`);
        }
        return parsed;
    }
    async _createPatientAppointmentRequest(patientId, data) {
        const patient = await this.userRepository.findById(patientId);
        if (!patient)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        const activeRel = await this.primaryDoctorRepository.findActiveRelationship(patientId);
        const targetDoctorId = data.doctorId?.trim() || (activeRel ? this._extractRefId(activeRel.doctorId) : '');
        if (!targetDoctorId) {
            throw new ValidationError('Please select a verified doctor or connect with a primary doctor first.');
        }
        const doctorApp = await this.doctorRepository.findApplicationByUserId(targetDoctorId);
        if (!doctorApp || doctorApp.application.status !== 'approved') {
            throw new ValidationError('This doctor is no longer available for appointment requests.');
        }
        const appDate = this._parseAppointmentDateNotInPast(data.appointmentDate, 'appointment date');
        // Prevent requesting an already-confirmed time slot
        const isBooked = await this.appointmentRepository.isSlotBooked(doctorApp.user._id.toString(), appDate, data.timeSlot);
        if (isBooked) {
            throw new ConflictError('This appointment slot is already booked. Please select another time.');
        }
        // Prevent duplicate pending requests by the same patient for the same doctor, date & slot
        const existingPatientApts = await this.appointmentRepository.findPatientAppointments(patientId);
        const targetDayKey = appDate.toISOString().slice(0, 10);
        const duplicatePending = existingPatientApts.find((apt) => this._extractRefId(apt.doctorId) === doctorApp.user._id.toString() &&
            apt.status === 'pending' &&
            new Date(apt.appointmentDate).toISOString().slice(0, 10) === targetDayKey &&
            apt.timeSlot.trim() === data.timeSlot.trim());
        if (duplicatePending) {
            throw new ConflictError('You already have a pending appointment request for this date and time slot.');
        }
        const relationshipId = activeRel && this._extractRefId(activeRel.doctorId) === doctorApp.user._id.toString()
            ? activeRel._id.toString()
            : null;
        const appointment = await this.appointmentRepository.createAppointment({
            patientId,
            doctorId: doctorApp.user._id.toString(),
            doctorApplicationId: doctorApp.application._id.toString(),
            primaryDoctorRelationshipId: relationshipId,
            appointmentDate: appDate,
            timeSlot: data.timeSlot,
            appointmentType: data.appointmentType ?? 'consultation',
            consultationMode: data.consultationMode ?? 'in_person',
            status: 'pending',
            initiatedBy: 'patient',
            reason: data.reason,
        });
        const populated = await this.appointmentRepository.findAppointmentById(appointment._id.toString());
        return toAppointmentDTO(populated || appointment, { forPatient: true });
    }
    async bookAppointment(patientId, data) {
        return await this._createPatientAppointmentRequest(patientId, data);
    }
    async requestAppointment(patientId, data) {
        return await this._createPatientAppointmentRequest(patientId, data);
    }
    async scheduleDoctorAppointment(doctorId, data) {
        const rel = await this._verifyActivePrimaryPatient(doctorId, data.patientId);
        const doctorApp = await this.doctorRepository.findApplicationByUserId(doctorId);
        if (!doctorApp || doctorApp.application.status !== 'approved') {
            throw new ForbiddenError('Only approved doctors can schedule patient appointments.');
        }
        const appDate = this._parseAppointmentDateNotInPast(data.appointmentDate, 'appointment date');
        let recommendedNextVisitDate = null;
        if (data.recommendedNextVisitDate) {
            recommendedNextVisitDate = this._parseAppointmentDateNotInPast(data.recommendedNextVisitDate, 'recommended next visit date');
        }
        const isBooked = await this.appointmentRepository.isSlotBooked(doctorId, appDate, data.timeSlot);
        if (isBooked) {
            throw new ConflictError('This time slot is already booked on your calendar. Please choose another time.');
        }
        const created = await this.appointmentRepository.createAppointment({
            patientId: data.patientId,
            doctorId,
            doctorApplicationId: doctorApp.application._id.toString(),
            primaryDoctorRelationshipId: rel._id.toString(),
            appointmentDate: appDate,
            timeSlot: data.timeSlot,
            appointmentType: data.appointmentType,
            consultationMode: data.consultationMode ?? 'in_person',
            status: 'confirmed',
            initiatedBy: 'doctor',
            reason: data.reason,
            followUpInstructions: data.followUpInstructions,
            recommendedTestsOrReports: data.recommendedTestsOrReports,
            additionalNotes: data.additionalNotes,
            recommendedNextVisitDate,
            respondedAt: new Date(),
        });
        const populated = await this.appointmentRepository.findAppointmentById(created._id.toString());
        const mapped = toAppointmentDTO(populated || created);
        if (this.notificationService) {
            const doctorLabel = mapped.doctorName
                ? `Dr. ${mapped.doctorName.replace(/^Dr\.\s*/i, '')}`
                : 'Your doctor';
            const dateStr = new Date(mapped.appointmentDate).toISOString().slice(0, 10);
            await this.notificationService.notifyUser({
                userId: data.patientId,
                type: 'APPOINTMENT_SCHEDULED',
                title: `Follow-up Visit Scheduled (${dateStr})`,
                message: `${doctorLabel} scheduled a visit for ${dateStr} at ${mapped.timeSlot}. Open My Appointments for instructions.`,
                url: '/dashboard/appointments',
                metadata: {
                    appointmentId: mapped.id,
                    patientId: data.patientId,
                    doctorId,
                },
                pushBody: `${doctorLabel} scheduled an appointment on ${dateStr}. Open PregnaCare to view details.`,
            });
        }
        return mapped;
    }
    async getPatientAppointments(patientId) {
        const appointments = await this.appointmentRepository.findPatientAppointments(patientId);
        return appointments.map((apt) => toAppointmentDTO(apt, { forPatient: true }));
    }
    async getDoctorAppointments(doctorId) {
        const appointments = await this.appointmentRepository.findDoctorAppointments(doctorId);
        return appointments.map((apt) => toAppointmentDTO(apt));
    }
    async respondToAppointmentRequest(doctorId, appointmentId, data) {
        const appointment = await this.appointmentRepository.findAppointmentById(appointmentId);
        if (!appointment)
            throw new NotFoundError('Appointment not found.');
        const docId = this._extractRefId(appointment.doctorId);
        if (docId !== doctorId.toString()) {
            throw new ForbiddenError("You don't have permission to respond to this appointment request.");
        }
        if (appointment.status !== 'pending') {
            throw new ConflictError('Only pending appointment requests can be accepted or rejected.');
        }
        if (data.action === 'accept') {
            const isBooked = await this.appointmentRepository.isSlotBooked(doctorId, new Date(appointment.appointmentDate), appointment.timeSlot, appointmentId);
            if (isBooked) {
                throw new ConflictError('Another confirmed appointment already occupies this date and time slot.');
            }
        }
        const updated = await this.appointmentRepository.respondToRequest(appointmentId, {
            status: data.action === 'accept' ? 'confirmed' : 'rejected',
            respondedAt: new Date(),
            rejectionReason: data.rejectionReason,
        });
        if (!updated) {
            throw new ConflictError('This appointment request could not be updated because its status has changed.');
        }
        return toAppointmentDTO(updated);
    }
    async rescheduleAppointment(doctorId, appointmentId, data) {
        const appointment = await this.appointmentRepository.findAppointmentById(appointmentId);
        if (!appointment)
            throw new NotFoundError('Appointment not found.');
        const docId = this._extractRefId(appointment.doctorId);
        if (docId !== doctorId.toString()) {
            throw new ForbiddenError("You don't have permission to reschedule this appointment.");
        }
        if (appointment.status === 'completed' ||
            appointment.status === 'cancelled' ||
            appointment.status === 'rejected') {
            throw new ValidationError(`Appointments with status "${appointment.status}" cannot be rescheduled.`);
        }
        const newDate = this._parseAppointmentDateNotInPast(data.appointmentDate, 'new appointment date');
        const isBooked = await this.appointmentRepository.isSlotBooked(doctorId, newDate, data.timeSlot, appointmentId);
        if (isBooked) {
            throw new ConflictError('The selected new date and time slot is already booked.');
        }
        const updated = await this.appointmentRepository.rescheduleAppointment(appointmentId, {
            appointmentDate: newDate,
            timeSlot: data.timeSlot,
            consultationMode: data.consultationMode,
            reason: data.reason,
            followUpInstructions: data.followUpInstructions,
            recommendedTestsOrReports: data.recommendedTestsOrReports,
            additionalNotes: data.additionalNotes,
            rescheduledAt: new Date(),
            historyEntry: {
                previousAppointmentDate: new Date(appointment.appointmentDate),
                previousTimeSlot: appointment.timeSlot,
                previousConsultationMode: appointment.consultationMode,
                reason: data.reason?.trim(),
                changedBy: 'doctor',
                changedAt: new Date(),
            },
        });
        if (!updated) {
            throw new ConflictError('This appointment could not be rescheduled because its status has changed.');
        }
        return toAppointmentDTO(updated);
    }
    async completeAppointment(doctorId, appointmentId, data) {
        const appointment = await this.appointmentRepository.findAppointmentById(appointmentId);
        if (!appointment)
            throw new NotFoundError('Appointment not found.');
        const docId = this._extractRefId(appointment.doctorId);
        if (docId !== doctorId.toString()) {
            throw new ForbiddenError("You don't have permission to complete this appointment.");
        }
        if (appointment.status === 'cancelled' || appointment.status === 'rejected') {
            throw new ValidationError('Cancelled or rejected appointments cannot be marked as completed.');
        }
        const updated = await this.appointmentRepository.completeAppointment(appointmentId, data.consultationNotes, data.prescription, data.consultationVisibility, data.prescriptionVisibility);
        if (!updated)
            throw new NotFoundError('Appointment not found.');
        return toAppointmentDTO(updated);
    }
    async cancelAppointment(userId, appointmentId, data, cancelledBy) {
        const appointment = await this.appointmentRepository.findAppointmentById(appointmentId);
        if (!appointment)
            throw new NotFoundError('Appointment not found.');
        const pId = this._extractRefId(appointment.patientId);
        const dId = this._extractRefId(appointment.doctorId);
        if (pId !== userId.toString() && dId !== userId.toString()) {
            throw new ForbiddenError("You don't have permission to cancel this appointment.");
        }
        const resolvedActor = cancelledBy ?? (dId === userId.toString() ? 'doctor' : 'patient');
        const updated = await this.appointmentRepository.cancelAppointment(appointmentId, data.cancelReason, resolvedActor);
        if (!updated)
            throw new NotFoundError('Appointment not found.');
        return toAppointmentDTO(updated);
    }
    // ── Primary Doctor Relationships ───────────
    async getPatientPrimaryDoctor(patientId) {
        const [active, pending, historyDocs] = await Promise.all([
            this.primaryDoctorRepository.findActiveRelationship(patientId),
            this.primaryDoctorRepository.findPendingRelationship(patientId),
            this.primaryDoctorRepository.findPatientRelationshipHistory(patientId),
        ]);
        const relationshipHistory = historyDocs.map(toPrimaryDoctorRelationshipDTO);
        const latestRelationship = relationshipHistory[0];
        if (active) {
            const relationship = toPrimaryDoctorRelationshipDTO(active);
            return {
                status: 'active',
                hasPrimaryDoctor: true,
                hasPendingRequest: false,
                primaryDoctor: relationship.doctor,
                relationship,
                latestRelationshipStatus: 'active',
                latestRelationship: relationship,
                relationshipHistory,
                relationshipId: active._id.toString(),
            };
        }
        if (pending) {
            const relationship = toPrimaryDoctorRelationshipDTO(pending);
            return {
                status: 'pending',
                hasPrimaryDoctor: false,
                hasPendingRequest: true,
                pendingDoctor: relationship.doctor,
                pendingRequest: {
                    id: pending._id.toString(),
                    doctor: relationship.doctor,
                    requestedAt: pending.requestedAt,
                },
                relationship,
                latestRelationshipStatus: 'pending',
                latestRelationship: relationship,
                relationshipHistory,
                relationshipId: pending._id.toString(),
            };
        }
        return {
            status: 'none',
            hasPrimaryDoctor: false,
            hasPendingRequest: false,
            latestRelationshipStatus: latestRelationship?.status,
            latestRelationship,
            relationshipHistory,
        };
    }
    async requestPrimaryDoctor(patientId, doctorId, options) {
        const patient = await this.userRepository.findById(patientId);
        if (!patient)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        if (patient.role !== 'user') {
            throw new ForbiddenError('Only patient accounts can request a primary doctor.');
        }
        const doctorApp = await this.doctorRepository.findApplicationByUserId(doctorId);
        if (!doctorApp ||
            doctorApp.application.status !== 'approved' ||
            doctorApp.application.isBlocked ||
            doctorApp.application.isDeleted ||
            doctorApp.user.isBlocked ||
            doctorApp.user.isDeleted) {
            throw new ValidationError('This doctor is not verified or is unavailable for primary doctor selection.');
        }
        const active = await this.primaryDoctorRepository.findActiveRelationship(patientId);
        if (active) {
            const currentDocId = active.doctorId?._id?.toString() || active.doctorId.toString();
            if (currentDocId === doctorApp.user._id.toString()) {
                throw new ConflictError('This doctor is already your active primary doctor.');
            }
            throw new ConflictError('You already have an active primary doctor. Please end your current relationship before requesting another doctor.');
        }
        const pending = await this.primaryDoctorRepository.findPendingRelationship(patientId);
        if (pending) {
            const pendingDocId = pending.doctorId?._id?.toString() || pending.doctorId.toString();
            if (pendingDocId === doctorApp.user._id.toString()) {
                throw new ConflictError('Your request to this doctor is already pending.');
            }
            throw new ConflictError('You already have a pending primary doctor request. Please cancel it before requesting another doctor.');
        }
        const newReq = await this.primaryDoctorRepository.createRequest(patientId, doctorApp.user._id.toString(), doctorApp.application._id.toString(), {
            sharePregnancyDetails: options?.sharePregnancyDetails ?? true,
            shareMedicalRecordsConsent: options?.shareMedicalRecordsConsent ?? false,
        });
        const populated = await this.primaryDoctorRepository.findRelationshipById(newReq._id.toString());
        return toPrimaryDoctorRelationshipDTO(populated || newReq);
    }
    async cancelPrimaryDoctorRequest(patientId) {
        const pending = await this.primaryDoctorRepository.findPendingRelationship(patientId);
        if (!pending)
            throw new NotFoundError('No pending primary doctor request found.');
        await this.primaryDoctorRepository.updateStatus(pending._id.toString(), 'cancelled', 'PRIMARY_CANCELLED', 'Request cancelled by patient.');
        return { message: 'Primary doctor request cancelled successfully.' };
    }
    async removePrimaryDoctor(patientId) {
        const active = await this.primaryDoctorRepository.findActiveRelationship(patientId);
        if (!active)
            throw new NotFoundError('No active primary doctor found.');
        await this.primaryDoctorRepository.updateStatus(active._id.toString(), 'ended', 'PRIMARY_ENDED', 'Primary doctor ended by patient.');
        return { message: 'Primary doctor relationship ended successfully.' };
    }
    async updatePrimaryDoctorConsent(patientId, consent) {
        const target = (await this.primaryDoctorRepository.findActiveRelationship(patientId)) ??
            (await this.primaryDoctorRepository.findPendingRelationship(patientId));
        if (!target) {
            throw new NotFoundError('No active or pending primary doctor relationship found.');
        }
        const updated = await this.primaryDoctorRepository.updateConsent(target._id.toString(), patientId, consent);
        if (!updated) {
            throw new NotFoundError('Primary doctor relationship could not be updated.');
        }
        return toPrimaryDoctorRelationshipDTO(updated);
    }
    async getDoctorPrimaryRequests(doctorId, status = 'pending') {
        const allowedStatuses = new Set(['pending', 'active', 'declined', 'cancelled', 'ended', 'all']);
        const normalizedStatus = allowedStatuses.has(status) ? status : 'pending';
        const requests = await this.primaryDoctorRepository.findRequestsForDoctor(doctorId, normalizedStatus);
        return requests.map(toPrimaryDoctorRelationshipDTO);
    }
    async respondToPrimaryRequest(doctorId, requestId, data) {
        const request = await this.primaryDoctorRepository.findRelationshipById(requestId);
        if (!request)
            throw new NotFoundError('Primary doctor request not found.');
        const dId = request.doctorId?._id?.toString() || request.doctorId.toString();
        if (dId !== doctorId.toString()) {
            throw new ForbiddenError("You don't have permission to respond to this request.");
        }
        if (request.status !== 'pending') {
            throw new ConflictError(`This request has already been ${request.status} and can no longer be updated.`);
        }
        const patientId = request.patientId?._id?.toString() || request.patientId.toString();
        if (data.action === 'accept') {
            const existingActive = await this.primaryDoctorRepository.findActiveRelationship(patientId);
            if (existingActive && existingActive._id.toString() !== requestId) {
                throw new ConflictError('This patient already has an active primary doctor.');
            }
            const updated = await this.primaryDoctorRepository.acceptPendingRequestAtomically(requestId, doctorId);
            if (!updated) {
                throw new ConflictError('This request is no longer pending and could not be accepted.');
            }
            return toPrimaryDoctorRelationshipDTO(updated);
        }
        else {
            const updated = await this.primaryDoctorRepository.declinePendingRequestAtomically(requestId, doctorId, data.reason);
            if (!updated) {
                throw new ConflictError('This request is no longer pending and could not be declined.');
            }
            return toPrimaryDoctorRelationshipDTO(updated);
        }
    }
    // ── Patient-Wise Doctor Dashboard ───────────
    _extractRefId(ref) {
        if (typeof ref === 'object' && ref !== null && '_id' in ref) {
            return String(ref._id);
        }
        return String(ref ?? '');
    }
    _computePatientPregnancyMetrics(lmpDate, sharePregnancyDetails = true) {
        if (!sharePregnancyDetails || !lmpDate) {
            return {};
        }
        try {
            const calc = calculatePregnancyDetails(lmpDate);
            return {
                pregnancyWeek: calc.weeks,
                pregnancyDay: calc.days,
                trimester: calc.trimester,
                lmpDate: calc.lmpDate,
                edd: calc.estimatedDueDate,
            };
        }
        catch {
            return {};
        }
    }
    async _verifyActivePrimaryPatient(doctorId, patientId) {
        const relationship = await this.primaryDoctorRepository.findActiveRelationshipForDoctorAndPatient(doctorId, patientId);
        if (!relationship) {
            throw new ForbiddenError('Access denied. Only patients with an active primary doctor relationship with you can be accessed here.');
        }
        return relationship;
    }
    async _buildDoctorPatientSummary(rel, doctorId, allDoctorAppointments) {
        const patientDoc = typeof rel.patientId === 'object' && rel.patientId !== null && '_id' in rel.patientId
            ? rel.patientId
            : null;
        const patientId = patientDoc ? String(patientDoc._id) : String(rel.patientId);
        const sharePregnancyDetails = rel.sharePregnancyDetails !== false;
        const shareMedicalRecordsConsent = rel.shareMedicalRecordsConsent === true;
        const metrics = this._computePatientPregnancyMetrics(patientDoc?.lmpDate, sharePregnancyDetails);
        const patientAppointments = allDoctorAppointments.filter((apt) => this._extractRefId(apt.patientId) === patientId);
        const startOfToday = new Date();
        startOfToday.setUTCHours(0, 0, 0, 0);
        const completedConsultations = patientAppointments
            .filter((a) => a.status === 'completed')
            .sort((a, b) => new Date(b.completedAt || b.appointmentDate).getTime() -
            new Date(a.completedAt || a.appointmentDate).getTime());
        const upcomingScheduled = patientAppointments
            .filter((a) => ACTIVE_BOOKED_APPOINTMENT_STATUSES.includes(a.status) &&
            new Date(a.appointmentDate).getTime() >= startOfToday.getTime())
            .sort((a, b) => new Date(a.appointmentDate).getTime() -
            new Date(b.appointmentDate).getTime() ||
            (a.timeSlot || '').localeCompare(b.timeSlot || ''));
        const nextApt = upcomingScheduled[0];
        const testsResult = this.testRecordRepository
            ? await this.testRecordRepository.findPaginated({
                page: 1,
                limit: 50,
                patientId,
                doctorId,
                bucket: 'all',
                sort: 'newest',
            })
            : { items: [], total: 0, summary: { total: 0, scheduled: 0, completed: 0, resultsAvailable: 0, cancelled: 0 } };
        const testRequestsResult = this.testRequestRepository
            ? await this.testRequestRepository.findPaginated({
                page: 1,
                limit: 50,
                patientId,
                doctorId,
                sort: 'newest',
            })
            : { items: [], total: 0, summary: { total: 0, requested: 0, reportSubmitted: 0, additionalInfoRequired: 0, reviewed: 0, urgent: 0, cancelled: 0 } };
        const pendingInvestigationsCount = testsResult.items.filter((t) => t.status === 'scheduled').length +
            testRequestsResult.summary.requested;
        const recordsResult = shareMedicalRecordsConsent && this.medicalRecordRepository
            ? await this.medicalRecordRepository.findPaginatedByPatient(patientId, {
                page: 1,
                limit: 1,
                sort: 'upload_newest',
            })
            : null;
        let latestReportStatus = 'none';
        let latestReportLabel;
        let latestReportDate = null;
        const testWithResults = testsResult.items.find((t) => t.status === 'results_available');
        const testWithReport = testsResult.items.find((t) => Boolean(t.report?.fileKey));
        const submittedTestRequest = testRequestsResult.items.find((r) => r.status === 'REPORT_SUBMITTED' && Boolean(r.submittedReport));
        if (testWithResults) {
            latestReportStatus = 'results_available';
            latestReportLabel = `${testWithResults.testName} results ready`;
            latestReportDate = testWithResults.report?.uploadedAt || testWithResults.updatedAt;
        }
        else if (submittedTestRequest) {
            latestReportStatus = 'pending_review';
            latestReportLabel = `${submittedTestRequest.testName} report submitted`;
            latestReportDate =
                submittedTestRequest.submittedReport?.uploadedAt || submittedTestRequest.updatedAt;
        }
        else if (testWithReport) {
            latestReportStatus = 'pending_review';
            latestReportLabel = `${testWithReport.testName} report uploaded`;
            latestReportDate = testWithReport.report?.uploadedAt || testWithReport.updatedAt;
        }
        else if (recordsResult && recordsResult.items.length > 0) {
            latestReportStatus = 'uploaded';
            latestReportLabel = recordsResult.items[0].title;
            latestReportDate = recordsResult.items[0].createdAt;
        }
        else if (!shareMedicalRecordsConsent) {
            latestReportStatus = 'consent_required';
            latestReportLabel = 'Medical record consent not granted';
        }
        return {
            patientId,
            relationshipId: rel._id.toString(),
            name: patientDoc?.name || patientDoc?.fullName || 'Patient',
            fullName: patientDoc?.fullName,
            email: patientDoc?.email,
            phone: patientDoc?.phone,
            profileImage: patientDoc?.imageUrl,
            onboardingType: patientDoc?.onboardingType,
            relationshipStatus: 'active',
            connectedAt: rel.respondedAt || rel.createdAt,
            sharePregnancyDetails,
            shareMedicalRecordsConsent,
            ...metrics,
            lastConsultationDate: completedConsultations[0]
                ? completedConsultations[0].completedAt || completedConsultations[0].appointmentDate
                : null,
            nextAppointment: nextApt
                ? {
                    id: nextApt._id.toString(),
                    appointmentDate: nextApt.appointmentDate,
                    timeSlot: nextApt.timeSlot,
                    appointmentType: nextApt.appointmentType,
                    consultationMode: nextApt.consultationMode,
                    status: nextApt.status,
                }
                : null,
            pendingInvestigationsCount,
            latestReportStatus,
            latestReportLabel,
            latestReportDate,
        };
    }
    async getMyPrimaryPatients(doctorId, query) {
        const [activeRelationships, doctorAppointments] = await Promise.all([
            this.primaryDoctorRepository.findRequestsForDoctor(doctorId, 'active'),
            this.appointmentRepository.findDoctorAppointments(doctorId),
        ]);
        const summaries = await Promise.all(activeRelationships.map((rel) => this._buildDoctorPatientSummary(rel, doctorId, doctorAppointments)));
        const trimesterCounts = {
            all: summaries.length,
            trimester1: summaries.filter((s) => s.trimester === 1).length,
            trimester2: summaries.filter((s) => s.trimester === 2).length,
            trimester3: summaries.filter((s) => s.trimester === 3).length,
        };
        const searchLower = query.search?.trim().toLowerCase() ?? '';
        const filtered = summaries.filter((item) => {
            if (query.trimester === 'unknown' && item.trimester !== undefined) {
                return false;
            }
            if ((query.trimester === '1' ||
                query.trimester === '2' ||
                query.trimester === '3') &&
                String(item.trimester ?? '') !== query.trimester) {
                return false;
            }
            if (!searchLower)
                return true;
            return (item.name.toLowerCase().includes(searchLower) ||
                (item.fullName || '').toLowerCase().includes(searchLower) ||
                (item.email || '').toLowerCase().includes(searchLower) ||
                (item.onboardingType || '').toLowerCase().includes(searchLower));
        });
        const total = filtered.length;
        const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);
        const startIndex = (query.page - 1) * query.limit;
        const items = filtered.slice(startIndex, startIndex + query.limit);
        return {
            items,
            pagination: {
                total,
                page: query.page,
                limit: query.limit,
                totalPages,
                hasNextPage: query.page < totalPages,
                hasPrevPage: query.page > 1,
            },
            trimesterCounts,
        };
    }
    async getMyPatientOverview(doctorId, patientId) {
        const rel = await this._verifyActivePrimaryPatient(doctorId, patientId);
        const [doctorAppointments, testsResult, testRequestsResult, recordsResult, notes, prescriptions, followUps,] = await Promise.all([
            this.appointmentRepository.findDoctorAppointments(doctorId),
            this.testRecordRepository
                ? this.testRecordRepository.findPaginated({
                    page: 1,
                    limit: 50,
                    patientId,
                    doctorId,
                    bucket: 'all',
                    sort: 'newest',
                })
                : Promise.resolve({ items: [], total: 0, summary: { total: 0, scheduled: 0, completed: 0, resultsAvailable: 0, cancelled: 0 } }),
            this.testRequestRepository
                ? this.testRequestRepository.findPaginated({
                    page: 1,
                    limit: 50,
                    patientId,
                    doctorId,
                    sort: 'newest',
                })
                : Promise.resolve({ items: [], total: 0, summary: { total: 0, requested: 0, reportSubmitted: 0, additionalInfoRequired: 0, reviewed: 0, urgent: 0, cancelled: 0 } }),
            rel.shareMedicalRecordsConsent && this.medicalRecordRepository
                ? this.medicalRecordRepository.findPaginatedByPatient(patientId, {
                    page: 1,
                    limit: 1,
                    sort: 'newest',
                })
                : Promise.resolve(null),
            this.careRepository
                ? this.careRepository.findConsultationsForDoctor(doctorId, { patientId })
                : Promise.resolve([]),
            this.careRepository
                ? this.careRepository.findPrescriptionsForDoctor(doctorId, { patientId })
                : Promise.resolve([]),
            this.careRepository
                ? this.careRepository.findFollowUpsForDoctor(doctorId, { patientId })
                : Promise.resolve([]),
        ]);
        const summary = await this._buildDoctorPatientSummary(rel, doctorId, doctorAppointments);
        const patientAppointments = doctorAppointments.filter((apt) => this._extractRefId(apt.patientId) === patientId);
        const startOfToday = new Date();
        startOfToday.setUTCHours(0, 0, 0, 0);
        const patientDoc = typeof rel.patientId === 'object' && rel.patientId !== null
            ? rel.patientId
            : null;
        return {
            patient: {
                ...summary,
                cycleLength: patientDoc?.cycleLength,
                periodLength: patientDoc?.periodLength,
                emergencyContactsCount: Array.isArray(patientDoc?.emergencyContacts)
                    ? patientDoc.emergencyContacts.length
                    : 0,
                joinedAt: patientDoc?.createdAt,
            },
            stats: {
                totalAppointments: patientAppointments.length,
                upcomingAppointments: patientAppointments.filter((a) => ACTIVE_BOOKED_APPOINTMENT_STATUSES.includes(a.status) &&
                    new Date(a.appointmentDate).getTime() >= startOfToday.getTime()).length,
                completedConsultations: patientAppointments.filter((a) => a.status === 'completed').length +
                    notes.length,
                pendingTests: testsResult.items.filter((t) => t.status === 'scheduled').length +
                    testRequestsResult.summary.requested,
                completedTests: testsResult.items.filter((t) => t.status === 'completed' || t.status === 'results_available').length +
                    testRequestsResult.summary.reportSubmitted +
                    testRequestsResult.summary.reviewed,
                sharedMedicalRecords: recordsResult ? recordsResult.total : 0,
                activePrescriptions: prescriptions.filter((p) => p.status === 'active').length,
                openFollowUps: followUps.filter((f) => f.status === 'pending' || f.status === 'scheduled').length,
            },
        };
    }
    async getMyPatientAppointments(doctorId, patientId) {
        await this._verifyActivePrimaryPatient(doctorId, patientId);
        const doctorAppointments = await this.appointmentRepository.findDoctorAppointments(doctorId);
        return doctorAppointments
            .filter((apt) => this._extractRefId(apt.patientId) === patientId)
            .map((apt) => toAppointmentDTO(apt));
    }
    async getMyPatientMedicalRecords(doctorId, patientId, query) {
        const rel = await this._verifyActivePrimaryPatient(doctorId, patientId);
        if (rel.shareMedicalRecordsConsent !== true) {
            return {
                consentGranted: false,
                records: null,
            };
        }
        if (query.startDate && query.endDate && query.startDate > query.endDate) {
            throw new ValidationError('Start date cannot be after end date.');
        }
        if (!this.medicalRecordRepository) {
            return {
                consentGranted: true,
                records: {
                    items: [],
                    pagination: {
                        total: 0,
                        page: query.page,
                        limit: query.limit,
                        totalPages: 0,
                        hasNextPage: false,
                        hasPrevPage: false,
                    },
                    summary: {
                        totalDocuments: 0,
                        ultrasoundCount: 0,
                        bloodTestCount: 0,
                        recentUploadsCount: 0,
                    },
                },
            };
        }
        const { items, total, summary } = await this.medicalRecordRepository.findPaginatedByPatient(patientId, {
            page: query.page,
            limit: query.limit,
            category: query.category,
            startDate: query.startDate ? new Date(`${query.startDate}T00:00:00.000Z`) : undefined,
            endDate: query.endDate ? new Date(`${query.endDate}T23:59:59.999Z`) : undefined,
            search: query.search?.trim() || undefined,
            sort: query.sort,
        });
        const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);
        return {
            consentGranted: true,
            records: {
                items: items.map(toMedicalRecordDTO),
                pagination: {
                    total,
                    page: query.page,
                    limit: query.limit,
                    totalPages,
                    hasNextPage: query.page < totalPages,
                    hasPrevPage: query.page > 1,
                },
                summary,
            },
        };
    }
    async getMyPatientConsultations(doctorId, patientId) {
        await this._verifyActivePrimaryPatient(doctorId, patientId);
        const [doctorAppointments, notes, prescriptions, followUps] = await Promise.all([
            this.appointmentRepository.findDoctorAppointments(doctorId),
            this.careRepository
                ? this.careRepository.findConsultationsForDoctor(doctorId, { patientId })
                : Promise.resolve([]),
            this.careRepository
                ? this.careRepository.findPrescriptionsForDoctor(doctorId, { patientId })
                : Promise.resolve([]),
            this.careRepository
                ? this.careRepository.findFollowUpsForDoctor(doctorId, { patientId })
                : Promise.resolve([]),
        ]);
        const appointmentConsultations = doctorAppointments
            .filter((apt) => this._extractRefId(apt.patientId) === patientId &&
            apt.status === 'completed')
            .map((apt) => toAppointmentDTO(apt));
        return {
            appointmentConsultations,
            consultationNotes: notes.map((n) => toConsultationNoteDTO(n, { includePrivateNotes: true })),
            prescriptions: prescriptions.map((p) => toPrescriptionDTO(p)),
            followUpRecommendations: followUps.map(toFollowUpRecommendationDTO),
        };
    }
    async getMyPatientCareTimeline(doctorId, patientId) {
        const rel = await this._verifyActivePrimaryPatient(doctorId, patientId);
        const [doctorAppointments, testsResult, testRequestsResult, recordsResult, notes, prescriptions, followUps,] = await Promise.all([
            this.appointmentRepository.findDoctorAppointments(doctorId),
            this.testRecordRepository
                ? this.testRecordRepository.findPaginated({
                    page: 1,
                    limit: 100,
                    patientId,
                    doctorId,
                    bucket: 'all',
                    sort: 'newest',
                })
                : Promise.resolve({ items: [] }),
            this.testRequestRepository
                ? this.testRequestRepository.findPaginated({
                    page: 1,
                    limit: 100,
                    patientId,
                    doctorId,
                    sort: 'newest',
                })
                : Promise.resolve({ items: [] }),
            rel.shareMedicalRecordsConsent && this.medicalRecordRepository
                ? this.medicalRecordRepository.findPaginatedByPatient(patientId, {
                    page: 1,
                    limit: 50,
                    sort: 'newest',
                })
                : Promise.resolve(null),
            this.careRepository
                ? this.careRepository.findConsultationsForDoctor(doctorId, { patientId })
                : Promise.resolve([]),
            this.careRepository
                ? this.careRepository.findPrescriptionsForDoctor(doctorId, { patientId })
                : Promise.resolve([]),
            this.careRepository
                ? this.careRepository.findFollowUpsForDoctor(doctorId, { patientId })
                : Promise.resolve([]),
        ]);
        const timeline = [];
        const relHistory = rel.history ?? [];
        if (relHistory.length > 0) {
            for (const h of relHistory) {
                timeline.push({
                    id: `rel-${rel._id.toString()}-${h.event}-${new Date(h.timestamp).getTime()}`,
                    eventType: 'relationship',
                    title: h.event === 'PRIMARY_ACCEPTED'
                        ? 'Primary Doctor Relationship Established'
                        : h.event === 'CONSENT_UPDATED'
                            ? 'Patient Care Sharing Preferences Updated'
                            : 'Primary Doctor Request Submitted',
                    description: h.note || 'Primary doctor care connection updated.',
                    date: new Date(h.timestamp).toISOString(),
                    status: rel.status,
                    sourceId: rel._id.toString(),
                });
            }
        }
        else {
            timeline.push({
                id: `rel-${rel._id.toString()}-active`,
                eventType: 'relationship',
                title: 'Primary Doctor Relationship Established',
                description: 'Active primary care relationship established.',
                date: new Date(rel.respondedAt || rel.createdAt).toISOString(),
                status: rel.status,
                sourceId: rel._id.toString(),
            });
        }
        for (const apt of doctorAppointments) {
            if (this._extractRefId(apt.patientId) !== patientId)
                continue;
            if (apt.status === 'completed') {
                timeline.push({
                    id: `apt-done-${apt._id.toString()}`,
                    eventType: 'consultation',
                    title: `Consultation Completed (${apt.appointmentType || 'consultation'})`,
                    description: apt.consultationNotes ||
                        apt.reason ||
                        `Appointment completed (${apt.timeSlot}).`,
                    date: new Date(apt.completedAt || apt.appointmentDate).toISOString(),
                    status: 'completed',
                    sourceId: apt._id.toString(),
                });
            }
            else {
                timeline.push({
                    id: `apt-${apt._id.toString()}`,
                    eventType: 'appointment',
                    title: apt.status === 'cancelled'
                        ? 'Appointment Cancelled'
                        : apt.status === 'rejected'
                            ? 'Appointment Request Declined'
                            : apt.status === 'rescheduled'
                                ? 'Appointment Rescheduled'
                                : apt.status === 'pending'
                                    ? 'Appointment Requested by Patient'
                                    : apt.initiatedBy === 'doctor'
                                        ? 'Follow-up Appointment Scheduled by Doctor'
                                        : 'Appointment Confirmed',
                    description: apt.cancelReason ||
                        apt.rejectionReason ||
                        apt.reason ||
                        `Appointment on ${new Date(apt.appointmentDate).toISOString().slice(0, 10)} (${apt.timeSlot}).`,
                    date: new Date(apt.cancelledAt || apt.rescheduledAt || apt.respondedAt || apt.appointmentDate || apt.createdAt).toISOString(),
                    status: apt.status,
                    sourceId: apt._id.toString(),
                });
            }
        }
        for (const reqItem of testRequestsResult.items) {
            const catLabel = reqItem.category.replace(/_/g, ' ');
            const priorityLabel = reqItem.priority === 'urgent' ? 'Urgent' : 'Routine';
            timeline.push({
                id: `test-req-${reqItem._id.toString()}`,
                eventType: 'test_ordered',
                title: `Investigation Ordered: ${reqItem.testName}`,
                description: `${catLabel} • ${priorityLabel} priority${reqItem.fastingRequired ? ' • Fasting required' : ''}`,
                date: new Date(reqItem.cancelledAt || reqItem.createdAt || reqItem.requestedDate).toISOString(),
                status: reqItem.status,
                sourceId: reqItem._id.toString(),
            });
            if (reqItem.submittedReport) {
                timeline.push({
                    id: `test-req-rep-${reqItem._id.toString()}`,
                    eventType: 'test_report',
                    title: `Patient Submitted Report: ${reqItem.testName}`,
                    description: reqItem.submittedReport.originalFileName,
                    date: new Date(reqItem.submittedReport.uploadedAt).toISOString(),
                    status: reqItem.status,
                    sourceId: reqItem._id.toString(),
                });
            }
        }
        for (const test of testsResult.items) {
            timeline.push({
                id: `test-ord-${test._id.toString()}`,
                eventType: 'test_ordered',
                title: `Test Requested: ${test.testName}`,
                description: `${test.hospitalName} • ${test.testType.replace(/_/g, ' ')}`,
                date: new Date(test.createdAt || test.testDate).toISOString(),
                status: test.status,
                sourceId: test._id.toString(),
            });
            if (test.report?.uploadedAt) {
                timeline.push({
                    id: `test-rep-${test._id.toString()}`,
                    eventType: 'test_report',
                    title: `Test Report Uploaded: ${test.testName}`,
                    description: test.report.originalFileName,
                    date: new Date(test.report.uploadedAt).toISOString(),
                    status: test.status,
                    sourceId: test._id.toString(),
                });
            }
            if (test.status === 'results_available' && test.resultsSummary) {
                timeline.push({
                    id: `test-res-${test._id.toString()}`,
                    eventType: 'test_results',
                    title: `Test Results Reviewed: ${test.testName}`,
                    description: test.resultsSummary,
                    date: new Date(test.updatedAt || test.testDate).toISOString(),
                    status: 'results_available',
                    sourceId: test._id.toString(),
                });
            }
        }
        if (recordsResult) {
            for (const rec of recordsResult.items) {
                timeline.push({
                    id: `medrec-${rec._id.toString()}`,
                    eventType: 'medical_record',
                    title: `Medical Document Uploaded: ${rec.title}`,
                    description: `${rec.category.replace(/_/g, ' ')} • ${rec.originalFileName}`,
                    date: new Date(rec.documentDate || rec.createdAt).toISOString(),
                    status: 'shared',
                    sourceId: rec._id.toString(),
                });
            }
        }
        for (const note of notes) {
            timeline.push({
                id: `cnote-${note._id.toString()}`,
                eventType: 'consultation',
                title: note.diagnosis
                    ? `Clinical Consultation Note: ${note.diagnosis}`
                    : 'Clinical Consultation Note',
                description: note.summary,
                date: new Date(note.consultationDate).toISOString(),
                status: note.visibility,
                sourceId: note._id.toString(),
            });
        }
        for (const rx of prescriptions) {
            timeline.push({
                id: `rx-${rx._id.toString()}`,
                eventType: 'prescription',
                title: `Prescription (${rx.medications.length} medication${rx.medications.length === 1 ? '' : 's'})`,
                description: rx.medications
                    .map((m) => `${m.medicationName} ${m.dosage}`)
                    .slice(0, 3)
                    .join(', '),
                date: new Date(rx.prescriptionDate).toISOString(),
                status: rx.status,
                sourceId: rx._id.toString(),
            });
        }
        for (const fu of followUps) {
            timeline.push({
                id: `fu-${fu._id.toString()}`,
                eventType: 'follow_up',
                title: `Follow-Up: ${fu.title}`,
                description: fu.description || fu.timeframe || 'Follow-up care plan',
                date: new Date(fu.completedAt || fu.recommendedDate || fu.createdAt).toISOString(),
                status: fu.status,
                sourceId: fu._id.toString(),
            });
        }
        timeline.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        return timeline;
    }
    // ── Reporting ──────────────────────────────
    async submitDoctorReport(patientId, data) {
        const patient = await this.userRepository.findById(patientId);
        if (!patient)
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        const doctorApp = await this.doctorRepository.findApplicationByUserId(data.doctorId);
        if (!doctorApp)
            throw new NotFoundError('Doctor not found.');
        const report = await this.doctorReportRepository.createReport({
            patientId,
            doctorId: doctorApp.user._id.toString(),
            appointmentId: data.appointmentId,
            reason: data.reason,
            description: data.description,
        });
        const populated = await this.doctorReportRepository.findReportById(report._id.toString());
        return toDoctorReportDTO(populated || report);
    }
    async getDoctorReports(status) {
        const reports = await this.doctorReportRepository.findAllReports(status);
        return reports.map(toDoctorReportDTO);
    }
    async resolveDoctorReport(reportId, adminRemarks, adminUserId) {
        const resolved = await this.doctorReportRepository.resolveReport(reportId, adminRemarks, adminUserId);
        if (!resolved)
            throw new NotFoundError('Doctor report not found.');
        return toDoctorReportDTO(resolved);
    }
    async _resolvePresignedUrls(application) {
        const [degreeUrl, regUrl, govUrl] = await Promise.allSettled([
            application.degreeCertificateUrl
                ? this.storageService.getSignedUrl(application.degreeCertificateUrl, { expiresIn: 600 })
                : Promise.resolve(undefined),
            application.registrationCertificateUrl
                ? this.storageService.getSignedUrl(application.registrationCertificateUrl, { expiresIn: 600 })
                : Promise.resolve(undefined),
            application.governmentIdUrl
                ? this.storageService.getSignedUrl(application.governmentIdUrl, { expiresIn: 600 })
                : Promise.resolve(undefined),
        ]);
        return {
            degreeCertificateUrl: degreeUrl.status === 'fulfilled'
                ? degreeUrl.value : undefined,
            registrationCertificateUrl: regUrl.status === 'fulfilled'
                ? regUrl.value : undefined,
            governmentIdUrl: govUrl.status === 'fulfilled'
                ? govUrl.value : undefined,
        };
    }
};
DoctorService = __decorate([
    injectable(),
    __param(0, inject(TYPES.DoctorRepository)),
    __param(1, inject(TYPES.UserRepository)),
    __param(2, inject(TYPES.AppointmentRepository)),
    __param(3, inject(TYPES.PrimaryDoctorRepository)),
    __param(4, inject(TYPES.DoctorReportRepository)),
    __param(5, inject(TYPES.StorageService)),
    __param(6, inject(TYPES.TestRecordRepository)),
    __param(6, optional()),
    __param(7, inject(TYPES.MedicalRecordRepository)),
    __param(7, optional()),
    __param(8, inject(TYPES.CareRepository)),
    __param(8, optional()),
    __param(9, inject(TYPES.TestRequestRepository)),
    __param(9, optional()),
    __param(10, inject(TYPES.NotificationService)),
    __param(10, optional()),
    __metadata("design:paramtypes", [Object, Object, Object, Object, Object, Object, Object, Object, Object, Object, Object])
], DoctorService);
export { DoctorService };
//# sourceMappingURL=doctor.service.js.map