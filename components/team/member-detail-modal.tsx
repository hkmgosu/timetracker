"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Pencil, Save, X } from "lucide-react"
import { useUser } from "@/contexts/user-context"

interface MemberDetailModalProps {
  isOpen: boolean
  onClose: () => void
  member: any
  isCurrentUser: boolean
}

export function MemberDetailModal({ isOpen, onClose, member, isCurrentUser }: MemberDetailModalProps) {
  const { role } = useUser()
  const [isEditing, setIsEditing] = useState(false)
  const canEdit = isCurrentUser || role === "leader" || role === "admin"

  // Función para formatear fechas
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(date)
  }

  // Función para formatear fechas de cumpleaños (sin año)
  const formatBirthDate = (dateString: string) => {
    const date = new Date(dateString)
    return new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "long",
    }).format(date)
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-3xl bg-gux-darkblue border-gux-blue/20 text-white">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-white">Detalle del miembro</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Columna izquierda con avatar */}
          <div className="flex flex-col items-center space-y-4">
            <Avatar className="h-32 w-32">
              <AvatarImage src={member.avatarUrl || "/placeholder.svg"} alt={member.name} />
              <AvatarFallback className="text-2xl bg-gux-blue/20 text-gux-teal">
                {member.name
                  .split(" ")
                  .map((n: string) => n[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>
            {isCurrentUser && (
              <Button variant="outline" size="sm" className="border-gux-blue/30 text-gray-300 hover:bg-gux-blue/10">
                Cambiar foto
              </Button>
            )}
          </div>

          {/* Columna central e información principal */}
          <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-gray-300">
                Nombre completo
              </Label>
              <Input
                id="name"
                value={member.name}
                readOnly={!isEditing}
                className={`bg-gux-darkblue border-gux-blue/30 text-white ${!isEditing ? "opacity-80" : ""}`}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-gray-300">
                Correo electrónico
              </Label>
              <Input
                id="email"
                value={member.email}
                readOnly={!isEditing}
                className={`bg-gux-darkblue border-gux-blue/30 text-white ${!isEditing ? "opacity-80" : ""}`}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="role" className="text-gray-300">
                Rol
              </Label>
              <Input
                id="role"
                value={member.role}
                readOnly={!isEditing}
                className={`bg-gux-darkblue border-gux-blue/30 text-white ${!isEditing ? "opacity-80" : ""}`}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="team" className="text-gray-300">
                Equipo
              </Label>
              <Input
                id="team"
                value={member.team}
                readOnly={!isEditing}
                className={`bg-gux-darkblue border-gux-blue/30 text-white ${!isEditing ? "opacity-80" : ""}`}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone" className="text-gray-300">
                Teléfono
              </Label>
              <Input
                id="phone"
                value={member.phone || "No especificado"}
                readOnly={!isEditing}
                className={`bg-gux-darkblue border-gux-blue/30 text-white ${!isEditing ? "opacity-80" : ""}`}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location" className="text-gray-300">
                Ubicación
              </Label>
              <Input
                id="location"
                value={`${member.city}, ${member.country}`}
                readOnly={!isEditing}
                className={`bg-gux-darkblue border-gux-blue/30 text-white ${!isEditing ? "opacity-80" : ""}`}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="address" className="text-gray-300">
                Dirección
              </Label>
              <Input
                id="address"
                value={member.address || "No especificada"}
                readOnly={!isEditing}
                className={`bg-gux-darkblue border-gux-blue/30 text-white ${!isEditing ? "opacity-80" : ""}`}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="nationality" className="text-gray-300">
                Nacionalidad
              </Label>
              <Input
                id="nationality"
                value={member.nationality || "No especificada"}
                readOnly={!isEditing}
                className={`bg-gux-darkblue border-gux-blue/30 text-white ${!isEditing ? "opacity-80" : ""}`}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="birthDate" className="text-gray-300">
                Fecha de nacimiento
              </Label>
              <Input
                id="birthDate"
                value={member.birthDate ? formatBirthDate(member.birthDate) : "No especificada"}
                readOnly={true}
                className="bg-gux-darkblue border-gux-blue/30 text-white opacity-80"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="joinDate" className="text-gray-300">
                Fecha de ingreso
              </Label>
              <Input
                id="joinDate"
                value={member.joinDate ? formatDate(member.joinDate) : "No especificada"}
                readOnly={true}
                className="bg-gux-darkblue border-gux-blue/30 text-white opacity-80"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end mt-4 gap-2">
          {canEdit && !isEditing ? (
            <Button onClick={() => setIsEditing(true)} className="bg-gux-blue hover:bg-gux-blue/90 text-white">
              <Pencil className="mr-2 h-4 w-4" />
              Editar
            </Button>
          ) : isEditing ? (
            <>
              <Button
                variant="outline"
                onClick={() => setIsEditing(false)}
                className="border-gux-blue/30 text-gray-300 hover:bg-gux-blue/10"
              >
                <X className="mr-2 h-4 w-4" />
                Cancelar
              </Button>
              <Button onClick={() => setIsEditing(false)} className="bg-gux-blue hover:bg-gux-blue/90 text-white">
                <Save className="mr-2 h-4 w-4" />
                Guardar
              </Button>
            </>
          ) : (
            <Button
              variant="outline"
              onClick={onClose}
              className="border-gux-blue/30 text-gray-300 hover:bg-gux-blue/10"
            >
              Cerrar
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
