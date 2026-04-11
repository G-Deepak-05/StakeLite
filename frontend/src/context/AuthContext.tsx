"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import Cookies from "js-cookie";
import { User } from "@/types";

interface AuthContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => void;
  updateBalance: (balance: number) => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  setUser: () => {},
  logout: () => {},
  updateBalance: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("stakelite_user");
    if (stored) {
      try {
        setUserState(JSON.parse(stored));
      } catch {
        localStorage.removeItem("stakelite_user");
      }
    }
  }, []);

  const setUser = (u: User | null) => {
    setUserState(u);
    if (u) {
      localStorage.setItem("stakelite_user", JSON.stringify(u));
      Cookies.set("token", u.token, { expires: 1 });
    } else {
      localStorage.removeItem("stakelite_user");
      Cookies.remove("token");
    }
  };

  const logout = () => setUser(null);

  const updateBalance = (balance: number) => {
    if (!user) return;
    const updated = { ...user, balance };
    setUser(updated);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, logout, updateBalance }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
