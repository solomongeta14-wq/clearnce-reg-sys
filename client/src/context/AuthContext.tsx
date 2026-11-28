import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest, getAuthToken, setAuthToken } from '../api/client';
import type { AcademicTerm, Student, UniversityConfig, User } from '../types';

interface AuthContextValue {
  user: User | null;
  student: Student | null;
  university: UniversityConfig | null;
  currentTerm: AcademicTerm | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  setStudent: React.Dispatch<React.SetStateAction<Student | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [student, setStudent] = useState<Student | null>(null);
  const [university, setUniversity] = useState<UniversityConfig | null>(null);
  const [currentTerm, setCurrentTerm] = useState<AcademicTerm | null>(null);
  const [loading, setLoading] = useState(true);

  const loadPlatformConfig = useCallback(async () => {
    const cfg = await apiRequest<{ university: UniversityConfig; currentTerm: AcademicTerm | null }>(
      '/api/platform/config'
    );
    setUniversity(cfg.university);
    setCurrentTerm(cfg.currentTerm);
  }, []);

  const refreshSession = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setStudent(null);
      return;
    }
    try {
      const me = await apiRequest<{ user: User; student: Student | null }>('/api/auth/me');
      setUser(me.user);
      setStudent(me.student);
    } catch {
      setAuthToken(null);
      setUser(null);
      setStudent(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await Promise.all([loadPlatformConfig(), refreshSession()]);
      } finally {
        setLoading(false);
      }
    })();
  }, [loadPlatformConfig, refreshSession]);

  const login = async (username: string, password: string) => {
    const res = await apiRequest<{ token: string; user: User; student: Student | null }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ username, password })
      }
    );
    setAuthToken(res.token);
    setUser(res.user);
    setStudent(res.student);
  };

  const logout = async () => {
    try {
      if (getAuthToken()) {
        await apiRequest('/api/auth/logout', { method: 'POST' });
      }
    } finally {
      setAuthToken(null);
      setUser(null);
      setStudent(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, student, university, currentTerm, loading, login, logout, refreshSession, setStudent }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
