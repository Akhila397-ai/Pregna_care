import express from "express";
import "reflect-metadata";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";
import { ROUTES } from "./constants/routes.js";
import authRoutes from "./routes/auth.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import doctorRoutes from "./routes/doctor.routes.js";
import { errorMiddleware } from "./middleware/error.middleware.js";
import { requestIdMiddleware } from "./middleware/requestId.middleware.js";
import { env } from "./config/env.js";
import { logger } from "./shared/logger/logger.js";
import subscriptionRoutes from './routes/subscription.routes.js';
import scheduleRoutes from './routes/schedule.routes.js';
import pushSubscriptionRoutes from './routes/pushSubscription.routes.js';
import aiRoutes from "./routes/ai.routes.js";
import symptomRoutes from "./routes/symptom.routes.js";
import medicalRecordRoutes from "./routes/medicalRecord.routes.js";
import testRecordRoutes from "./routes/testRecord.routes.js";
import testRequestRoutes from "./routes/testRequest.routes.js";
import patientCareRoutes from "./routes/patientCare.routes.js";
import doctorCareRoutes from "./routes/doctorCare.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
const app = express();
app.use(requestIdMiddleware);
app.use(cors({
    origin: [env.FRONT_URL, "http://localhost:5173", "http://localhost:5174"],
    credentials: true,
}));
app.use((req, _res, next) => {
    const scopedLogger = req.id ? logger.withContext(req.id) : logger;
    scopedLogger.debug(`[HTTP] ${req.method} ${req.originalUrl}`);
    next();
});
app.use(express.json());
app.use(cookieParser());
app.use("/uploads/doctor-profiles", express.static(path.resolve(process.cwd(), "uploads", "doctor-profiles")));
app.use(ROUTES.AUTH.BASE, authRoutes);
app.use(ROUTES.ADMIN.BASE, adminRoutes);
app.use(ROUTES.DOCTOR.BASE, doctorRoutes);
app.use(ROUTES.SUBSCRIPTION.BASE, subscriptionRoutes);
app.use(ROUTES.SCHEDULE.BASE, scheduleRoutes);
app.use(`${ROUTES.SCHEDULE.BASE}${ROUTES.SCHEDULE.PUSH}`, pushSubscriptionRoutes);
app.use(ROUTES.AI.BASE, aiRoutes);
app.use(ROUTES.SYMPTOMS.BASE, symptomRoutes);
app.use(ROUTES.MEDICAL_RECORDS.BASE, medicalRecordRoutes);
app.use(ROUTES.TESTS.BASE, testRecordRoutes);
app.use(ROUTES.TEST_REQUESTS.BASE, testRequestRoutes);
app.use(ROUTES.PATIENT_CARE.BASE, patientCareRoutes);
app.use(ROUTES.DOCTOR_CARE.BASE, doctorCareRoutes);
app.use(ROUTES.NOTIFICATIONS.BASE, notificationRoutes);
app.use(errorMiddleware);
export default app;
//# sourceMappingURL=app.js.map