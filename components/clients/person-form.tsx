"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Save } from "lucide-react"
import { useClients, type ClientType } from "@/contexts/clients-context"

export interface PersonFormData {
  firstName: string
  lastName: string
  position: string
  email: string
  phone: string
  companyId: string | null
  status: "Activo" | "Inactivo"
  clientType: ClientType
}

interface PersonFormProps {
  initialData?: PersonFormData
  onSubmit: (data: PersonFormData) => void
}

export function PersonForm({ initialData, onSubmit }: PersonFormProps) {
  const { getAvailableCompanies, loading } = useClients()
  const emailRef = useRef<HTMLInputElement>(null)


  const [formData, setFormData] = useState<PersonFormData>(
    initialData || {
      firstName: "",
      lastName: "",
      position: "",
      email: "",
      phone: "",
      companyId: null,
      status: "Activo",
      clientType: "Recurrente",
    },
  )

  // Update form data when initialData changes
  useEffect(() => {
    if (initialData) {
      setFormData({
        firstName: initialData.firstName || "",
        lastName: initialData.lastName || "",
        position: initialData.position || "",
        email: initialData.email || "",
        phone: initialData.phone || "",
        companyId: initialData.companyId || null,
        status: initialData.status || "Activo",
        clientType: initialData.clientType || "Recurrente",
      })
    }
  }, [initialData])

  useEffect(() => {
    const setupEmailValidation = () => {
      if (emailRef.current) {
        const emailInput = emailRef.current
        
        const handleInvalid = (e: Event) => {
          const target = e.target as HTMLInputElement
          if (target.validity.typeMismatch) {
            target.setCustomValidity('Por favor ingresa un email válido')
          } else if (target.validity.valueMissing) {
            target.setCustomValidity('Por favor completa este campo')
          }
        }
        
        const handleInput = (e: Event) => {
          const target = e.target as HTMLInputElement
          target.setCustomValidity('')
        }
        
        emailInput.addEventListener('invalid', handleInvalid)
        emailInput.addEventListener('input', handleInput)
        
        return () => {
          emailInput.removeEventListener('invalid', handleInvalid)
          emailInput.removeEventListener('input', handleInput)
        }
      }
    }
    
    return setupEmailValidation()
  }, [initialData])

  const handleChange = (field: keyof PersonFormData, value: string | null) => {
    setFormData({ ...formData, [field]: value })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    const form = e.target as HTMLFormElement
    if (!form.checkValidity()) {
      form.reportValidity()
      return
    }
    
    onSubmit(formData)
  }

  return (
    <form id="person-form" onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="first-name" className="text-gray-300">
            Nombre <span className="text-red-500">*</span>
          </Label>
          <Input
            id="first-name"
            type="text"
            placeholder="Ej: Juan"
            className="bg-gux-navy border-gux-blue/30 text-gray-200"
            required
            minLength={2}
            maxLength={50}
            value={formData.firstName}
            onChange={(e) => handleChange("firstName", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="last-name" className="text-gray-300">
            Apellido <span className="text-red-500">*</span>
          </Label>
          <Input
            id="last-name"
            type="text"
            placeholder="Ej: Pérez"
            className="bg-gux-navy border-gux-blue/30 text-gray-200"
            required
            minLength={2}
            maxLength={50}
            value={formData.lastName}
            onChange={(e) => handleChange("lastName", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email" className="text-gray-300">
            Email
          </Label>
          <Input
            ref={emailRef}
            id="email"
            type="email"
            title="Por favor ingresa un email válido"
            placeholder="juan@example.com"
            className="bg-gux-navy border-gux-blue/30 text-gray-200"
            maxLength={100}
            value={formData.email}
            onChange={(e) => handleChange("email", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone" className="text-gray-300">
            Teléfono
          </Label>
          <Input
            id="phone"
            type="tel"
            placeholder="+56 9 1234 5678"
            className="bg-gux-navy border-gux-blue/30 text-gray-200"
            maxLength={20}
            value={formData.phone}
            onChange={(e) => handleChange("phone", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="position" className="text-gray-300">
            Cargo <span className="text-red-500">*</span>
          </Label>
          <Input
            id="position"
            type="text"
            placeholder="Ej: Gerente de Tecnología"
            className="bg-gux-navy border-gux-blue/30 text-gray-200"
            required
            maxLength={100}
            value={formData.position}
            onChange={(e) => handleChange("position", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="company" className="text-gray-300">
            Empresa Asociada
          </Label>
          <Select
            value={formData.companyId || "none"}
            onValueChange={(value) => handleChange("companyId", value === "none" ? null : value)}
          >
            <SelectTrigger id="company" className="bg-gux-navy border-gux-blue/30 text-gray-200">
              <SelectValue placeholder="Seleccionar empresa (opcional)" />
            </SelectTrigger>
            <SelectContent className="bg-gux-navy border-gux-blue/30">
              <SelectItem value="none">Independiente / Sin empresa</SelectItem>
              {loading ? (
                <SelectItem value="loading" disabled>Cargando empresas...</SelectItem>
              ) : (
                getAvailableCompanies().map((company) => (
                  <SelectItem key={company.id} value={company.id}>
                    {company.name}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="status" className="text-gray-300">
            Estado <span className="text-red-500">*</span>
          </Label>
          <Select
            required
            value={formData.status}
            onValueChange={(value) => handleChange("status", value as "Activo" | "Inactivo")}
          >
            <SelectTrigger id="status" className="bg-gux-navy border-gux-blue/30 text-gray-200">
              <SelectValue placeholder="Seleccionar estado" />
            </SelectTrigger>
            <SelectContent className="bg-gux-navy border-gux-blue/30">
              <SelectItem value="Activo">Activo</SelectItem>
              <SelectItem value="Inactivo">Inactivo</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="clientType" className="text-gray-300">
            Tipo de Cliente <span className="text-red-500">*</span>
          </Label>
          <Select
            required
            value={formData.clientType}
            onValueChange={(value) => handleChange("clientType", value as ClientType)}
          >
            <SelectTrigger id="clientType" className="bg-gux-navy border-gux-blue/30 text-gray-200">
              <SelectValue placeholder="Seleccionar tipo" />
            </SelectTrigger>
            <SelectContent className="bg-gux-navy border-gux-blue/30">
              <SelectItem value="Recurrente">Recurrente</SelectItem>
              <SelectItem value="On-demand">On-demand</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      
      <div className="flex justify-end pt-4">
        <Button type="submit" className="bg-gux-blue hover:bg-gux-blue/90 text-white">
          <Save className="h-4 w-4 mr-2" />
          Guardar Cambios
        </Button>
      </div>
    </form>
  )
}
