"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { api, type User } from "@/lib/services";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (input: {
    name: string;
    email: string;
    password: string;
  }) => Promise<User>;
  signInWithGoogle: () => Promise<User>;
  signOut: () => Promise<void>;
  updateProfile: (patch: {
    name?: string;
    avatarUrl?: string | null;
  }) => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  useEffect(() => {
    let cancelled = false;
    api.auth
      .getCurrentUser()
      .then((current) => {
        if (cancelled) return;
        setUser(current);
        setStatus(current ? "authenticated" : "unauthenticated");
      })
      .catch(() => {
        if (!cancelled) setStatus("unauthenticated");
      });
    const unsubscribe = api.auth.onChange((next) => {
      setUser(next);
      setStatus(next ? "authenticated" : "unauthenticated");
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(
    (email: string, password: string) =>
      api.auth.signInWithEmail(email, password),
    [],
  );
  const signUp = useCallback(
    (input: { name: string; email: string; password: string }) =>
      api.auth.signUpWithEmail(input),
    [],
  );
  const signInWithGoogle = useCallback(() => api.auth.signInWithGoogle(), []);
  const signOut = useCallback(() => api.auth.signOut(), []);
  const updateProfile = useCallback(
    (patch: { name?: string; avatarUrl?: string | null }) =>
      api.auth.updateProfile(patch),
    [],
  );

  const value = useMemo(
    () => ({
      user,
      status,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      updateProfile,
    }),
    [user, status, signIn, signUp, signInWithGoogle, signOut, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
