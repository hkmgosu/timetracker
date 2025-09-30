"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useSession } from "next-auth/react";

export type UserRole = "MEMBER" | "LEADER" | "ADMIN" | "SUPER_ADMIN";

interface UserContextType {
  role: UserRole;
  setRole: (role: UserRole) => void;
  // Funciones de ayuda para verificar permisos
  canCreateClient: boolean;
  canEditClient: boolean;
  canCreateProject: boolean;
  canEditProject: boolean;
  canManageTeam: boolean;
  canViewAllTeams: boolean;
  user?: {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    team: string;
    position: string;
    avatarUrl: string;
  };
}

// Exportar el contexto directamente
export const UserContext = createContext<UserContextType | undefined>(
  undefined
);

export function UserProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const [role, setRole] = useState<UserRole>("MEMBER");

  console.log("🔍 [UserProvider] Session status:", status);
  console.log("🔍 [UserProvider] Current session:", session);
  console.log("🔍 [UserProvider] Session user:", session?.user);
  console.log("🔍 [UserProvider] Session user role:", session?.user?.role);

  // Actualizar el rol cuando cambie la sesión
  useEffect(() => {
    console.log("🎯 [UserProvider] useEffect triggered with session:", session);
    console.log("🎯 [UserProvider] Session status:", status);
    console.log("🎯 [UserProvider] Session user:", session?.user);
    console.log("🎯 [UserProvider] Session user role:", session?.user?.role);
    console.log("🎯 [UserProvider] Session user id:", session?.user?.id);

    // Only process session when it's authenticated and has data
    if (status === 'authenticated' && session?.user?.role) {
      console.log("✅ [UserProvider] Setting role from authenticated session:", session.user.role);
      setRole(session.user.role as UserRole);
    } else if (status === 'unauthenticated') {
      console.log("❌ [UserProvider] Unauthenticated session, resetting to MEMBER");
      setRole("MEMBER");
    } else {
      console.log("⏳ [UserProvider] Session still loading or no role, current status:", status);
      console.log("⏳ [UserProvider] Session object:", JSON.stringify(session, null, 2));
    }
  }, [session, status]);

  // Calcular permisos basados en el rol
  const canCreateClient = role === "LEADER" || role === "ADMIN" || role === "SUPER_ADMIN";
  const canEditClient = role === "LEADER" || role === "ADMIN" || role === "SUPER_ADMIN";
  const canCreateProject = role === "LEADER" || role === "ADMIN" || role === "SUPER_ADMIN";
  const canEditProject = role === "LEADER" || role === "ADMIN" || role === "SUPER_ADMIN";
  const canManageTeam = role === "LEADER" || role === "ADMIN" || role === "SUPER_ADMIN";
  const canViewAllTeams = role === "ADMIN" || role === "SUPER_ADMIN";

  return (
    <UserContext.Provider
      value={{
        role,
        setRole,
        canCreateClient,
        canEditClient,
        canCreateProject,
        canEditProject,
        canManageTeam,
        canViewAllTeams,
        user: status === 'authenticated' && session?.user
          ? {
              id: parseInt(session.user.id),
              name: session.user.name || "",
              email: session.user.email || "",
              role: role,
              team: "",
              position: "",
              avatarUrl: "/default-profile.png",
            }
          : undefined,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}
