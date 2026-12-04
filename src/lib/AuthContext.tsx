"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { auth } from "./firebase";
import { getProfile } from "./db";
import { isAdmin } from "./admin";
import type { UserProfile } from "./types";

interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdminUser: boolean; // czy to konto jest administratorem (po UID/e-mailu)
  adminView: boolean; // czy WŁĄCZONY jest widok adminowski (admin + przełącznik)
  toggleAdminView: () => void;
  register: (email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  // Preferencja widoku admina z localStorage (leniwa inicjalizacja, SSR-safe).
  const [adminViewOn, setAdminViewOn] = useState(() => {
    if (typeof window === "undefined") return true;
    return localStorage.getItem("ss_admin_view") !== "0";
  });

  const toggleAdminView = useCallback(() => {
    setAdminViewOn((v) => {
      const next = !v;
      localStorage.setItem("ss_admin_view", next ? "1" : "0");
      return next;
    });
  }, []);

  const isAdminUser = isAdmin(user);
  const adminView = isAdminUser && adminViewOn;

  const loadProfile = useCallback(async (uid: string) => {
    setProfile(await getProfile(uid));
  }, []);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) await loadProfile(u.uid);
      else setProfile(null);
      setLoading(false);
    });
  }, [loadProfile]);

  const register = useCallback(async (email: string, password: string) => {
    await createUserWithEmailAndPassword(auth, email, password);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) await loadProfile(user.uid);
  }, [user, loadProfile]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdminUser,
        adminView,
        toggleAdminView,
        register,
        login,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth musi być użyte wewnątrz <AuthProvider>");
  return ctx;
}
