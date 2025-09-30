"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, Trash2, User } from "lucide-react"
import { useClients } from "@/contexts/clients-context"
import { PersonForm, type PersonFormData } from "@/components/clients/person-form"
import { useToast } from "@/components/ui/use-toast"
import Link from "next/link"

export default function PersonDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const { getPersonById, updatePerson, deletePerson, getCompanyById, loading, people } = useClients()
  const [isLoading, setIsLoading] = useState(true)
  const [initialData, setInitialData] = useState<PersonFormData | null>(null)

  const personId = params.id as string

  useEffect(() => {
    // Esperar a que el contexto se haya cargado
    if (loading) {
      return
    }
    
    const person = getPersonById(personId)
    if (person) {
      // Convertir los datos de la persona al formato del formulario
      const newFormData = {
        firstName: person.firstName,
        lastName: person.lastName,
        position: person.position,
        email: person.email,
        phone: person.phone,
        companyId: person.company?.id || null,
        status: person.status,
        clientType: person.clientType || "Recurrente",
      }
      
      // Solo actualizar si los datos han cambiado
      setInitialData(prev => {
        if (!prev || JSON.stringify(prev) !== JSON.stringify(newFormData)) {
          return newFormData
        }
        return prev
      })
    } else {
      // Solo mostrar error si el contexto ya terminó de cargar
      toast({
        title: "Error",
        description: "No se encontró la persona solicitada",
        variant: "destructive",
      })
      router.push("/clients")
    }
    setIsLoading(false)
  }, [personId, getPersonById, router, toast, loading, people])

  const handleSubmit = async (data: PersonFormData) => {
    try {
      console.log('🔄 [PersonEdit] Submitting form data:', data)

      // Actualizar la persona - solo pasar companyId, no el objeto company completo
      await updatePerson(personId, {
        firstName: data.firstName,
        lastName: data.lastName,
        position: data.position,
        email: data.email,
        phone: data.phone,
        company: data.companyId ? { id: data.companyId } : null, // Solo pasar el ID
        status: data.status,
        clientType: data.clientType,
      })

      // Solo navegar después de que la actualización sea exitosa
      router.push("/clients")
    } catch (error) {
      console.error('Error updating person:', error)
      toast({
        title: "Error",
        description: "Error al actualizar la persona",
        variant: "destructive",
      })
    }
  }

  const handleDelete = async () => {
    if (!confirm('¿Estás seguro de que deseas eliminar esta persona? Esta acción no se puede deshacer.')) {
      return
    }

    try {
      await deletePerson(personId)
      toast({
        title: "Persona eliminada",
        description: "La persona ha sido eliminada exitosamente.",
      })
      router.push("/clients")
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al eliminar la persona.",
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
              <User className="h-6 w-6 text-gux-blue" />
              {initialData ? `${initialData.firstName} ${initialData.lastName}` : ""}
            </h1>
            <p className="text-gray-400">Editar información de la persona</p>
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
          <CardTitle className="text-white">Información Personal</CardTitle>
        </CardHeader>
        <CardContent>{initialData && <PersonForm initialData={initialData} onSubmit={handleSubmit} />}</CardContent>
      </Card>
    </div>
  )
}
