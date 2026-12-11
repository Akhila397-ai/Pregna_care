import z from "zod";
export declare const dateQuerySchema: z.ZodObject<{
    date: z.ZodString;
}, z.z.core.$strip>;
export declare const dateRangeQuerySchema: z.ZodObject<{
    startDate: z.ZodString;
    endDate: z.ZodString;
}, z.z.core.$strip>;
export declare const createScheduleItemSchema: z.ZodObject<{
    title: z.ZodString;
    category: z.ZodEnum<{
        medication: "medication";
        nutrition: "nutrition";
        water: "water";
        exercise: "exercise";
        appointment: "appointment";
        test_scan: "test_scan";
        follow_up: "follow_up";
        personal_care: "personal_care";
        other: "other";
    }>;
    date: z.ZodString;
    time: z.ZodOptional<z.ZodString>;
    notes: z.ZodOptional<z.ZodString>;
    reminder: z.ZodOptional<z.ZodObject<{
        enabled: z.ZodBoolean;
        reminderTime: z.ZodOptional<z.ZodString>;
    }, z.z.core.$strip>>;
    recurrence: z.ZodOptional<z.ZodObject<{
        frequency: z.ZodEnum<{
            none: "none";
            daily: "daily";
            weekly: "weekly";
        }>;
        endDate: z.ZodOptional<z.ZodString>;
    }, z.z.core.$strip>>;
}, z.z.core.$strip>;
export declare const updateScheduleItemSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    category: z.ZodOptional<z.ZodEnum<{
        medication: "medication";
        nutrition: "nutrition";
        water: "water";
        exercise: "exercise";
        appointment: "appointment";
        test_scan: "test_scan";
        follow_up: "follow_up";
        personal_care: "personal_care";
        other: "other";
    }>>;
    date: z.ZodOptional<z.ZodString>;
    time: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    notes: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    reminder: z.ZodOptional<z.ZodObject<{
        enabled: z.ZodBoolean;
        reminderTime: z.ZodOptional<z.ZodString>;
    }, z.z.core.$strip>>;
    recurrence: z.ZodOptional<z.ZodObject<{
        frequency: z.ZodEnum<{
            none: "none";
            daily: "daily";
            weekly: "weekly";
        }>;
        endDate: z.ZodOptional<z.ZodString>;
    }, z.z.core.$strip>>;
}, z.z.core.$strip>;
//# sourceMappingURL=schedule.validator.d.ts.map