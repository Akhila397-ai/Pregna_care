
export type ScheduleCategory =
  | 'medication'
  | 'nutrition'
  | 'water'
  | 'exercise'
  | 'appointment'
  | 'test_scan'
  | 'follow_up'
  | 'personal_care'
  | 'other';

export type ScheduleSource =
  | 'patient'
  | 'template'
  | 'doctor';

export type RecurrenceFrequency =
  | 'none'
  | 'daily'
  | 'weekly';

export interface ScheduleReminder {
  enabled: boolean;
  reminderTime?: string;
}

export interface ScheduleRecurrence {
  frequency: RecurrenceFrequency;
  endDate?: string;
}

export interface ScheduleItem {
  id: string;
  title: string;
  category: ScheduleCategory;
  date: string;
  time?: string;
  notes?: string;

  isCompleted: boolean;
  completedAt?: string;

  reminder?: ScheduleReminder;
  recurrence?: ScheduleRecurrence;
  source?: ScheduleSource;

  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string;
}

export interface CreateScheduleItemPayload {
  title: string;
  category: ScheduleCategory;
  date: string;
  time?: string;
  notes?: string;

  reminder?: ScheduleReminder;
  recurrence?: ScheduleRecurrence;
}

export interface UpdateScheduleItemPayload {
  title?: string;
  category?: ScheduleCategory;
  date?: string;
  time?: string | null;
  notes?: string | null;

  reminder?: ScheduleReminder;
  recurrence?: ScheduleRecurrence;
}

export interface ScheduleFormValues {
  title: string;
  category: ScheduleCategory;
  date: string;
  time: string;
  notes: string;

  reminderEnabled: boolean;
  reminderTime: string;

  recurrence: RecurrenceFrequency;
  recurrenceEndDate: string;
}

export interface ScheduleDateRange {
  startDate: string;
  endDate: string;
}
