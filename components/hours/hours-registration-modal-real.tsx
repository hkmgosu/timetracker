"use client"

import type React from "react"
import { useState, useMemo } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Calendar, Check, Code, FileText, Lightbulb, PenTool, Settings, ArrowLeft, Plus, Clock, AlertTriangle, Shield } from 'lucide-react'
import { useProjects } from "@/contexts/projects-context"
import { useTimeEntries } from "@/contexts/time-entries-new"

// Activity types with Spanish labels
const activityTypes = [
  { id: "development", name: "Desarrollo", icon: Code },
  { id: "design", name: "Diseño", icon: PenTool },
  { id: "testing", name: "Testing", icon: Check },
  { id: "documentation", name: "Documentación", icon: FileText },
  { id: "management", name: "Gestión", icon: Settings },
  { id: "research", name: "Investigación", icon: Lightbulb },
  { id: "meeting", name: "Reunión", icon: Calendar },
  { id: "incident-resolution", name: "Resolución de incidentes", icon: AlertTriangle },
  { id: "warranty", name: "Garantía", icon: Shield },
]

interface HoursRegistrationModalRealProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialClient?: string
  initialProject?: string
  initialDay?: string
}

export function HoursRegistrationModalReal({
  open,
  onOpenChange,
  initialClient,
  initialProject,
  initialDay,
}: HoursRegistrationModalRealProps) {
  // Estado para controlar el paso actual del wizard
  const [currentStep, setCurrentStep] = useState<"initial" | "existingTask" | "newTask" | "registerHours">("initial")

  // Contexts
  const { projects, loading: projectsLoading } = useProjects()
  const { tasks, createTimeEntry, createTask, getTasksByProject } = useTimeEntries()

  // Estados para el formulario de registro de horas
  const [selectedClient, setSelectedClient] = useState<string | null>(initialClient || null)
  const [selectedProject, setSelectedProject] = useState<string | null>(initialProject || null)
  const [selectedTask, setSelectedTask] = useState<string | null>(null)
  const [selectedActivityType, setSelectedActivityType] = useState<string | null>(null)
  const [selectedDate, setSelectedDate] = useState<string>(initialDay || new Date().toISOString().split("T")[0])
  const [hours, setHours] = useState<string>("")
  const [description, setDescription] = useState<string>("")

  // Estados para el formulario de nueva tarea
  const [newTaskName, setNewTaskName] = useState<string>("")
  const [newTaskDescription, setNewTaskDescription] = useState<string>("")
  const [newTaskEstimatedHours, setNewTaskEstimatedHours] = useState<string>("8")

  // Get unique clients from projects
  const availableClients = useMemo(() => {
    const clientsMap = new Map()
    projects.forEach(project => {
      if (project.client && !clientsMap.has(project.client.id)) {
        clientsMap.set(project.client.id, {
          id: project.client.id,
          name: project.client.name
        })
      }
    })
    return Array.from(clientsMap.values())
  }, [projects])

  // Filtrar proyectos basados en el cliente seleccionado
  const availableProjects = useMemo(() => {
    return selectedClient 
      ? projects.filter(project => project.client?.id === selectedClient)
      : []
  }, [projects, selectedClient])

  // Filtrar tareas basadas en el proyecto seleccionado
  const availableTasks = useMemo(() => {
    return selectedProject ? getTasksByProject(selectedProject) : []
  }, [selectedProject, getTasksByProject])

  // Función para manejar la creación de una nueva tarea
  const handleCreateTask = async () => {
    if (!selectedProject || !newTaskName || !newTaskEstimatedHours) return

    try {
      const newTask = await createTask({
        nombre: newTaskName,
        descripcion: newTaskDescription,
        horas_estimadas: parseInt(newTaskEstimatedHours),
        proyecto_id: selectedProject,
      })

      // Establecer la tarea recién creada como la seleccionada
      setSelectedTask(newTask.id)

      // Avanzar al paso de registro de horas
      setCurrentStep("registerHours")
    } catch (error) {
      console.error('Error creating task:', error)
    }
  }

  // Función para manejar el registro de horas
  const handleSubmitHours = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedProject || !hours || !description || !selectedActivityType) {
      return
    }

    try {
      let taskId = selectedTask

      // If we don't have a selected task, we need to create one first (new task workflow)
      if (!taskId && newTaskName && newTaskEstimatedHours) {
        console.log('Creating new task and time entry together...')
        const newTask = await createTask({
          nombre: newTaskName,
          descripcion: newTaskDescription,
          horas_estimadas: parseInt(newTaskEstimatedHours),
          proyecto_id: selectedProject,
        })
        taskId = newTask.id
        console.log('Task created:', taskId)
      }

      if (!taskId) {
        throw new Error('No task available for time entry')
      }

      const duracionSegundos = parseFloat(hours) * 3600 // Convert hours to seconds

      console.log('Creating time entry for task:', taskId)
      await createTimeEntry({
        duracion: duracionSegundos,
        fecha: selectedDate,
        descripcion: description,
        tarea_id: taskId,
        proyecto_id: selectedProject,
      })

      // Cerrar el modal y resetear el estado
      resetForm()
      onOpenChange(false)
    } catch (error) {
      console.error('Error submitting hours:', error)
    }
  }

  // Función para resetear el formulario
  const resetForm = () => {
    setCurrentStep("initial")
    setSelectedClient(initialClient || null)
    setSelectedProject(initialProject || null)
    setSelectedTask(null)
    setSelectedActivityType(null)
    setSelectedDate(initialDay || new Date().toISOString().split("T")[0])
    setHours("")
    setDescription("")
    setNewTaskName("")
    setNewTaskDescription("")
    setNewTaskEstimatedHours("8")
  }

  // Función para manejar el cierre del modal
  const handleCloseModal = () => {
    resetForm()
    onOpenChange(false)
  }

  if (projectsLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="bg-gux-darkblue border-gux-blue/30 text-white max-w-2xl" data-testid="hours-registration-modal">
          <DialogTitle className="sr-only">Registrar Horas - Cargando</DialogTitle>
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gux-blue mx-auto"></div>
              <p className="mt-2 text-gray-400">Cargando datos...</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) resetForm()
        onOpenChange(isOpen)
      }}
    >
      <DialogContent className="bg-gux-darkblue border-gux-blue/30 text-white max-w-2xl p-4 pt-6" data-testid="hours-registration-modal">
        {/* Paso Inicial: Elegir entre tarea existente o nueva tarea */}
        {currentStep === "initial" && (
          <>
            <DialogHeader>
              <DialogTitle className="text-xl">Registrar Horas</DialogTitle>
              <DialogDescription className="text-gray-300">
                Selecciona cómo deseas registrar tus horas de trabajo
              </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-8">
              <Button
                onClick={() => setCurrentStep("existingTask")}
                variant="outline"
                className="h-32 border-gux-blue/40 bg-gux-navy hover:bg-gux-blue/20 text-white flex flex-col items-center justify-center gap-3 p-4 shadow-inner shadow-gux-blue/10"
              >
                <Clock className="h-8 w-8 text-gux-blue" />
                <div className="text-center">
                  <p className="font-medium text-white">Tarea Existente</p>
                  <p className="text-xs text-gray-300 mt-1">Registrar horas en una tarea ya creada</p>
                </div>
              </Button>

              <Button
                onClick={() => setCurrentStep("newTask")}
                variant="outline"
                className="h-32 border-gux-blue/40 bg-gux-navy hover:bg-gux-blue/20 text-white flex flex-col items-center justify-center gap-3 p-4 shadow-inner shadow-gux-blue/10"
              >
                <Plus className="h-8 w-8 text-gux-teal" />
                <div className="text-center">
                  <p className="font-medium text-white">Nueva Tarea</p>
                  <p className="text-xs text-gray-300 mt-1">Crear una tarea y luego registrar horas</p>
                </div>
              </Button>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseModal}
                className="border-gux-blue/30 text-gray-200 hover:bg-gux-blue/10"
              >
                Cancelar
              </Button>
            </DialogFooter>
          </>
        )}

        {/* Paso para seleccionar una tarea existente */}
        {currentStep === "existingTask" && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setCurrentStep("registerHours")
            }}
          >
            <DialogHeader>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setCurrentStep("initial")}
                  className="h-8 w-8 text-gray-200 hover:text-white hover:bg-gux-blue/10"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <DialogTitle className="text-xl">Seleccionar Tarea</DialogTitle>
              </div>
              <DialogDescription className="text-gray-300">
                Selecciona la tarea en la que deseas registrar horas
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Cliente */}
                <div className="space-y-2">
                  <Label htmlFor="client" className="text-gray-200">
                    Cliente <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    required
                    value={selectedClient || ""}
                    onValueChange={(value) => {
                      setSelectedClient(value)
                      setSelectedProject(null)
                      setSelectedTask(null)
                    }}
                  >
                    <SelectTrigger id="client" className="bg-gux-navy border-gux-blue/30 text-gray-200">
                      <SelectValue placeholder="Seleccionar cliente" />
                    </SelectTrigger>
                    <SelectContent className="bg-gux-navy border-gux-blue/30 text-white">
                      {availableClients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Proyecto */}
                <div className="space-y-2">
                  <Label htmlFor="project" className="text-gray-200">
                    Proyecto <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    required
                    disabled={!selectedClient}
                    value={selectedProject || ""}
                    onValueChange={(value) => {
                      setSelectedProject(value)
                      setSelectedTask(null)
                    }}
                  >
                    <SelectTrigger id="project" className="bg-gux-navy border-gux-blue/30 text-gray-200">
                      <SelectValue
                        placeholder={selectedClient ? "Seleccionar proyecto" : "Primero selecciona un cliente"}
                      />
                    </SelectTrigger>
                    <SelectContent className="bg-gux-navy border-gux-blue/30 text-white">
                      {availableProjects.map((project) => (
                        <SelectItem key={project.id} value={project.id}>
                          {project.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Tarea */}
              <div className="space-y-2">
                <Label htmlFor="task" className="text-gray-200">
                  Tarea <span className="text-red-500">*</span>
                </Label>
                <Select
                  required
                  disabled={!selectedProject}
                  value={selectedTask || ""}
                  onValueChange={(value) => setSelectedTask(value)}
                >
                  <SelectTrigger id="task" className="bg-gux-navy border-gux-blue/30 text-gray-200">
                    <SelectValue
                      placeholder={selectedProject ? "Seleccionar tarea" : "Primero selecciona un proyecto"}
                    />
                  </SelectTrigger>
                  <SelectContent className="bg-gux-navy border-gux-blue/30 text-white">
                    {availableTasks.map((task) => (
                      <SelectItem key={task.id} value={task.id}>
                        {task.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseModal}
                className="border-gux-blue/30 text-gray-200 hover:bg-gux-blue/10"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className="bg-gux-blue hover:bg-gux-blue/90 text-white disabled:bg-gray-700 disabled:text-gray-300 disabled:opacity-70"
                disabled={!selectedTask}
              >
                Continuar
              </Button>
            </DialogFooter>
          </form>
        )}

        {/* Paso para crear una nueva tarea */}
        {currentStep === "newTask" && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              // Just advance to hours form - don't create task yet
              setCurrentStep("registerHours")
            }}
          >
            <DialogHeader>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setCurrentStep("initial")}
                  className="h-8 w-8 text-gray-200 hover:text-white hover:bg-gux-blue/10"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <DialogTitle className="text-xl">Crear Nueva Tarea</DialogTitle>
              </div>
              <DialogDescription className="text-gray-300">
                Crea una nueva tarea para registrar tus horas
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Cliente */}
                <div className="space-y-2">
                  <Label htmlFor="new-task-client" className="text-gray-200">
                    Cliente <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    required
                    value={selectedClient || ""}
                    onValueChange={(value) => {
                      setSelectedClient(value)
                      setSelectedProject(null)
                    }}
                  >
                    <SelectTrigger id="new-task-client" className="bg-gux-navy border-gux-blue/30 text-gray-200">
                      <SelectValue placeholder="Seleccionar cliente" />
                    </SelectTrigger>
                    <SelectContent className="bg-gux-navy border-gux-blue/30 text-white">
                      {availableClients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Proyecto */}
                <div className="space-y-2">
                  <Label htmlFor="new-task-project" className="text-gray-200">
                    Proyecto <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    required
                    disabled={!selectedClient}
                    value={selectedProject || ""}
                    onValueChange={(value) => setSelectedProject(value)}
                  >
                    <SelectTrigger id="new-task-project" className="bg-gux-navy border-gux-blue/30 text-gray-200">
                      <SelectValue
                        placeholder={selectedClient ? "Seleccionar proyecto" : "Primero selecciona un cliente"}
                      />
                    </SelectTrigger>
                    <SelectContent className="bg-gux-navy border-gux-blue/30 text-white">
                      {availableProjects.map((project) => (
                        <SelectItem key={project.id} value={project.id}>
                          {project.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Nombre de la Tarea */}
              <div className="space-y-2">
                <Label htmlFor="task-name" className="text-gray-200">
                  Nombre de la Tarea <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="task-name"
                  required
                  placeholder="Ej: Desarrollo Frontend"
                  className="bg-gux-navy border-gux-blue/30 text-gray-200"
                  disabled={!selectedProject}
                  value={newTaskName}
                  onChange={(e) => setNewTaskName(e.target.value)}
                />
              </div>

              {/* Descripción */}
              <div className="space-y-2">
                <Label htmlFor="task-description" className="text-gray-200">
                  Descripción
                </Label>
                <Textarea
                  id="task-description"
                  placeholder="Describe brevemente la tarea"
                  className="bg-gux-navy border-gux-blue/30 text-gray-200"
                  disabled={!selectedProject}
                  value={newTaskDescription}
                  onChange={(e) => setNewTaskDescription(e.target.value)}
                />
              </div>

              {/* Horas Estimadas */}
              <div className="space-y-2">
                <Label htmlFor="estimated-hours" className="text-gray-200">
                  Horas Estimadas <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="estimated-hours"
                  type="number"
                  min="1"
                  step="1"
                  required
                  className="bg-gux-navy border-gux-blue/30 text-gray-200"
                  disabled={!selectedProject}
                  value={newTaskEstimatedHours}
                  onChange={(e) => setNewTaskEstimatedHours(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseModal}
                className="border-gux-blue/30 text-gray-200 hover:bg-gux-blue/10"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className="bg-gux-blue hover:bg-gux-blue/90 text-white disabled:bg-gray-700 disabled:text-gray-300 disabled:opacity-70"
                disabled={!selectedProject || !newTaskName || !newTaskEstimatedHours}
              >
                Crear y Continuar
              </Button>
            </DialogFooter>
          </form>
        )}

        {/* Paso para registrar horas */}
        {currentStep === "registerHours" && (
          <form onSubmit={handleSubmitHours}>
            <DialogHeader>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setCurrentStep(selectedTask ? "existingTask" : "newTask")}
                  className="h-8 w-8 text-gray-200 hover:text-white hover:bg-gux-blue/10"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <DialogTitle className="text-xl">Registrar Horas</DialogTitle>
              </div>
              <DialogDescription className="text-gray-300">
                Completa el formulario para registrar tus horas de trabajo
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Fecha */}
                <div className="space-y-2">
                  <Label htmlFor="date" className="text-gray-200">
                    Fecha <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="date"
                    type="date"
                    required
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="bg-gux-navy border-gux-blue/30 text-gray-200"
                  />
                </div>

                {/* Horas */}
                <div className="space-y-2">
                  <Label htmlFor="hours" className="text-gray-200">
                    Horas <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="hours"
                    type="number"
                    min="0.5"
                    step="0.5"
                    required
                    placeholder="Ej: 2.5"
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    className="bg-gux-navy border-gux-blue/30 text-gray-200"
                  />
                </div>
              </div>

              {/* Tipo de Actividad */}
              <div className="space-y-1">
                <Label className="text-gray-200">
                  Tipo de Actividad <span className="text-red-500">*</span>
                </Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {activityTypes.map((activity) => {
                    const Icon = activity.icon
                    return (
                      <Button
                        key={activity.id}
                        type="button"
                        variant="outline"
                        className={`flex flex-col items-center justify-center h-16 border-gux-blue/30 bg-gux-navy hover:bg-gux-blue/20 ${
                          selectedActivityType === activity.id
                            ? "bg-gux-blue/20 border-gux-blue text-white"
                            : "text-gray-100"
                        }`}
                        onClick={() => setSelectedActivityType(activity.id)}
                      >
                        <Icon className="h-4 w-4 mb-1" />
                        <span className="text-xs text-center leading-tight">{activity.name}</span>
                      </Button>
                    )
                  })}
                </div>
              </div>

              {/* Descripción */}
              <div className="space-y-2">
                <Label htmlFor="description" className="text-gray-200">
                  Descripción <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="description"
                  required
                  placeholder="Describe brevemente el trabajo realizado"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="bg-gux-navy border-gux-blue/30 text-gray-200 min-h-[80px]"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseModal}
                className="border-gux-blue/30 text-gray-200 hover:bg-gux-blue/10"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className="bg-gux-blue hover:bg-gux-blue/90 text-white disabled:bg-gray-700 disabled:text-gray-300 disabled:opacity-70"
                disabled={!selectedActivityType || !hours || !description}
              >
                Guardar Registro
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}