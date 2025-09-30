import type React from "react"

import AuthenticatedLayoutClient from "@/components/auth/authenticated-layout-client"

// Force dynamic rendering for all authenticated pages to avoid build errors
export const dynamic = "force-dynamic"

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AuthenticatedLayoutClient>
      {children}
    </AuthenticatedLayoutClient>
  )
}
