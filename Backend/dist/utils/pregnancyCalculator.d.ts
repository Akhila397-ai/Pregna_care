import type { PregnancyDetailsDTO } from "../dtos/user.dto.js";
export declare const BABY_SIZE_BY_WEEK: Record<number, string>;
export declare const parseDateOnlyUtc: (dateInput: string | Date) => {
    utcTimestamp: number;
    date: Date;
};
export declare const calculatePregnancyDetails: (lmpDate: Date | string, now?: Date) => PregnancyDetailsDTO;
export interface CalculatedPregnancyMilestone {
    id: string;
    week: number;
    trimester: 1 | 2 | 3;
    title: string;
    description: string;
    date: Date;
    isUpcoming: boolean;
    status: "reached" | "upcoming";
}
export declare const buildPregnancyMilestones: (lmpDate: Date | string, now?: Date) => CalculatedPregnancyMilestone[];
//# sourceMappingURL=pregnancyCalculator.d.ts.map