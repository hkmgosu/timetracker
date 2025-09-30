"use client"

import type { ReactNode } from "react"

type Role = "member" | "leader" | "admin"

interface RoleBasedViewProps {
  role?: Role
  memberContent?: ReactNode
  leaderContent?: ReactNode
  adminContent?: ReactNode
  fallbackContent?: ReactNode
}

export function RoleBasedView({
  role = "member",
  memberContent,
  leaderContent,
  adminContent,
  fallbackContent,
}: RoleBasedViewProps) {
  // Lógica para mostrar contenido según el rol
  if (role === "admin" && adminContent) {
    return <>{adminContent}</>
  }

  if (role === "leader" && leaderContent) {
    return <>{leaderContent}</>
  }

  if (role === "member" && memberContent) {
    return <>{memberContent}</>
  }

  // Contenido de respaldo si no hay contenido específico para el rol
  return <>{fallbackContent || null}</>
}
