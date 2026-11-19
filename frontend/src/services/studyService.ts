
import { api } from "./api";

import type {
  StudySubject,
  StudySubjectCreate,
  StudySubjectUpdate,
  StudySession,
  StudySessionCreate,
  StudySessionUpdate,
  StudySummary,
} from "../types/study";

const studyService = {
  // MATÉRIAS

  async createSubject(data: StudySubjectCreate): Promise<StudySubject> {
    return api.post<StudySubject>("/studies/subjects", data);
  },

  async getSubjects(activeOnly = false): Promise<StudySubject[]> {
    return api.get<StudySubject[]>(
      `/studies/subjects${activeOnly ? "?active_only=true" : ""}`
    );
  },

  async getSubject(id: string): Promise<StudySubject> {
    return api.get<StudySubject>(`/studies/subjects/${id}`);
  },

  async updateSubject(
    id: string,
    data: StudySubjectUpdate
  ): Promise<StudySubject> {
    return api.patch<StudySubject>(`/studies/subjects/${id}`, data);
  },

  async deleteSubject(id: string): Promise<void> {
    return api.delete<void>(`/studies/subjects/${id}`);
  },

  // SESSÕES DE ESTUDO

  async createSession(data: StudySessionCreate): Promise<StudySession> {
    return api.post<StudySession>("/studies/sessions", data);
  },

  async getSessions(
    subjectId?: string,
    startDate?: string,
    endDate?: string
  ): Promise<StudySession[]> {
    const params = new URLSearchParams();

    if (subjectId) params.set("subject_id", subjectId);
    if (startDate) params.set("start_date", startDate);
    if (endDate) params.set("end_date", endDate);

    const query = params.toString();

    return api.get<StudySession[]>(
      `/studies/sessions${query ? `?${query}` : ""}`
    );
  },

  async getSession(id: string): Promise<StudySession> {
    return api.get<StudySession>(`/studies/sessions/${id}`);
  },

  async updateSession(
    id: string,
    data: StudySessionUpdate
  ): Promise<StudySession> {
    return api.patch<StudySession>(`/studies/sessions/${id}`, data);
  },

  async deleteSession(id: string): Promise<void> {
    return api.delete<void>(`/studies/sessions/${id}`);
  },

  // RESUMO

  async getSummary(): Promise<StudySummary> {
    return api.get<StudySummary>("/studies/summary");
  },
};

export default studyService;
