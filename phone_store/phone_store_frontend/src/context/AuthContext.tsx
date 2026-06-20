import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import axiosClient from "../utils/axiosClient";

export interface AuthUser {
  email: string;
  role: string;
  fullName: string;
  id: number;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  login: (userData: AuthUser) => void;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);


const ROLE_CHECK_INTERVAL_MS = 60_000;

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const logout = useCallback(async () => {
    try {
      await axiosClient.post("/auth/logout");
    } catch {
      
    }
    setUser(null);
    window.dispatchEvent(new Event("auth-logout"));
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await axiosClient.get("/auth/me");
      const role = (res.data.role || "").startsWith("ROLE_")
        ? res.data.role.substring(5)
        : res.data.role;

      setUser((prev) => {
        
        if (prev && prev.role !== role) {
          console.warn("[AuthContext] Role thay đổi, buộc đăng xuất...");
          
          setTimeout(() => {
            axiosClient.post("/auth/logout").catch(() => {}).finally(() => {
              setUser(null);
              window.dispatchEvent(new CustomEvent("auth-role-changed", { detail: { oldRole: prev.role, newRole: role } }));
              window.dispatchEvent(new Event("auth-logout"));
            });
          }, 0);
          return prev; 
        }
        return {
          email: res.data.email,
          role,
          fullName: res.data.fullName || "",
          id: res.data.id,
        };
      });
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  
  useEffect(() => {
    const legacyKeys = ["token", "email", "role", "fullName", "userId", "loginTime"];
    legacyKeys.forEach(key => localStorage.removeItem(key));

    refreshAuth();
  }, [refreshAuth]);

  
  useEffect(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }

    if (user) {
      pollingRef.current = setInterval(async () => {
        try {
          const res = await axiosClient.get("/auth/me");
          if (!res.data || !res.data.email) {
            
            await logout();
            return;
          }

          const newRole = (res.data.role || "").startsWith("ROLE_")
            ? res.data.role.substring(5)
            : res.data.role;

          if (newRole !== user.role) {
            
            console.warn("[AuthContext] Phát hiện role thay đổi:", user.role, "→", newRole);
            window.dispatchEvent(new CustomEvent("auth-role-changed", {
              detail: { oldRole: user.role, newRole }
            }));
            await logout();
          }
        } catch {
          
        }
      }, ROLE_CHECK_INTERVAL_MS);
    }

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [user, logout]);

  const login = useCallback((userData: AuthUser) => {
    const normalizedRole = (userData.role || "").startsWith("ROLE_")
      ? userData.role.substring(5)
      : userData.role;

    setUser({ ...userData, role: normalizedRole });
    window.dispatchEvent(new Event("auth-login"));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoggedIn: !!user,
        isLoading,
        login,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
