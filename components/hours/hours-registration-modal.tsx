"use client"

import type React from "react"

import { useState } from "react"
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

// Datos de ejemplo con la estructura cliente -> proyecto -> tarea
const clients = [
  {
    id: 1,
    name: "Cliente 1",
    projects: [
      {
        id: 101,
        name: "Proyecto A",
        tasks: [
          { id: 1001, name: "Desarrollo Frontend" },
          { id: 1002, name: "Diseño UI" },
        ],
      },
      {
        id: 102,
        name: "Proyecto B",
        tasks: [
          { id: 1003, name: "Testing" },
          { id: 1004, name: "Documentación" },
        ],
      },
    ],
  },
  {
    id: 2,
    name: "Cliente 2",
    projects: [
      {
        id: 201,
        name: "Proyecto C",
        tasks: [
          { id: 2001, name: "Desarrollo Backend" },
          { id: 2002, name: "Configuración Servidor" },
        ],
      },
    ],
  },
  {
    id: 3,
    name: "Cliente 3",
    projects: [
      {
        id: 301,
        name: "Proyecto D",
        tasks: [
          { id: 3001, name: "Análisis de Datos" },
          { id: 3002, name: "Reportes" },
        ],
      },
    ],
  },
]

// Tipos de actividades actualizados con las nuevas opciones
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

interface HoursRegistrationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialClient?: number
  initialProject?: number
  initialDay?: string
}

export function HoursRegistrationModal({
  open,
  onOpenChange,
  initialClient,
  initialProject,
  initialDay,
}: HoursRegistrationModalProps) {
  // Estado para controlar el paso actual del wizard
  const [currentStep, setCurrentStep] = useState<"initial" | "existingTask" | "newTask" | "registerHours">("initial")

  // Estados para el formulario de registro de horas
  const [selectedClient, setSelectedClient] = useState<number | null>(initialClient || null)
  const [selectedProject, setSelectedProject] = useState<number | null>(initialProject || null)
  const [selectedTask, setSelectedTask] = useState<number | null>(null)
  const [selectedActivityType, setSelectedActivityType] = useState<string | null>(null)
  const [selectedDate, setSelectedDate] = useState<string>(initialDay || new Date().toISOString().split("T")[0])

  // Estados para el formulario de nueva tarea (sin newTaskType)
  const [newTaskName, setNewTaskName] = useState<string>("")
  const [newTaskDescription, setNewTaskDescription] = useState<string>("")
  const [newTaskEstimatedHours, setNewTaskEstimatedHours] = useState<string>("0")

  // Filtrar proyectos basados en el cliente seleccionado
  const availableProjects = selectedClient ? clients.find((c) => c.id === selectedClient)?.projects || [] : []

  // Filtrar tareas basadas en el proyecto seleccionado
  const availableTasks =
    selectedProject && selectedClient
      ? clients.find((c) => c.id === selectedClient)?.projects.find((p) => p.id === selectedProject)?.tasks || []
      : []

  // Función para manejar la creación de una nueva tarea (sin tipo de tarea)
  const handleCreateTask = () => {
    // Aquí iría la lógica para crear la nueva tarea
    console.log({
      client: selectedClient,
      project: selectedProject,
      taskName: newTaskName,
      taskDescription: newTaskDescription,
      estimatedHours: newTaskEstimatedHours,
    })

    // Simular la creación de una tarea y obtener su ID
    const newTaskId = Math.floor(Math.random() * 10000)

    // Establecer la tarea recién creada como la seleccionada
    setSelectedTask(newTaskId)

    // Avanzar al paso de registro de horas
    setCurrentStep("registerHours")
  }

  // Función para manejar el registro de horas
  const handleSubmitHours = (e: React.FormEvent) => {
    e.preventDefault()
    // Aquí iría la lógica para guardar el registro de horas
    console.log({
      client: selectedClient,
      project: selectedProject,
      task: selectedTask,
      activityType: selectedActivityType,
      date: selectedDate,
    })

    // Cerrar el modal y resetear el estado
    resetForm()
    onOpenChange(false)
  }

  // Función para resetear el formulario (sin newTaskType)
  const resetForm = () => {
    setCurrentStep("initial")
    setSelectedClient(initialClient || null)
    setSelectedProject(initialProject || null)
    setSelectedTask(null)
    setSelectedActivityType(null)
    setSelectedDate(initialDay || new Date().toISOString().split("T")[0])
    setNewTaskName("")
    setNewTaskDescription("")
    setNewTaskEstimatedHours("0")
  }

  // Función para manejar el cierre del modal
  const handleCloseModal = () => {
    resetForm()
    onOpenChange(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) resetForm()
        onOpenChange(isOpen)
      }}
    >
      <DialogContent className="bg-gux-darkblue border-gux-blue/30 text-white max-w-2xl p-4 pt-6">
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
                    value={selectedClient?.toString() || ""}
                    onValueChange={(value) => {
                      setSelectedClient(Number(value))
                      setSelectedProject(null)
                      setSelectedTask(null)
                    }}
                  >
                    <SelectTrigger id="client" className="bg-gux-navy border-gux-blue/30 text-gray-200">
                      <SelectValue placeholder="Seleccionar cliente" />
                    </SelectTrigger>
                    <SelectContent className="bg-gux-navy border-gux-blue/30 text-white">
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id.toString()}>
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
                    value={selectedProject?.toString() || ""}
                    onValueChange={(value) => {
                      setSelectedProject(Number(value))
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
                        <SelectItem key={project.id} value={project.id.toString()}>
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
                  value={selectedTask?.toString() || ""}
                  onValueChange={(value) => setSelectedTask(Number(value))}
                >
                  <SelectTrigger id="task" className="bg-gux-navy border-gux-blue/30 text-gray-200">
                    <SelectValue
                      placeholder={selectedProject ? "Seleccionar tarea" : "Primero selecciona un proyecto"}
                    />
                  </SelectTrigger>
                  <SelectContent className="bg-gux-navy border-gux-blue/30 text-white">
                    {availableTasks.map((task) => (
                      <SelectItem key={task.id} value={task.id.toString()}>
                        {task.name}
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

        {/* Paso para crear una nueva tarea (SIN tipo de tarea) */}
        {currentStep === "newTask" && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleCreateTask()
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
                    value={selectedClient?.toString() || ""}
                    onValueChange={(value) => {
                      setSelectedClient(Number(value))
                      setSelectedProject(null)
                    }}
                  >
                    <SelectTrigger id="new-task-client" className="bg-gux-navy border-gux-blue/30 text-gray-200">
                      <SelectValue placeholder="Seleccionar cliente" />
                    </SelectTrigger>
                    <SelectContent className="bg-gux-navy border-gux-blue/30 text-white">
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id.toString()}>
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
                    value={selectedProject?.toString() || ""}
                    onValueChange={(value) => setSelectedProject(Number(value))}
                  >
                    <SelectTrigger id="new-task-project" className="bg-gux-navy border-gux-blue/30 text-gray-200">
                      <SelectValue
                        placeholder={selectedClient ? "Seleccionar proyecto" : "Primero selecciona un cliente"}
                      />
                    </SelectTrigger>
                    <SelectContent className="bg-gux-navy border-gux-blue/30 text-white">
                      {availableProjects.map((project) => (
                        <SelectItem key={project.id} value={project.id.toString()}>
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

              {/* Horas Estimadas - ahora ocupa toda la fila */}
              <div className="space-y-2">
                <Label htmlFor="estimated-hours" className="text-gray-200">
                  Horas Estimadas <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="estimated-hours"
                  type="number"
                  min="0.5"
                  step="0.5"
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
                disabled={!selectedActivityType}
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
