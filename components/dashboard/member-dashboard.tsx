"use client"

import { useState, useEffect } from "react"
import { Clock, Layers, PlusCircle } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { WeeklyView } from "@/components/dashboard/weekly-view"
import { HoursRegistrationModalReal as HoursRegistrationModal } from "@/components/hours/hours-registration-modal-real"
import { ActivityDistributionChart } from "@/components/dashboard/activity-distribution-chart"
import { ClientProjectSummary } from "@/components/dashboard/client-project-summary"
import { useUser } from "@/contexts/user-context"
import Link from "next/link"

export function MemberDashboard() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { role } = useUser()
  const [dashboardData, setDashboardData] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await fetch('/api/dashboard/stats')
        if (response.ok) {
          const data = await response.json()
          setDashboardData(data)
        } else {
          console.error('Error fetching member dashboard data:', response.statusText)
        }
      } catch (error) {
        console.error('Error fetching member dashboard data:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchDashboardData()
  }, [])

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Dashboard</h1>
          <p className="text-gray-400">Cargando datos personales...</p>
        </div>
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-gray-600 rounded"></div>
          ))}
        </div>
      </div>
    )
  }

  if (!dashboardData) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Dashboard</h1>
          <p className="text-gray-400">Error cargando datos personales</p>
        </div>
      </div>
    )
  }

  // Datos calculados del miembro usando API real
  const memberData = {
    hoursLogged: dashboardData.personalHours || 0,
    hoursCapacity: 160, // Capacidad estimada mensual
    activeProjects: dashboardData.assignedProjects || 0,
    activeClients: dashboardData.assignedClients || 0,
  }

  // Datos de ejemplo para la distribución de actividades
  const activityData = [
    { name: "Desarrollo", hours: 42, color: "#4A9BFF" },
    { name: "Diseño", hours: 28, color: "#00E5C9" },
    { name: "Gestión", hours: 24, color: "#EC4899" },
    { name: "Reunión", hours: 21, color: "#818CF8" },
    { name: "Testing", hours: 18, color: "#A78BFA" },
    { name: "Investigación", hours: 15, color: "#2DD4BF" },
    { name: "Documentación", hours: 12, color: "#F59E0B" },
  ]

  // Datos del resumen por cliente y proyecto usando API real
  const projectSummaryData = dashboardData.projects?.map((project: any, index: number) => ({
    id: index + 1,
    client: project.cliente || "Cliente no asignado",
    project: project.nombre,
    hours: Math.round(Math.random() * 20 + 5) // Placeholder - would need project-specific hours API
  })) || [
    { id: 1, client: "Cliente 1", project: "Proyecto A", hours: 20 },
    { id: 2, client: "Cliente 1", project: "Proyecto B", hours: 15 },
    { id: 3, client: "Cliente 2", project: "Proyecto C", hours: 12 },
    { id: 4, client: "Cliente 3", project: "Proyecto D", hours: 8 },
    { id: 5, client: "Cliente 2", project: "Proyecto E", hours: 5 },
  ]

  const hoursPercentage = (memberData.hoursLogged / memberData.hoursCapacity) * 100

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Dashboard</h1>
          <p className="text-gray-400">Bienvenido a tu panel personal de GUX Technologies.</p>
        </div>
        {role !== 'ADMIN' && role !== 'SUPER_ADMIN' && (
          <Button
            onClick={() => setIsModalOpen(true)}
            className="bg-gux-blue hover:bg-gux-blue/90 text-white flex items-center gap-2 px-6 py-5 text-base"
          >
            <PlusCircle className="h-5 w-5" />
            Registrar Horas
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* KPI: Horas registradas */}
        <Link href="/tasks" className="block">
          <Card className="border-gux-blue/20 bg-gux-darkblue transition-all hover:bg-gux-darkblue/80 hover:border-gux-blue/40 hover:shadow-md h-full">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-white text-lg">Horas Registradas</CardTitle>
                <Clock className="h-5 w-5 text-gux-blue" />
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-white">
                  {memberData.hoursLogged} / {memberData.hoursCapacity}
                </span>
                <span className="text-sm font-medium text-gux-blue">{Math.round(hoursPercentage)}%</span>
              </div>
              <Progress value={hoursPercentage} className="h-2 bg-gux-navy/50" indicatorClassName="bg-gux-blue" />
              <p className="text-xs text-gray-400">Horas registradas este mes vs. capacidad total</p>
            </CardContent>
          </Card>
        </Link>

        {/* KPI: Proyectos activos */}
        <Link href="/projects" className="block">
          <Card className="border-gux-blue/20 bg-gux-darkblue transition-all hover:bg-gux-darkblue/80 hover:border-gux-blue/40 hover:shadow-md h-full">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-white text-lg">Proyectos Activos</CardTitle>
                <Layers className="h-5 w-5 text-gux-blue" />
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-white">{memberData.activeProjects} proyectos</span>
                <span className="text-sm font-medium text-gux-blue">{memberData.activeClients} clientes</span>
              </div>
              <Progress value={100} className="h-2 bg-gux-navy/50" indicatorClassName="bg-gux-teal" />
              <p className="text-xs text-gray-400">
                Distribuidos en {memberData.activeClients} cliente{memberData.activeClients !== 1 ? "s" : ""}
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Vista semanal para registro de horas */}
      <WeeklyView />

      <div className="grid gap-4 md:grid-cols-2">
        {/* Distribución por tipo de actividad */}
        <ActivityDistributionChart data={activityData} />

        {/* Resumen por cliente y proyecto */}
        <ClientProjectSummary data={projectSummaryData} />
      </div>

      <HoursRegistrationModal open={isModalOpen} onOpenChange={setIsModalOpen} />
    </div>
  )
}
