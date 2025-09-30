"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, Building2, Trash2 } from "lucide-react"
import { useClients } from "@/contexts/clients-context"
import { CompanyForm, type CompanyFormData, type Currency } from "@/components/clients/company-form"
import { useToast } from "@/components/ui/use-toast"
import Link from "next/link"

export default function CompanyDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const { getCompanyById, updateCompany, deleteCompany, getPersonById, getAvailableTeams, loading } = useClients()
  const [isLoading, setIsLoading] = useState(true)
  const [initialData, setInitialData] = useState<CompanyFormData | null>(null)

  const companyId = params.id as string

  useEffect(() => {
    // Esperar a que el contexto se haya cargado
    if (loading) {
      return
    }
    
    const loadCompanyData = async () => {
      try {
        const company = await getCompanyById(companyId)
        if (company) {
          // Convertir los datos de la empresa al formato del formulario
          console.log('🔍 [CompanyEdit] Datos recibidos de la API:', company)
          console.log('🔍 [CompanyEdit] Campos disponibles en company:', Object.keys(company))
          
          const mappedData = {
            id: company.id, // Add ID for useEffect trigger in form
            name: company.name ?? "",
            industry: company.industry ?? "",
            rut: company.rut ?? "",
            email: company.email ?? "",
            phone: company.phone ?? "",
            website: company.website ?? "",
            address: company.address ?? "",
            description: company.description ?? "",
            status: company.status ?? "Activo",
            clientType: company.clientType ?? "Recurrente",
            contactPeopleIds: (company.contacts ?? []).map((contact) => contact.id) ?? [],
            assignedTeamIds: (company.assignedTeams ?? []).map((team) => team.id) ?? [],
            // Usar datos reales de la base de datos
            clientCommitment: company.clientCommitment ?? "",
            currency: (company.currency as Currency) ?? "CLP",
            hourlyRate: company.hourlyRate ?? 0,
            isIndefiniteContract: company.isIndefiniteContract ?? (company.contractType === 'Indefinido'),
            contractEndDate: company.contractEndDate ?? "",
          } as CompanyFormData
          
          console.log('🔍 [CompanyEdit] Datos mapeados para el formulario:', mappedData)
          console.log('✅ [CompanyEdit] InitialData set successfully with', Object.keys(mappedData).length, 'fields')
          setInitialData(mappedData)
        } else {
          toast({
            title: "Error",
            description: "No se encontró la empresa solicitada",
            variant: "destructive",
          })
          router.push("/clients")
        }
      } catch (error) {
        console.error('Error loading company:', error)
        toast({
          title: "Error",
          description: "Error al cargar los datos de la empresa",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }
    
    loadCompanyData()
  }, [companyId, getCompanyById, router, toast, loading])

  const handleSubmit = async (data: CompanyFormData) => {
    try {
      console.log('🔄 [CompanyEdit] Submitting form with data:', data)
      console.log('🔄 [CompanyEdit] Contact people IDs:', data.contactPeopleIds)
      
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

    // Actualizar la empresa
    await updateCompany(companyId, {
      name: data.name,
      industry: data.industry,
      rut: data.rut, // Incluir el RUT en la actualización
      email: data.email,
      phone: data.phone,
      website: data.website,
      address: data.address,
      description: data.description,
      status: data.status,
      clientType: data.clientType,
      people: contactPeople.length,
      contactPeople,
      contactPeopleIds: data.contactPeopleIds, // Enviar IDs para asociaciones
      assignedTeams,
      assignedToCurrentTeam: isAssignedToCurrentTeam,
      assignedToCurrentUser: isAssignedToCurrentTeam, // Si el equipo está asignado, el usuario también
      // Incluir campos de contrato
      isIndefiniteContract: data.isIndefiniteContract,
      contractEndDate: data.contractEndDate,
      clientCommitment: data.clientCommitment,
      currency: data.currency,
      hourlyRate: data.hourlyRate,
      // Agregar asociaciones de personas
      contactPeopleIds: data.contactPeopleIds,
    } as any)

    router.push("/clients")
    } catch (error) {
      console.error('Error updating company:', error)
      toast({
        title: "Error",
        description: "Error al actualizar la empresa",
        variant: "destructive",
      })
    }
  }

  const handleDelete = async () => {
    if (!confirm('¿Estás seguro de que deseas eliminar esta empresa? Esta acción no se puede deshacer.')) {
      return
    }

    try {
      await deleteCompany(companyId)
      toast({
        title: "Empresa eliminada",
        description: "La empresa ha sido eliminada exitosamente.",
      })
      router.push("/clients")
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al eliminar la empresa.",
        variant: "destructive",
      })
    }
  }

  if (isLoading || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-white">Cargando...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild className="mr-2">
            <Link href="/clients">
              <ArrowLeft className="h-5 w-5 text-gray-400" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
              <Building2 className="h-6 w-6 text-gux-blue" />
              {initialData?.name}
            </h1>
            <p className="text-gray-400">Editar información de la empresa</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            className="border-red-500/30 text-red-500 hover:bg-red-500/10 hover:text-red-400"
            onClick={handleDelete}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Eliminar
          </Button>
        </div>
      </div>

      <Card className="border-gux-blue/20 bg-gux-darkblue">
        <CardHeader>
          <CardTitle className="text-white">Información de la Empresa</CardTitle>
        </CardHeader>
        <CardContent>{initialData && <CompanyForm initialData={initialData} onSubmit={handleSubmit} />}</CardContent>
      </Card>
    </div>
  )
}
