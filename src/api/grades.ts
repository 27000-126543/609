import { apiClient } from './client';
import type { Grade, GradeWithDetails, ApiResponse } from '@/types';

export interface CreateGradeData {
  courseId: number;
  studentId: number;
  submissionId?: number;
  score: number;
  comment?: string;
}

export interface UpdateGradeData extends Partial<CreateGradeData> {}

export const gradesApi = {
  getGrades: (studentId?: number, courseId?: number): Promise<ApiResponse<GradeWithDetails[]>> => {
    const params = new URLSearchParams();
    if (studentId) params.append('studentId', String(studentId));
    if (courseId) params.append('courseId', String(courseId));
    const url = params.toString() ? `/grades?${params.toString()}` : '/grades';
    return apiClient.get<GradeWithDetails[]>(url);
  },

  createGrade: (data: CreateGradeData): Promise<ApiResponse<Grade>> => {
    return apiClient.post<Grade>('/grades', data);
  },

  updateGrade: (id: number, data: UpdateGradeData): Promise<ApiResponse<Grade>> => {
    return apiClient.put<Grade>(`/grades/${id}`, data);
  },
};
