// src/context/AuthContext.jsx
import React, { createContext, useContext, useMemo, useState } from "react";
import { getSession, setSession, clearSession } from "../services/authStorage";
import { loginRequest } from "../services/authApi";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSessionState] = useState(() => getSession());

  const login = async (body) => {
    const payload = await loginRequest(body);
    setSession(payload);
    setSessionState(payload);
    return payload;
  };

  const logout = () => {
    clearSession();
    setSessionState(null);
  };

  const value = useMemo(
    () => ({
      session,
      user: session?.user || null,
      roles: session?.roles || [],
      perms: session?.perms || [],
      is_agent: Boolean(session?.is_agent),
      access: session?.access || "",
      refresh: session?.refresh || "",
      login,
      logout,
    }),
    [session]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
