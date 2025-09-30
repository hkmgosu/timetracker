"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import type { DateRange } from "react-day-picker"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"

// Datos de ejemplo
const teamReportData = [
  {
    id: 1,
    name: "Constanza Gahona",
    role: "Head of Product",
    team: "Producto",
    image: "/constanza-profile.png",
    hours: 148,
    completedTasks: 15,
    projects: 3,
    efficiency: "Alta",
    breakdown: [
      { project: "Proyecto Web", hours: 52, clientId: 1 },
      { project: "App Móvil", hours: 48, clientId: 1 },
      { project: "Portal de Clientes", hours: 48, clientId: 2 },
    ],
  },
  {
    id: 2,
    name: "Matías Fernández",
    role: "Product Designer",
    team: "Producto",
    image: "/Matias-Fernandez-in-Action.png",
    hours: 152,
    completedTasks: 18,
    projects: 2,
    efficiency: "Alta",
    breakdown: [
      { project: "Proyecto Web", hours: 72, clientId: 1 },
      { project: "App Móvil", hours: 80, clientId: 1 },
    ],
  },
  {
    id: 3,
    name: "Valentina Rojas",
    role: "UX Researcher",
    team: "Producto",
    image: "/thoughtful-artist.png",
    hours: 120,
    completedTasks: 10,
    projects: 2,
    efficiency: "Media",
    breakdown: [
      { project: "App Móvil", hours: 65, clientId: 1 },
      { project: "Portal de Clientes", hours: 55, clientId: 2 },
    ],
  },
  {
    id: 4,
    name: "Diego Mendoza",
    role: "Product Manager",
    team: "Producto",
    image: "/portrait-of-a-smiling-man.png",
    hours: 160,
    completedTasks: 22,
    projects: 3,
    efficiency: "Alta",
    breakdown: [
      { project: "Proyecto Web", hours: 50, clientId: 1 },
      { project: "App Móvil", hours: 55, clientId: 1 },
      { project: "Portal de Clientes", hours: 55, clientId: 2 },
    ],
  },
  {
    id: 5,
    name: "Camila Ortiz",
    role: "UI Designer",
    team: "Producto",
    image: "/vibrant-street-artist.png",
    hours: 135,
    completedTasks: 14,
    projects: 2,
    efficiency: "Media",
    breakdown: [
      { project: "Proyecto Web", hours: 75, clientId: 1 },
      { project: "App Móvil", hours: 60, clientId: 1 },
    ],
  },
]

function getEfficiencyBadgeClass(efficiency: string) {
  switch (efficiency) {
    case "Alta":
      return "border-gux-teal text-gux-teal"
    case "Media":
      return "border-amber-500 text-amber-500"
    case "Baja":
      return "border-red-500 text-red-500"
    default:
      return "border-gux-blue text-gux-blue"
  }
}

interface TeamReportTableProps {
  date: DateRange
  selectedMemberId?: string
  selectedClientId?: string
}

export function TeamReportTable({ date, selectedMemberId = "all", selectedClientId = "all" }: TeamReportTableProps) {
  // Filtrar por miembro si se ha seleccionado uno específico
  const filteredData = teamReportData.filter((member) => {
    // Filtrar por miembro
    const memberMatch = selectedMemberId === "all" || member.id.toString() === selectedMemberId

    // Filtrar por cliente
    const clientMatch =
      selectedClientId === "all" || member.breakdown.some((item) => item.clientId.toString() === selectedClientId)

    return memberMatch && clientMatch
  })

  // Si se ha seleccionado un cliente específico, ajustar las horas para mostrar solo las del cliente seleccionado
  const adjustedData = filteredData.map((member) => {
    if (selectedClientId === "all") return member

    const clientBreakdown = member.breakdown.filter((item) => item.clientId.toString() === selectedClientId)
    const clientHours = clientBreakdown.reduce((sum, item) => sum + item.hours, 0)

    return {
      ...member,
      hours: clientHours,
      projects: clientBreakdown.length,
      breakdown: clientBreakdown,
    }
  })

  return (
    <Card className="border-gux-blue/20 bg-gux-darkblue">
      <CardHeader>
        <CardTitle className="text-white">Horas por Miembro del Equipo</CardTitle>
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
              <TableHead className="text-gray-300">Miembro</TableHead>
              <TableHead className="text-gray-300">Rol</TableHead>
              <TableHead className="text-gray-300 text-right">Horas</TableHead>
              <TableHead className="text-gray-300 text-right">Tareas Completadas</TableHead>
              <TableHead className="text-gray-300 text-right">Proyectos</TableHead>
              <TableHead className="text-gray-300 text-right">Eficiencia</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {adjustedData.map((member) => (
              <TableRow key={member.id} className="border-gux-blue/20">
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={member.image || "/placeholder.svg"} alt={member.name} />
                      <AvatarFallback>{member.name.substring(0, 2)}</AvatarFallback>
                    </Avatar>
                    <span className="text-white">{member.name}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={`border-gux-blue text-gux-blue ${
                      member.role === "Head of Product" ? "border-gux-teal text-gux-teal" : ""
                    }`}
                  >
                    {member.role}
                  </Badge>
                </TableCell>
                <TableCell className="text-right font-medium">
                  <HoverCard>
                    <HoverCardTrigger asChild>
                      <span className="text-white cursor-help underline decoration-dotted">{member.hours}h</span>
                    </HoverCardTrigger>
                    <HoverCardContent className="w-80 bg-gux-navy border-gux-blue/30">
                      <div className="space-y-2">
                        <h4 className="text-sm font-semibold text-white">Desglose por proyecto</h4>
                        <div className="space-y-1">
                          {member.breakdown.map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between text-sm">
                              <span className="text-gray-300">{item.project}</span>
                              <span className="text-white font-medium">{item.hours}h</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </HoverCardContent>
                  </HoverCard>
                </TableCell>
                <TableCell className="text-right text-white">{member.completedTasks}</TableCell>
                <TableCell className="text-right text-white">{member.projects}</TableCell>
                <TableCell className="text-right">
                  <Badge variant="outline" className={getEfficiencyBadgeClass(member.efficiency)}>
                    {member.efficiency}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
