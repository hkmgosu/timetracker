"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, Save } from "lucide-react"
import { useUser } from "@/contexts/user-context"
import {
  useProjects,
  type Project,
  type ProjectLink,
  type ProjectEpicsStatus,
  type ProjectEpicsFile,
} from "@/contexts/projects-context"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ProjectFormGeneral, type ProjectGeneralFormData } from "@/components/projects/project-form-general"
import { ProjectFormEpics } from "@/components/projects/project-form-epics"
import { ProjectFormLinks } from "@/components/projects/project-form-links"
import Link from "next/link"

export default function EditProjectPage() {
  const params = useParams()
  const router = useRouter()
  const { role, canEditProject } = useUser()
  const {
    getProjectById,
    updateProject,
    updateEpicsStatus,
    addEpicsFile,
    removeEpicsFile,
    addLink,
    removeLink,
    updateGoogleDriveFolder,
    getAvailableMembers,
    getAvailableTeams,
  } = useProjects()

  const projectId = params.id as string
  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState("general")
  const [generalData, setGeneralData] = useState<ProjectGeneralFormData | null>(null)
  const [shouldRedirect, setShouldRedirect] = useState(false)

  useEffect(() => {
    if (!canEditProject) {
      setShouldRedirect(true)
    }
  }, [canEditProject])

  useEffect(() => {
    const fetchProject = async () => {
      try {
        setLoading(true)

        // Fetch fresh project data from API instead of context
        const response = await fetch(`/api/projects/${projectId}`)
        if (!response.ok) {
          throw new Error('Project not found')
        }

        const data = await response.json()
        const fetchedProject = data.project

        if (fetchedProject) {
          setProject(fetchedProject)

          // Preparar datos para el formulario general
          setGeneralData({
            name: fetchedProject.name || fetchedProject.nombre || "",
            clientId: fetchedProject.client?.id || fetchedProject.cliente_id || "",
            description: fetchedProject.description || fetchedProject.descripcion || "",
            status: fetchedProject.status === "active" || fetchedProject.estado === "active" ? "Activo" : "Inactivo",
            projectType: fetchedProject.type === "recurrent" || fetchedProject.tipo === "recurrent" ? "Recurrente" : "Contra entrega",
            startDate: fetchedProject.start_date || fetchedProject.fecha_inicio || new Date().toISOString().split("T")[0],
            estimatedHours: fetchedProject.estimated_hours || fetchedProject.horas_estimadas || 0,
            assignedTeamIds: fetchedProject.team ? [fetchedProject.team.id] : [],
            // Load additional fields if available
            clientCommitment: fetchedProject.client_commitment || fetchedProject.compromiso_cliente || "",
            currency: fetchedProject.currency || fetchedProject.moneda || "CLP",
            hourlyRate: fetchedProject.hourly_rate || fetchedProject.tarifa_hora || 0,
            isIndefiniteContract: fetchedProject.is_indefinite_contract || fetchedProject.contrato_indefinido || false,
            contractEndDate: fetchedProject.contract_end_date || fetchedProject.fecha_fin_contrato || "",
            agreedHours: fetchedProject.agreed_hours || fetchedProject.horas_acordadas || 0,
            tentativeEndDate: fetchedProject.tentative_end_date || fetchedProject.fecha_fin_tentativa || "",
          })
        } else {
          setShouldRedirect(true)
        }
      } catch (error) {
        console.error('Error fetching project:', error)
        setShouldRedirect(true)
      } finally {
        setLoading(false)
      }
    }

    fetchProject()
  }, [projectId])

  // Verificar permisos solo cuando project no es null
  useEffect(() => {
    if (project && role === "leader" && !project.assignedToCurrentTeam) {
      setShouldRedirect(true)
    }
  }, [project, role])

  useEffect(() => {
    if (shouldRedirect) {
      if (project) {
        router.push(`/projects/${projectId}`)
      } else {
        router.push("/projects")
      }
    }
  }, [shouldRedirect, router, project, projectId])

  if (shouldRedirect || loading || !project) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-white">Cargando...</p>
      </div>
    )
  }

  const validateRequiredFields = () => {
    if (!generalData) return false

    // Basic required fields
    if (!generalData.name?.trim()) return false
    if (!generalData.clientId) return false
    if (!generalData.description?.trim()) return false
    if (!generalData.startDate) return false
    if (!generalData.hourlyRate || generalData.hourlyRate <= 0) return false
    if (!generalData.clientCommitment?.trim()) return false

    // Project type specific validation
    if (generalData.projectType === "Recurrente" && (!generalData.agreedHours || generalData.agreedHours <= 0)) {
      return false
    }

    if (generalData.projectType === "Contra entrega" && (!generalData.estimatedHours || generalData.estimatedHours <= 0)) {
      return false
    }

    // Contract end date required if not indefinite
    if (!generalData.isIndefiniteContract && !generalData.contractEndDate) {
      return false
    }

    return true
  }

  const handleSubmit = () => {
    if (!generalData || !project) return

    // Validate all required fields
    if (!validateRequiredFields()) {
      // You can add a toast notification here if needed
      return
    }

    // Obtener los miembros asignados
    const allMembers = getAvailableMembers()
    const assignedMembers = allMembers.filter((member) =>
      generalData.assignedMemberIds && generalData.assignedMemberIds.includes(member.id)
    )

    // Obtener los equipos asignados
    const allTeams = getAvailableTeams()
    const assignedTeams = (generalData.assignedTeamIds || [])
      .map((teamId) => {
        const team = allTeams.find((t) => t.id === teamId)
        return team ? { id: team.id, name: team.name } : null
      })
      .filter(Boolean) as Array<{ id: string; name: string }>

    // Si no hay equipos seleccionados y el usuario es líder, mantener el equipo actual
    const finalAssignedTeams = assignedTeams.length > 0 ? assignedTeams : project.assignedTeams

    // Actualizar el proyecto
    console.log('📝 [EditProject] Calling updateProject with status:', generalData.status)
    updateProject(projectId, {
      name: generalData.name,
      client: {
        id: generalData.clientId,
        name: project.client.name, // Mantener el nombre del cliente
        type: project.client.type,
      },
      description: generalData.description,
      status: generalData.status,
      startDate: generalData.startDate,
      estimatedHours: generalData.estimatedHours,
      assignedTeams: finalAssignedTeams,
      assignedMembers,
      // New fields from form
      hourlyRate: generalData.hourlyRate,
      clientCommitment: generalData.clientCommitment,
      isIndefiniteContract: generalData.isIndefiniteContract,
      contractEndDate: generalData.contractEndDate,
    })

    // Redirigir a la vista del proyecto
    router.push(`/projects/${projectId}`)
  }

  const handleUpdateEpicsStatus = (status: ProjectEpicsStatus) => {
    updateEpicsStatus(projectId, status)
  }

  const handleAddEpicsFile = (file: Omit<ProjectEpicsFile, "id">) => {
    addEpicsFile(projectId, file)
  }

  const handleRemoveEpicsFile = (fileId: number) => {
    removeEpicsFile(projectId, fileId)
  }

  const handleAddLink = (link: Omit<ProjectLink, "id">) => {
    addLink(projectId, link)
  }

  const handleRemoveLink = (linkId: number) => {
    removeLink(projectId, linkId)
  }

  const handleUpdateGoogleDriveFolder = (url: string) => {
    updateGoogleDriveFolder(projectId, url)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild className="mr-2">
            <Link href={`/projects/${projectId}`}>
              <ArrowLeft className="h-5 w-5 text-gray-400" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">Editar Proyecto</h1>
          </div>
        </div>
        <Button
          onClick={handleSubmit}
          className="bg-gux-blue hover:bg-gux-blue/90 text-white"
          disabled={!generalData || !validateRequiredFields()}
        >
          <Save className="h-4 w-4 mr-2" />
          Guardar Cambios
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gux-darkblue border-gux-blue/20">
          <TabsTrigger value="general" className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal">
            Información General
          </TabsTrigger>
          {/* Hidden for MVP - Not working yet */}
          {/* <TabsTrigger value="epics" className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal">
            Épicas y HU
          </TabsTrigger>
          <TabsTrigger value="links" className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal">
            Links de Interés
          </TabsTrigger> */}
        </TabsList>

        <TabsContent value="general">
          <Card className="border-gux-blue/20 bg-gux-darkblue">
            <CardHeader>
              <CardTitle className="text-white">Información General del Proyecto</CardTitle>
            </CardHeader>
            <CardContent>
              {generalData && <ProjectFormGeneral initialData={generalData} onDataChange={setGeneralData} />}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Hidden for MVP - Not working yet */}
        {/* <TabsContent value="epics">
          <Card className="border-gux-blue/20 bg-gux-darkblue">
            <CardHeader>
              <CardTitle className="text-white">Épicas y Historias de Usuario</CardTitle>
            </CardHeader>
            <CardContent>
              <ProjectFormEpics
                projectId={projectId}
                epicsStatus={project.epicsStatus}
                epicsFiles={project.epicsFiles}
                onUpdateEpicsStatus={handleUpdateEpicsStatus}
                onAddEpicsFile={handleAddEpicsFile}
                onRemoveEpicsFile={handleRemoveEpicsFile}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="links">
          <Card className="border-gux-blue/20 bg-gux-darkblue">
            <CardHeader>
              <CardTitle className="text-white">Links de Interés</CardTitle>
            </CardHeader>
            <CardContent>
              <ProjectFormLinks
                projectId={projectId}
                links={project.links}
                googleDriveFolder={project.googleDriveFolder}
                onAddLink={handleAddLink}
                onRemoveLink={handleRemoveLink}
                onUpdateGoogleDriveFolder={handleUpdateGoogleDriveFolder}
              />
            </CardContent>
          </Card>
        </TabsContent> */}
      </Tabs>
    </div>
  )
}
