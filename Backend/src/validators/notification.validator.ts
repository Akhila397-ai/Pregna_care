import { z } from "zod";

export const notificationPreferencesSchema = z.object({
  pushNotificationsEnabled: z.boolean(),
});
