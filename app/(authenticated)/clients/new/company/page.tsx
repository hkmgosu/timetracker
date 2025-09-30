"use client"

import { useRouter } from "next/navigation"
import { ArrowLeft, Building2, Save } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CompanyForm, type CompanyFormData } from "@/components/clients/company-form"
import { useClients } from "@/contexts/clients-context"
import { useState } from "react"
import { useToast } from "@/components/ui/use-toast"

export default function NewCompanyPage() {
  const router = useRouter()
  const { createCompany, getPersonById, getAvailableTeams } = useClients()
  const { toast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleCreateCompany = async (data: CompanyFormData) => {
    setIsSubmitting(true)

    try {
      // Convertir los IDs de contactos a objetos de contacto
      const contactPeople = data.contactPeopleIds
        .map((id) => {
          const person = getPersonById(id)
          if (!person) return null
          return {
            id,
            name: `${person.firstName} ${person.lastName}`,
            position: person.position,
            email: person.email,
            phone: person.phone,
          }
        })
        .filter(Boolean) as Array<{
        id: string
        name: string
        position: string
        email: string
        phone: string
      }>

      // Convertir los IDs de equipos a objetos de equipo
      const availableTeams = getAvailableTeams()
      const assignedTeams = data.assignedTeamIds
        .map((id) => {
          const team = availableTeams.find((t) => t.id === id)
          if (!team) return null
          return {
            id,
            name: team.name,
          }
        })
        .filter(Boolean) as Array<{
        id: number
        name: string
      }>

      // Determinar si está asignado al usuario o equipo actual
      // En una implementación real, esto vendría del contexto de usuario
      const currentTeamId = 5 // ID de "Producto"
      const isAssignedToCurrentTeam = assignedTeams.some((team) => team.id === currentTeamId)

      console.log('🔄 [CompanyCreate] Creating company with contact people IDs:', data.contactPeopleIds)

      // Crear la empresa usando la función correcta del contexto
      await createCompany({
        name: data.name,
        industry: data.industry,
        email: data.email,
        phone: data.phone,
        website: data.website,
        address: data.address,
        description: data.description,
        clientType: data.clientType,
        rut: data.rut, // Incluir el RUT en los datos de la empresa
        contactPeople: contactPeople, // Incluir los contactos seleccionados
        contactPeopleIds: data.contactPeopleIds, // Enviar IDs para asociaciones
        // Incluir campos de contrato
        isIndefiniteContract: data.isIndefiniteContract,
        contractEndDate: data.contractEndDate,
        clientCommitment: data.clientCommitment,
        currency: data.currency,
        hourlyRate: data.hourlyRate,
      } as any)

      toast({
        title: "Empresa creada",
        description: `La empresa ${data.name} ha sido creada exitosamente.`,
        variant: "default",
      })

      router.push("/clients")
    } catch (error) {
      console.error("Error al crear empresa:", error)
      toast({
        title: "Error",
        description: "Ocurrió un error al crear la empresa. Inténtalo de nuevo.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="rounded-full h-8 w-8 text-gray-400 hover:text-white hover:bg-gux-blue/20"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Volver</span>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
              <Building2 className="h-6 w-6 text-gux-blue" />
              Nueva Empresa
            </h1>
            <p className="text-gray-400">Crea una nueva empresa cliente para GUX Technologies</p>
          </div>
        </div>
      </div>

      <div className="bg-gux-darkblue border border-gux-blue/20 rounded-lg p-6">
        <CompanyForm onSubmit={handleCreateCompany} />
      </div>
    </div>
  )
}
