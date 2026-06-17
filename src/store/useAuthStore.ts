import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authApi } from '@/api/auth';
import type { User, LoginRequest, LoginResponse } from '@/types';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  login: (data: LoginRequest) => Promise<boolean>;
  logout: () => Promise<void>;
  fetchUser: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isLoading: false,
      error: null,

      login: async (data: LoginRequest) => {
        set({ isLoading: true, error: null });
        const response = await authApi.login(data);
        
        if (response.success && response.data) {
          const respData = response.data as LoginResponse;
          set({
            user: respData.user,
            token: respData.token,
            isLoading: false,
          });
          return true;
        }
        
        set({
          error: response.error || '登录失败',
          isLoading: false,
        });
        return false;
      },

      logout: async () => {
        await authApi.logout();
        set({
          user: null,
          token: null,
          error: null,
        });
        localStorage.removeItem('token');
      },

      fetchUser: async () => {
        set({ isLoading: true });
        const response = await authApi.getCurrentUser();
        
        if (response.success && response.data) {
          const respData = response.data as LoginResponse;
          set({
            user: respData.user,
            token: respData.token,
            isLoading: false,
          });
        } else {
          set({
            user: null,
            token: null,
            isLoading: false,
          });
        }
      },

      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
      }),
    }
  )
);
