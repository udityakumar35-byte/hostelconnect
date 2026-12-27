import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import apiClient from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("hc_token"));
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("hc_user")) || null;
    } catch {
      return null;
    }
  });
  const [unreadCount, setUnreadCount] = useState(0);

  const persistSession = (data) => {
    localStorage.setItem("hc_token", data.token);
    localStorage.setItem("hc_user", JSON.stringify(data));
    setToken(data.token);
    setUser(data);
  };

  const login = async (email, password) => {
    const { data } = await apiClient.post("/auth/login", { email, password });
    persistSession(data);
    return data;
  };

  const loginWithOtp = async (email, otp) => {
    const { data } = await apiClient.post("/auth/verify-otp", { email, otp });
    persistSession(data);
    return data;
  };

  const register = async (payload) => {
    const { data } = await apiClient.post("/auth/register", payload);
    persistSession(data);
    return data;
  };

  const logout = async () => {
    try {
      await apiClient.post("/auth/logout");
    } catch {
      // ignore network error on stateless logout
    }
    localStorage.removeItem("hc_token");
    localStorage.removeItem("hc_user");
    setToken(null);
    setUser(null);
    setUnreadCount(0);
  };

  const refreshProfile = useCallback(async () => {
    if (!token) return null;
    try {
      const { data } = await apiClient.get("/auth/me");
      const merged = { ...user, ...data };
      localStorage.setItem("hc_user", JSON.stringify(merged));
      setUser(merged);
      return merged;
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        localStorage.removeItem("hc_token");
        localStorage.removeItem("hc_user");
        setToken(null);
        setUser(null);
        setUnreadCount(0);
      }
      return null;
    }
  }, [token]);

  const refreshUnreadCount = useCallback(async () => {
    if (!token) return;
    try {
      const { data } = await apiClient.get("/notifications/unread-count");
      setUnreadCount(data?.unreadCount || 0);
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      refreshProfile();
      refreshUnreadCount();
    }
  }, [token, refreshProfile, refreshUnreadCount]);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        unreadCount,
        login,
        loginWithOtp,
        register,
        logout,
        refreshProfile,
        refreshUnreadCount,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
