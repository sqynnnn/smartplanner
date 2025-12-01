
export enum TaskType {
  CLASS = 'CLASS',           // Fixed weekly schedule
  ROUTINE = 'ROUTINE',       // Flexible, freq per week (e.g. Gym, Reading)
  HOMEWORK = 'HOMEWORK',     // Assignments, can have deadline
  PROJECT = 'PROJECT'        // Long term, exams, milestones
}

export type RecurrenceType = 'none' | 'daily' | 'weekly';

export interface Milestone {
  id: string;
  title: string;
  isCompleted: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  type: TaskType;
  details?: string; // Specific note for this task (e.g. "Chapter 1")
  
  // Time & Date
  fixedTime?: string; // e.g., "14:00-15:30" for Classes
  durationMinutes?: number; 
  
  // Scheduling Logic
  date?: string; // Specific date (Deadline / Exam date)
  recurrence?: RecurrenceType;
  recurrenceDays?: number[]; // 0=Sunday, 1=Monday...
  frequencyCount?: number; // e.g. 3 times per week for Routines
  sessionsRequired?: number; // e.g. 3 sessions needed for this Project/Homework
  
  // Project / Homework
  deadline?: string;
  progress?: number; // 0-100
  milestones?: Milestone[];
  
  // Status
  isCompleted?: boolean;
}

export interface ScheduleItem {
  id: string; // Made mandatory for editing
  timeRange: string;
  title: string;
  description: string;
  type: 'fixed' | 'work' | 'routine' | 'break';
  suggestion?: string;
  category: 'morning' | 'afternoon' | 'evening'; // For dashboard grouping
  isCompleted?: boolean; // New field for daily tracking
}

export interface DailyPlan {
  date: string; 
  displayDate: string; 
  schedule: ScheduleItem[];
  summary: string;
  focusOfTheDay?: string;
}
