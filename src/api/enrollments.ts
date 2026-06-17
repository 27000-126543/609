import { apiClient } from './client';
import type { Enrollment, EnrollmentWithDetails, EnrollmentStatus, ApiResponse } from '@/types';

export interface EnrollData {
  courseId: number;
}

export interface UpdateEnrollmentStatusData {
  status: EnrollmentStatus;
}

export const enrollmentsApi = {
  getEnrollments: (courseId?: number): Promise<ApiResponse<EnrollmentWithDetails[]>> => {
    const url = courseId ? `/enrollments?courseId=${courseId}` : '/enrollments';
    return apiClient.get<EnrollmentWithDetails[]>(url);
  },

  enroll: (data: EnrollData): Promise<ApiResponse<Enrollment>> => {
    return apiClient.post<Enrollment>('/enrollments', data);
  },

  updateEnrollmentStatus: (
    id: number,
    data: UpdateEnrollmentStatusData
  ): Promise<ApiResponse<Enrollment>> => {
    return apiClient.put<Enrollment>(`/enrollments/${id}`, data);
  },

  cancelEnrollment: (id: number): Promise<ApiResponse<void>> => {
    return apiClient.delete<void>(`/enrollments/${id}`);
  },
};
