
export interface StudySubject {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  color: string;
  is_active: boolean;
  created_at: string;
}

export interface StudySubjectCreate {
  name: string;
  description?: string | null;
  color?: string;
}

export interface StudySubjectUpdate {
  name?: string;
  description?: string | null;
  color?: string;
  is_active?: boolean;
}

export interface StudySession {
  id: string;
  user_id: string;
  subject_id: string;
  duration_minutes: number;
  study_date: string;
  notes: string | null;
  created_at: string;
}

export interface StudySessionCreate {
  subject_id: string;
  duration_minutes: number;
  study_date?: string;
  notes?: string | null;
}

export interface StudySessionUpdate {
  subject_id?: string;
  duration_minutes?: number;
  study_date?: string;
  notes?: string | null;
}

export interface StudySummary {
  total_minutes: number;
  total_hours: number;
  total_sessions: number;
  subjects_count: number;
  today_minutes: number;
  week_minutes: number;
  month_minutes: number;
}
