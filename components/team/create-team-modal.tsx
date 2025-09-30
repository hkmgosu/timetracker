"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Save } from "lucide-react"
import { useTeams } from "@/contexts/teams-context"
import { useToast } from "@/components/ui/use-toast"

interface CreateTeamModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onTeamCreated?: () => void
}

export function CreateTeamModal({ open, onOpenChange, onTeamCreated }: CreateTeamModalProps) {
  const [teamName, setTeamName] = useState("")
  const [teamDescription, setTeamDescription] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { createTeam } = useTeams()
  const { toast } = useToast()

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      setTeamName("")
      setTeamDescription("")
    }
  }, [open])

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
      // Usar el contexto para crear el equipo
      await createTeam({
        name: teamName,
        description: teamDescription,
      })

      console.log("Nuevo equipo creado:", { name: teamName, description: teamDescription })

      // Mostrar toast de éxito
      toast({
        variant: "success",
        title: "¡Célula creada exitosamente!",
        description: `La célula "${teamName}" ha sido creada exitosamente.`,
      })
      
      // Cerrar el modal inmediatamente
      onTeamCreated?.()
      onOpenChange(false)

    } catch (error) {
      console.error("Error al crear el equipo:", error)
      
      // Mostrar toast de error
      toast({
        title: "Error al crear célula",
        description: "No se pudo crear la célula. Por favor intenta nuevamente.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-gux-darkblue border-gux-blue/20 text-white">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-white">
            Nueva Célula
          </DialogTitle>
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

          <div className="flex justify-end gap-2 pt-2">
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
        </form>
      </DialogContent>
    </Dialog>
  )
}
