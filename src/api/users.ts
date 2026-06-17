import { apiClient } from './client';
import type { User, UserRole, ApiResponse } from '@/types';

export interface CreateUserData {
  username: string;
  password: string;
  name: string;
  role: UserRole;
  email?: string;
}

export interface UpdateUserData extends Partial<Omit<CreateUserData, 'username'>> {}

export const usersApi = {
  getUsers: (role?: UserRole): Promise<ApiResponse<User[]>> => {
    const url = role ? `/users?role=${role}` : '/users';
    return apiClient.get<User[]>(url);
  },

  createUser: (data: CreateUserData): Promise<ApiResponse<User>> => {
    return apiClient.post<User>('/users', data);
  },

  updateUser: (id: number, data: UpdateUserData): Promise<ApiResponse<User>> => {
    return apiClient.put<User>(`/users/${id}`, data);
  },

  deleteUser: (id: number): Promise<ApiResponse<void>> => {
    return apiClient.delete<void>(`/users/${id}`);
  },
};
