import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  api,
  clearStoredAccessToken,
  getStoredAccessToken,
  storeAccessToken,
} from '@/lib/api';
import { AuthContext } from '@/hooks/useAuth';
import type { AuthContextValue } from '@/hooks/useAuth';
import type {
  LoginPayload,
  RegisterPayload,
  UserProfile,
} from '@/types/api';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(() =>
    Boolean(getStoredAccessToken()),
  );

  const clearSession = useCallback(() => {
    clearStoredAccessToken();
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    const storedToken = getStoredAccessToken();

    if (!storedToken) {
      return;
    }

    let isCurrent = true;

    api.auth
      .me()
      .then((profile) => {
        if (isCurrent) {
          setUser(profile);
        }
      })
      .catch(() => {
        if (isCurrent) {
          clearStoredAccessToken();
          setUser(null);
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsBootstrapping(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    function handleUnauthorized(): void {
      clearSession();
    }

    window.addEventListener('e-wallet:unauthorized', handleUnauthorized);

    return () => {
      window.removeEventListener('e-wallet:unauthorized', handleUnauthorized);
    };
  }, [clearSession]);

  const login = useCallback(async (payload: LoginPayload) => {
    const authResponse = await api.auth.login(payload);
    storeAccessToken(authResponse.accessToken);
    setUser(authResponse.user);
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const authResponse = await api.auth.register(payload);
    storeAccessToken(authResponse.accessToken);
    setUser(authResponse.user);
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const updateUser = useCallback((updatedUser: UserProfile) => {
    setUser(updatedUser);
  }, []);

  const contextValue = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isBootstrapping,
      login,
      register,
      logout,
      updateUser,
    }),
    [user, isBootstrapping, login, register, logout, updateUser],
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}
