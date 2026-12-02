export type ScheduleCategory = 'medication' | 'meal' | 'water' | 'exercise' | 'appointment' | 'other';

export interface ScheduleItem {
  id: string;
  title: string;
  category: ScheduleCategory;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  notes?: string;
  isCompleted: boolean;
  completedAt?: string;
}

export interface CreateScheduleItemPayload {
  title: string;
  category: ScheduleCategory;
  date: string;
  time?: string;
  notes?: string;
}

export interface UpdateScheduleItemPayload {
  title?: string;
  category?: ScheduleCategory;
  date?: string;
  time?: string | null;
  notes?: string | null;
}

export interface ScheduleFormValues {
  title: string;
  category: ScheduleCategory;
  time: string;
  notes: string;
}