import { ValidationError } from "../shared/errors/AppError.js";
import type { PregnancyDetailsDTO } from "../dtos/user.dto.js";

const DAY_MS = 24 * 60 * 60 * 1000;

export const BABY_SIZE_BY_WEEK: Record<number, string> = {
  1: "Poppy seed",
  2: "Poppy seed",
  3: "Poppy seed",
  4: "Poppy seed",
  5: "Sesame seed",
  6: "Sweet pea",
  7: "Blueberry",
  8: "Raspberry",
  9: "Green olive",
  10: "Prune",
  11: "Lime",
  12: "Plum",
  13: "Lemon",
  14: "Peach",
  15: "Apple",
  16: "Avocado 🥑",
  17: "Pomegranate",
  18: "Bell pepper",
  19: "Mango",
  20: "Banana 🍌",
  21: "Carrot",
  22: "Papaya",
  23: "Grapefruit",
  24: "Corn",
  25: "Cauliflower",
  26: "Lettuce",
  27: "Cabbage",
  28: "Eggplant 🍆",
  29: "Acorn squash",
  30: "Cucumber",
  31: "Coconut 🥥",
  32: "Jicama",
  33: "Pineapple 🍍",
  34: "Cantaloupe",
  35: "Honeydew melon",
  36: "Romaine lettuce",
  37: "Swiss chard",
  38: "Winter melon",
  39: "Watermelon 🍉",
  40: "Pumpkin 🎃",
};

export const parseDateOnlyUtc = (
  dateInput: string | Date
): { utcTimestamp: number; date: Date } => {
  if (typeof dateInput === "string") {
    const trimmed = dateInput.trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
    if (match) {
      const y = parseInt(match[1], 10);
      const m = parseInt(match[2], 10) - 1;
      const d = parseInt(match[3], 10);
      const utcTimestamp = Date.UTC(y, m, d);
      if (!Number.isNaN(utcTimestamp)) {
        return { utcTimestamp, date: new Date(utcTimestamp) };
      }
    }
  }
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    throw new ValidationError("Please enter a valid date.");
  }
  const utcTimestamp = Date.UTC(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate()
  );
  return { utcTimestamp, date: new Date(utcTimestamp) };
};

export const calculatePregnancyDetails = (
  lmpDate: Date | string,
  now = new Date()
): PregnancyDetailsDTO => {
  const { utcTimestamp: lmpUtcMidnight, date: lmp } = parseDateOnlyUtc(lmpDate);
  const currentUtcMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );

  const diffTime = Math.max(0, currentUtcMidnight - lmpUtcMidnight);
  const gestationalDays = Math.floor(diffTime / DAY_MS);
  const weeks = Math.floor(gestationalDays / 7);
  const days = gestationalDays % 7;
  const trimester = weeks < 13 ? 1 : weeks < 28 ? 2 : 3;
  const estimatedDueDate = new Date(lmpUtcMidnight + 280 * DAY_MS);
  const daysRemaining = Math.max(0, 280 - gestationalDays);

  const clampedWeek = Math.max(1, Math.min(40, weeks || 1));
  const babySize = BABY_SIZE_BY_WEEK[clampedWeek] || "Avocado 🥑";
  const progressPercent = Math.min(100, Math.round((weeks / 40) * 100));

  return {
    lmpDate: lmp,
    gestationalAge: { weeks, days },
    weeks,
    days,
    formattedAge: `${weeks} Weeks ${days} Days`,
    trimester,
    estimatedDueDate,
    daysRemaining,
    babySize,
    progressPercent,
  };
};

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

const OBSTETRIC_CALENDAR_CHECKPOINTS: Array<{
  key: string;
  week: number;
  trimester: 1 | 2 | 3;
  title: string;
  description: string;
}> = [
  {
    key: "lmp-start",
    week: 0,
    trimester: 1,
    title: "Pregnancy Tracking Baseline (LMP)",
    description:
      "Last Menstrual Period baseline used to calculate gestational age and estimated due date.",
  },
  {
    key: "first-trimester-complete",
    week: 13,
    trimester: 2,
    title: "Second Trimester Milestone (Week 13)",
    description:
      "Transition into the second trimester based on LMP gestational dating.",
  },
  {
    key: "mid-pregnancy-week-20",
    week: 20,
    trimester: 2,
    title: "Mid-Pregnancy Milestone (Week 20)",
    description:
      "Halfway gestational milestone (20 weeks completed from LMP dating).",
  },
  {
    key: "third-trimester-start",
    week: 28,
    trimester: 3,
    title: "Third Trimester Milestone (Week 28)",
    description:
      "Transition into the third trimester based on LMP gestational dating.",
  },
  {
    key: "early-term-week-37",
    week: 37,
    trimester: 3,
    title: "Term Pregnancy Milestone (Week 37)",
    description:
      "Gestational age reaches 37 weeks (early term window begins).",
  },
  {
    key: "estimated-due-date",
    week: 40,
    trimester: 3,
    title: "Estimated Due Date (Week 40)",
    description:
      "40-week Estimated Due Date (EDD) calculated from LMP.",
  },
];

export const buildPregnancyMilestones = (
  lmpDate: Date | string,
  now = new Date()
): CalculatedPregnancyMilestone[] => {
  const { utcTimestamp: lmpUtcMidnight } = parseDateOnlyUtc(lmpDate);
  const currentUtcMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );

  return OBSTETRIC_CALENDAR_CHECKPOINTS.map((cp) => {
    const milestoneTs = lmpUtcMidnight + cp.week * 7 * DAY_MS;
    const isUpcoming = milestoneTs > currentUtcMidnight;
    return {
      id: `milestone-${cp.key}-${lmpUtcMidnight}`,
      week: cp.week,
      trimester: cp.trimester,
      title: cp.title,
      description: cp.description,
      date: new Date(milestoneTs),
      isUpcoming,
      status: isUpcoming ? "upcoming" : "reached",
    };
  });
};
