"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, Building2, Calendar, Clock, Edit, ExternalLink, FileIcon, Layers } from "lucide-react"
import { useUser } from "@/contexts/user-context"
import { useProjects, type Project } from "@/contexts/projects-context"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"

export default function ProjectDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { role, canEditProject } = useUser()
  const { getProjectById } = useProjects()

  const projectId = params.id as string
  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchedProject = getProjectById(projectId)
    if (fetchedProject) {
      setProject(fetchedProject)
    } else {
      // Proyecto no encontrado, redirigir
      router.push("/projects")
    }
    setLoading(false)
  }, [projectId, getProjectById, router])

  // Verificar permisos solo cuando project no es null
  useEffect(() => {
    if (project) {
      if (
        (role === "member" && !project.assignedToCurrentUser) ||
        (role === "leader" && !project.assignedToCurrentTeam)
      ) {
        router.push("/projects")
      }
    }
  }, [project, role, router])

  if (loading || !project) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-white">Cargando...</p>
      </div>
    )
  }

  const getDocumentIcon = (type: string) => {
    switch (type) {
      case "pdf":
        return <FileIcon className="h-4 w-4 text-red-400" />
      case "image":
        return <FileIcon className="h-4 w-4 text-blue-400" />
      case "word":
        return <FileIcon className="h-4 w-4 text-blue-600" />
      case "excel":
        return <FileIcon className="h-4 w-4 text-green-500" />
      case "powerpoint":
        return <FileIcon className="h-4 w-4 text-orange-500" />
      default:
        return <FileIcon className="h-4 w-4 text-gray-400" />
    }
  }

  const getLinkIcon = (type: string) => {
    switch (type) {
      case "figma":
        return <FileIcon className="h-4 w-4 text-purple-400" />
      case "github":
        return <FileIcon className="h-4 w-4 text-gray-300" />
      case "notion":
        return <ExternalLink className="h-4 w-4 text-gray-300" />
      case "trello":
        return <FileIcon className="h-4 w-4 text-blue-400" />
      case "discord":
        return <FileIcon className="h-4 w-4 text-indigo-400" />
      default:
        return <ExternalLink className="h-4 w-4 text-gray-400" />
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild className="mr-2">
            <Link href="/projects">
              <ArrowLeft className="h-5 w-5 text-gray-400" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-bold tracking-tight text-white">{project.name}</h1>
              <Badge
                variant="outline"
                className={
                  project.status === "En progreso"
                    ? "border-gux-blue text-gux-blue"
                    : project.status === "Completado"
                      ? "border-gux-teal text-gux-teal"
                      : project.status === "Pausado"
                        ? "border-gray-500 text-gray-500"
                        : "border-amber-500 text-amber-500"
                }
              >
                {project.status}
              </Badge>
            </div>
          </div>
        </div>
        {canEditProject && (
          <Button className="bg-gux-blue hover:bg-gux-blue/90 text-white" asChild>
            <Link href={`/projects/${projectId}/edit`}>
              <Edit className="h-4 w-4 mr-2" />
              Editar Proyecto
            </Link>
          </Button>
        )}
      </div>

      <Tabs defaultValue="general">
        <TabsList className="bg-gux-darkblue border-gux-blue/20">
          <TabsTrigger value="general" className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal">
            Información General
          </TabsTrigger>
          <TabsTrigger
            value="documents"
            className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal"
          >
            Documentos
          </TabsTrigger>
          <TabsTrigger value="links" className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal">
            Links de Interés
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-6">
              <Card className="border-gux-blue/20 bg-gux-darkblue">
                <CardHeader>
                  <CardTitle className="text-white">Descripción del Proyecto</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-300 whitespace-pre-wrap">{project.description}</p>
                </CardContent>
              </Card>

              <Card className="border-gux-blue/20 bg-gux-darkblue">
                <CardHeader>
                  <CardTitle className="text-white">Roadmap / Cronograma</CardTitle>
                </CardHeader>
                <CardContent>
                  {project.roadmap ? (
                    <p className="text-gray-300 whitespace-pre-wrap">{project.roadmap}</p>
                  ) : (
                    <p className="text-gray-500 italic">No se ha definido un roadmap para este proyecto.</p>
                  )}
                </CardContent>
              </Card>

              <Card className="border-gux-blue/20 bg-gux-darkblue">
                <CardHeader>
                  <CardTitle className="text-white">Equipo Asignado</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="mb-4">
                    <p className="text-sm text-gray-400">Equipo</p>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {project.team ? (
                        <Badge variant="outline" className="border-gux-blue/50 text-white bg-gux-blue/20">
                          {project.team.nombre}
                        </Badge>
                      ) : (
                        <p className="text-gray-500 italic">Sin equipo asignado</p>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-gray-400 mb-2">Miembros</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {project.members.length === 0 ? (
                      <p className="text-gray-500 italic">No hay miembros asignados a este proyecto.</p>
                    ) : (
                      project.members.map((member) => (
                        <div key={member.id} className="flex items-center gap-3 p-2 rounded-md bg-gux-navy">
                          <Avatar className="h-8 w-8">
                            <AvatarImage
                              src={`/abstract-geometric-shapes.png?height=32&width=32&query=${member.user.nombre}`}
                              alt={member.user.nombre}
                            />
                            <AvatarFallback>
                              {member.user.nombre
                                .split(" ")
                                .map((n) => n[0])
                                .join("")}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium text-white">{member.user.nombre}</p>
                            <p className="text-xs text-gray-400">{member.project_role}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card className="border-gux-blue/20 bg-gux-darkblue">
                <CardHeader>
                  <CardTitle className="text-white">Detalles</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Building2 className="h-5 w-5 text-gux-blue" />
                    <div>
                      <p className="text-sm text-gray-400">Cliente</p>
                      <p className="text-white font-medium">{project.client.nombre}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Calendar className="h-5 w-5 text-gux-blue" />
                    <div>
                      <p className="text-sm text-gray-400">Fechas</p>
                      <p className="text-white">
                        {new Date(project.created_at).toLocaleDateString()}
                        {project.updated_at && ` - Actualizado: ${new Date(project.updated_at).toLocaleDateString()}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Clock className="h-5 w-5 text-gux-blue" />
                    <div>
                      <p className="text-sm text-gray-400">Horas Estimadas</p>
                      <p className="text-white font-medium">{project.estimated_hours}h</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Layers className="h-5 w-5 text-gux-blue" />
                    <div>
                      <p className="text-sm text-gray-400">Estado</p>
                      <Badge
                        variant="outline"
                        className={
                          project.status === "En progreso"
                            ? "border-gux-blue text-gux-blue"
                            : project.status === "Completado"
                              ? "border-gux-teal text-gux-teal"
                              : project.status === "Pausado"
                                ? "border-gray-500 text-gray-500"
                                : "border-amber-500 text-amber-500"
                        }
                      >
                        {project.status}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="documents">
          <Card className="border-gux-blue/20 bg-gux-darkblue">
            <CardHeader>
              <CardTitle className="text-white">Documentos del Proyecto</CardTitle>
            </CardHeader>
            <CardContent>
              {(!project.documents || project.documents.length === 0) ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">No hay documentos asociados a este proyecto.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {project.documents.map((doc) => (
                    <Card key={doc.id} className="border-gux-blue/20 bg-gux-navy">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-gux-darkblue rounded-md">{getDocumentIcon(doc.type)}</div>
                          <div className="flex-1 min-w-0">
                            <a
                              href={doc.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-gux-blue hover:text-gux-teal font-medium truncate block"
                            >
                              {doc.name}
                            </a>
                            <p className="text-xs text-gray-400 mt-1">
                              Subido por {doc.uploadedBy} • {doc.uploadDate}
                            </p>
                            <p className="text-xs text-gray-400">{doc.size}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="links">
          <Card className="border-gux-blue/20 bg-gux-darkblue">
            <CardHeader>
              <CardTitle className="text-white">Links de Interés</CardTitle>
            </CardHeader>
            <CardContent>
              {(!project.links || project.links.length === 0) ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">No hay enlaces asociados a este proyecto.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {project.links.map((link) => (
                    <Card key={link.id} className="border-gux-blue/20 bg-gux-navy">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-gux-darkblue rounded-md">{getLinkIcon(link.type)}</div>
                          <div>
                            <a
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-gux-blue hover:text-gux-teal font-medium"
                            >
                              {link.title}
                            </a>
                            {link.description && <p className="text-sm text-gray-400 mt-1">{link.description}</p>}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
