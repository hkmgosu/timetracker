"use client"

import React, { useState } from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Loader2, Trash2, AlertTriangle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface DeleteTaskDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  task: any | null
}

export function DeleteTaskDialog({ open, onOpenChange, task }: DeleteTaskDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)

  const handleDelete = async () => {
    if (!task?.id) return

    setLoading(true)
    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "DELETE",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        let errorMessage = "Error al eliminar la tarea"
        try {
          const error = await response.json()
          errorMessage = error.message || error.error || errorMessage
        } catch (e) {
          // If response isn't JSON, use status text
          errorMessage = `Error ${response.status}: ${response.statusText}`
        }
        throw new Error(errorMessage)
      }

      toast({
        title: "Tarea eliminada",
        description: "La tarea se ha eliminado exitosamente.",
      })

      onOpenChange(false)

      // Reload the page to refresh the tasks list
      window.location.reload()
    } catch (error) {
      console.error("Error deleting task:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al eliminar la tarea",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  if (!task) return null

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="bg-gux-darkblue border-gux-blue/30" data-testid="delete-task-dialog">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-white flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-400" />
            Confirmar Eliminación
          </AlertDialogTitle>
          <AlertDialogDescription className="text-gray-400">
            ¿Estás seguro que deseas eliminar la tarea "{task.nombre}"?
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="my-4 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-400 mt-0.5 flex-shrink-0" />
            <div className="space-y-2">
              <p className="text-red-400 font-medium text-sm">⚠️ Esta acción no se puede deshacer</p>
              <div className="text-gray-300 text-sm space-y-1">
                <p>• Se eliminará la tarea permanentemente</p>
                <p>• Se eliminarán todos los registros de horas asociados</p>
                <p>• No se podrá recuperar la información</p>
              </div>
            </div>
          </div>
        </div>

        {task.horas_registradas && task.horas_registradas > 0 && (
          <div className="my-4 p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-amber-400 font-medium text-sm">Esta tarea tiene horas registradas</p>
                <p className="text-gray-300 text-sm">
                  Se perderán {task.horas_registradas} horas de trabajo registradas.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="bg-gux-navy/50 p-3 rounded text-sm">
          <p className="text-gray-400">
            <strong className="text-white">Tarea a eliminar:</strong>
          </p>
          <p className="text-white mt-1">{task.nombre}</p>
          {task.descripcion && (
            <p className="text-gray-400 mt-1 text-xs">{task.descripcion}</p>
          )}
          {task.proyecto && (
            <p className="text-gray-400 text-xs mt-1">
              Proyecto: {task.proyecto.nombre}
            </p>
          )}
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel
            className="border-gux-blue/30 text-gray-300 hover:bg-gux-blue/10"
            disabled={loading}
          >
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={loading}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Eliminando...
              </>
            ) : (
              <>
                <Trash2 className="mr-2 h-4 w-4" />
                Eliminar Tarea
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}