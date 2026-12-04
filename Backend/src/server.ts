
import { env } from "./config/env.js";
import { ROUTES } from "./constants/routes.js";
import app from "./app.js";
import { ConnectDB } from "./config/db.js";
import { logger } from "./shared/logger/logger.js";

import {
    startScheduleReminderJob
} from "./jobs/scheduleReminder.job.js";

const PORT = env.PORT;

const startServer = async (): Promise<void> => {
    try {
        // 1. Connect to MongoDB
        await ConnectDB();

        logger.info("MongoDB connected successfully.");

        // 2. Start automatic schedule reminder job
        startScheduleReminderJob();

        // 3. Start Express server
        const server = app.listen(PORT);

        server.on("listening", () => {
            logger.info(
                `Server running on port ${PORT} [${env.NODE_ENV}]`
            );

            logger.info(
                `Doctor Apply Route: ${ROUTES.DOCTOR.BASE}${ROUTES.DOCTOR.APPLY}`
            );
        });

        server.on("error", (err: NodeJS.ErrnoException) => {
            if (err.code === "EADDRINUSE") {
                logger.error(
                    `[Server] Port ${PORT} is already in use.`
                );
            } else {
                logger.error(
                    "[Server] Startup error:",
                    err.message || err
                );
            }

            process.exit(1);
        });

    } catch (error) {
        logger.error(
            "[Server] Failed to start application:",
            error
        );

        process.exit(1);
    }
};

void startServer();
