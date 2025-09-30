"use client"

import type React from "react"
import { AppSidebar } from "@/components/app-sidebar"
import { UserProvider } from "@/contexts/user-context"
import { ClientsProvider } from "@/contexts/clients-context"
import { ProjectsProvider } from "@/contexts/projects-context"
import { TeamsProvider } from "@/contexts/teams-context"
import { TimeEntriesProvider } from "@/contexts/time-entries-new"

export default function AuthenticatedLayoutClient({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <UserProvider>
      <ClientsProvider>
        <ProjectsProvider>
          <TeamsProvider>
            <TimeEntriesProvider>
              <div className="flex min-h-screen bg-gux-navy">
                <AppSidebar />
                <div className="flex-1 ml-64">
                  <div className="sticky top-0 z-10 flex h-[80px] items-center gap-4 border-b border-gux-blue/20 bg-gux-darkblue px-4 lg:px-6">
                    <div className="flex-1">
                      {/* RoleSwitcher removed: roles now come from database */}
                    </div>
                  </div>
                  <main className="flex-1 p-4 lg:p-6 bg-gux-navy min-h-screen">{children}</main>
                </div>
              </div>
            </TimeEntriesProvider>
          </TeamsProvider>
        </ProjectsProvider>
      </ClientsProvider>
    </UserProvider>
  )
}