import { symbol } from "zod";
import { SubscriptionController } from "../controllers/subscription/implementation/subscription.controller.js";
import { SubscriptionRepository } from "../repositories/subscription/implementation/subscription.repository.js";
import { SubscriptionPlanRepository } from "../repositories/subscriptionPlan/implementation/subscriptionPlan.repository.js";
import { ScheduleRepository } from "../repositories/schedule/implementation/schedule.repository.js";
import { ScheduleSevice } from "../services/schedule/implementation/schedule.service.js";
import { ScheduleController } from "../controllers/schedule/implementation/schedule.controller.js";
import { PushSubscriptionRepository } from "../repositories/pushSubscription/implementation/pushSubscription.repository.js";
import { PushSubscriptionService } from "../services/pushSubscription/implementation/pushSubscription.service.js";
import { PushSubscriptionController } from "../controllers/pushSubscription/implementation/pushSubscription.controller.js";
import { AiChatRepository } from "../repositories/aiChat/implementation/aiChat.repository.js";
import { AiController } from "../controllers/ai/implementation/ai.controller.js";



export const TYPES = {
  // Repositories
  UserRepository: Symbol.for("UserRepository"),
  OtpRepository: Symbol.for("OtpRepository"),
  AdminRepository: Symbol.for("AdminRepository"),
  DoctorRepository: Symbol.for("DoctorRepository"),
  AppointmentRepository: Symbol.for("AppointmentRepository"),
  PrimaryDoctorRepository: Symbol.for("PrimaryDoctorRepository"),
  DoctorReportRepository: Symbol.for("DoctorReportRepository"),
  SubscriptionPlanRepository: Symbol.for("SubscriptionPlanRepository"),
  SubscriptionRepository: Symbol.for("SubscriptionRepository"),
  PaymentRepository: Symbol.for("PaymentRepository"),
  ScheduleRepository: Symbol.for("ScheduleRepository"),
  PushSubscriptionRepository: Symbol.for("PushSubscriptionRepository"),
  AiChatRepository: Symbol.for("AiChatRepository"),
  SymptomRepository: Symbol.for("SymptomRepository"),
  MedicalRecordRepository: Symbol.for("MedicalRecordRepository"),
  TestRecordRepository: Symbol.for("TestRecordRepository"),
  TestRequestRepository: Symbol.for("TestRequestRepository"),
  CareRepository: Symbol.for("CareRepository"),
  NotificationRepository: Symbol.for("NotificationRepository"),


  // Services
  AuthService: Symbol.for("AuthService"),
  AdminService: Symbol.for("AdminService"),
  DoctorService: Symbol.for("DoctorService"),
  EmailService: Symbol.for("EmailService"),
    SubscriptionService: Symbol.for("SubscriptionService"),
  PaymentGateway: Symbol.for("PaymentGateway"),
  ScheduleSevice: Symbol.for("ScheduleService"),
  PushSubscriptionService: Symbol.for("PushSubscriptionService"),
  ScheduleReminderService: Symbol.for("ScheduleReminderService"),
  AiGateway: Symbol.for("AiGateway"),
  AiService: Symbol.for("AiService"),
  SymptomService: Symbol.for("SymptomService"),
  MedicalRecordService: Symbol.for("MedicalRecordService"),
  TestRecordService: Symbol.for("TestRecordService"),
  TestRequestService: Symbol.for("TestRequestService"),
  CareService: Symbol.for("CareService"),
  StorageService: Symbol.for("StorageService"),
  NotificationService: Symbol.for("NotificationService"),
  

  // Controllers
  AuthController: Symbol.for("AuthController"),
  AdminController: Symbol.for("AdminController"),
  DoctorController: Symbol.for("DoctorController"),
  SubscriptionController: Symbol.for("SubscriptionController"),
  ScheduleController: Symbol.for("ScheduleController"),
  PushSubscriptionController: Symbol.for("PushSubscriptionController"),
  AiController: Symbol.for("AiController"),
  SymptomController: Symbol.for("SymptomController"),
  MedicalRecordController: Symbol.for("MedicalRecordController"),
  TestRecordController: Symbol.for("TestRecordController"),
  TestRequestController: Symbol.for("TestRequestController"),
  CareController: Symbol.for("CareController"),
  NotificationController: Symbol.for("NotificationController"),
};