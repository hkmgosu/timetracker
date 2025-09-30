"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import type { DateRange } from "react-day-picker"
import { Progress } from "@/components/ui/progress"

// Datos de ejemplo
const projectPerformanceData = [
  {
    id: 1,
    project: "Proyecto Web",
    client: "Empresa ABC",
    clientId: 1,
    estimatedHours: 240,
    actualHours: 212,
    percentComplete: 88,
    deadline: "30/06/2024",
    status: "En progreso",
    efficiency: 112, // 100 + (estimado - actual) / estimado * 100
  },
  {
    id: 2,
    project: "App Móvil",
    client: "Empresa ABC",
    clientId: 1,
    estimatedHours: 320,
    actualHours: 308,
    percentComplete: 92,
    deadline: "15/07/2024",
    status: "En progreso",
    efficiency: 104,
  },
  {
    id: 3,
    project: "Sistema Interno",
    client: "Empresa ABC",
    clientId: 1,
    estimatedHours: 400,
    actualHours: 400,
    percentComplete: 100,
    deadline: "28/02/2024",
    status: "Completado",
    efficiency: 100,
  },
  {
    id: 4,
    project: "Sistema de Gestión Financiera",
    client: "Corporación XYZ",
    clientId: 2,
    estimatedHours: 280,
    actualHours: 325,
    percentComplete: 74,
    deadline: "No definido",
    status: "En progreso",
    efficiency: 84,
  },
  {
    id: 5,
    project: "Portal de Clientes",
    client: "Corporación XYZ",
    clientId: 2,
    estimatedHours: 200,
    actualHours: 35,
    percentComplete: 16,
    deadline: "No definido",
    status: "Planificación",
    efficiency: 100,
  },
]

function getStatusBadgeClass(status: string) {
  switch (status) {
    case "Completado":
      return "border-gux-teal text-gux-teal"
    case "En progreso":
      return "border-gux-blue text-gux-blue"
    case "Planificación":
      return "border-amber-500 text-amber-500"
    case "Pausado":
      return "border-red-500 text-red-500"
    default:
      return "border-gray-400 text-gray-400"
  }
}

function getEfficiencyColor(efficiency: number) {
  if (efficiency >= 110) return "bg-gradient-to-r from-gux-teal to-green-400"
  if (efficiency >= 95) return "bg-gradient-to-r from-gux-blue to-blue-400"
  if (efficiency >= 80) return "bg-gradient-to-r from-amber-500 to-amber-400"
  return "bg-gradient-to-r from-red-600 to-red-400"
}

interface ProjectPerformanceTableProps {
  date: DateRange
  selectedClientId?: string
}

export function ProjectPerformanceTable({ date, selectedClientId = "all" }: ProjectPerformanceTableProps) {
  // Filtrar proyectos por cliente si se ha seleccionado uno
  const filteredProjects = projectPerformanceData.filter(
    (project) => selectedClientId === "all" || project.clientId.toString() === selectedClientId,
  )

  return (
    <Card className="border-gux-blue/20 bg-gux-darkblue">
      <CardHeader>
        <CardTitle className="text-white">Rendimiento de Proyectos</CardTitle>
        <CardDescription className="text-gray-400">
          {`Período: ${date.from?.toLocaleDateString()} - ${date.to?.toLocaleDateString()}`}
          {selectedClientId !== "all" &&
            ` | Cliente: ${
              ["Empresa ABC", "Corporación XYZ", "Industrias 123", "Servicios Globales"][
                Number.parseInt(selectedClientId) - 1
              ] || "Seleccionado"
            }`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow className="border-gux-blue/20">
              <TableHead className="text-gray-300">Proyecto</TableHead>
              <TableHead className="text-gray-300">Cliente</TableHead>
              <TableHead className="text-gray-300">Estado</TableHead>
              <TableHead className="text-gray-300 text-right">Horas Est.</TableHead>
              <TableHead className="text-gray-300 text-right">Horas Act.</TableHead>
              <TableHead className="text-gray-300">Avance</TableHead>
              <TableHead className="text-gray-300 text-right">Eficiencia</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredProjects.map((project) => (
              <TableRow key={project.id} className="border-gux-blue/20">
                <TableCell className="font-medium text-white">{project.project}</TableCell>
                <TableCell className="text-gray-300">{project.client}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={getStatusBadgeClass(project.status)}>
                    {project.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right text-white">{project.estimatedHours}h</TableCell>
                <TableCell className="text-right text-white">{project.actualHours}h</TableCell>
                <TableCell>
                  <div className="space-y-1">
                    <Progress
                      value={project.percentComplete}
                      className="h-2 bg-gux-navy/50"
                      indicatorClassName={project.percentComplete >= 100 ? "bg-gux-teal" : "bg-gux-blue"}
                    />
                    <div className="text-xs text-gray-400 text-right">{project.percentComplete}%</div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end items-center">
                    <div className="mr-2 text-xs font-medium text-white">{project.efficiency}%</div>
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center"
                      style={{
                        background: getEfficiencyColor(project.efficiency),
                      }}
                    >
                      {project.efficiency >= 100 ? "✓" : "!"}
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
