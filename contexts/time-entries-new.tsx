"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { useToast } from "@/components/ui/use-toast"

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

// Types for time entries
export interface TimeEntry {
  id: string
  duracion: number // Duration in seconds
  fecha: string // Date string (YYYY-MM-DD)
  descripcion?: string
  usuario_id: string
  tarea_id: string
  proyecto_id: string
  organizacion_id: string
  created_at: string
  updated_at: string
  // Relations
  usuario: {
    id: string
    nombre: string
    apellido: string
    email: string
  }
  proyecto: {
    id: string
    nombre: string
    cliente: {
      id: string
      nombre: string
    }
  }
  tarea: {
    id: string
    nombre: string
    estado: string
  }
}

export interface Task {
  id: string
  nombre: string
  descripcion?: string
  estado: string
  horas_estimadas: number
  proyecto_id: string
  propietario_id: string
}

const loadTimeEntriesFromAPI = async (): Promise<TimeEntry[]> => {
  try {
    console.log('🔄 [NEW_TimeEntriesContext] Loading time entries from API...')
    const response = await fetch('/api/time-entries?limit=100')
    console.log('🔄 [NEW_TimeEntriesContext] Response status:', response.status)
    if (response.ok) {
      const data = await response.json()
      console.log('🔄 [NEW_TimeEntriesContext] API Response:', { 
        time_entries_count: data.time_entries?.length || 0,
        raw_data_keys: Object.keys(data)
      })
      const timeEntries = data.time_entries || []
      
      if (timeEntries.length === 0) {
        return []
      }
      
      // Transform API response to match expected interface
      try {
        const transformed = timeEntries.map((entry: any) => {
          return {
            id: entry.id,
            duracion: entry.duration_seconds,
            fecha: entry.date,
            descripcion: entry.description,
            usuario_id: entry.user.id,
            tarea_id: entry.task.id,
            proyecto_id: entry.project.id,
            organizacion_id: '', // Not provided in API response
            created_at: entry.created_at,
            updated_at: entry.updated_at,
            // Relations
            usuario: {
              id: entry.user.id,
              nombre: entry.user.name.split(' ')[0] || entry.user.name,
              apellido: entry.user.name.split(' ').slice(1).join(' ') || '',
              email: entry.user.email,
            },
            proyecto: {
              id: entry.project.id,
              nombre: entry.project.name,
              cliente: entry.project.client || { id: '', nombre: 'Sin cliente' }
            },
            tarea: {
              id: entry.task.id,
              nombre: entry.task.name,
              estado: 'active', // Default since not provided
            }
          }
        })
        return transformed
      } catch (transformError) {
        console.error('❌ [NEW_TimeEntriesContext] Error transforming data:', transformError)
        return []
      }
    } else {
      console.error('❌ [NEW_TimeEntriesContext] API error:', response.status, response.statusText)
    }
  } catch (error) {
    console.error('❌ [NEW_TimeEntriesContext] Error loading time entries:', error)
  }
  return []
}

const loadTasksFromAPI = async (): Promise<{ tasks: Task[], pagination: PaginationInfo | null }> => {
  try {
    console.log('🔄 [NEW_TimeEntriesContext] Loading tasks from API...')
    const response = await fetch('/api/tasks?limit=25')
    console.log('🔄 [NEW_TimeEntriesContext] Tasks response status:', response.status)
    if (response.ok) {
      const data = await response.json()
      console.log('🔄 [NEW_TimeEntriesContext] Tasks API Response:', {
        tasks_count: data.tasks?.length || data.data?.length || data.length || 0,
        pagination: data.pagination,
        raw_data_keys: Object.keys(data),
        first_task: data.tasks?.[0] || data.data?.[0] || data[0] || 'No task'
      })
      const tasks = data.tasks || data.data || data || []

      // Transform API response to match expected Task interface
      const transformedTasks = tasks.map((task: any) => ({
        id: task.id,
        nombre: task.name,                    // API returns "name", interface expects "nombre"
        descripcion: task.description,        // API returns "description"
        estado: task.status,                  // API returns "status", interface expects "estado"
        horas_estimadas: task.estimated_hours || 0,  // API returns "estimated_hours"
        proyecto_id: task.project?.id || '',
        propietario_id: task.owner?.id || ''
      }))

      return {
        tasks: transformedTasks,
        pagination: data.pagination || null
      }
    } else {
      console.error('❌ [NEW_TimeEntriesContext] Tasks API error:', response.status, response.statusText)
    }
  } catch (error) {
    console.error('❌ [NEW_TimeEntriesContext] Error loading tasks:', error)
  }
  return { tasks: [], pagination: null }
}

// Context types
interface TimeEntriesContextType {
  timeEntries: TimeEntry[]
  tasks: Task[]
  tasksPagination: PaginationInfo | null
  loading: boolean
  createTimeEntry: (entryData: {
    duracion: number
    fecha: string
    descripcion?: string
    tarea_id: string
    proyecto_id: string
  }) => Promise<TimeEntry>
  createTask: (taskData: {
    nombre: string
    descripcion?: string
    horas_estimadas: number
    proyecto_id: string
  }) => Promise<Task>
  getTimeEntriesByProject: (projectId: string) => TimeEntry[]
  getTasksByProject: (projectId: string) => Task[]
}

const TimeEntriesContext = createContext<TimeEntriesContextType | undefined>(undefined)

export function TimeEntriesProvider({ children }: { children: ReactNode }) {
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [tasksPagination, setTasksPagination] = useState<PaginationInfo | null>(null)
  const [loading, setLoading] = useState(true)
  
  
  let toast: any = null
  try {
    const toastResult = useToast()
    toast = toastResult.toast
  } catch (error) {
    console.error('❌ [NEW_TimeEntriesProvider] Error getting toast:', error)
  }


  // Load data from APIs - load immediately without session dependency
  useEffect(() => {
    
    // Load data immediately - API handles auth
    
    const loadData = async () => {
      try {
        setLoading(true)
        const [apiTimeEntries, apiTasksData] = await Promise.all([
          loadTimeEntriesFromAPI(),
          loadTasksFromAPI()
        ])


        console.log('✅ [NEW_TimeEntriesContext] Setting state:', {
          timeEntries: apiTimeEntries.length,
          tasks: apiTasksData.tasks.length,
          pagination: apiTasksData.pagination,
          firstTimeEntry: apiTimeEntries[0] ? { id: apiTimeEntries[0].id, tarea: apiTimeEntries[0].tarea?.nombre } : null
        })
        setTimeEntries(apiTimeEntries)
        setTasks(apiTasksData.tasks)
        setTasksPagination(apiTasksData.pagination)
      } catch (error) {
        console.error('❌ [NEW_TimeEntriesContext] Error loading data:', error)
        setTimeEntries([])
        setTasks([])
      } finally {
        setLoading(false)
      }
    }
    
    loadData()
  }, [])

  // Create new time entry
  const createTimeEntry = async (entryData: {
    duracion: number
    fecha: string
    descripcion?: string
    tarea_id: string
    proyecto_id: string
  }) => {
    try {
      const response = await fetch('/api/time-entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          duracion: entryData.duracion,
          fecha: entryData.fecha,
          descripcion: entryData.descripcion,
          tarea_id: entryData.tarea_id,
          proyecto_id: entryData.proyecto_id,
        })
      })

      if (response.ok) {
        const data = await response.json()
        const newEntry = data.timeEntry
        
        // Add the new entry to the current list
        setTimeEntries(prev => [newEntry, ...prev])
        
        
        toast({
          title: "Horas registradas",
          description: `Se registraron ${(entryData.duracion / 3600).toFixed(1)} horas correctamente.`,
          className: "bg-gux-darkblue border-gux-blue/30 text-white",
        })
        
        return newEntry
      } else {
        throw new Error('Error al registrar horas')
      }
    } catch (error) {
      console.error('Error creating time entry:', error)
      toast({
        title: "Error",
        description: "No se pudo registrar las horas.",
        variant: "destructive"
      })
      throw error
    }
  }

  // Create new task
  const createTask = async (taskData: {
    nombre: string
    descripcion?: string
    horas_estimadas: number
    proyecto_id: string
  }) => {
    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: taskData.nombre,
          descripcion: taskData.descripcion || '',
          horas_estimadas: taskData.horas_estimadas,
          proyecto_id: taskData.proyecto_id,
          estado: 'active',
          prioridad: 3, // Default priority
          facturable: true, // Default billable
          propietario_id: null, // Will be set to current user by API
          actividad_tipo: 'development', // Default activity type
        })
      })

      if (response.ok) {
        const data = await response.json()
        const newTask = data.task
        
        // Add the new task to the current list
        setTasks(prev => [...prev, newTask])
        
        
        toast({
          title: "Tarea creada",
          description: `${taskData.nombre} ha sido creada correctamente.`,
          className: "bg-gux-darkblue border-gux-blue/30 text-white",
        })
        
        return newTask
      } else {
        throw new Error('Error al crear tarea')
      }
    } catch (error) {
      console.error('Error creating task:', error)
      toast({
        title: "Error",
        description: "No se pudo crear la tarea.",
        variant: "destructive"
      })
      throw error
    }
  }

  // Helper functions
  const getTimeEntriesByProject = (projectId: string) => {
    return timeEntries.filter(entry => entry.proyecto_id === projectId)
  }

  const getTasksByProject = (projectId: string) => {
    return tasks.filter(task => task.proyecto_id === projectId)
  }

  return (
    <TimeEntriesContext.Provider
      value={{
        timeEntries,
        tasks,
        tasksPagination,
        loading,
        createTimeEntry,
        createTask,
        getTimeEntriesByProject,
        getTasksByProject,
      }}
    >
      {children}
    </TimeEntriesContext.Provider>
  )
}

export function useTimeEntries() {
  const context = useContext(TimeEntriesContext)
  if (context === undefined) {
    throw new Error("useTimeEntries must be used within a TimeEntriesProvider")
  }
  return context
}