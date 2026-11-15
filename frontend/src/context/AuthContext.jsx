import { createContext, useContext, useEffect, useState } from "react";
import { api, clearSession } from "../services/api";
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    const clear = () => setUser(null);
    window.addEventListener("simonaka:logout", clear);
    const controller = new AbortController();
    api("/auth/me", { signal: controller.signal })
      .then((r) => { if (!controller.signal.aborted) setUser(r.user); })
      .catch((e) => {
        if (e.code !== "AUTH_REQUIRED" && e.name !== "AbortError")
          setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
      window.removeEventListener("simonaka:logout", clear);
    };
  }, []);
  const login = async (username, password) => {
    setError("");
    const result = await api("/auth/login", {
      method: "POST",
      body: { username, password },
    });
    if (result.user) setUser(result.user);
    return result;
  };
  const verify = async (code) => {
    const result = await api("/auth/mfa/verify", {
      method: "POST",
      body: { code },
    });
    if (result.user && !result.recovery_codes) setUser(result.user);
    return result;
  };
  const logout = async () => {
    setError("");
    try {
      await api("/auth/logout", { method: "POST" });
      clearSession();
      setUser(null);
    } catch (e) {
      setError(e.message);
    }
  };
  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        setUser,
        login,
        verify,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth harus digunakan dalam AuthProvider");
  return value;
}
