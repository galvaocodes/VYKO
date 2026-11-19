
export type GoalStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "cancelled";

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: string;
  progress: number;
  status: GoalStatus;
  target_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface GoalCreate {
  title: string;
  description?: string | null;
  category: string;
  target_date?: string | null;
}

export interface GoalUpdate {
  title?: string;
  description?: string | null;
  category?: string;
  target_date?: string | null;
  progress?: number;
  status?: GoalStatus;
}

export interface GoalSummary {
  total: number;
  completed: number;
  in_progress: number;
  pending: number;
  cancelled: number;
  average_progress: number;
  overdue: number;
}
