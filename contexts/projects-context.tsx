"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { useSession } from "next-auth/react"
import { useToast } from "@/components/ui/use-toast"

// Tipos para los proyectos
export type ProjectStatus = "active" | "done" | "paused" | "cancelled"

// Tipos para paginación
export interface PaginationInfo {
  total: number
  limit: number
  offset: number
  currentPage: number
  totalPages: number
  hasMore: boolean
  hasPrevious: boolean
  startResult: number
  endResult: number
  resultText: string
  searchApplied: boolean
  statusFilter: string
  sortBy: string
  sortOrder: string
}

export interface ProjectDocument {
  id: number
  name: string
  type: string
  url: string
  uploadedBy: string
  uploadDate: string
  size: string
}

export interface ProjectEpicsFile {
  id: number
  name: string
  type: string // "excel" | "csv"
  url: string
  uploadedBy: string
  uploadDate: string
  size: string
}

export interface ProjectEpicsStatus {
  hasEpics: boolean
  noEpicsReason: "product-discovery" | "not-defined" | null
}

export interface ProjectLink {
  id: number
  title: string
  url: string
  description: string
  type: "figma" | "github" | "notion" | "trello" | "discord" | "other"
}

export interface TeamMember {
  id: number
  name: string
  role: string
  email: string
}

export interface Project {
  id: string
  name: string
  slug?: string
  client: {
    id: string
    name: string
    slug?: string
  }
  description?: string
  status: ProjectStatus
  type?: string
  cost?: number
  project_value?: number
  currency?: string
  estimated_hours: number
  monthly_hours?: number
  team?: {
    id: string
    name: string
    lider?: {
      id: string
      name: string
      email: string
    }
  }
  members: Array<{
    id: string
    user: {
      id: string
      name: string
      email: string
      valor_hora: number | null
    }
    project_role: string
  }>
  tasks_count?: number
  members_count?: number
  hours_count?: number
  created_at: string
  updated_at: string
  // Deprecated fields for compatibility with legacy components
  assignedTeams?: Array<{ id: number; name: string }>
  assignedMembers?: TeamMember[]
  documents?: ProjectDocument[]
  epicsStatus?: ProjectEpicsStatus
  epicsFiles?: ProjectEpicsFile[]
  links?: ProjectLink[]
  googleDriveFolder?: string
  roadmap?: string
  assignedToCurrentUser?: boolean
  assignedToCurrentTeam?: boolean
  startDate?: string
  endDate?: string | null
}

const loadProjectsFromAPI = async (): Promise<{ projects: Project[], pagination: any }> => {
  try {
    // Load all projects - API already sorts with active projects first (estado: 'asc' means active first)
    const response = await fetch('/api/projects?limit=25')
    if (response.ok) {
      const data = await response.json()
      console.log('✅ [ProjectsContext] Loaded projects from API:', data.projects?.length || 0, 'total (including all statuses)')
      return {
        projects: data.projects || [],
        pagination: data.pagination
      }
    } else {
      console.error('❌ [ProjectsContext] API error:', response.status, response.statusText)
    }
  } catch (error) {
    console.error('❌ [ProjectsContext] Error loading projects:', error)
  }
  return { projects: [], pagination: null }
}

// No mock data - using only real API data

// Tipos para el contexto
interface ProjectsContextType {
  projects: Project[]
  teams: { id: string; name: string }[]
  pagination: PaginationInfo | null
  loading: boolean
  addProject: (projectData: {
    name: string
    description?: string
    status?: ProjectStatus
    type?: string
    cost?: number
    project_value?: number
    currency?: string
    estimated_hours?: number
    monthly_hours?: number
    client_id: string
    team_id?: string
  }) => Promise<Project>
  updateProject: (id: string, project: Partial<Project>) => void
  getProjectById: (id: string) => Project | undefined
  addDocument: (projectId: string, document: Omit<ProjectDocument, "id">) => void
  removeDocument: (projectId: string, documentId: number) => void
  updateEpicsStatus: (projectId: string, status: ProjectEpicsStatus) => void
  addEpicsFile: (projectId: string, file: Omit<ProjectEpicsFile, "id">) => void
  removeEpicsFile: (projectId: string, fileId: number) => void
  addLink: (projectId: string, link: Omit<ProjectLink, "id">) => void
  removeLink: (projectId: string, linkId: number) => void
  updateGoogleDriveFolder: (projectId: string, url: string) => void
  getAvailableTeams: () => { id: string; name: string }[]
  getAvailableMembers: () => TeamMember[]
  reloadTeams: () => Promise<void>
}

const ProjectsContext = createContext<ProjectsContextType | undefined>(undefined)

// Teams will be loaded from API

// Datos de miembros disponibles
const availableMembers: TeamMember[] = [
  { id: 1, name: "Ana García", role: "Líder", email: "ana@gux.com" },
  { id: 2, name: "Carlos López", role: "Desarrollador", email: "carlos@gux.com" },
  { id: 3, name: "Elena Martínez", role: "Diseñadora", email: "elena@gux.com" },
  { id: 4, name: "Juan Pérez", role: "Líder", email: "juan@gux.com" },
  { id: 5, name: "Roberto Gómez", role: "Desarrollador", email: "roberto@gux.com" },
  { id: 6, name: "Laura Martínez", role: "Desarrolladora", email: "laura@gux.com" },
]

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession()
  const [projects, setProjects] = useState<Project[]>([])
  const [teams, setTeams] = useState<{ id: string; name: string }[]>([])
  const [pagination, setPagination] = useState<PaginationInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  // Load teams from API
  const loadTeamsFromAPI = async () => {
    try {
      const response = await fetch('/api/teams?activo=true')
      if (response.ok) {
        const data = await response.json()
        console.log('✅ [ProjectsContext] Loaded teams from API:', data.teams?.length || 0)
        console.log('🔍 [ProjectsContext] Raw teams data:', data.teams)

        // Transform teams data to ensure compatibility with UI
        const transformedTeams = (data.teams || []).map((team: any) => ({
          id: team.id,
          name: team.name || team.nombre || 'Unknown Team' // Handle both API formats
        }))

        console.log('🔄 [ProjectsContext] Transformed teams:', transformedTeams)
        return transformedTeams
      } else {
        console.error('❌ [ProjectsContext] Teams API error:', response.status, response.statusText)
      }
    } catch (error) {
      console.error('❌ [ProjectsContext] Error loading teams:', error)
    }
    return []
  }

  // Cargar datos iniciales desde API
  useEffect(() => {
    const loadData = async () => {
      console.log('🔄 [ProjectsContext] Loading initial data...')
      try {
        const [apiProjectsData, apiTeams] = await Promise.all([
          loadProjectsFromAPI(),
          loadTeamsFromAPI()
        ])

        console.log('✅ [ProjectsContext] Loaded projects from API:', apiProjectsData.projects.length)
        console.log('✅ [ProjectsContext] Loaded teams from API:', apiTeams.length)

        setProjects(apiProjectsData.projects)
        setPagination(apiProjectsData.pagination)
        setTeams(apiTeams)
      } catch (error) {
        console.error('❌ [ProjectsContext] Error loading data:', error)
        // Don't set empty arrays on error - keep trying
        if (projects.length === 0) setProjects([])
        if (teams.length === 0) setTeams([])
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  // Monitor session changes and reload teams when user becomes authenticated
  useEffect(() => {
    console.log('🎯 [ProjectsContext] Session status changed:', status)
    console.log('🎯 [ProjectsContext] Session user role:', session?.user?.role)

    if (status === 'authenticated' && session?.user?.role && (session.user.role === 'ADMIN' || session.user.role === 'SUPER_ADMIN')) {
      console.log('🔄 [ProjectsContext] User authenticated as admin, reloading teams...')
      reloadTeams()
    }
  }, [status, session?.user?.role])

  // Reload teams when we need fresh data (e.g., session changes)
  const reloadTeams = async () => {
    try {
      console.log('🔄 [ProjectsContext] Reloading teams...')
      const apiTeams = await loadTeamsFromAPI()
      console.log('✅ [ProjectsContext] Reloaded teams:', apiTeams.length)
      setTeams(apiTeams)
    } catch (error) {
      console.error('❌ [ProjectsContext] Error reloading teams:', error)
    }
  }

  // Añadir un nuevo proyecto
  const addProject = async (
    projectData: {
      name: string
      description?: string
      status?: ProjectStatus
      type?: string
      cost?: number
      project_value?: number
      currency?: string
      estimated_hours?: number
      monthly_hours?: number
      client_id: string
      team_id?: string
      // New fields from project form
      start_date?: string
      hourly_rate?: number
      client_commitment?: string
      indefinite_contract?: boolean
      contract_end_date?: string
      agreed_hours?: number
      tentative_end_date?: string
    }
  ) => {
    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: projectData.name,
          descripcion: projectData.description,
          estado: translateStatusToApi(projectData.status) || 'active',
          tipo: projectData.type || 'fixed',
          costo: projectData.cost,
          valor_proyecto: projectData.project_value,
          moneda: projectData.currency || 'CLP',
          horas_estimadas: projectData.estimated_hours,
          horas_mensuales: projectData.monthly_hours || projectData.agreed_hours,
          cliente_id: projectData.client_id,
          equipo_id: projectData.team_id,
          // New fields from project form
          fecha_inicio: projectData.start_date,
          valor_hora: projectData.hourly_rate,
          compromiso_cliente: projectData.client_commitment,
          contrato_indefinido: projectData.indefinite_contract,
          fecha_fin_contrato: projectData.contract_end_date || projectData.tentative_end_date,
        })
      })

      if (response.ok) {
        const data = await response.json()
        const newProject = data.project
        
        // Add the new project to the current list
        setProjects(prev => [...prev, newProject])
        
        console.log('✅ [ProjectsContext] Project created:', newProject.name)
        
        toast({
          title: "Proyecto creado",
          description: `${projectData.name} ha sido creado correctamente.`,
          className: "bg-gux-darkblue border-gux-blue/30 text-white",
        })
        
        return newProject
      } else {
        throw new Error('Error al crear proyecto')
      }
    } catch (error) {
      console.error('Error creating project:', error)
      toast({
        title: "Error",
        description: "No se pudo crear el proyecto.",
        variant: "destructive"
      })
      throw error
    }
  }

  // Helper function to translate Spanish status to English
  const translateStatusToApi = (status?: string): string | undefined => {
    if (!status) return undefined
    const statusMap: { [key: string]: string } = {
      'Activo': 'active',
      'Inactivo': 'paused',
      'Completado': 'done',
      'Cancelado': 'cancelled'
    }
    return statusMap[status] || status
  }

  // Actualizar un proyecto existente
  const updateProject = async (
    id: string,
    projectData: {
      name?: string
      description?: string
      status?: string
      startDate?: string
      client?: { id: string; name: string; type: string }
      estimatedHours?: number
      assignedTeams?: Array<{ id: string; name: string }>
      assignedMembers?: any[]
      // New fields
      hourlyRate?: number
      clientCommitment?: string
      isIndefiniteContract?: boolean
      contractEndDate?: string
    }
  ) => {
    try {
      console.log('🔄 [UpdateProject Context] Called with status:', projectData.status)
      console.log('🔄 [UpdateProject Context] Translated status:', translateStatusToApi(projectData.status))

      // Get team ID from assignedTeams (use first team)
      const teamId = projectData.assignedTeams && projectData.assignedTeams.length > 0
        ? projectData.assignedTeams[0].id
        : undefined

      const response = await fetch(`/api/projects/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: projectData.name,
          descripcion: projectData.description,
          estado: translateStatusToApi(projectData.status),
          fecha_inicio: projectData.startDate,
          horas_estimadas: projectData.estimatedHours,
          cliente_id: projectData.client?.id,
          equipo_id: teamId,
          // New fields
          valor_hora: projectData.hourlyRate,
          compromiso_cliente: projectData.clientCommitment,
          contrato_indefinido: projectData.isIndefiniteContract,
          fecha_fin_contrato: projectData.contractEndDate,
        })
      })

      if (response.ok) {
        const data = await response.json()

        // Update local state with API response
        setProjects(projects.map((project) =>
          project.id === id
            ? { ...project, ...projectData }
            : project
        ))

        toast({
          title: "Proyecto actualizado",
          description: "Los cambios han sido guardados correctamente.",
          className: "bg-gux-darkblue border-gux-blue/30 text-white",
        })

        return data.project
      } else {
        const errorData = await response.json()
        console.error('❌ [UpdateProject] API Error:', response.status, errorData)
        console.error('❌ [UpdateProject] Request payload:', {
          nombre: projectData.name,
          descripcion: projectData.description,
          estado: translateStatusToApi(projectData.status),
          original_status: projectData.status,
          fecha_inicio: projectData.startDate,
          horas_estimadas: projectData.estimatedHours,
          cliente_id: projectData.client?.id,
          equipo_id: projectData.assignedTeams?.[0]?.id,
          valor_hora: projectData.hourlyRate,
          compromiso_cliente: projectData.clientCommitment,
          contrato_indefinido: projectData.isIndefiniteContract,
          fecha_fin_contrato: projectData.contractEndDate,
        })
        throw new Error(`Error ${response.status}: ${errorData.error || 'Error al actualizar el proyecto'}`)
      }
    } catch (error) {
      console.error('Error updating project:', error)
      toast({
        title: "Error",
        description: "No se pudo actualizar el proyecto. Inténtalo de nuevo.",
        className: "bg-red-900 border-red-700 text-white",
      })
      throw error
    }
  }

  // Obtener un proyecto por su ID
  const getProjectById = (id: string) => {
    return projects.find((project) => project.id === id)
  }

  // Añadir un documento a un proyecto
  const addDocument = (projectId: string, document: Omit<ProjectDocument, "id">) => {
    setProjects(
      projects.map((project) => {
        if (project.id === projectId) {
          const newDocId = project.documents && project.documents.length > 0 ? Math.max(...project.documents.map((d) => d.id)) + 1 : 1

          return {
            ...project,
            documents: [...(project.documents || []), { ...document, id: newDocId }],
          }
        }
        return project
      }),
    )

    toast({
      title: "Documento añadido",
      description: `${document.name} ha sido añadido correctamente.`,
      className: "bg-gux-darkblue border-gux-blue/30 text-white",
    })
  }

  // Eliminar un documento de un proyecto
  const removeDocument = (projectId: string, documentId: number) => {
    setProjects(
      projects.map((project) => {
        if (project.id === projectId) {
          return {
            ...project,
            documents: (project.documents || []).filter((doc) => doc.id !== documentId),
          }
        }
        return project
      }),
    )

    toast({
      title: "Documento eliminado",
      description: "El documento ha sido eliminado correctamente.",
      className: "bg-gux-darkblue border-gux-blue/30 text-white",
    })
  }

  // Actualizar el estado de Épicas y HU de un proyecto
  const updateEpicsStatus = (projectId: string, status: ProjectEpicsStatus) => {
    setProjects(
      projects.map((project) => {
        if (project.id === projectId) {
          return {
            ...project,
            epicsStatus: status,
          }
        }
        return project
      }),
    )

    toast({
      title: "Estado de Épicas actualizado",
      description: "El estado de Épicas y HU ha sido actualizado correctamente.",
      className: "bg-gux-darkblue border-gux-blue/30 text-white",
    })
  }

  // Añadir un archivo de Épicas y HU a un proyecto
  const addEpicsFile = (projectId: string, file: Omit<ProjectEpicsFile, "id">) => {
    setProjects(
      projects.map((project) => {
        if (project.id === projectId) {
          const newFileId = project.epicsFiles && project.epicsFiles.length > 0 ? Math.max(...project.epicsFiles.map((f) => f.id)) + 1 : 1

          return {
            ...project,
            epicsFiles: [...(project.epicsFiles || []), { ...file, id: newFileId }],
          }
        }
        return project
      }),
    )

    toast({
      title: "Archivo de Épicas añadido",
      description: `${file.name} ha sido añadido correctamente.`,
      className: "bg-gux-darkblue border-gux-blue/30 text-white",
    })
  }

  // Eliminar un archivo de Épicas y HU de un proyecto
  const removeEpicsFile = (projectId: string, fileId: number) => {
    setProjects(
      projects.map((project) => {
        if (project.id === projectId) {
          return {
            ...project,
            epicsFiles: (project.epicsFiles || []).filter((file) => file.id !== fileId),
          }
        }
        return project
      }),
    )

    toast({
      title: "Archivo de Épicas eliminado",
      description: "El archivo ha sido eliminado correctamente.",
      className: "bg-gux-darkblue border-gux-blue/30 text-white",
    })
  }

  // Añadir un enlace a un proyecto
  const addLink = (projectId: string, link: Omit<ProjectLink, "id">) => {
    setProjects(
      projects.map((project) => {
        if (project.id === projectId) {
          const newLinkId = project.links && project.links.length > 0 ? Math.max(...project.links.map((l) => l.id)) + 1 : 1

          return {
            ...project,
            links: [...(project.links || []), { ...link, id: newLinkId }],
          }
        }
        return project
      }),
    )

    toast({
      title: "Enlace añadido",
      description: `${link.title} ha sido añadido correctamente.`,
      className: "bg-gux-darkblue border-gux-blue/30 text-white",
    })
  }

  // Eliminar un enlace de un proyecto
  const removeLink = (projectId: string, linkId: number) => {
    setProjects(
      projects.map((project) => {
        if (project.id === projectId) {
          return {
            ...project,
            links: (project.links || []).filter((link) => link.id !== linkId),
          }
        }
        return project
      }),
    )

    toast({
      title: "Enlace eliminado",
      description: "El enlace ha sido eliminado correctamente.",
      className: "bg-gux-darkblue border-gux-blue/30 text-white",
    })
  }

  // Actualizar la carpeta de Google Drive de un proyecto
  const updateGoogleDriveFolder = (projectId: string, url: string) => {
    setProjects(
      projects.map((project) => {
        if (project.id === projectId) {
          return {
            ...project,
            googleDriveFolder: url,
          }
        }
        return project
      }),
    )

    toast({
      title: "Carpeta de Google Drive actualizada",
      description: "La carpeta de Google Drive ha sido actualizada correctamente.",
      className: "bg-gux-darkblue border-gux-blue/30 text-white",
    })
  }

  // Obtener equipos disponibles
  const getAvailableTeams = () => {
    return teams
  }

  // Obtener miembros disponibles
  const getAvailableMembers = () => {
    return availableMembers
  }

  return (
    <ProjectsContext.Provider
      value={{
        projects,
        teams,
        pagination,
        loading,
        addProject,
        updateProject,
        getProjectById,
        addDocument,
        removeDocument,
        updateEpicsStatus,
        addEpicsFile,
        removeEpicsFile,
        addLink,
        removeLink,
        updateGoogleDriveFolder,
        getAvailableTeams,
        getAvailableMembers,
        reloadTeams,
      }}
    >
      {children}
    </ProjectsContext.Provider>
  )
}

export function useProjects() {
  const context = useContext(ProjectsContext)
  if (context === undefined) {
    throw new Error("useProjects must be used within a ProjectsProvider")
  }
  return context
}
