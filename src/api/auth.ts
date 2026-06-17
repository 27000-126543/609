import { apiClient } from './client';
import type { User, LoginRequest, LoginResponse, ApiResponse } from '@/types';

export const authApi = {
  login: (data: LoginRequest): Promise<ApiResponse<LoginResponse>> => {
    return apiClient.post<LoginResponse>('/auth/login', data);
  },

  logout: (): Promise<ApiResponse<void>> => {
    return apiClient.post<void>('/auth/logout');
  },

  getCurrentUser: (): Promise<ApiResponse<LoginResponse>> => {
    return apiClient.get<LoginResponse>('/auth/me');
  },
};
