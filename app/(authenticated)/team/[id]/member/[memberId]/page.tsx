"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, User, Mail, MapPin, Calendar, Users, Clock } from "lucide-react"
import { useTeams } from "@/contexts/teams-context"
import { useProjects } from "@/contexts/projects-context"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"

export default function MemberDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { teams, loading } = useTeams()
  const { projects, loading: projectsLoading } = useProjects()

  const teamId = params.id as string
  const memberId = params.memberId as string
  const [member, setMember] = useState<any>(null)
  const [team, setTeam] = useState<any>(null)
  const [memberProjects, setMemberProjects] = useState<any[]>([])
  const [memberStats, setMemberStats] = useState({
    activeProjects: 0,
    completedTasks: 0,
    hoursThisMonth: 0,
    totalHours: 0
  })

  useEffect(() => {
    if (!loading && teams.length > 0) {
      const foundTeam = teams.find(t => t.id === teamId)
      if (foundTeam) {
        setTeam(foundTeam)
        const foundMember = foundTeam.members.find((m: any) => m.id === memberId)
        if (foundMember) {
          setMember(foundMember)
        } else {
          router.push(`/team/${teamId}`)
        }
      } else {
        router.push("/team")
      }
    }
  }, [teamId, memberId, teams, loading, router])

  // Fetch member's project assignments
  useEffect(() => {
    if (!projectsLoading && projects.length > 0 && member && team) {
      // Find projects where this member is assigned in two ways:
      // 1. Individually assigned via proyecto_miembros
      const individuallyAssignedProjects = projects.filter(project => 
        project.members && project.members.some(projectMember => projectMember.user.id === member.id)
      )
      
      // 2. Assigned via team membership (projects assigned to member's team)
      const teamAssignedProjects = projects.filter(project => 
        project.team && project.team.id === team.id &&
        // Avoid duplicates if member is individually assigned to team project
        !individuallyAssignedProjects.find(p => p.id === project.id)
      )
      
      // Combine both types of assignments
      const allAssignedProjects = [...individuallyAssignedProjects, ...teamAssignedProjects]
      
      setMemberProjects(allAssignedProjects)
      
      // Update stats
      setMemberStats({
        activeProjects: allAssignedProjects.filter(p => p.status === 'active').length,
        completedTasks: allAssignedProjects.reduce((total, p) => total + (p.tasks_count || 0), 0),
        hoursThisMonth: allAssignedProjects.reduce((total, p) => total + (p.hours_count || 0), 0),
        totalHours: allAssignedProjects.reduce((total, p) => total + (p.hours_count || 0), 0)
      })
    }
  }, [projects, projectsLoading, member, team])

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase()
  }

  const getBadgeClass = (role: string) => {
    return role === "LEADER" ? "border-gux-teal text-gux-teal" : "border-gux-blue text-gux-blue"
  }

  if (loading || projectsLoading || !member || !team) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-white">Cargando...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild className="mr-2">
            <Link href="/team">
              <ArrowLeft className="h-5 w-5 text-gray-400" />
            </Link>
          </Button>
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarFallback className="bg-gux-blue/20 text-gux-teal text-xl">
                {getInitials(member.name || member.nombre || 'N/A')}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-white">
                {member.name || member.nombre || 'Nombre no disponible'}
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="outline" className={getBadgeClass(member.role)}>
                  {member.role}
                </Badge>
                <span className="text-gray-400">•</span>
                <span className="text-gray-400">{team.name}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-gux-blue/20 bg-gux-darkblue">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <User className="h-5 w-5 text-gux-blue" />
              Información Personal
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-gux-blue" />
              <div>
                <p className="text-sm text-gray-400">Correo Electrónico</p>
                <p className="text-white">{member.email || 'No disponible'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Users className="h-4 w-4 text-gux-blue" />
              <div>
                <p className="text-sm text-gray-400">Equipo</p>
                <p className="text-white">{team.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="h-4 w-4 text-gux-blue" />
              <div>
                <p className="text-sm text-gray-400">Ubicación</p>
                <p className="text-white">Santiago, Chile</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="h-4 w-4 text-gux-blue" />
              <div>
                <p className="text-sm text-gray-400">Fecha de Ingreso</p>
                <p className="text-white">Enero 2024</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-gux-blue/20 bg-gux-darkblue">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Clock className="h-5 w-5 text-gux-blue" />
              Estadísticas de Trabajo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-4 rounded-md bg-gux-navy">
                <div className="text-2xl font-bold text-gux-teal">{memberStats.activeProjects}</div>
                <div className="text-sm text-gray-400">Proyectos Activos</div>
              </div>
              <div className="text-center p-4 rounded-md bg-gux-navy">
                <div className="text-2xl font-bold text-gux-blue">{memberStats.completedTasks}</div>
                <div className="text-sm text-gray-400">Tareas Asignadas</div>
              </div>
              <div className="text-center p-4 rounded-md bg-gux-navy">
                <div className="text-2xl font-bold text-amber-500">{memberStats.hoursThisMonth}h</div>
                <div className="text-sm text-gray-400">Horas Este Mes</div>
              </div>
              <div className="text-center p-4 rounded-md bg-gux-navy">
                <div className="text-2xl font-bold text-green-500">{memberStats.totalHours}h</div>
                <div className="text-sm text-gray-400">Total de Horas</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-gux-blue/20 bg-gux-darkblue">
        <CardHeader>
          <CardTitle className="text-white">Proyectos Asignados</CardTitle>
        </CardHeader>
        <CardContent>
          {memberProjects.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 italic">
                No hay proyectos asignados actualmente.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {memberProjects.map((project) => (
                <div key={project.id} className="flex items-center justify-between p-3 rounded-md bg-gux-navy">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium text-white">{project.name}</h4>
                      <Badge
                        variant="outline"
                        className={
                          project.status === "active"
                            ? "border-gux-blue text-gux-blue"
                            : project.status === "done"
                              ? "border-gux-teal text-gux-teal"
                              : project.status === "paused"
                                ? "border-gray-500 text-gray-500"
                                : "border-amber-500 text-amber-500"
                        }
                      >
                        {project.status === "active" ? "En progreso" : 
                         project.status === "done" ? "Completado" :
                         project.status === "paused" ? "Pausado" : "Cancelado"}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-400 mt-1">
                      Cliente: {project.client.nombre} • {project.estimated_hours}h estimadas
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Rol: {project.members && project.members.find(m => m.user.id === member.id)?.project_role || 
                           (project.team && project.team.id === team.id ? `Miembro del equipo ${team.name}` : 'Miembro')}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-gray-300 hover:bg-gux-blue/10 hover:text-white"
                    asChild
                  >
                    <Link href={`/projects/${project.id}`}>
                      Ver Proyecto
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-gux-blue/20 bg-gux-darkblue">
        <CardHeader>
          <CardTitle className="text-white">Actividad Reciente</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-gray-500 italic">
              No hay actividad reciente registrada.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}