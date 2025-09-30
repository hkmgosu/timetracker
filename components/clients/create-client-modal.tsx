"use client"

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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CompanyForm, type CompanyFormData } from "@/components/clients/company-form"
import { PersonForm, type PersonFormData } from "@/components/clients/person-form"
import { Building2, User } from "lucide-react"
import { useClients } from "@/contexts/clients-context"

interface CreateClientModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateClientModal({ open, onOpenChange }: CreateClientModalProps) {
  const [clientType, setClientType] = useState<"company" | "person">("company")
  const { addCompany, addPerson } = useClients()

  const handleCreateCompany = (data: CompanyFormData) => {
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
      id: number
      name: string
      position: string
      email: string
      phone: string
    }>

    // Crear la empresa
    addCompany({
      name: data.name,
      industry: data.industry,
      email: data.email,
      phone: data.phone,
      website: data.website,
      address: data.address,
      description: data.description,
      status: data.status,
      clientType: data.clientType,
      projects: 0,
      people: contactPeople.length,
      assignedToCurrentUser: true,
      assignedToCurrentTeam: true,
      contactPeople,
      projectsList: [],
    })

    onOpenChange(false)
  }

  const handleCreatePerson = (data: PersonFormData) => {
    // Crear la persona
    addPerson({
      firstName: data.firstName,
      lastName: data.lastName,
      position: data.position,
      email: data.email,
      phone: data.phone,
      company: data.companyId ? { id: data.companyId, name: "Company" } : null,
      status: data.status,
      clientType: data.clientType,
      projects: 0,
      assignedToCurrentUser: true,
      assignedToCurrentTeam: true,
      projectsList: [],
    })

    onOpenChange(false)
  }

  // Estas funciones son necesarias para el formulario de empresa
  const { getPersonById } = useClients()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-gux-darkblue border-gux-blue/30 text-white max-w-3xl p-0">
        <DialogHeader className="p-6 pb-2">
          <DialogTitle className="text-xl">Nuevo Cliente</DialogTitle>
          <DialogDescription className="text-gray-400">Crea un nuevo cliente para GUX Technologies</DialogDescription>
        </DialogHeader>

        <Tabs
          value={clientType}
          onValueChange={(value) => setClientType(value as "company" | "person")}
          className="px-6"
        >
          <TabsList className="bg-gux-navy border-gux-blue/20 w-full grid grid-cols-2">
            <TabsTrigger
              value="company"
              className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal flex items-center gap-2"
            >
              <Building2 className="h-4 w-4" />
              Empresa
            </TabsTrigger>
            <TabsTrigger
              value="person"
              className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal flex items-center gap-2"
            >
              <User className="h-4 w-4" />
              Persona
            </TabsTrigger>
          </TabsList>

          <TabsContent value="company" className="mt-4">
            <CompanyForm onSubmit={handleCreateCompany} />
          </TabsContent>

          <TabsContent value="person" className="mt-4">
            <PersonForm onSubmit={handleCreatePerson} />
          </TabsContent>
        </Tabs>

        <DialogFooter className="p-6 pt-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-gux-blue/30 text-gray-300 hover:bg-gux-blue/10"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form={clientType === "company" ? "company-form" : "person-form"}
            className="bg-gux-blue hover:bg-gux-blue/90 text-white"
          >
            Crear {clientType === "company" ? "Empresa" : "Persona"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
