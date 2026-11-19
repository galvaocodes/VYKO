export interface Habit {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: string;
  is_active: boolean;
  created_at: string;
}

export interface HabitCreate {
  title: string;
  description?: string | null;
  category: string;
}

export interface HabitUpdate {
  title?: string;
  description?: string | null;
  category?: string;
  is_active?: boolean;
}

export interface HabitCompletion {
  id: string;
  habit_id: string;
  completion_date: string;
  created_at: string;
}

export interface HabitSummary {
  total: number;
  active: number;
  completed_today: number;
  total_completions: number;
}