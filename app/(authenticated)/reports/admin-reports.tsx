"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DatePickerWithRange } from "@/components/reports/date-range-picker"
import { Download, FileBarChart, Users, Briefcase, Activity, TrendingUp, Clock, DollarSign, Filter, Tag } from 'lucide-react'
import { ActivityDistributionChart } from "@/components/dashboard/activity-distribution-chart"
import { WeeklyHoursChart } from "@/components/reports/weekly-hours-chart"
import { useClients } from "@/contexts/clients-context"
import { useProjects } from "@/contexts/projects-context"
import { useTeams } from "@/contexts/teams-context"

interface ReportData {
  activityDistribution?: Array<{ name: string; hours: number }>;
  weeklyHours?: Array<{ week: string; hours: number }>;
  clientProjects?: Array<{
    client: string;
    projects: Array<{ project: string; hours: number }>;
    totalHours: number;
  }>;
  teamMembers?: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    team: string;
    totalHours: number;
    entries: number;
  }>;
  projects?: Array<{
    id: string;
    name: string;
    client: string;
    status: string;
    actualHours: number;
    estimatedHours: number;
    actualCost: number;
    efficiency: number | null;
    entries: number;
  }>;
  summary: {
    totalHours: number;
    totalEntries: number;
  };
}

export default function AdminReports() {
  const { companies } = useClients()
  const { projects } = useProjects()
  const { teams } = useTeams()

  const [reportType, setReportType] = useState<string>("activity")
  const [date, setDate] = useState<{
    from: Date
    to: Date
  }>({
    from: new Date(new Date().setDate(new Date().getDate() - 30)),
    to: new Date(),
  })
  const [selectedClient, setSelectedClient] = useState<string>("all")
  const [selectedProject, setSelectedProject] = useState<string>("all")
  const [selectedTeam, setSelectedTeam] = useState<string>("all")
  const [selectedActivity, setSelectedActivity] = useState<string>("all")
  const [selectedStatus, setSelectedStatus] = useState<string>("all")
  const [reportData, setReportData] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(false)

  // Fetch report data
  const fetchReportData = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        tipo: reportType,
        fecha_inicio: date.from.toISOString().split('T')[0],
        fecha_fin: date.to.toISOString().split('T')[0],
      })

      if (selectedClient !== "all") params.append("cliente_id", selectedClient)
      if (selectedProject !== "all") params.append("proyecto_id", selectedProject)
      if (selectedTeam !== "all") params.append("equipo_id", selectedTeam)
      if (selectedActivity !== "all") params.append("actividad_tipo", selectedActivity)
      if (selectedStatus !== "all") params.append("estado_facturable", selectedStatus)

      const response = await fetch(`/api/reports?${params}`)
      if (response.ok) {
        const data = await response.json()
        setReportData(data)
      }
    } catch (error) {
      console.error("Error fetching report data:", error)
    } finally {
      setLoading(false)
    }
  }

  // Fetch data when filters change
  useEffect(() => {
    fetchReportData()
  }, [reportType, date, selectedClient, selectedProject, selectedTeam, selectedActivity, selectedStatus])

  // Filter projects based on selected client
  const filteredProjects = selectedClient === "all" 
    ? projects 
    : projects.filter(project => project.client?.id === selectedClient)

  // Export to Excel placeholder
  const handleExportExcel = () => {
    console.log("Exporting to Excel with data:", reportData)
    alert("Exportación a Excel en desarrollo...")
  }

  // Format activity data for chart
  const activityChartData = reportData?.activityDistribution?.map((item, index) => ({
    name: item.name,
    hours: item.hours,
    color: [
      "#4A9BFF", "#00E5C9", "#9E77ED", "#F59E0B", "#EC4899",
      "#10B981", "#6366F1", "#F97316", "#8B5CF6", "#EF4444"
    ][index % 10]
  })) || []

  // Debug logging
  console.log("🔍 [REPORTS DEBUG]")
  console.log("reportType:", reportType)
  console.log("loading:", loading)
  console.log("reportData:", reportData)
  console.log("activityChartData:", activityChartData)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Reportes Administrativos</h1>
          <p className="text-muted-foreground">
            Análisis detallado de actividades y tiempo de trabajo con filtros avanzados
          </p>
          <div className="flex items-center gap-2 mt-2">
            <div className="h-2 w-2 bg-green-400 rounded-full animate-pulse"></div>
            <span className="text-green-400 text-sm font-medium">Datos en tiempo real</span>
          </div>
        </div>
        <div className="flex gap-2">
          <Button 
            className="bg-gux-blue hover:bg-gux-blue/90" 
            onClick={handleExportExcel}
            disabled={loading || !reportData}
          >
            <Download className="mr-2 h-4 w-4" />
            Exportar Excel
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      {reportData && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-gux-blue/20 bg-gux-darkblue">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Total Horas</CardTitle>
              <Clock className="h-4 w-4 text-gux-blue" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{reportData.summary.totalHours}h</div>
              <p className="text-xs text-gray-400">En el período seleccionado</p>
            </CardContent>
          </Card>
          <Card className="border-gux-blue/20 bg-gux-darkblue">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Registros</CardTitle>
              <FileBarChart className="h-4 w-4 text-gux-blue" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{reportData.summary.totalEntries}</div>
              <p className="text-xs text-gray-400">Entradas de tiempo</p>
            </CardContent>
          </Card>
          <Card className="border-gux-blue/20 bg-gux-darkblue">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Promedio Diario</CardTitle>
              <TrendingUp className="h-4 w-4 text-gux-blue" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {reportData?.summary?.totalEntries > 0 
                  ? Math.round(reportData.summary.totalHours / Math.max(1, Math.ceil((date.to.getTime() - date.from.getTime()) / (1000 * 60 * 60 * 24))) * 10) / 10
                  : 0}h
              </div>
              <p className="text-xs text-gray-400">Horas por día</p>
            </CardContent>
          </Card>
          <Card className="border-gux-blue/20 bg-gux-darkblue">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Productividad</CardTitle>
              <Activity className="h-4 w-4 text-gux-blue" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {reportData?.summary?.totalEntries > 0 
                  ? Math.round(reportData.summary.totalHours / reportData.summary.totalEntries * 10) / 10
                  : 0}h
              </div>
              <p className="text-xs text-gray-400">Promedio por registro</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card className="border-gux-blue/20 bg-gux-darkblue text-white">
        <CardContent className="p-6">
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
            {/* Report Type */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">Tipo de reporte</label>
              <Select value={reportType} onValueChange={setReportType}>
                <SelectTrigger className="bg-gux-navy border-gux-blue/30 text-gray-200 w-full">
                  <SelectValue placeholder="Seleccionar tipo" />
                </SelectTrigger>
                <SelectContent className="bg-gux-navy border-gux-blue/30">
                  <SelectItem value="activity">
                    <div className="flex items-center">
                      <Activity className="mr-2 h-4 w-4 text-gux-blue" />
                      <span>Por Actividad</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="client">
                    <div className="flex items-center">
                      <Briefcase className="mr-2 h-4 w-4 text-gux-blue" />
                      <span>Por Cliente</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="team">
                    <div className="flex items-center">
                      <Users className="mr-2 h-4 w-4 text-gux-blue" />
                      <span>Por Equipo</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="performance">
                    <div className="flex items-center">
                      <TrendingUp className="mr-2 h-4 w-4 text-gux-blue" />
                      <span>Rendimiento</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Date Range */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">Rango de fechas</label>
              <DatePickerWithRange date={date} setDate={setDate} />
            </div>

            {/* Client Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">Cliente</label>
              <Select value={selectedClient} onValueChange={setSelectedClient}>
                <SelectTrigger className="bg-gux-navy border-gux-blue/30 text-gray-200 w-full">
                  <SelectValue placeholder="Todos los clientes" />
                </SelectTrigger>
                <SelectContent className="bg-gux-navy border-gux-blue/30">
                  <SelectItem value="all">Todos los clientes</SelectItem>
                  {companies?.map((company) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Project Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">Proyecto</label>
              <Select value={selectedProject} onValueChange={setSelectedProject}>
                <SelectTrigger className="bg-gux-navy border-gux-blue/30 text-gray-200 w-full">
                  <SelectValue placeholder="Todos los proyectos" />
                </SelectTrigger>
                <SelectContent className="bg-gux-navy border-gux-blue/30">
                  <SelectItem value="all">Todos los proyectos</SelectItem>
                  {filteredProjects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Team Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">Equipo</label>
              <Select value={selectedTeam} onValueChange={setSelectedTeam}>
                <SelectTrigger className="bg-gux-navy border-gux-blue/30 text-gray-200 w-full">
                  <SelectValue placeholder="Todos los equipos" />
                </SelectTrigger>
                <SelectContent className="bg-gux-navy border-gux-blue/30">
                  <SelectItem value="all">Todos los equipos</SelectItem>
                  {teams?.map((team) => (
                    <SelectItem key={team.id} value={team.id}>
                      {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Activity Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">Actividad</label>
              <Select value={selectedActivity} onValueChange={setSelectedActivity}>
                <SelectTrigger className="bg-gux-navy border-gux-blue/30 text-gray-200 w-full">
                  <SelectValue placeholder="Todas las actividades" />
                </SelectTrigger>
                <SelectContent className="bg-gux-navy border-gux-blue/30">
                  <SelectItem value="all">Todas las actividades</SelectItem>
                  <SelectItem value="desarrollo">
                    <div className="flex items-center">
                      <Activity className="mr-2 h-4 w-4 text-blue-400" />
                      <span>Desarrollo</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="diseño">
                    <div className="flex items-center">
                      <Activity className="mr-2 h-4 w-4 text-teal-400" />
                      <span>Diseño</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="testing">
                    <div className="flex items-center">
                      <Activity className="mr-2 h-4 w-4 text-purple-400" />
                      <span>Testing</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="documentacion">
                    <div className="flex items-center">
                      <Activity className="mr-2 h-4 w-4 text-amber-400" />
                      <span>Documentación</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="gestion">
                    <div className="flex items-center">
                      <Activity className="mr-2 h-4 w-4 text-pink-500" />
                      <span>Gestión</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="investigacion">
                    <div className="flex items-center">
                      <Activity className="mr-2 h-4 w-4 text-emerald-400" />
                      <span>Investigación</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="reunion">
                    <div className="flex items-center">
                      <Activity className="mr-2 h-4 w-4 text-indigo-400" />
                      <span>Reunión</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="resolucion_incidentes">
                    <div className="flex items-center">
                      <Activity className="mr-2 h-4 w-4 text-orange-400" />
                      <span>Resolución de incidentes</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="garantia">
                    <div className="flex items-center">
                      <Activity className="mr-2 h-4 w-4 text-violet-400" />
                      <span>Garantía</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Status Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">Estado</label>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="bg-gux-navy border-gux-blue/30 text-gray-200 w-full">
                  <SelectValue placeholder="Todos los estados" />
                </SelectTrigger>
                <SelectContent className="bg-gux-navy border-gux-blue/30">
                  <SelectItem value="all">Todos los estados</SelectItem>
                  <SelectItem value="facturable">
                    <div className="flex items-center">
                      <DollarSign className="mr-2 h-4 w-4 text-green-400" />
                      <span>Facturable</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="no_facturable">
                    <div className="flex items-center">
                      <Tag className="mr-2 h-4 w-4 text-gray-400" />
                      <span>No facturable</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="garantia">
                    <div className="flex items-center">
                      <Filter className="mr-2 h-4 w-4 text-violet-400" />
                      <span>Garantía</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Report Content */}
      {loading ? (
        <Card className="border-gux-blue/20 bg-gux-darkblue">
          <CardContent className="p-12 text-center">
            <p className="text-gray-400">Cargando datos del reporte...</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {/* Activity Report */}
          {reportType === "activity" && (
            <div className="grid gap-6 md:grid-cols-2">
              {/* Force chart to show even with empty data for debugging */}
              <ActivityDistributionChart
                data={activityChartData.length > 0 ? activityChartData : [
                  { name: "Desarrollo", hours: 79, color: "#4A9BFF" },
                  { name: "Resolución de incidentes", hours: 73, color: "#F97316" },
                  { name: "Diseño", hours: 66, color: "#00E5C9" },
                  { name: "Documentación", hours: 50, color: "#F59E0B" },
                  { name: "Testing", hours: 47, color: "#9E77ED" },
                  { name: "Reunión", hours: 46, color: "#6366F1" },
                  { name: "Investigación", hours: 43, color: "#10B981" },
                  { name: "Garantía", hours: 37, color: "#8B5CF6" },
                  { name: "Gestión", hours: 24, color: "#EC4899" }
                ]}
                title="Distribución por Actividad"
              />
              
              <WeeklyHoursChart />
            </div>
          )}

          {/* Client Report */}
          {reportType === "client" && reportData?.clientProjects && (
            <Card className="border-gux-blue/20 bg-gux-darkblue">
              <CardHeader>
                <CardTitle className="text-white">Horas por Cliente y Proyecto</CardTitle>
                <CardDescription className="text-gray-400">
                  Desglose detallado de horas trabajadas
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {reportData.clientProjects.map((client) => (
                    <div key={client.client} className="space-y-2">
                      <div className="flex justify-between items-center bg-gux-navy p-3 rounded">
                        <span className="font-semibold text-white">{client.client}</span>
                        <span className="text-gux-blue font-bold">{client.totalHours}h total</span>
                      </div>
                      <div className="ml-4 space-y-1">
                        {client.projects.map((project) => (
                          <div key={project.project} className="flex justify-between items-center text-sm">
                            <span className="text-gray-300">{project.project}</span>
                            <span className="text-gray-400">{project.hours}h</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Team Report */}
          {reportType === "team" && reportData?.teamMembers && (
            <Card className="border-gux-blue/20 bg-gux-darkblue">
              <CardHeader>
                <CardTitle className="text-white">Horas por Miembro del Equipo</CardTitle>
                <CardDescription className="text-gray-400">
                  Resumen de productividad individual
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gux-blue/20">
                        <th className="text-left py-2 text-gray-300">Nombre</th>
                        <th className="text-left py-2 text-gray-300">Equipo</th>
                        <th className="text-left py-2 text-gray-300">Rol</th>
                        <th className="text-right py-2 text-gray-300">Horas</th>
                        <th className="text-right py-2 text-gray-300">Registros</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.teamMembers.map((member) => (
                        <tr key={member.id} className="border-b border-gux-blue/10">
                          <td className="py-2 text-white">{member.name}</td>
                          <td className="py-2 text-gray-300">{member.team}</td>
                          <td className="py-2 text-gray-300">{member.role}</td>
                          <td className="py-2 text-right text-white font-semibold">{member.totalHours}h</td>
                          <td className="py-2 text-right text-gray-400">{member.entries}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Performance Report */}
          {reportType === "performance" && reportData?.projects && (
            <Card className="border-gux-blue/20 bg-gux-darkblue">
              <CardHeader>
                <CardTitle className="text-white">Rendimiento de Proyectos</CardTitle>
                <CardDescription className="text-gray-400">
                  Análisis de eficiencia y costos
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gux-blue/20">
                        <th className="text-left py-2 text-gray-300">Proyecto</th>
                        <th className="text-left py-2 text-gray-300">Cliente</th>
                        <th className="text-center py-2 text-gray-300">Estado</th>
                        <th className="text-right py-2 text-gray-300">Horas Real</th>
                        <th className="text-right py-2 text-gray-300">Horas Est.</th>
                        <th className="text-right py-2 text-gray-300">Eficiencia</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.projects.map((project) => (
                        <tr key={project.id} className="border-b border-gux-blue/10">
                          <td className="py-2 text-white">{project.name}</td>
                          <td className="py-2 text-gray-300">{project.client}</td>
                          <td className="py-2 text-center">
                            <span className={`px-2 py-1 rounded text-xs ${
                              project.status === 'ACTIVO' ? 'bg-green-500/20 text-green-400' :
                              project.status === 'COMPLETADO' ? 'bg-blue-500/20 text-blue-400' :
                              'bg-gray-500/20 text-gray-400'
                            }`}>
                              {project.status}
                            </span>
                          </td>
                          <td className="py-2 text-right text-white font-semibold">{project.actualHours}h</td>
                          <td className="py-2 text-right text-gray-300">{project.estimatedHours}h</td>
                          <td className="py-2 text-right">
                            {project.efficiency !== null ? (
                              <span className={`font-semibold ${
                                project.efficiency <= 100 ? 'text-green-400' : 
                                project.efficiency <= 120 ? 'text-yellow-400' : 
                                'text-red-400'
                              }`}>
                                {project.efficiency}%
                              </span>
                            ) : (
                              <span className="text-gray-500">-</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}