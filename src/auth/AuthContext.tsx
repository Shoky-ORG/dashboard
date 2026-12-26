import React, { createContext, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { User } from '@/types/api';
import { authApi, LoginParams } from '@/api/auth';
import { usersApi } from '@/api/users';
import { handleLogout } from '@/api/client';

interface Session {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login(params: LoginParams): Promise<void>;
  logout(): Promise<void>;
  refreshProfile(): Promise<void>;
}

const AuthContext = createContext<Session | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setLoading] = useState(true);
  const [restoreError,setRestoreError] = useState('');
  const [attempt,setAttempt] = useState(0);
  const cache = useQueryClient();
  useEffect(() => {
    let active = true;
    const clear = () => { active = false; cache.clear(); setUser(null); setLoading(false); };
    window.addEventListener('shoky-logout', clear);
    // Keep tabs in sync: signing out (or in as someone else) in another
    // tab must not leave this tab showing the old session.
    const onStorage = (event: StorageEvent) => {
      if (event.key !== 'shoky_refresh_token') return;
      if (!event.newValue) clear();
      else if (event.oldValue !== event.newValue) { setLoading(true); setAttempt(n => n + 1); }
    };
    window.addEventListener('storage', onStorage);
    if (localStorage.getItem('shoky_access_token')) {
      usersApi.getProfile().then(profile => {
        if (active && profile.role.name !== 'student') setUser(profile);
        else if (active) handleLogout();
      }).catch(error => {
        // If the session was already cleared (e.g. refresh token rejected),
        // go straight to sign-in instead of a restore-error screen.
        if (active && localStorage.getItem('shoky_access_token')) setRestoreError(String(error));
      })
        .finally(() => { if (active) setLoading(false); });
    } else setLoading(false);
    return () => { active = false; window.removeEventListener('shoky-logout', clear); window.removeEventListener('storage', onStorage); };
  }, [cache,attempt]);

  async function login(params: LoginParams) {
    const tokens = await authApi.login(params);
    localStorage.setItem('shoky_access_token', tokens.accessToken);
    localStorage.setItem('shoky_refresh_token', tokens.refreshToken);
    try {
      const profile = await usersApi.getProfile();
      if (profile.role.name === 'student') throw 'Use the student application to access your courses.';
      cache.clear();
      setUser(profile);
    } catch (error) { handleLogout(); throw error; }
  }

  async function logout() {
    const token = localStorage.getItem('shoky_refresh_token');
    try { if (token) await authApi.logout(token); }
    finally { handleLogout(); }
  }

  if (restoreError) return <main className="login-page"><section className="login-card glass-panel" role="alert">
    <h2>Could not restore your session</h2><p>{restoreError}</p>
    <button onClick={()=>{setRestoreError('');setLoading(true);setAttempt(n=>n+1);}}>Try again</button>
    <button onClick={()=>{handleLogout();setRestoreError('');}}>Return to sign in</button>
  </section></main>;
  return <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout,
    refreshProfile: async () => setUser(await usersApi.getProfile()) }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('Missing AuthProvider');
  return context;
}
