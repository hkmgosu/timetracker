"use client"

import React, { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar as CalendarIcon, Loader2, Save, X } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { useToast } from "@/hooks/use-toast"
import { useProjects } from "@/contexts/projects-context"
import { useClients } from "@/contexts/clients-context"

interface EditTaskModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  task: any | null
}

export function EditTaskModal({ open, onOpenChange, task }: EditTaskModalProps) {
  const { toast } = useToast()
  const { projects } = useProjects()
  const { clients } = useClients()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    nombre: "",
    descripcion: "",
    horas_estimadas: "",
    estado: "",
    prioridad: "",
    tipo_actividad: "",
    proyecto_id: "",
    fecha_inicio: "",
    fecha_vencimiento: ""
  })
  const [startDate, setStartDate] = useState<Date | undefined>(undefined)
  const [dueDate, setDueDate] = useState<Date | undefined>(undefined)

  // Reset form when task changes
  useEffect(() => {
    if (task && open) {
      setFormData({
        nombre: task.name || task.nombre || "",
        descripcion: task.description || task.descripcion || "",
        horas_estimadas: (task.estimated_hours || task.horas_estimadas)?.toString() || "",
        estado: task.status || task.estado || "active",
        prioridad: (task.priority || task.prioridad)?.toString() || "3",
        tipo_actividad: task.activity_type || task.tipo_actividad || "development",
        proyecto_id: task.project?.id || task.proyecto_id || "",
        fecha_inicio: task.start_date || task.fecha_inicio || "",
        fecha_vencimiento: task.due_date || task.fecha_vencimiento || ""
      })

      // Set dates - handle both API formats
      const startDateValue = task.start_date || task.fecha_inicio
      const dueDateValue = task.due_date || task.fecha_vencimiento

      if (startDateValue) {
        try {
          setStartDate(new Date(startDateValue))
        } catch {
          setStartDate(undefined)
        }
      } else {
        setStartDate(undefined)
      }

      if (dueDateValue) {
        try {
          setDueDate(new Date(dueDateValue))
        } catch {
          setDueDate(undefined)
        }
      } else {
        setDueDate(undefined)
      }
    }
  }, [task, open])

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleDateChange = (field: string, date: Date | undefined) => {
    if (field === "fecha_inicio") {
      setStartDate(date)
      setFormData(prev => ({
        ...prev,
        fecha_inicio: date ? format(date, "yyyy-MM-dd") : ""
      }))
    } else if (field === "fecha_vencimiento") {
      setDueDate(date)
      setFormData(prev => ({
        ...prev,
        fecha_vencimiento: date ? format(date, "yyyy-MM-dd") : ""
      }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!task?.id) return

    setLoading(true)
    try {
      // Transform form data to match API expectations
      const updateData = {
        nombre: formData.nombre,
        descripcion: formData.descripcion || undefined,
        estado: formData.estado || undefined,
        prioridad: formData.prioridad ? parseInt(formData.prioridad) : undefined,
        horas_estimadas: formData.horas_estimadas ? parseFloat(formData.horas_estimadas) : undefined,
        fecha_inicio: formData.fecha_inicio || undefined,
        fecha_vencimiento: formData.fecha_vencimiento || undefined
      }

      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || "Error al actualizar la tarea")
      }

      toast({
        title: "Tarea actualizada",
        description: "La tarea se ha actualizado exitosamente.",
      })

      onOpenChange(false)

      // Reload the page to refresh the tasks list
      window.location.reload()
    } catch (error) {
      console.error("Error updating task:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al actualizar la tarea",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  if (!task) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-gux-darkblue border-gux-blue/30 max-h-[90vh] overflow-y-auto" data-testid="edit-task-modal">
        <DialogHeader>
          <DialogTitle className="text-white">Editar Tarea</DialogTitle>
          <DialogDescription className="text-gray-400">
            Modifica la información de la tarea
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="nombre" className="text-gray-300">
                Nombre de la Tarea *
              </Label>
              <Input
                id="nombre"
                name="nombre"
                value={formData.nombre}
                onChange={(e) => handleInputChange("nombre", e.target.value)}
                className="bg-gux-navy border-gux-blue/30 text-white"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="descripcion" className="text-gray-300">
                Descripción
              </Label>
              <Textarea
                id="descripcion"
                name="descripcion"
                value={formData.descripcion}
                onChange={(e) => handleInputChange("descripcion", e.target.value)}
                className="bg-gux-navy border-gux-blue/30 text-white min-h-[100px]"
                placeholder="Describe la tarea..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="horas_estimadas" className="text-gray-300">
                  Horas Estimadas
                </Label>
                <Input
                  id="horas_estimadas"
                  name="horas_estimadas"
                  type="number"
                  min="0"
                  step="0.5"
                  value={formData.horas_estimadas}
                  onChange={(e) => handleInputChange("horas_estimadas", e.target.value)}
                  className="bg-gux-navy border-gux-blue/30 text-white"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="proyecto" className="text-gray-300">
                  Proyecto *
                </Label>
                <Select
                  value={formData.proyecto_id}
                  onValueChange={(value) => handleInputChange("proyecto_id", value)}
                >
                  <SelectTrigger className="bg-gux-navy border-gux-blue/30 text-white">
                    <SelectValue placeholder="Seleccionar proyecto" />
                  </SelectTrigger>
                  <SelectContent className="bg-gux-navy border-gux-blue/30">
                    {projects.map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name} - {project.client?.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="estado" className="text-gray-300">
                  Estado
                </Label>
                <Select
                  value={formData.estado}
                  onValueChange={(value) => handleInputChange("estado", value)}
                >
                  <SelectTrigger className="bg-gux-navy border-gux-blue/30 text-white">
                    <SelectValue placeholder="Estado" />
                  </SelectTrigger>
                  <SelectContent className="bg-gux-navy border-gux-blue/30">
                    <SelectItem value="active">Activo</SelectItem>
                    <SelectItem value="completed">Completado</SelectItem>
                    <SelectItem value="paused">Pausado</SelectItem>
                    <SelectItem value="cancelled">Cancelado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="prioridad" className="text-gray-300">
                  Prioridad
                </Label>
                <Select
                  value={formData.prioridad}
                  onValueChange={(value) => handleInputChange("prioridad", value)}
                >
                  <SelectTrigger className="bg-gux-navy border-gux-blue/30 text-white">
                    <SelectValue placeholder="Prioridad" />
                  </SelectTrigger>
                  <SelectContent className="bg-gux-navy border-gux-blue/30">
                    <SelectItem value="1">Muy Baja</SelectItem>
                    <SelectItem value="2">Baja</SelectItem>
                    <SelectItem value="3">Media</SelectItem>
                    <SelectItem value="4">Alta</SelectItem>
                    <SelectItem value="5">Urgente</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="tipo_actividad" className="text-gray-300">
                  Tipo de Actividad
                </Label>
                <Select
                  value={formData.tipo_actividad}
                  onValueChange={(value) => handleInputChange("tipo_actividad", value)}
                >
                  <SelectTrigger className="bg-gux-navy border-gux-blue/30 text-white">
                    <SelectValue placeholder="Tipo" />
                  </SelectTrigger>
                  <SelectContent className="bg-gux-navy border-gux-blue/30">
                    <SelectItem value="development">Desarrollo</SelectItem>
                    <SelectItem value="design">Diseño</SelectItem>
                    <SelectItem value="testing">Testing</SelectItem>
                    <SelectItem value="documentation">Documentación</SelectItem>
                    <SelectItem value="management">Gestión</SelectItem>
                    <SelectItem value="research">Investigación</SelectItem>
                    <SelectItem value="meeting">Reunión</SelectItem>
                    <SelectItem value="incident-resolution">Resolución de incidentes</SelectItem>
                    <SelectItem value="warranty">Garantía</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-gray-300">Fecha de Inicio</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full bg-gux-navy border-gux-blue/30 text-white justify-start text-left font-normal"
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {startDate ? format(startDate, "dd 'de' MMMM 'de' yyyy", { locale: es }) : "Seleccionar fecha"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 bg-gux-navy border-gux-blue/30">
                    <Calendar
                      mode="single"
                      selected={startDate}
                      onSelect={(date) => handleDateChange("fecha_inicio", date)}
                      initialFocus
                      locale={es}
                      className="bg-gux-navy text-white"
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label className="text-gray-300">Fecha de Vencimiento</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full bg-gux-navy border-gux-blue/30 text-white justify-start text-left font-normal"
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dueDate ? format(dueDate, "dd 'de' MMMM 'de' yyyy", { locale: es }) : "Seleccionar fecha"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 bg-gux-navy border-gux-blue/30">
                    <Calendar
                      mode="single"
                      selected={dueDate}
                      onSelect={(date) => handleDateChange("fecha_vencimiento", date)}
                      initialFocus
                      locale={es}
                      className="bg-gux-navy text-white"
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gux-blue/20">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-gux-blue/30 text-gray-300 hover:bg-gux-blue/10"
            >
              <X className="mr-2 h-4 w-4" />
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={loading || !formData.nombre || !formData.proyecto_id}
              className="bg-gux-teal hover:bg-gux-teal/90 text-white"
            >
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Guardar Cambios
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}