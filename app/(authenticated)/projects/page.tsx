"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useUser } from "@/contexts/user-context"
import { useProjects } from "@/contexts/projects-context"
import Link from "next/link"

export default function ProjectsPage() {
  const { role, canCreateProject } = useUser()
  const { projects, loading, pagination } = useProjects()
  const [searchQuery, setSearchQuery] = useState("")
  const [teamFilter, setTeamFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")

  // Filtrar y ordenar proyectos según el rol, búsqueda y filtros
  const filteredProjects = projects
    .filter((project) => {
      // Filtrar por búsqueda
      if (searchQuery) {
        const searchLower = searchQuery.toLowerCase()
        if (
          !project.name.toLowerCase().includes(searchLower) &&
          !(project.client?.name || "").toLowerCase().includes(searchLower) &&
          !(project.description || "").toLowerCase().includes(searchLower)
        ) {
          return false
        }
      }

      // Filtrar por equipo
      if (teamFilter !== "all") {
        if (!project.team?.id || project.team.id !== teamFilter) {
          return false
        }
      }

      // Filtrar por estado
      if (statusFilter !== "all" && project.status !== statusFilter) {
        return false
      }

      return true
    })
    .sort((a, b) => {
      // Sort by updated_at descending (most recent first)
      const dateA = new Date(a.updated_at || a.created_at).getTime()
      const dateB = new Date(b.updated_at || b.created_at).getTime()
      return dateB - dateA
    })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Proyectos</h1>
          <p className="text-gray-400">
            {role === "member"
              ? "Visualiza los proyectos asignados a ti."
              : role === "leader"
                ? "Gestiona los proyectos de tu equipo."
                : "Gestiona todos los proyectos de GUX Technologies."}
          </p>
        </div>
        {canCreateProject && (
          <Button className="bg-gux-blue hover:bg-gux-blue/90 text-white" asChild>
            <Link href="/projects/new">
              <Plus className="mr-2 h-4 w-4" />
              Nuevo Proyecto
            </Link>
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Input
          placeholder="Buscar proyectos..."
          className="max-w-sm bg-gux-darkblue border-gux-blue/30 text-gray-200"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Select value={teamFilter} onValueChange={setTeamFilter}>
          <SelectTrigger className="w-[180px] bg-gux-darkblue border-gux-blue/30 text-gray-200">
            <SelectValue placeholder="Filtrar por equipo" />
          </SelectTrigger>
          <SelectContent className="bg-gux-navy border-gux-blue/30">
            <SelectItem value="all">Todos los equipos</SelectItem>
            {Array.from(
              new Map(
                projects
                  .filter(p => p.team?.id)
                  .map(p => [p.team!.id, p.team!])
              ).values()
            ).map((team) => (
              <SelectItem key={team.id} value={team.id}>
                {team.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px] bg-gux-darkblue border-gux-blue/30 text-gray-200">
            <SelectValue placeholder="Filtrar por estado" />
          </SelectTrigger>
          <SelectContent className="bg-gux-navy border-gux-blue/30">
            <SelectItem value="all">Todos los estados</SelectItem>
            <SelectItem value="active">En progreso</SelectItem>
            <SelectItem value="done">Completado</SelectItem>
            <SelectItem value="paused">Pausado</SelectItem>
            <SelectItem value="cancelled">Cancelado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="border-gux-blue/20 bg-gux-darkblue" data-testid="projects-card">
        <CardHeader>
          <CardTitle className="text-white">Lista de Proyectos</CardTitle>
          <CardDescription className="text-gray-400" data-testid="projects-description">
            {loading ? (
              "Cargando..."
            ) : pagination ? (
              pagination.resultText
            ) : (
              `Total: ${filteredProjects.length} proyecto${filteredProjects.length !== 1 ? "s" : ""}`
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-gux-blue/20">
                <TableHead className="text-gray-300">Nombre</TableHead>
                <TableHead className="text-gray-300">Cliente</TableHead>
                <TableHead className="text-gray-300">Equipo</TableHead>
                <TableHead className="text-gray-300">Horas Est.</TableHead>
                <TableHead className="text-gray-300">Estado</TableHead>
                <TableHead className="text-right text-gray-300">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProjects.length === 0 ? (
                <TableRow className="border-gux-blue/20">
                  <TableCell colSpan={6} className="text-center text-gray-400 py-6">
                    No se encontraron proyectos
                  </TableCell>
                </TableRow>
              ) : (
                filteredProjects.map((project) => (
                  <TableRow key={project.id} className="border-gux-blue/20">
                    <TableCell className="font-medium text-white">{project.name}</TableCell>
                    <TableCell className="text-gray-300">{project.client?.name || "Sin cliente"}</TableCell>
                    <TableCell className="text-gray-300">
                      {project.team?.name || "Sin equipo"}
                    </TableCell>
                    <TableCell className="text-gray-300">{project.estimated_hours || 0}h</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        data-testid="status-badge"
                        className={
                          project.status === "active"
                            ? "border-gux-blue text-gux-blue"
                            : project.status === "done"
                              ? "border-gux-teal text-gux-teal"
                              : project.status === "paused"
                                ? "border-gray-500 text-gray-500"
                                : project.status === "cancelled"
                                  ? "border-red-500 text-red-500"
                                  : "border-amber-500 text-amber-500"
                        }
                      >
                        {project.status === "active" ? "En progreso" :
                         project.status === "done" ? "Completado" :
                         project.status === "paused" ? "Pausado" :
                         project.status === "cancelled" ? "Cancelado" :
                         project.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-gux-blue hover:text-gux-teal hover:bg-gux-blue/10"
                        asChild
                      >
                        <Link href={`/projects/${project.id}`}>Ver</Link>
                      </Button>
                      {role !== "member" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-gux-blue hover:text-gux-teal hover:bg-gux-blue/10"
                          asChild
                        >
                          <Link href={`/projects/${project.id}/edit`}>Editar</Link>
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}