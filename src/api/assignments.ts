import { apiClient } from './client';
import type { Assignment, AssignmentWithDetails, AssignmentSubmission, ApiResponse } from '@/types';

export interface CreateAssignmentData {
  courseId: number;
  title: string;
  description: string;
  deadline?: string;
}

export interface SubmitAssignmentData {
  content: string;
  attachmentPath?: string;
}

export interface GradeAssignmentData {
  score: number;
  feedback?: string;
}

export const assignmentsApi = {
  getAssignments: (courseId?: number): Promise<ApiResponse<AssignmentWithDetails[]>> => {
    const url = courseId ? `/assignments?courseId=${courseId}` : '/assignments';
    return apiClient.get<AssignmentWithDetails[]>(url);
  },

  createAssignment: (data: CreateAssignmentData): Promise<ApiResponse<Assignment>> => {
    return apiClient.post<Assignment>('/assignments', data);
  },

  submitAssignment: (
    assignmentId: number,
    data: SubmitAssignmentData
  ): Promise<ApiResponse<AssignmentSubmission>> => {
    return apiClient.post<AssignmentSubmission>(`/assignments/${assignmentId}/submit`, data);
  },

  gradeAssignment: (
    submissionId: number,
    data: GradeAssignmentData
  ): Promise<ApiResponse<AssignmentSubmission>> => {
    return apiClient.post<AssignmentSubmission>(`/assignments/submissions/${submissionId}/grade`, data);
  },
};
