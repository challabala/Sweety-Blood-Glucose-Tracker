import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AuthContext } from './useAuth';
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../api/auth.api';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await fetchCurrentUser();
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    fetchCurrentUser()
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setCheckingAuth(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const register = useCallback(async (formValues) => {
    const data = await registerUser(formValues);
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(async (formValues) => {
    const data = await loginUser(formValues);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
      toast.success('Logged out successfully.', { id: 'auth-logout' });
    } catch {
      toast.error('Session ended locally.', { id: 'auth-logout' });
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        checkingAuth,
        register,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
