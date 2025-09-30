"use client"

import React from "react"
import { useState, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus, Search, Calendar, Download, Loader2, Clock } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { useUser } from "@/contexts/user-context"
import { useProjects } from "@/contexts/projects-context"
import { useTimeEntries } from "@/contexts/time-entries-new"
import { HoursRegistrationModalReal } from "@/components/hours/hours-registration-modal-real"
import { CreateTaskModal } from "@/components/tasks/create-task-modal"
import { ViewTaskModal } from "@/components/tasks/view-task-modal"
import { EditTaskModal } from "@/components/tasks/edit-task-modal"
import { DeleteTaskDialog } from "@/components/tasks/delete-task-dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar as CalendarComponent } from "@/components/ui/calendar"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useSession } from "next-auth/react"

// Activity type mapping for display
const ACTIVITY_TYPE_LABELS: Record<string, string> = {
  development: "Desarrollo",
  design: "Diseño", 
  testing: "Testing",
  documentation: "Documentación",
  management: "Gestión",
  research: "Investigación",
  meeting: "Reunión",
  "incident-resolution": "Resolución de incidentes",
  warranty: "Garantía"
}

// Status mapping for Spanish display
const STATUS_LABELS: Record<string, string> = {
  active: "Activo",
  completed: "Completado", 
  paused: "Pausado",
  cancelled: "Cancelado"
}

// Status badge colors for tasks
const getTaskStatusBadgeClass = (status: string) => {
  switch (status) {
    case "active":
      return "border-gux-blue text-gux-blue"
    case "completed":
      return "border-gux-teal text-gux-teal"
    case "paused":
      return "border-amber-500 text-amber-500"
    case "cancelled":
      return "border-red-500 text-red-500"
    default:
      return "border-gray-500 text-gray-500"
  }
}

// Activity type badge colors
const getActivityTypeBadgeClass = (activityType: string) => {
  switch (activityType) {
    case "development":
      return "border-gux-blue text-gux-blue"
    case "design":
      return "border-purple-400 text-purple-400"
    case "testing":
      return "border-amber-400 text-amber-400"
    case "meeting":
      return "border-gux-teal text-gux-teal"
    default:
      return "border-gray-400 text-gray-400"
  }
}

export default function TasksPage() {
  const { role, canCreateProject, user } = useUser()
  const { status } = useSession()
  const { projects } = useProjects()
  const { timeEntries, tasks, tasksPagination, loading } = useTimeEntries()
  const [isHoursModalOpen, setIsHoursModalOpen] = useState(false)
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false)
  const [isViewTaskModalOpen, setIsViewTaskModalOpen] = useState(false)
  const [isEditTaskModalOpen, setIsEditTaskModalOpen] = useState(false)
  const [isDeleteTaskDialogOpen, setIsDeleteTaskDialogOpen] = useState(false)
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [selectedTask, setSelectedTask] = useState<any>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedProject, setSelectedProject] = useState("all")
  const [selectedClient, setSelectedClient] = useState("all")
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
  const [selectedActivityType, setSelectedActivityType] = useState("all")
  const [selectedPerson, setSelectedPerson] = useState("all")
  const [taskSearchTerm, setTaskSearchTerm] = useState("")
  const [selectedTaskProject, setSelectedTaskProject] = useState("all")
  const [selectedTaskClient, setSelectedTaskClient] = useState("all")
  const [selectedTaskPerson, setSelectedTaskPerson] = useState("all")

  // Get unique values for filters from real data
  const uniqueProjects = useMemo(() => {
    const projectsMap = new Map()
    timeEntries.forEach(entry => {
      if (entry.proyecto && !projectsMap.has(entry.proyecto.id)) {
        projectsMap.set(entry.proyecto.id, entry.proyecto.nombre)
      }
    })
    return Array.from(projectsMap.entries()).map(([id, name]) => ({ id, name }))
  }, [timeEntries])

  const uniqueClients = useMemo(() => {
    const clientsMap = new Map()
    timeEntries.forEach(entry => {
      if (entry.proyecto?.cliente && !clientsMap.has(entry.proyecto.cliente.id)) {
        clientsMap.set(entry.proyecto.cliente.id, entry.proyecto.cliente.nombre)
      }
    })
    return Array.from(clientsMap.entries()).map(([id, name]) => ({ id, name }))
  }, [timeEntries])

  const uniqueUsers = useMemo(() => {
    const usersMap = new Map()
    timeEntries.forEach(entry => {
      if (entry.usuario && !usersMap.has(entry.usuario.id)) {
        usersMap.set(entry.usuario.id, {
          id: entry.usuario.id,
          name: `${entry.usuario.nombre} ${entry.usuario.apellido}`,
          email: entry.usuario.email
        })
      }
    })
    return Array.from(usersMap.values())
  }, [timeEntries])

  const uniqueActivityTypes = useMemo(() => {
    // Extract activity types from time entry descriptions or use predefined list
    return Object.keys(ACTIVITY_TYPE_LABELS)
  }, [])

  // Filter tasks based on search and filters
  const filteredTasks = useMemo(() => {
    let filtered = tasks

    // Role-based filtering could be added here if needed
    // For now, showing all tasks

    // Filter by search term
    if (taskSearchTerm) {
      const searchLower = taskSearchTerm.toLowerCase()
      filtered = filtered.filter(task => 
        task.nombre.toLowerCase().includes(searchLower) ||
        (task.descripcion && task.descripcion.toLowerCase().includes(searchLower))
      )
    }

    // Filter by project
    if (selectedTaskProject !== "all") {
      filtered = filtered.filter(task => task.proyecto_id === selectedTaskProject)
    }

    // Additional filters could be added based on client, person, etc.

    return filtered
  }, [tasks, taskSearchTerm, selectedTaskProject])

  // Filter time entries based on search and filters
  const filteredTimeEntries = useMemo(() => {
    let filtered = timeEntries

    // Filter by search term
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      filtered = filtered.filter(entry =>
        entry.proyecto.nombre.toLowerCase().includes(searchLower) ||
        entry.proyecto.cliente.nombre.toLowerCase().includes(searchLower) ||
        entry.tarea.nombre.toLowerCase().includes(searchLower) ||
        (entry.descripcion && entry.descripcion.toLowerCase().includes(searchLower)) ||
        entry.usuario.nombre.toLowerCase().includes(searchLower) ||
        entry.usuario.apellido.toLowerCase().includes(searchLower)
      )
    }

    // Filter by project
    if (selectedProject !== "all") {
      filtered = filtered.filter(entry => entry.proyecto_id === selectedProject)
    }

    // Filter by client
    if (selectedClient !== "all") {
      filtered = filtered.filter(entry => entry.proyecto.cliente.id === selectedClient)
    }

    // Filter by date
    if (selectedDate) {
      const selectedDateStr = format(selectedDate, "yyyy-MM-dd")
      filtered = filtered.filter(entry => entry.fecha === selectedDateStr)
    }

    // Filter by person
    if (selectedPerson !== "all") {
      filtered = filtered.filter(entry => entry.usuario_id === selectedPerson)
    }

    // Filter by activity type - this would need to be stored with time entries
    // For now, we'll skip this filter since it's not in our current data model

    return filtered
  }, [timeEntries, searchTerm, selectedProject, selectedClient, selectedDate, selectedPerson])

  // Calculate total filtered hours
  const totalFilteredHours = useMemo(() => {
    return filteredTimeEntries.reduce((acc, entry) => acc + (entry.duracion / 3600), 0)
  }, [filteredTimeEntries])

  // Convert time entries to display format
  const timeEntriesForDisplay = useMemo(() => {
    return filteredTimeEntries.map(entry => ({
      id: entry.id,
      activity: entry.tarea.nombre,
      project: entry.proyecto.nombre,
      client: entry.proyecto.cliente.nombre,
      hours: entry.duracion / 3600, // Convert seconds to hours
      date: format(new Date(entry.fecha), "dd/MM/yyyy"),
      userId: entry.usuario_id,
      user: `${entry.usuario.nombre} ${entry.usuario.apellido}`,
      description: entry.descripcion || "",
      activityType: "development", // Default since we don't store this separately
    }))
  }, [filteredTimeEntries])

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Tareas y Horas</h1>
          <p className="text-gray-400">Cargando datos...</p>
        </div>
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-gux-blue" />
          <span className="ml-2 text-gray-400">Cargando tareas y registros de horas...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Tareas y Horas</h1>
        <p className="text-gray-400">
          {role === "member"
            ? "Gestiona tus tareas y registra horas en los proyectos asignados."
            : role === "leader"
              ? "Gestiona las tareas y horas de tu equipo."
              : "Gestiona todas las tareas y horas de GUX Technologies."}
        </p>
      </div>

      <Tabs defaultValue="tasks" className="space-y-4">
        <div className="flex items-center justify-between">
          <TabsList className="bg-gux-darkblue border-gux-blue/20">
            <TabsTrigger value="tasks" className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal">
              Tareas
            </TabsTrigger>
            <TabsTrigger value="hours" className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal">
              Registro de Horas
            </TabsTrigger>
          </TabsList>

          <div className="flex gap-2">
            {status === "authenticated" && (role === 'ADMIN' || role === 'SUPER_ADMIN') && (
              <Button className="bg-gux-teal hover:bg-gux-teal/90 text-white" onClick={() => setIsCreateTaskModalOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Crear Tarea
              </Button>
            )}
            {status === "authenticated" && role !== 'ADMIN' && role !== 'SUPER_ADMIN' && (
              <Button className="bg-gux-blue hover:bg-gux-blue/90 text-white" onClick={() => setIsHoursModalOpen(true)}>
                <Clock className="mr-2 h-4 w-4" />
                Registrar Horas
              </Button>
            )}
          </div>
        </div>

        <TabsContent value="tasks" className="space-y-4">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-grow max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Buscar tareas..."
                className="pl-9 bg-gux-darkblue border-gux-blue/30 text-gray-200"
                value={taskSearchTerm}
                onChange={(e) => setTaskSearchTerm(e.target.value)}
              />
            </div>

            <Select value={selectedTaskProject} onValueChange={setSelectedTaskProject}>
              <SelectTrigger className="w-[180px] bg-gux-darkblue border-gux-blue/30 text-gray-200">
                <SelectValue placeholder="Filtrar por proyecto" />
              </SelectTrigger>
              <SelectContent className="bg-gux-navy border-gux-blue/30">
                <SelectItem value="all">Todos los proyectos</SelectItem>
                {uniqueProjects.map((project) => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button variant="outline" className="bg-gux-darkblue border-gux-blue/30 text-gray-200 hover:bg-gux-blue/10">
              <Download className="mr-2 h-4 w-4" />
              Exportar
            </Button>
          </div>

          <Card className="border-gux-blue/20 bg-gux-darkblue" data-testid="tasks-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-white">Lista de Tareas</CardTitle>
                <CardDescription className="text-gray-400" data-testid="tasks-description">
                  {loading ? (
                    "Cargando..."
                  ) : tasksPagination ? (
                    tasksPagination.resultText
                  ) : (
                    `Total: ${filteredTasks.length} tarea${filteredTasks.length !== 1 ? "s" : ""}`
                  )}
                </CardDescription>
              </div>
              {(taskSearchTerm || selectedTaskProject !== "all") && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setTaskSearchTerm("")
                    setSelectedTaskProject("all")
                  }}
                  className="text-gux-blue hover:text-gux-teal hover:bg-gux-blue/10"
                >
                  Limpiar filtros
                </Button>
              )}
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="border-gux-blue/20">
                    <TableHead className="text-gray-300">Tarea</TableHead>
                    <TableHead className="text-gray-300">Proyecto</TableHead>
                    <TableHead className="text-gray-300">Horas Est.</TableHead>
                    <TableHead className="text-gray-300">Estado</TableHead>
                    <TableHead className="text-right text-gray-300">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTasks.length > 0 ? (
                    filteredTasks.map((task) => {
                      const project = projects.find(p => p.id === task.proyecto_id)
                      return (
                        <TableRow key={task.id} className="border-gux-blue/20">
                          <TableCell className="font-medium text-white">
                            <div>
                              <div>{task.nombre}</div>
                              {task.descripcion && (
                                <div className="text-sm text-gray-400 mt-1">{task.descripcion}</div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-300">
                            {project ? (
                              <div>
                                <div>{project.name}</div>
                                <div className="text-sm text-gray-400">{project.client?.name}</div>
                              </div>
                            ) : (
                              "Proyecto no encontrado"
                            )}
                          </TableCell>
                          <TableCell className="text-gray-300">{task.horas_estimadas || 0}h</TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={getTaskStatusBadgeClass(task.estado)}
                            >
                              {STATUS_LABELS[task.estado] || task.estado}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-gux-blue hover:text-gux-teal hover:bg-gux-blue/10"
                                onClick={() => {
                                  setSelectedTask(task)
                                  setSelectedTaskId(task.id)
                                  setIsViewTaskModalOpen(true)
                                }}
                              >
                                Ver
                              </Button>
                              {(role === "ADMIN" || role === "LEADER" || role === "SUPER_ADMIN") && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-gux-blue hover:text-gux-teal hover:bg-gux-blue/10"
                                  onClick={() => {
                                    setSelectedTask(task)
                                    setSelectedTaskId(task.id)
                                    setIsEditTaskModalOpen(true)
                                  }}
                                >
                                  Editar
                                </Button>
                              )}
                              {(role === "ADMIN" || role === "SUPER_ADMIN") && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                                  onClick={() => {
                                    setSelectedTask(task)
                                    setSelectedTaskId(task.id)
                                    setIsDeleteTaskDialogOpen(true)
                                  }}
                                >
                                  Eliminar
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center text-gray-400">
                        No se encontraron tareas con los filtros seleccionados
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="hours" className="space-y-4">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-grow max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Buscar registros..."
                className="pl-9 bg-gux-darkblue border-gux-blue/30 text-gray-200"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <Select value={selectedProject} onValueChange={setSelectedProject}>
              <SelectTrigger className="w-[180px] bg-gux-darkblue border-gux-blue/30 text-gray-200">
                <SelectValue placeholder="Proyecto" />
              </SelectTrigger>
              <SelectContent className="bg-gux-navy border-gux-blue/30">
                <SelectItem value="all">Todos los proyectos</SelectItem>
                {uniqueProjects.map((project) => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedClient} onValueChange={setSelectedClient}>
              <SelectTrigger className="w-[180px] bg-gux-darkblue border-gux-blue/30 text-gray-200">
                <SelectValue placeholder="Cliente" />
              </SelectTrigger>
              <SelectContent className="bg-gux-navy border-gux-blue/30">
                <SelectItem value="all">Todos los clientes</SelectItem>
                {uniqueClients.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedPerson} onValueChange={setSelectedPerson}>
              <SelectTrigger className="w-[180px] bg-gux-darkblue border-gux-blue/30 text-gray-200">
                <SelectValue placeholder="Persona" />
              </SelectTrigger>
              <SelectContent className="bg-gux-navy border-gux-blue/30">
                <SelectItem value="all">Todas las personas</SelectItem>
                {uniqueUsers.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    <div className="flex items-center gap-2">
                      <Avatar className="h-6 w-6">
                        <AvatarFallback>{user.name.substring(0, 2)}</AvatarFallback>
                      </Avatar>
                      {user.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="bg-gux-darkblue border-gux-blue/30 text-gray-200 hover:bg-gux-blue/10"
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  {selectedDate ? format(selectedDate, "dd/MM/yyyy") : "Seleccionar fecha"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 bg-gux-navy border-gux-blue/30">
                <CalendarComponent
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  initialFocus
                  locale={es}
                  className="bg-gux-navy text-white"
                />
                {selectedDate && (
                  <div className="p-3 border-t border-gux-blue/30 flex justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedDate(undefined)}
                      className="text-gux-blue hover:text-gux-teal hover:bg-gux-blue/10"
                    >
                      Limpiar
                    </Button>
                  </div>
                )}
              </PopoverContent>
            </Popover>

            <Button variant="outline" className="bg-gux-darkblue border-gux-blue/30 text-gray-200 hover:bg-gux-blue/10">
              <Download className="mr-2 h-4 w-4" />
              Exportar
            </Button>
          </div>

          <Card className="border-gux-blue/20 bg-gux-darkblue">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-white">Log de Actividades</CardTitle>
                <CardDescription className="text-gray-400" data-testid="hours-description">
                  {timeEntriesForDisplay.length} registro{timeEntriesForDisplay.length !== 1 ? "s" : ""} • Total:{" "}
                  {totalFilteredHours.toFixed(1)} horas
                </CardDescription>
              </div>
              {Object.values({
                proyecto: selectedProject !== "all" ? selectedProject : null,
                cliente: selectedClient !== "all" ? selectedClient : null,
                persona: selectedPerson !== "all" ? selectedPerson : null,
                fecha: selectedDate ? format(selectedDate, "dd/MM/yyyy") : null,
              }).filter(Boolean).length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedProject("all")
                    setSelectedClient("all")
                    setSelectedPerson("all")
                    setSelectedDate(undefined)
                    setSearchTerm("")
                  }}
                  className="text-gux-blue hover:text-gux-teal hover:bg-gux-blue/10"
                >
                  Limpiar filtros
                </Button>
              )}
            </CardHeader>
            <CardContent>
              <div className="rounded-md border border-gux-blue/20 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="border-gux-blue/20 bg-gux-navy/50">
                      <TableHead className="text-gray-300">Fecha</TableHead>
                      <TableHead className="text-gray-300">Usuario</TableHead>
                      <TableHead className="text-gray-300">Actividad</TableHead>
                      <TableHead className="text-gray-300">Proyecto</TableHead>
                      <TableHead className="text-gray-300">Cliente</TableHead>
                      <TableHead className="text-gray-300">Horas</TableHead>
                      <TableHead className="text-gray-300">Descripción</TableHead>
                      <TableHead className="text-right text-gray-300">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {timeEntriesForDisplay.length > 0 ? (
                      timeEntriesForDisplay.map((log) => (
                        <TableRow key={log.id} className="border-gux-blue/20">
                          <TableCell className="text-gray-300">{log.date}</TableCell>
                          <TableCell className="text-gray-300">
                            <div className="flex items-center gap-2">
                              <Avatar className="h-6 w-6">
                                <AvatarFallback>{log.user.substring(0, 2)}</AvatarFallback>
                              </Avatar>
                              <span>{log.user}</span>
                            </div>
                          </TableCell>
                          <TableCell className="font-medium text-white">
                            <div className="max-w-[200px] truncate" title={log.activity}>
                              {log.activity}
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-300">{log.project}</TableCell>
                          <TableCell className="text-gray-300">{log.client}</TableCell>
                          <TableCell className="text-gray-300 font-medium">{log.hours.toFixed(1)}h</TableCell>
                          <TableCell>
                            <div className="max-w-[200px] truncate text-gray-400" title={log.description}>
                              {log.description || "Sin descripción"}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-gux-blue hover:text-gux-teal hover:bg-gux-blue/10"
                                onClick={() => {
                                  // TODO: Implement edit time entry functionality
                                  console.log("Edit time entry:", log.id)
                                }}
                              >
                                Editar
                              </Button>
                              {(role === "ADMIN" || role === "SUPER_ADMIN" || log.userId === user?.id) && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                                  onClick={() => {
                                    // TODO: Implement delete time entry functionality
                                    console.log("Delete time entry:", log.id)
                                  }}
                                >
                                  Eliminar
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={8} className="h-24 text-center text-gray-400">
                          No se encontraron registros con los filtros seleccionados
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modales */}
      <CreateTaskModal open={isCreateTaskModalOpen} onOpenChange={setIsCreateTaskModalOpen} />
      <ViewTaskModal open={isViewTaskModalOpen} onOpenChange={setIsViewTaskModalOpen} task={selectedTask} />
      <EditTaskModal open={isEditTaskModalOpen} onOpenChange={setIsEditTaskModalOpen} task={selectedTask} />
      <DeleteTaskDialog open={isDeleteTaskDialogOpen} onOpenChange={setIsDeleteTaskDialogOpen} task={selectedTask} />
      <HoursRegistrationModalReal open={isHoursModalOpen} onOpenChange={setIsHoursModalOpen} />
    </div>
  )
}