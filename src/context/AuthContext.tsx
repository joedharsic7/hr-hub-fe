import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { tokenStorage } from '@/services/apiClient';
import { authService } from '@/services/authService';
import { userService } from '@/services/userService';
import { isAdminRole, isOwnerRole } from '@/utils/format';
import type { AuthUser, LoginPayload } from '@/types';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isOwner: boolean;
  isAdmin: boolean;
  login: (payload: LoginPayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => tokenStorage.getUser<AuthUser>());
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(tokenStorage.getAccessToken()));

  const refreshUser = useCallback(async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const me = await userService.getMe();
      setUser(me);
      tokenStorage.setUser(me);
    } catch {
      tokenStorage.clearAll();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      tokenStorage.clearAll();
      setUser(null);
    };
    window.addEventListener('hrhub:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('hrhub:unauthorized', handleUnauthorized);
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const res = await authService.login(payload);
    if (res.status !== 'success' || !res.access_token) {
      throw new Error(res.message || 'Login failed');
    }
    tokenStorage.setTokens(res.access_token, res.refresh_token);
    tokenStorage.setUser(res.user);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    const refresh = tokenStorage.getRefreshToken();
    await authService.logout(refresh);
    tokenStorage.clearAll();
    setUser(null);
  }, []);

  const role = user?.role;
  const ownerFlag = isOwnerRole(role);
  const adminFlag = !ownerFlag && isAdminRole(role);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user && tokenStorage.getAccessToken()),
        isLoading,
        isOwner: ownerFlag,
        isAdmin: adminFlag,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
