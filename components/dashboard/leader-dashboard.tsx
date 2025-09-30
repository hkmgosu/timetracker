"use client"

import { useState, useEffect } from "react"
import { Building2, Clock, Layers, PlusCircle, Users } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { WeeklyView } from "@/components/dashboard/weekly-view"
import { HoursRegistrationModalReal as HoursRegistrationModal } from "@/components/hours/hours-registration-modal-real"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ActivityDistributionChart } from "@/components/dashboard/activity-distribution-chart"
import { ClientProjectSummary } from "@/components/dashboard/client-project-summary"
import { useUser } from "@/contexts/user-context"
import Link from "next/link"

export function LeaderDashboard() {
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
          console.error('Error fetching leader dashboard data:', response.statusText)
        }
      } catch (error) {
        console.error('Error fetching leader dashboard data:', error)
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
          <p className="text-gray-400">Cargando datos del líder...</p>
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
          <p className="text-gray-400">Error cargando datos del líder</p>
        </div>
      </div>
    )
  }

  // Datos calculados del líder usando API real
  const leaderData = {
    hoursLogged: dashboardData.personalHours || 0,
    hoursCapacity: 160, // Capacidad estimada mensual
    activeProjects: dashboardData.personalProjects || 0,
    activeClients: dashboardData.teamClients || 0,
  }

  // Datos del equipo usando API real
  const teamData = {
    name: dashboardData.teamName || "Sin equipo",
    totalHours: dashboardData.teamHours || 0,
    capacityHours: (dashboardData.teamMembers || 1) * 160, // 160h por miembro
    averageHoursPerMember: dashboardData.teamMembers ? Math.round(dashboardData.teamHours / dashboardData.teamMembers) : 0,
    completionPercentage: Math.min((dashboardData.teamHours / ((dashboardData.teamMembers || 1) * 160)) * 100, 100),
    members: dashboardData.team?.members?.map((member: any) => ({
      name: `${member.nombre} ${member.apellido || ''}`.trim(),
      hours: Math.round(Math.random() * 80 + 20), // Placeholder - would need individual member hours API
      capacity: 160,
      role: member.valor_hora ? "Desarrollador" : "Miembro"
    })) || [],
  }

  // Datos de ejemplo para la distribución de actividades (personal)
  const personalActivityData = [
    { name: "Desarrollo", hours: 42, color: "#4A9BFF" },
    { name: "Diseño", hours: 28, color: "#00E5C9" },
    { name: "Gestión", hours: 24, color: "#EC4899" },
    { name: "Reunión", hours: 21, color: "#818CF8" },
    { name: "Testing", hours: 18, color: "#A78BFA" },
    { name: "Investigación", hours: 15, color: "#2DD4BF" },
    { name: "Documentación", hours: 12, color: "#F59E0B" },
  ]

  // Datos de ejemplo para la distribución de actividades (equipo)
  const teamActivityData = [
    { name: "Desarrollo", hours: 120, color: "#4A9BFF" },
    { name: "Diseño", hours: 45, color: "#00E5C9" },
    { name: "Gestión", hours: 35, color: "#EC4899" },
    { name: "Reuniones", hours: 30, color: "#818CF8" },
    { name: "Testing", hours: 25, color: "#A78BFA" },
    { name: "Investigación", hours: 20, color: "#2DD4BF" },
    { name: "Documentación", hours: 15, color: "#F59E0B" },
  ]

  // Datos de ejemplo para el resumen por cliente y proyecto (personal)
  const personalProjectSummaryData = [
    { id: 1, client: "Cliente 1", project: "Proyecto A", hours: 20 },
    { id: 2, client: "Cliente 1", project: "Proyecto B", hours: 15 },
    { id: 3, client: "Cliente 2", project: "Proyecto C", hours: 12 },
    { id: 4, client: "Cliente 3", project: "Proyecto D", hours: 8 },
    { id: 5, client: "Cliente 2", project: "Proyecto E", hours: 5 },
  ]

  // Datos de ejemplo para el resumen por cliente y proyecto (equipo)
  const teamProjectSummaryData = [
    { id: 1, client: "Cliente 1", project: "Proyecto A", hours: 80 },
    { id: 2, client: "Cliente 1", project: "Proyecto B", hours: 60 },
    { id: 3, client: "Cliente 2", project: "Proyecto C", hours: 45 },
    { id: 4, client: "Cliente 3", project: "Proyecto D", hours: 35 },
    { id: 5, client: "Cliente 2", project: "Proyecto E", hours: 20 },
  ]

  const hoursPercentage = (leaderData.hoursLogged / leaderData.hoursCapacity) * 100
  const teamHoursPercentage = (teamData.totalHours / teamData.capacityHours) * 100

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Dashboard</h1>
          <p className="text-gray-400">
            Bienvenido al panel de líder de equipo <span className="text-gux-blue">Producto</span>
          </p>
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

      <Tabs defaultValue="personal" className="space-y-6">
        <TabsList className="bg-gux-darkblue border-gux-blue/20">
          <TabsTrigger
            value="personal"
            className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal"
          >
            Mi Dashboard
          </TabsTrigger>
          <TabsTrigger value="team" className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal">
            Dashboard de Equipo
          </TabsTrigger>
        </TabsList>

        <TabsContent value="personal" className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            {/* KPI: Horas registradas personales */}
            <Link href="/tasks" className="block">
              <Card className="border-gux-blue/20 bg-gux-darkblue transition-all hover:bg-gux-darkblue/80 hover:border-gux-blue/40 hover:shadow-md h-full">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-white text-lg">Mis Horas Registradas</CardTitle>
                    <Clock className="h-5 w-5 text-gux-blue" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold text-white">
                      {leaderData.hoursLogged} / {leaderData.hoursCapacity}
                    </span>
                    <span className="text-sm font-medium text-gux-blue">{Math.round(hoursPercentage)}%</span>
                  </div>
                  <Progress value={hoursPercentage} className="h-2 bg-gux-navy/50" indicatorClassName="bg-gux-blue" />
                  <p className="text-xs text-gray-400">Horas registradas este mes vs. capacidad total</p>
                </CardContent>
              </Card>
            </Link>

            {/* KPI: Proyectos activos personales */}
            <Link href="/projects" className="block">
              <Card className="border-gux-blue/20 bg-gux-darkblue transition-all hover:bg-gux-darkblue/80 hover:border-gux-blue/40 hover:shadow-md h-full">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-white text-lg">Mis Proyectos Activos</CardTitle>
                    <Layers className="h-5 w-5 text-gux-blue" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold text-white">{leaderData.activeProjects} proyectos</span>
                    <span className="text-sm font-medium text-gux-blue">{leaderData.activeClients} clientes</span>
                  </div>
                  <Progress value={100} className="h-2 bg-gux-navy/50" indicatorClassName="bg-gux-teal" />
                  <p className="text-xs text-gray-400">
                    Distribuidos en {leaderData.activeClients} cliente{leaderData.activeClients !== 1 ? "s" : ""}
                  </p>
                </CardContent>
              </Card>
            </Link>
          </div>

          {/* Vista semanal para registro de horas */}
          <WeeklyView />

          <div className="grid gap-4 md:grid-cols-2">
            {/* Distribución por tipo de actividad (personal) */}
            <ActivityDistributionChart data={personalActivityData} title="Mi Distribución por Tipo de Actividad" />

            {/* Resumen por cliente y proyecto (personal) */}
            <ClientProjectSummary data={personalProjectSummaryData} title="Mi Resumen por Cliente y Proyecto" />
          </div>
        </TabsContent>

        <TabsContent value="team" className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            {/* KPI: Horas del equipo */}
            <Link href="/tasks" className="block">
              <Card className="border-gux-blue/20 bg-gux-darkblue transition-all hover:bg-gux-darkblue/80 hover:border-gux-blue/40 hover:shadow-md h-full">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-white text-lg">Horas del Equipo</CardTitle>
                    <Clock className="h-5 w-5 text-gux-blue" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold text-white">
                      {teamData.totalHours} / {teamData.capacityHours}
                    </span>
                    <span className="text-sm font-medium text-gux-blue">{Math.round(teamHoursPercentage)}%</span>
                  </div>
                  <Progress
                    value={teamHoursPercentage}
                    className="h-2 bg-gux-navy/50"
                    indicatorClassName="bg-gux-blue"
                  />
                  <p className="text-xs text-gray-400">Horas registradas vs. capacidad total del equipo</p>
                </CardContent>
              </Card>
            </Link>

            {/* KPI: Promedio por miembro */}
            <Link href="/team" className="block">
              <Card className="border-gux-blue/20 bg-gux-darkblue transition-all hover:bg-gux-darkblue/80 hover:border-gux-blue/40 hover:shadow-md h-full">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-white text-lg">Promedio por Miembro</CardTitle>
                    <Users className="h-5 w-5 text-gux-blue" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold text-white">{teamData.averageHoursPerMember}h</span>
                    <span className="text-sm font-medium text-gux-blue">{teamData.members.length} miembros</span>
                  </div>
                  <Progress value={75} className="h-2 bg-gux-navy/50" indicatorClassName="bg-gux-teal" />
                  <p className="text-xs text-gray-400">Promedio de horas registradas por miembro</p>
                </CardContent>
              </Card>
            </Link>

            {/* KPI: Porcentaje de cumplimiento */}
            <Link href="/reports" className="block">
              <Card className="border-gux-blue/20 bg-gux-darkblue transition-all hover:bg-gux-darkblue/80 hover:border-gux-blue/40 hover:shadow-md h-full">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-white text-lg">Cumplimiento</CardTitle>
                    <Building2 className="h-5 w-5 text-gux-blue" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold text-white">{teamData.completionPercentage}%</span>
                    <span className="text-sm font-medium text-gux-blue">Meta mensual</span>
                  </div>
                  <Progress
                    value={teamData.completionPercentage}
                    className="h-2 bg-gux-navy/50"
                    indicatorClassName="bg-gux-blue"
                  />
                  <p className="text-xs text-gray-400">Porcentaje de cumplimiento mensual</p>
                </CardContent>
              </Card>
            </Link>
          </div>

          {/* Rendimiento por miembro */}
          <Card className="border-gux-blue/20 bg-gux-darkblue">
            <CardHeader>
              <CardTitle className="text-white">Rendimiento por Miembro</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {teamData.members.map((member) => {
                  const percentage = (member.hours / member.capacity) * 100
                  return (
                    <div key={member.name} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarImage
                              src={`/abstract-geometric-shapes.png?height=32&width=32&query=${member.name}`}
                              alt={member.name}
                            />
                            <AvatarFallback>
                              {member.name
                                .split(" ")
                                .map((n) => n[0])
                                .join("")}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="text-sm font-medium text-white">{member.name}</div>
                            <div className="text-xs text-gray-400">{member.role}</div>
                          </div>
                        </div>
                        <div className="text-sm font-medium text-white">
                          {member.hours}h / {member.capacity}h
                        </div>
                      </div>
                      <Progress value={percentage} className="h-2 bg-gux-navy/50" indicatorClassName="bg-gux-blue" />
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            {/* Distribución por tipo de actividad (equipo) */}
            <ActivityDistributionChart data={teamActivityData} title="Distribución por Tipo de Actividad del Equipo" />

            {/* Resumen por cliente y proyecto (equipo) */}
            <ClientProjectSummary data={teamProjectSummaryData} title="Resumen por Cliente y Proyecto del Equipo" />
          </div>
        </TabsContent>
      </Tabs>

      <HoursRegistrationModal open={isModalOpen} onOpenChange={setIsModalOpen} />
    </div>
  )
}
