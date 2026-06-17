import { apiClient } from './client';
import type { Course, CourseWithDetails, ApiResponse } from '@/types';

export interface CreateCourseData {
  title: string;
  description: string;
  instructorId: number;
  startDate: string;
  endDate: string;
  enrollmentDeadline: string;
  maxStudents: number;
}

export interface UpdateCourseData extends Partial<CreateCourseData> {}

export const coursesApi = {
  getCourses: (): Promise<ApiResponse<CourseWithDetails[]>> => {
    return apiClient.get<CourseWithDetails[]>('/courses');
  },

  getCourse: (id: number): Promise<ApiResponse<CourseWithDetails>> => {
    return apiClient.get<CourseWithDetails>(`/courses/${id}`);
  },

  createCourse: (data: CreateCourseData): Promise<ApiResponse<Course>> => {
    return apiClient.post<Course>('/courses', data);
  },

  updateCourse: (id: number, data: UpdateCourseData): Promise<ApiResponse<Course>> => {
    return apiClient.put<Course>(`/courses/${id}`, data);
  },

  publishCourse: (id: number): Promise<ApiResponse<Course>> => {
    return apiClient.post<Course>(`/courses/${id}/publish`);
  },

  deleteCourse: (id: number): Promise<ApiResponse<void>> => {
    return apiClient.delete<void>(`/courses/${id}`);
  },
};
