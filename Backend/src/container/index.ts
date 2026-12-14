import "reflect-metadata";
import { Container } from "inversify";
import { TYPES } from "./types.js";

// Repositories
import { IUserRepository } from "../repositories/auth/interface/IUser.repository.js";
import { UserRepository } from "../repositories/auth/implementation/user.repository.js";
import { IOtpRepository } from "../repositories/otp/interface/IOtp.repository.js";
import { OtpRepository } from "../repositories/otp/implementation/otp.repository.js";
import { IAdminRepository } from "../repositories/admin/interface/IAdmin.repository.js";
import { AdminRepository } from "../repositories/admin/implementation/admin.repository.js";
import { IDoctorRepository } from "../repositories/doctor/interface/IDoctor.repository.js";
import { DoctorRepository } from "../repositories/doctor/implementation/doctor.repository.js";
import { IAppointmentRepository } from "../repositories/appointment/interface/IAppointment.repository.js";
import { AppointmentRepository } from "../repositories/appointment/implementation/appointment.repository.js";
import { IPrimaryDoctorRepository } from "../repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js";
import { PrimaryDoctorRepository } from "../repositories/primaryDoctor/implementation/primaryDoctor.repository.js";
import { IDoctorReportRepository } from "../repositories/doctorReport/interface/IDoctorReport.repository.js";
import { DoctorReportRepository } from "../repositories/doctorReport/implementation/doctorReport.repository.js";
import { ISubscriptionRepository } from "../repositories/subscription/interface/ISubscription.repository.js";
import { SubscriptionRepository } from "../repositories/subscription/implementation/subscription.repository.js";
import { ISubscriptionPlanRepository } from "../repositories/subscriptionPlan/interface/ISubscriptionPlan.repository.js";
import { SubscriptionPlanRepository } from "../repositories/subscriptionPlan/implementation/subscriptionPlan.repository.js";
import { IPaymentRepository } from "../repositories/payment/interface/IPayment.repository.js";
import { PaymentRepository } from "../repositories/payment/implementation/payment.repository.js";
import { ScheduleRepository } from "../repositories/schedule/implementation/schedule.repository.js";
import type { IPushSubscriptionRepository } from "../repositories/pushSubscription/interface/IPushSubscription.repository.js";
import { PushSubscriptionRepository } from "../repositories/pushSubscription/implementation/pushSubscription.repository.js";
import { IAiChatRepository } from "../repositories/aiChat/interface/IAiChat.repository.js";
import { AiChatRepository } from "../repositories/aiChat/implementation/aiChat.repository.js";
import type { ISymptomRepository } from "../repositories/symptom/interface/ISymptom.repository.js";
import { SymptomRepository } from "../repositories/symptom/implementation/symptom.repository.js";
import type { IMedicalRecordRepository } from "../repositories/medicalRecord/interface/IMedicalRecord.repository.js";
import { MedicalRecordRepository } from "../repositories/medicalRecord/implementation/medicalRecord.repository.js";
import type { ITestRecordRepository } from "../repositories/testRecord/interface/ITestRecord.repository.js";
import { TestRecordRepository } from "../repositories/testRecord/implementation/testRecord.repository.js";
import type { ITestRequestRepository } from "../repositories/testRequest/interface/ITestRequest.repository.js";
import { TestRequestRepository } from "../repositories/testRequest/implementation/testRequest.repository.js";
import type { ICareRepository } from "../repositories/care/interface/ICare.repository.js";
import { CareRepository } from "../repositories/care/implementation/care.repository.js";
import type { INotificationRepository } from "../repositories/notification/interface/INotification.repository.js";
import { NotificationRepository } from "../repositories/notification/implementation/notification.repository.js";

// Services
import { IEmailService } from "../services/email/interface/IEmail.service.js";
import { EmailService } from "../services/email/implementation/email.service.js";
import { IAUthService } from "../services/auth/interface/IAuth.service.js";
import { AuthService } from "../services/auth/implementation/auth.service.js";
import { IAdminService } from "../services/admin/interface/IAdmin.service.js";
import { AdminService } from "../services/admin/implementation/admin.service.js";
import { IDoctorService } from "../services/doctor/interface/IDoctor.service.js";
import { DoctorService } from "../services/doctor/implementation/doctor.service.js";
import { IPaymentGateway } from "../services/payment/interface/IPaymentGateway.service.js";
import { Razorpaygateway } from "../services/payment/implementation/razorpay.gateway.js";
import { ISubscriptionService } from "../services/subscription/interface/ISubscription.service.js";
import { SubscriptionService } from "../services/subscription/implementation/subscription.service.js";
import type { IPushSubscriptionService } from "../services/pushSubscription/interface/IPushSubscription.service.js";
import  { PushSubscriptionService } from "../services/pushSubscription/implementation/pushSubscription.service.js";
import type { IScheduleReminderService } from "../services/scheduleReminder/interface/IScheduleReminder.service.js";
import { ScheduleReminderService } from "../services/scheduleReminder/implementation/scheduleReminder.service.js";
import { IAiGateway } from "../services/ai/interface/IAiGateway.service.js";
import { GeminiGateway } from "../services/ai/implementation/gemini.gateway.js";
import { IAiService } from "../services/ai/interface/IAi.service.js";
import { AiService } from "../services/ai/implementation/ai.service.js";
import type { ISymptomService } from "../services/symptom/interface/ISymptom.service.js";
import { SymptomService } from "../services/symptom/implementation/symptom.service.js";
import type { IMedicalRecordService } from "../services/medicalRecord/interface/IMedicalRecord.service.js";
import { MedicalRecordService } from "../services/medicalRecord/implementation/medicalRecord.service.js";
import type { ITestRecordService } from "../services/testRecord/interface/ITestRecord.service.js";
import { TestRecordService } from "../services/testRecord/implementation/testRecord.service.js";
import type { ITestRequestService } from "../services/testRequest/interface/ITestRequest.service.js";
import { TestRequestService } from "../services/testRequest/implementation/testRequest.service.js";
import type { ICareService } from "../services/care/interface/ICare.service.js";
import { CareService } from "../services/care/implementation/care.service.js";
import type { IStorageService } from "../services/storage/interface/IStorage.service.js";
import { B2StorageService } from "../services/storage/implementation/b2Storage.service.js";
import type { INotificationService } from "../services/notification/interface/INotification.service.js";
import { NotificationService } from "../services/notification/implementation/notification.service.js";
import type { INotificationController } from "../controllers/notification/interface/INotification.controller.js";
import { NotificationController } from "../controllers/notification/implementation/notification.controller.js";

// Controllers
import { IAuthController } from "../controllers/auth/interface/IAuth.controller.js";
import { AuthController } from "../controllers/auth/implementation/auth.controller.js";
import { IAdminController } from "../controllers/admin/interface/IAdmin.controller.js";
import { AdminController } from "../controllers/admin/implementation/admin.controller.js";
import { IDoctorController } from "../controllers/doctor/interface/IDoctor.controller.js";
import { DoctorController } from "../controllers/doctor/implementation/doctor.controller.js";
import { ISubscriptionController } from "../controllers/subscription/interface/ISubscription.controller.js";
import { SubscriptionController } from "../controllers/subscription/implementation/subscription.controller.js";
import { IScheduleService } from "../services/schedule/interface/ISchedule.service.js";
import { ScheduleSevice } from "../services/schedule/implementation/schedule.service.js";
import { IScheduleController } from "../controllers/schedule/interface/ISchedule.controller.js";
import { ScheduleController } from "../controllers/schedule/implementation/schedule.controller.js";
import { IScheduleRepository } from "../repositories/schedule/interface/ISchedule.repository.js";
import type { IPushSubscriptionController } from "../controllers/pushSubscription/interface/IPushSubscription.controller.js";
import { PushSubscriptionController } from "../controllers/pushSubscription/implementation/pushSubscription.controller.js";
import { IAiController } from "../controllers/ai/interface/IAi.controller.js";
import { AiController } from "../controllers/ai/implementation/ai.controller.js";
import type { ISymptomController } from "../controllers/symptom/interface/ISymptom.controller.js";
import { SymptomController } from "../controllers/symptom/implementation/symptom.controller.js";
import type { IMedicalRecordController } from "../controllers/medicalRecord/interface/IMedicalRecord.controller.js";
import { MedicalRecordController } from "../controllers/medicalRecord/implementation/medicalRecord.controller.js";
import type { ITestRecordController } from "../controllers/testRecord/interface/ITestRecord.controller.js";
import { TestRecordController } from "../controllers/testRecord/implementation/testRecord.controller.js";
import type { ITestRequestController } from "../controllers/testRequest/interface/ITestRequest.controller.js";
import { TestRequestController } from "../controllers/testRequest/implementation/testRequest.controller.js";
import type { ICareController } from "../controllers/care/interface/ICare.controller.js";
import { CareController } from "../controllers/care/implementation/care.controller.js";

const container = new Container();

// Repositories
container.bind<IUserRepository>(TYPES.UserRepository).to(UserRepository);
container.bind<IOtpRepository>(TYPES.OtpRepository).to(OtpRepository);
container.bind<IAdminRepository>(TYPES.AdminRepository).to(AdminRepository);
container.bind<IDoctorRepository>(TYPES.DoctorRepository).to(DoctorRepository);
container.bind<IAppointmentRepository>(TYPES.AppointmentRepository).to(AppointmentRepository);
container.bind<IPrimaryDoctorRepository>(TYPES.PrimaryDoctorRepository).to(PrimaryDoctorRepository);
container.bind<IDoctorReportRepository>(TYPES.DoctorReportRepository).to(DoctorReportRepository);
container.bind<ISubscriptionPlanRepository>(TYPES.SubscriptionPlanRepository).to(SubscriptionPlanRepository);
container.bind<ISubscriptionRepository>(TYPES.SubscriptionRepository).to(SubscriptionRepository);
container.bind<IPaymentRepository>(TYPES.PaymentRepository).to(PaymentRepository);
container.bind<IPaymentGateway>(TYPES.PaymentGateway).to(Razorpaygateway);
container.bind<IScheduleRepository>(TYPES.ScheduleRepository).to(ScheduleRepository);
container.bind<IPushSubscriptionRepository>(TYPES.PushSubscriptionRepository).to(PushSubscriptionRepository);
container.bind<IAiChatRepository>(TYPES.AiChatRepository).to(AiChatRepository);
container.bind<ISymptomRepository>(TYPES.SymptomRepository).to(SymptomRepository);
container.bind<IMedicalRecordRepository>(TYPES.MedicalRecordRepository).to(MedicalRecordRepository);
container.bind<ITestRecordRepository>(TYPES.TestRecordRepository).to(TestRecordRepository);
container.bind<ITestRequestRepository>(TYPES.TestRequestRepository).to(TestRequestRepository);
container.bind<ICareRepository>(TYPES.CareRepository).to(CareRepository);
container.bind<INotificationRepository>(TYPES.NotificationRepository).to(NotificationRepository);


// Services
container.bind<IEmailService>(TYPES.EmailService).to(EmailService);
container.bind<IAUthService>(TYPES.AuthService).to(AuthService);
container.bind<IAdminService>(TYPES.AdminService).to(AdminService);
container.bind<IDoctorService>(TYPES.DoctorService).to(DoctorService);
container.bind<ISubscriptionService>(TYPES.SubscriptionService).to(SubscriptionService);
container.bind<IScheduleService>(TYPES.ScheduleSevice).to(ScheduleSevice)
container.bind<IPushSubscriptionService>(TYPES.PushSubscriptionService).to(PushSubscriptionService);
container.bind<IScheduleReminderService>(TYPES.ScheduleReminderService).to(ScheduleReminderService);
container.bind<IAiGateway>(TYPES.AiGateway).to(GeminiGateway);
container.bind<IAiService>(TYPES.AiService).to(AiService);
container.bind<ISymptomService>(TYPES.SymptomService).to(SymptomService);
container.bind<IMedicalRecordService>(TYPES.MedicalRecordService).to(MedicalRecordService);
container.bind<ITestRecordService>(TYPES.TestRecordService).to(TestRecordService);
container.bind<ITestRequestService>(TYPES.TestRequestService).to(TestRequestService);
container.bind<ICareService>(TYPES.CareService).to(CareService);
container.bind<IStorageService>(TYPES.StorageService).to(B2StorageService);
container.bind<INotificationService>(TYPES.NotificationService).to(NotificationService);

// Controllers
container.bind<IAuthController>(TYPES.AuthController).to(AuthController);
container.bind<IAdminController>(TYPES.AdminController).to(AdminController);
container.bind<IDoctorController>(TYPES.DoctorController).to(DoctorController);
container.bind<ISubscriptionController>(TYPES.SubscriptionController).to(SubscriptionController);
container.bind<IScheduleController>(TYPES.ScheduleController).to(ScheduleController)
container.bind<IPushSubscriptionController>(TYPES.PushSubscriptionController).to(PushSubscriptionController);
container.bind<IAiController>(TYPES.AiController).to(AiController);
container.bind<ISymptomController>(TYPES.SymptomController).to(SymptomController);
container.bind<IMedicalRecordController>(TYPES.MedicalRecordController).to(MedicalRecordController);
container.bind<ITestRecordController>(TYPES.TestRecordController).to(TestRecordController);
container.bind<ITestRequestController>(TYPES.TestRequestController).to(TestRequestController);
container.bind<ICareController>(TYPES.CareController).to(CareController);
container.bind<INotificationController>(TYPES.NotificationController).to(NotificationController);

export { container };