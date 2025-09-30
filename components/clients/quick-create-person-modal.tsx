"use client"

import type React from "react"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useClients, type ClientType } from "@/contexts/clients-context"
import { Loader2 } from "lucide-react"

interface QuickCreatePersonModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onPersonCreated: (personId: string) => void
  companyId?: string
}

interface QuickPersonFormData {
  firstName: string
  lastName: string
  position: string
  email: string
  phone: string
  clientType: ClientType
}

export function QuickCreatePersonModal({
  open,
  onOpenChange,
  onPersonCreated,
  companyId,
}: QuickCreatePersonModalProps) {
  const { createPerson } = useClients()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState<QuickPersonFormData>({
    firstName: "",
    lastName: "",
    position: "",
    email: "",
    phone: "",
    clientType: "Recurrente",
  })

  // Debug logging for company association
  console.log('🔍 [QuickCreatePersonModal] Debug info:', {
    companyId,
    hasCompanyId: !!companyId,
    willAssociateWithCompany: !!companyId
  })

  const handleChange = (field: keyof QuickPersonFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      // IMPORTANTE: Siempre crear persona SIN compañía asociada inicialmente
      // La asociación se hará cuando se guarde la empresa (nuevo o existente)
      const personData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        position: formData.position,
        email: formData.email,
        phone: formData.phone,
        company: null, // Siempre crear como persona independiente primero
        status: "Activo" as const,
        clientType: formData.clientType,
      }

      console.log('✅ [QuickCreate] Creating independent persona:', personData)

      // Llamar a createPerson para crear la persona independiente
      const newPersonId = await createPerson(personData)

      // Resetear el formulario
      setFormData({
        firstName: "",
        lastName: "",
        position: "",
        email: "",
        phone: "",
        clientType: "Recurrente",
      })

      console.log('✅ [QuickCreate] Created persona with ID:', newPersonId)

      // Notificar al componente padre con el ID real de la persona creada
      onPersonCreated(newPersonId)
      onOpenChange(false)
    } catch (error) {
      console.error("Error al crear persona:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-gux-darkblue border-gux-blue/30 text-white sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Crear Nueva Persona</DialogTitle>
          <DialogDescription className="text-gray-400">
            {companyId
              ? `Crear nueva persona. La asociación con la empresa se guardará cuando guardes el formulario de empresa.`
              : "Añade rápidamente una nueva persona independiente al sistema."
            }
          </DialogDescription>
        </DialogHeader>

        <form id="quick-person-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="quick-first-name" className="text-gray-300">
                Nombre <span className="text-red-500">*</span>
              </Label>
              <Input
                id="quick-first-name"
                placeholder="Ej: Juan"
                className="bg-gux-navy border-gux-blue/30 text-gray-200"
                required
                value={formData.firstName}
                onChange={(e) => handleChange("firstName", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="quick-last-name" className="text-gray-300">
                Apellido <span className="text-red-500">*</span>
              </Label>
              <Input
                id="quick-last-name"
                placeholder="Ej: Pérez"
                className="bg-gux-navy border-gux-blue/30 text-gray-200"
                required
                value={formData.lastName}
                onChange={(e) => handleChange("lastName", e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="quick-position" className="text-gray-300">
              Cargo <span className="text-red-500">*</span>
            </Label>
            <Input
              id="quick-position"
              placeholder="Ej: Gerente de Tecnología"
              className="bg-gux-navy border-gux-blue/30 text-gray-200"
              required
              value={formData.position}
              onChange={(e) => handleChange("position", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="quick-email" className="text-gray-300">
              Email <span className="text-red-500">*</span>
            </Label>
            <Input
              id="quick-email"
              type="email"
              title="Por favor ingresa un email válido"
              placeholder="juan@example.com"
              className="bg-gux-navy border-gux-blue/30 text-gray-200"
              required
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="quick-phone" className="text-gray-300">
              Teléfono
            </Label>
            <Input
              id="quick-phone"
              placeholder="+123456789"
              className="bg-gux-navy border-gux-blue/30 text-gray-200"
              value={formData.phone}
              onChange={(e) => handleChange("phone", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="quick-client-type" className="text-gray-300">
              Tipo de Cliente <span className="text-red-500">*</span>
            </Label>
            <Select
              required
              value={formData.clientType}
              onValueChange={(value) => handleChange("clientType", value as ClientType)}
            >
              <SelectTrigger id="quick-client-type" className="bg-gux-navy border-gux-blue/30 text-gray-200">
                <SelectValue placeholder="Seleccionar tipo" />
              </SelectTrigger>
              <SelectContent className="bg-gux-navy border-gux-blue/30">
                <SelectItem value="Recurrente">Recurrente</SelectItem>
                <SelectItem value="On-demand">On-demand</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </form>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-gux-blue/30 text-gray-300 hover:bg-gux-blue/10"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="quick-person-form"
            disabled={isSubmitting}
            className="bg-gux-blue hover:bg-gux-blue/90 text-white"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creando...
              </>
            ) : (
              "Crear Persona"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
