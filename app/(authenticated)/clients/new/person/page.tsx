"use client"

import { useRouter } from "next/navigation"
import { ArrowLeft, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { PersonForm, type PersonFormData } from "@/components/clients/person-form"
import { useClients } from "@/contexts/clients-context"
import { useToast } from "@/components/ui/use-toast"

export default function NewPersonPage() {
  const router = useRouter()
  const { toast } = useToast()
  const { refreshData } = useClients()

  const handleCreatePerson = async (data: PersonFormData) => {

    try {
      // Llamar a la API para crear la persona
      const response = await fetch('/api/clients/people', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          phone: data.phone,
          position: data.position,
          clientType: data.clientType,
          status: data.status,
          companyId: data.companyId // Incluir la empresa asociada
        })
      })

      if (response.ok) {
        const result = await response.json()
        
        // Actualizar la lista de clientes
        await refreshData()
        
        toast({
          title: "Persona creada",
          description: `${data.firstName} ${data.lastName} ha sido creado exitosamente.`,
        })
        router.push("/clients")
      } else {
        const error = await response.json()
        throw new Error(error.error || 'Error creando persona')
      }
    } catch (error) {
      console.error('Error creating person:', error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Ocurrió un error al crear la persona.",
        variant: "destructive",
      })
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
              <User className="h-6 w-6 text-gux-blue" />
              Nueva Persona
            </h1>
            <p className="text-gray-400">Crea un nuevo contacto cliente para GUX Technologies</p>
          </div>
        </div>
      </div>

      <div className="bg-gux-darkblue border border-gux-blue/20 rounded-lg p-6">
        <PersonForm onSubmit={handleCreatePerson} />
      </div>
    </div>
  )
}
