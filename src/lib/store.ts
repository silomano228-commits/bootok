import { create } from "zustand";
import type { User, Notification, Message, Wallet } from "./types";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  notifications: Notification[];
  unreadNotifications: number;
  setUser: (user: User | null) => void;
  logout: () => void;
  setNotifications: (notifications: Notification[]) => void;
  markNotificationRead: (id: string) => void;
  updateWallet: (wallet: Partial<Wallet>) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  notifications: [],
  unreadNotifications: 0,
  setUser: (user) =>
    set({ user, isAuthenticated: !!user }),
  logout: () =>
    set({ user: null, isAuthenticated: false, notifications: [], unreadNotifications: 0 }),
  setNotifications: (notifications) =>
    set({
      notifications,
      unreadNotifications: notifications.filter((n) => !n.read).length,
    }),
  markNotificationRead: (id) =>
    set((state) => {
      const notifications = state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      );
      return {
        notifications,
        unreadNotifications: notifications.filter((n) => !n.read).length,
      };
    }),
  updateWallet: (wallet) =>
    set((state) => {
      if (!state.user) return state;
      return {
        user: {
          ...state.user,
          wallet: state.user.wallet
            ? { ...state.user.wallet, ...wallet }
            : ({ id: "", userId: state.user.id, balanceAvailable: 0, balancePending: 0, balanceBlocked: 0, currency: "XOF", ...wallet } as Wallet),
        },
      };
    }),
}));