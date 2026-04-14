"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import Cookies from "js-cookie";
import { User } from "@/types";

const GUEST_BALANCE_KEY = "stakelite_guest_balance";
const GUEST_STARTING = 1000;

interface AuthContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => void;
  updateBalance: (balance: number) => void;
  guestBalance: number;
  updateGuestBalance: (balance: number) => void;
  clearGuestBalance: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  setUser: () => {},
  logout: () => {},
  updateBalance: () => {},
  guestBalance: GUEST_STARTING,
  updateGuestBalance: () => {},
  clearGuestBalance: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [guestBalance, setGuestBalance] = useState<number>(GUEST_STARTING);

  useEffect(() => {
    const stored = localStorage.getItem("stakelite_user");
    if (stored) {
      try { setUserState(JSON.parse(stored)); } catch { localStorage.removeItem("stakelite_user"); }
    }
    const gb = localStorage.getItem(GUEST_BALANCE_KEY);
    if (gb) {
      const parsed = parseFloat(gb);
      if (!isNaN(parsed) && parsed >= 0) setGuestBalance(parsed);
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
    setUser({ ...user, balance });
  };

  const updateGuestBalance = (balance: number) => {
    const clamped = Math.max(0, balance);
    setGuestBalance(clamped);
    localStorage.setItem(GUEST_BALANCE_KEY, clamped.toString());
  };

  const clearGuestBalance = () => {
    setGuestBalance(GUEST_STARTING);
    localStorage.removeItem(GUEST_BALANCE_KEY);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, logout, updateBalance, guestBalance, updateGuestBalance, clearGuestBalance }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
