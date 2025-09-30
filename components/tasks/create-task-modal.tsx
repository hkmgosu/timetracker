"use client"

import { useState, useEffect, useMemo } from "react"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useUser } from "@/contexts/user-context"
import { useProjects } from "@/contexts/projects-context"
import { useTimeEntries } from "@/contexts/time-entries-new"
import { useToast } from "@/components/ui/use-toast"
import { Loader2 } from "lucide-react"

// Activity types matching the API schema and reports module
const ACTIVITY_TYPES = [
  { id: "development", name: "Desarrollo" },
  { id: "design", name: "Diseño" },
  { id: "testing", name: "Testing" },
  { id: "documentation", name: "Documentación" },
  { id: "management", name: "Gestión" },
  { id: "research", name: "Investigación" },
  { id: "meeting", name: "Reunión" },
  { id: "incident-resolution", name: "Resolución de incidentes" },
  { id: "warranty", name: "Garantía" },
]

// Priority levels
const PRIORITY_LEVELS = [
  { value: 1, label: "Muy Baja" },
  { value: 2, label: "Baja" },
  { value: 3, label: "Media" },
  { value: 4, label: "Alta" },
  { value: 5, label: "Muy Alta" },
]

interface CreateTaskModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateTaskModal({ open, onOpenChange }: CreateTaskModalProps) {
  const { role, user } = useUser()
  const { data: session, status } = useSession()
  const { projects } = useProjects()
  const { createTask, createTimeEntry } = useTimeEntries()
  const { toast } = useToast()
  
  const [selectedProject, setSelectedProject] = useState("")
  const [taskName, setTaskName] = useState("")
  const [taskDescription, setTaskDescription] = useState("")
  const [estimatedHours, setEstimatedHours] = useState("")
  const [activityType, setActivityType] = useState("")
  const [priority, setPriority] = useState(3)
  const [selectedClient, setSelectedClient] = useState("")
  const [startDate, setStartDate] = useState("")
  const [dueDate, setDueDate] = useState("")
  const [billable, setBillable] = useState(true)
  const [loading, setLoading] = useState(false)

  // Get unique clients from projects
  const clients = projects.reduce((acc: any[], project) => {
    if (!acc.find(c => c.id === project.client?.id)) {
      acc.push({
        id: project.client?.id,
        name: project.client?.name
      })
    }
    return acc
  }, [])

  // Filter projects by selected client (optimized with useMemo to prevent freezing)
  const availableProjects = useMemo(() => {
    return selectedClient && selectedClient !== "all"
      ? projects.filter(project => project.client?.id === selectedClient && project.status === "active")
      : projects.filter(project => project.status === "active")
  }, [selectedClient, projects])

  // Validate form
  const isFormValid =
    selectedProject !== "" &&
    taskName.trim() !== "" &&
    estimatedHours.trim() !== "" &&
    activityType !== ""

  // Reset form
  const resetForm = () => {
    setSelectedClient("all")
    setSelectedProject("")
    setTaskName("")
    setTaskDescription("")
    setEstimatedHours("")
    setActivityType("")
    setPriority(3)
    setStartDate("")
    setDueDate("")
    setBillable(true)
  }

  // Handle modal close
  const handleClose = () => {
    resetForm()
    onOpenChange(false)
  }

  // Handle task creation
  const handleCreateTask = async () => {
    if (!isFormValid) return

    setLoading(true)
    try {
      const selectedProjectData = projects.find(p => p.id === selectedProject)
      
      const taskData = {
        nombre: taskName,
        descripcion: taskDescription,
        estado: 'active',
        prioridad: priority,
        horas_estimadas: parseFloat(estimatedHours) || 0,
        facturable: billable,
        proyecto_id: selectedProject,
        propietario_id: user?.id, // Required by API - assign to current user
        actividad_tipo: activityType, // Important business logic field
        fecha_inicio: startDate ? new Date(startDate).toISOString() : undefined,
        fecha_vencimiento: dueDate ? new Date(dueDate).toISOString() : undefined,
      }

      // Validate required fields before sending - use session directly
      if (status !== 'authenticated' || !session?.user?.id) {
        throw new Error('Usuario no encontrado. Por favor, vuelve a iniciar sesión.');
      }

      if (!selectedProject) {
        throw new Error('Debe seleccionar un proyecto.');
      }

      if (!taskName.trim()) {
        throw new Error('El nombre de la tarea es requerido.');
      }

      // Debug logging (simplified to prevent performance issues)
      console.log('🔍 [Frontend] Creating task for project:', selectedProject);
      console.log('🔍 [Frontend] Task data:', taskData);

      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(taskData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Error creating task')
      }

      const result = await response.json()
      
      toast({
        title: "¡Tarea creada exitosamente!",
        description: `La tarea "${taskName}" ha sido creada para el proyecto ${selectedProjectData?.name}.`,
        className: "border-gux-blue/20 bg-gux-darkblue text-white",
      })

      // Close modal and reset form
      handleClose()
      
      // Optionally refresh tasks list if there's a refresh function available
      // This would be handled by the parent component or context

    } catch (error) {
      console.error('Error creating task:', error)
      toast({
        title: "Error al crear la tarea",
        description: error instanceof Error ? error.message : "Ocurrió un error inesperado",
        variant: "destructive",
        className: "border-red-500/20 bg-gux-darkblue text-white",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px] bg-gux-navy border-gux-blue/30" data-testid="create-task-modal">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-white">Nueva Tarea</DialogTitle>
          <DialogDescription className="text-gray-300">Crea una nueva tarea asociada a un proyecto</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="client" className="text-gray-200">
                Cliente
              </Label>
              <Select
                value={selectedClient}
                onValueChange={(value) => {
                  setSelectedClient(value)
                  setSelectedProject("") // Reset project when client changes
                }}
              >
                <SelectTrigger id="client" className="bg-gux-navy border-gux-blue/30 text-white">
                  <SelectValue placeholder="Seleccionar cliente" />
                </SelectTrigger>
                <SelectContent className="bg-gux-navy border-gux-blue/30 text-white">
                  <SelectItem value="all">Todos los clientes</SelectItem>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="project" className="text-gray-200">
                Proyecto <span className="text-red-500">*</span>
              </Label>
              <Select
                value={selectedProject}
                onValueChange={setSelectedProject}
              >
                <SelectTrigger id="project" className="bg-gux-navy border-gux-blue/30 text-white" data-testid="project-selector">
                  <SelectValue placeholder="Seleccionar proyecto" />
                </SelectTrigger>
                <SelectContent className="bg-gux-navy border-gux-blue/30 text-white">
                  {availableProjects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      <div className="flex flex-col">
                        <span>{project.name}</span>
                        <span className="text-xs text-gray-400">{project.client?.name}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-name" className="text-gray-200">
              Nombre de la Tarea <span className="text-red-500">*</span>
            </Label>
            <Input
              id="task-name"
              name="name"
              placeholder="Ej: Desarrollo de funcionalidad de login"
              className="bg-gux-navy border-gux-blue/30 text-white"
              value={taskName}
              onChange={(e) => setTaskName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-description" className="text-gray-200">
              Descripción
            </Label>
            <Textarea
              id="task-description"
              name="description"
              placeholder="Describe brevemente la tarea y sus objetivos"
              className="bg-gux-navy border-gux-blue/30 text-white"
              value={taskDescription}
              onChange={(e) => setTaskDescription(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="estimated-hours" className="text-gray-200">
                Horas Estimadas <span className="text-red-500">*</span>
              </Label>
              <Input
                id="estimated-hours"
                name="estimated_hours"
                type="number"
                min="0.5"
                step="0.5"
                className="bg-gux-navy border-gux-blue/30 text-white"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="activity-type" className="text-gray-200">
                Tipo de Actividad <span className="text-red-500">*</span>
              </Label>
              <Select value={activityType} onValueChange={setActivityType}>
                <SelectTrigger id="activity-type" className="bg-gux-navy border-gux-blue/30 text-white">
                  <SelectValue placeholder="Seleccionar tipo" />
                </SelectTrigger>
                <SelectContent className="bg-gux-navy border-gux-blue/30 text-white">
                  {ACTIVITY_TYPES.map((type) => (
                    <SelectItem key={type.id} value={type.id}>
                      {type.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority" className="text-gray-200">
                Prioridad
              </Label>
              <Select value={priority.toString()} onValueChange={(value) => setPriority(parseInt(value))}>
                <SelectTrigger id="priority" className="bg-gux-navy border-gux-blue/30 text-white" data-testid="priority-selector">
                  <SelectValue placeholder="Seleccionar prioridad" />
                </SelectTrigger>
                <SelectContent className="bg-gux-navy border-gux-blue/30 text-white">
                  {PRIORITY_LEVELS.map((level) => (
                    <SelectItem key={level.value} value={level.value.toString()}>
                      {level.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-gray-200">Facturable</Label>
            <Select value={billable.toString()} onValueChange={(value) => setBillable(value === 'true')}>
              <SelectTrigger className="bg-gux-navy border-gux-blue/30 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gux-navy border-gux-blue/30 text-white">
                <SelectItem value="true">Sí, es facturable</SelectItem>
                <SelectItem value="false">No facturable</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="start-date" className="text-gray-200">
                Fecha de Inicio
              </Label>
              <Input
                id="start-date"
                type="date"
                className="bg-gux-navy border-gux-blue/30 text-white"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="due-date" className="text-gray-200">
                Fecha de Vencimiento
              </Label>
              <Input
                id="due-date"
                type="date"
                className="bg-gux-navy border-gux-blue/30 text-white"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={loading}
            className="border-gux-blue/30 text-white hover:bg-gux-blue/10"
          >
            Cancelar
          </Button>
          <Button
            className="bg-gradient-to-r from-gux-blue to-gux-teal hover:from-gux-teal hover:to-gux-blue text-white font-medium"
            disabled={!isFormValid || loading}
            onClick={handleCreateTask}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creando...
              </>
            ) : (
              "Crear Tarea"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
