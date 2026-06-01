import { create } from 'zustand';
import api from '../services/api';

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  avatar?: string;
  tenantId?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshSession: () => Promise<boolean>;
  clearError: () => void;
  getToken: () => string | null;
}

// C002 FIX: Token armazenado APENAS em memória (Zustand sem persist).
// Não usar localStorage por segurança (XSS exposure).
export const useAuthStore = create<AuthState>()(
  (set, get) => ({
    user: null,
    token: null,
    refreshToken: null,
    isAuthenticated: false,
    isLoading: false,
    error: null,

    login: async (email: string, password: string) => {
      set({ isLoading: true, error: null });
      try {
        const response = await api.post('/auth/login', { email, password });
        const { accessToken, refreshToken: rToken } = response.data;

        // Decode JWT token
        const { jwtDecode } = await import('jwt-decode');
        const decoded: any = jwtDecode(accessToken);

        const user: User = {
          id: decoded.user_id || 'unknown',
          name: decoded.sub || email,
          email: email,
          role: decoded.role || 'STUDENT',
          department: 'LMS',
          tenantId: decoded.tenant_id,
        };

        set({
          user,
          token: accessToken,
          refreshToken: rToken || null,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        });
      } catch (err: any) {
        const message = err.response?.data?.detail || 'Erro ao fazer login. Tente novamente.';
        set({ isLoading: false, error: message, isAuthenticated: false });
      }
    },

    logout: () => {
      set({
        user: null,
        token: null,
        refreshToken: null,
        isAuthenticated: false,
        error: null,
      });
    },

    // C003 FIX: Refresh transparente de token
    refreshSession: async () => {
      const { refreshToken } = get();
      if (!refreshToken) {
        get().logout();
        return false;
      }

      try {
        const response = await api.post('/auth/refresh', { refreshToken });
        const { accessToken, refreshToken: newRefreshToken } = response.data;

        const { jwtDecode } = await import('jwt-decode');
        const decoded: any = jwtDecode(accessToken);

        set({
          token: accessToken,
          refreshToken: newRefreshToken || refreshToken,
          user: {
            ...get().user!,
            id: decoded.user_id || get().user!.id,
            role: decoded.role || get().user!.role,
            tenantId: decoded.tenant_id || get().user!.tenantId,
          },
        });
        return true;
      } catch {
        get().logout();
        return false;
      }
    },

    clearError: () => set({ error: null }),

    getToken: () => get().token,
  })
);
