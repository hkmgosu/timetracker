"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Save, Trash2 } from "lucide-react"
import { useTeams } from "@/contexts/teams-context"
import { useToast } from "@/components/ui/use-toast"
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

interface EditTeamModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  team: {
    id: string
    name: string
    description?: string
    memberCount?: number
  }
  onTeamUpdated?: () => void
}

export function EditTeamModal({ open, onOpenChange, team, onTeamUpdated }: EditTeamModalProps) {
  const [teamName, setTeamName] = useState("")
  const [teamDescription, setTeamDescription] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const { updateTeam, deleteTeam } = useTeams()
  const { toast } = useToast()

  useEffect(() => {
    if (team) {
      setTeamName(team.name)
      setTeamDescription(team.description || "")
    }
  }, [team])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate team name
    const trimmedName = teamName.trim()
    if (!trimmedName) {
      toast({
        title: "Error",
        description: "El nombre del equipo es requerido",
        variant: "destructive",
      })
      return
    }
    
    if (trimmedName.length < 2) {
      toast({
        title: "Error",
        description: "El nombre del equipo debe tener al menos 2 caracteres",
        variant: "destructive",
      })
      return
    }
    
    if (trimmedName.length > 50) {
      toast({
        title: "Error",
        description: "El nombre del equipo no puede exceder 50 caracteres",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      // Usar el contexto para actualizar el equipo
      await updateTeam(team.id, {
        name: teamName,
        description: teamDescription,
      })

      console.log("Equipo actualizado:", { id: team.id, name: teamName, description: teamDescription })

      // Cerrar el modal
      onTeamUpdated?.()
      onOpenChange(false)
    } catch (error) {
      console.error("Error al actualizar el equipo:", error)
      // El error se maneja en el contexto
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)

    try {
      // Usar el contexto para eliminar el equipo
      await deleteTeam(team.id)

      console.log("Equipo eliminado:", team.id)

      toast({
        title: "Equipo eliminado",
        description: `El equipo "${team.name}" ha sido eliminado exitosamente.`,
      })

      // Cerrar los diálogos
      setIsDeleteDialogOpen(false)
      onTeamUpdated?.()
      onOpenChange(false)
    } catch (error) {
      console.error("Error al eliminar el equipo:", error)

      // Show user-friendly error message with guidance
      let errorMessage = "Error desconocido al eliminar el equipo"
      if (error instanceof Error) {
        if (error.message.includes("proyectos activos")) {
          errorMessage = `No se puede eliminar "${team.name}" porque tiene proyectos activos. Primero complete o cancele todos los proyectos asignados a este equipo.`
        } else if (error.message.includes("miembros activos")) {
          errorMessage = `No se puede eliminar "${team.name}" porque tiene miembros activos. Primero remueva todos los miembros del equipo.`
        } else {
          errorMessage = error.message
        }
      }

      toast({
        variant: "destructive",
        title: "No se puede eliminar el equipo",
        description: errorMessage,
      })
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md bg-gux-darkblue border-gux-blue/20 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-white">Editar Célula</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-gray-300">
                Nombre de la célula *
              </Label>
              <Input
                id="name"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Ej: Producto"
                required
                className="bg-gux-darkblue border-gux-blue/30 text-white"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description" className="text-gray-300">
                Descripción
              </Label>
              <Textarea
                id="description"
                value={teamDescription}
                onChange={(e) => setTeamDescription(e.target.value)}
                placeholder="Describe el propósito y objetivos de esta célula"
                className="bg-gux-darkblue border-gux-blue/30 text-white min-h-[100px]"
              />
            </div>

            <div className="flex justify-between pt-2">
              <Button
                type="button"
                variant="outline"
                className="border-red-500/30 text-red-500 hover:bg-red-500/10"
                onClick={() => setIsDeleteDialogOpen(true)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Eliminar
              </Button>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="border-gux-blue/30 text-gray-300 hover:bg-gux-blue/10"
                  disabled={isSubmitting}
                >
                  Cancelar
                </Button>
                <Button type="submit" className="bg-gux-blue hover:bg-gux-blue/90 text-white" disabled={isSubmitting}>
                  <Save className="mr-2 h-4 w-4" />
                  {isSubmitting ? "Guardando..." : "Guardar"}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent className="bg-gux-darkblue border-gux-blue/20 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription className="text-gray-300">
              Esta acción eliminará la célula "{team.name}" y no se puede deshacer.
              {team.memberCount && team.memberCount > 0 && ` Esta célula tiene ${team.memberCount} miembros que deberán ser reasignados.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-gux-blue/30 text-gray-300 hover:bg-gux-blue/10">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700 text-white">
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
