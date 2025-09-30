"use client"

import React from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Calendar, Clock, User, Building2, Target, AlertCircle } from "lucide-react"
import { format } from "date-fns"
import { es } from "date-fns/locale"

// Status mapping for Spanish display
const STATUS_LABELS: Record<string, string> = {
  active: "Activo",
  completed: "Completado",
  paused: "Pausado",
  cancelled: "Cancelado"
}

// Priority mapping for Spanish display
const PRIORITY_LABELS: Record<number, string> = {
  1: "Muy Baja",
  2: "Baja",
  3: "Media",
  4: "Alta",
  5: "Urgente"
}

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

// Priority badge colors
const getPriorityBadgeClass = (priority: number) => {
  switch (priority) {
    case 1:
    case 2:
      return "border-gray-400 text-gray-400"
    case 3:
      return "border-amber-400 text-amber-400"
    case 4:
      return "border-orange-400 text-orange-400"
    case 5:
      return "border-red-400 text-red-400"
    default:
      return "border-gray-400 text-gray-400"
  }
}

interface ViewTaskModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  task: any | null
}

export function ViewTaskModal({ open, onOpenChange, task }: ViewTaskModalProps) {
  if (!task) return null

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "No especificada"
    try {
      return format(new Date(dateString), "dd 'de' MMMM 'de' yyyy", { locale: es })
    } catch {
      return dateString
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-gux-darkblue border-gux-blue/30" data-testid="view-task-modal">
        <DialogHeader>
          <DialogTitle className="text-white text-xl flex items-center gap-2">
            <Target className="h-5 w-5 text-gux-teal" />
            Detalles de la Tarea
          </DialogTitle>
          <DialogDescription className="text-gray-400">
            Información completa de la tarea seleccionada
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-white mb-2">{task.nombre}</h3>
              {task.descripcion && (
                <p className="text-gray-300 text-sm leading-relaxed">{task.descripcion}</p>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <Badge
                variant="outline"
                className={getTaskStatusBadgeClass(task.estado)}
              >
                {STATUS_LABELS[task.estado] || task.estado}
              </Badge>

              {task.prioridad && (
                <Badge
                  variant="outline"
                  className={getPriorityBadgeClass(task.prioridad)}
                >
                  {PRIORITY_LABELS[task.prioridad] || "Media"}
                </Badge>
              )}

              {task.tipo_actividad && (
                <Badge variant="outline" className="border-purple-400 text-purple-400">
                  {ACTIVITY_TYPE_LABELS[task.tipo_actividad] || task.tipo_actividad}
                </Badge>
              )}
            </div>
          </div>

          <Separator className="bg-gux-blue/20" />

          {/* Project Information */}
          <div className="space-y-3">
            <h4 className="text-white font-medium flex items-center gap-2">
              <Building2 className="h-4 w-4 text-gux-blue" />
              Información del Proyecto
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-400">Proyecto:</span>
                <p className="text-white">{task.proyecto?.nombre || "No asignado"}</p>
              </div>
              <div>
                <span className="text-gray-400">Cliente:</span>
                <p className="text-white">{task.proyecto?.cliente?.nombre || "No especificado"}</p>
              </div>
            </div>
          </div>

          <Separator className="bg-gux-blue/20" />

          {/* Time Information */}
          <div className="space-y-3">
            <h4 className="text-white font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-gux-teal" />
              Información de Tiempo
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-400">Horas Estimadas:</span>
                <p className="text-white">{task.horas_estimadas || 0} horas</p>
              </div>
              <div>
                <span className="text-gray-400">Horas Registradas:</span>
                <p className="text-white">{task.horas_registradas || 0} horas</p>
              </div>
            </div>
          </div>

          <Separator className="bg-gux-blue/20" />

          {/* Dates Information */}
          <div className="space-y-3">
            <h4 className="text-white font-medium flex items-center gap-2">
              <Calendar className="h-4 w-4 text-gux-blue" />
              Fechas
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-400">Fecha de Inicio:</span>
                <p className="text-white">{formatDate(task.fecha_inicio)}</p>
              </div>
              <div>
                <span className="text-gray-400">Fecha de Vencimiento:</span>
                <p className="text-white">{formatDate(task.fecha_vencimiento)}</p>
              </div>
              <div>
                <span className="text-gray-400">Fecha de Creación:</span>
                <p className="text-white">{formatDate(task.fecha_creacion)}</p>
              </div>
              <div>
                <span className="text-gray-400">Última Actualización:</span>
                <p className="text-white">{formatDate(task.fecha_actualizacion)}</p>
              </div>
            </div>
          </div>

          {/* Tags */}
          {task.tags && task.tags.length > 0 && (
            <>
              <Separator className="bg-gux-blue/20" />
              <div className="space-y-3">
                <h4 className="text-white font-medium">Etiquetas</h4>
                <div className="flex flex-wrap gap-2">
                  {task.tags.map((tag: string, index: number) => (
                    <Badge key={index} variant="secondary" className="bg-gux-navy text-gray-300">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Assignment Information */}
          {task.usuario_asignado && (
            <>
              <Separator className="bg-gux-blue/20" />
              <div className="space-y-3">
                <h4 className="text-white font-medium flex items-center gap-2">
                  <User className="h-4 w-4 text-gux-teal" />
                  Asignación
                </h4>
                <div className="text-sm">
                  <span className="text-gray-400">Asignado a:</span>
                  <p className="text-white">
                    {task.usuario_asignado.nombre} {task.usuario_asignado.apellido}
                  </p>
                  <p className="text-gray-400 text-xs">{task.usuario_asignado.email}</p>
                </div>
              </div>
            </>
          )}

        </div>
      </DialogContent>
    </Dialog>
  )
}