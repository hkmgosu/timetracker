"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Plus, X, Check, UserPlus, HelpCircle, Save } from 'lucide-react'
import { useClients, type ClientType } from "@/contexts/clients-context"
import { useUser } from "@/contexts/user-context"
import { Checkbox } from "@/components/ui/checkbox"
import { QuickCreatePersonModal } from "@/components/clients/quick-create-person-modal"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

export type Currency = "UF" | "CLP" | "USD"

export interface CompanyFormData {
  id?: string // Optional ID for edit mode
  name: string
  industry: string
  email: string
  phone: string
  website: string
  address: string
  description: string
  status: "Activo" | "Inactivo"
  clientType: ClientType
  contactPeopleIds: string[]
  contactPeople?: Array<{
    name: string
    position: string
    email: string
    phone: string
  }>
  assignedTeamIds: number[]
  rut?: string
  // Nuevos campos (opcionales para empresas existentes)
  clientCommitment?: string
  currency?: Currency
  hourlyRate?: number
  isIndefiniteContract?: boolean
  contractEndDate?: string
}

interface CompanyFormProps {
  initialData?: CompanyFormData
  onSubmit: (data: CompanyFormData) => void
}

export function CompanyForm({ initialData, onSubmit }: CompanyFormProps) {
  const { getAvailablePeople, getAvailablePeopleForContacts, getIndependentPeople, getAvailableTeams } = useClients()
  const { role } = useUser()
  const isAdmin = role === "admin"
  const emailRef = useRef<HTMLInputElement>(null)

  const availablePeople = getAvailablePeople()
  const availablePeopleForContacts = getAvailablePeopleForContacts()
  const independentPeople = getIndependentPeople()
  const availableTeams = getAvailableTeams()

  // Asegurarse de que haya al menos un equipo asignado en los datos iniciales
  const defaultTeamIds = initialData?.assignedTeamIds?.length ? initialData.assignedTeamIds : [5]

  const [formData, setFormData] = useState<CompanyFormData>(
    initialData || {
      name: "",
      industry: "",
      email: "",
      phone: "",
      website: "",
      address: "",
      description: "",
      status: "Activo",
      clientType: "Recurrente",
      contactPeopleIds: [],
      contactPeople: [],
      assignedTeamIds: defaultTeamIds,
      rut: "",
      // Nuevos campos con valores por defecto
      clientCommitment: "",
      currency: "CLP",
      hourlyRate: 0,
      isIndefiniteContract: false,
      contractEndDate: "",
    },
  )

  const [selectedPersonId, setSelectedPersonId] = useState<string>("")
  const [isQuickCreatePersonOpen, setIsQuickCreatePersonOpen] = useState(false)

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

  const handleChange = (field: keyof CompanyFormData, value: string | number | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleAddPerson = () => {
    if (!selectedPersonId) return
    
    console.log('Adding person:', selectedPersonId)
    console.log('People for selection:', peopleForSelection)
    
    // El ID podría be string (UUID) no número
    const person = peopleForSelection.find(p => p.id === selectedPersonId)
    if (person && !formData.contactPeopleIds.includes(selectedPersonId)) {
      console.log('✅ Person found:', person)
      const newContactPeopleIds = [...formData.contactPeopleIds, selectedPersonId]
      console.log('🔄 Updating contactPeopleIds:', newContactPeopleIds)
      setFormData((prev) => ({
        ...prev,
        contactPeopleIds: newContactPeopleIds,
      }))
      setSelectedPersonId("")
      console.log('✅ Person added to form data')
    } else {
      console.log('❌ Person not found or already added:', {
        personFound: !!person,
        alreadyIncluded: formData.contactPeopleIds.includes(selectedPersonId),
        currentIds: formData.contactPeopleIds
      })
    }
  }

  const handleRemovePerson = async (personId: string) => {
    console.log('🗑️ [RemovePerson] Removing person with ID:', personId)
    console.log('🗑️ [RemovePerson] Current contactPeopleIds:', formData.contactPeopleIds)
    
    try {
      // 1. Update the database - set empresa_id to NULL for this person
      const response = await fetch(`/api/clients/people/${personId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          companyId: null // Remove company association
        })
      })
      
      if (response.ok) {
        console.log('✅ [RemovePerson] Database updated - empresa_id set to NULL')
        
        // 2. Update local state to reflect the change
        setFormData((prev) => {
          const newContactPeopleIds = prev.contactPeopleIds.filter((id) => id !== personId)
          console.log('🗑️ [RemovePerson] New contactPeopleIds:', newContactPeopleIds)
          return {
            ...prev,
            contactPeopleIds: newContactPeopleIds,
          }
        })
        
        // 3. Remove from associatedContacts as well for immediate UI update
        setAssociatedContacts((prev) => prev.filter(contact => contact.id !== personId))
        
        console.log('✅ [RemovePerson] Person removed successfully from company and database')
      } else {
        console.error('❌ [RemovePerson] Failed to update database:', response.statusText)
      }
    } catch (error) {
      console.error('❌ [RemovePerson] Error removing person:', error)
    }
  }

  const handleRemoveContact = (contactId: string, type: 'contact' | 'person') => {
    console.log('🗑️ [RemoveContact] Removing:', { contactId, type })
    
    if (type === 'contact') {
      // Remover de contactPeople usando el nombre
      const contactName = contactId.replace('contact-', '')
      console.log('🗑️ [RemoveContact] Removing contact by name:', contactName)
      setFormData((prev) => ({
        ...prev,
        contactPeople: (prev.contactPeople || []).filter((contact) => contact.name !== contactName),
      }))
    } else {
      // Remover persona independiente
      console.log('🗑️ [RemoveContact] Removing person by ID:', contactId)
      handleRemovePerson(contactId)
    }
  }

  const handleTeamToggle = (teamId: number) => {
    setFormData((prev) => {
      // Si el equipo ya está seleccionado y no es el único, lo quitamos
      if (prev.assignedTeamIds.includes(teamId)) {
        // No permitir deseleccionar el último equipo
        if (prev.assignedTeamIds.length === 1) {
          return prev
        }
        return {
          ...prev,
          assignedTeamIds: prev.assignedTeamIds.filter((id) => id !== teamId),
        }
      }
      // Si no está seleccionado, lo añadimos
      else {
        return {
          ...prev,
          assignedTeamIds: [...prev.assignedTeamIds, teamId],
        }
      }
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    const form = e.target as HTMLFormElement
    if (!form.checkValidity()) {
      form.reportValidity()
      return
    }
    
    // TypeScript validation for complex business logic
    if (!formData.isIndefiniteContract && formData.contractEndDate) {
      const endDate = new Date(formData.contractEndDate)
      const today = new Date()
      today.setHours(0, 0, 0, 0) // Reset time to compare only dates
      
      if (endDate < today) {
        alert('La fecha de término del contrato no puede ser anterior a hoy')
        return
      }
    }
    
    // Validate hourly rate for new companies
    if (!initialData && (!formData.hourlyRate || formData.hourlyRate <= 0)) {
      alert('El valor hora debe ser mayor a 0 para empresas nuevas')
      return
    }
    
    onSubmit(formData)
  }

  const handlePersonCreated = (personId: string, contactData?: any) => {
    console.log('👤 [PersonCreated] Received:', { personId, hasContactData: !!contactData })
    
    // Si se proporcionó contactData (legacy behavior), agregar como contacto directo
    if (contactData) {
      console.log('📋 [PersonCreated] Adding as contact data:', contactData)
      setFormData((prev) => ({
        ...prev,
        contactPeople: [...(prev.contactPeople || []), contactData],
      }))
    } else if (personId) {
      // Si hay personId (new behavior), agregar como persona asociada
      console.log('🔗 [PersonCreated] Adding person ID to contactPeopleIds:', personId)
      setFormData((prev) => ({
        ...prev,
        contactPeopleIds: [...prev.contactPeopleIds, personId],
      }))
      
      // También actualizar la lista de contactos asociados para mostrar inmediatamente en UI
      if (initialData?.id) {
        // Si estamos editando una empresa existente, necesitamos refrescar los contactos asociados
        fetchAssociatedContacts(initialData.id)
      }
    }
  }

  // Estado para personas asociadas cargadas desde la API
  const [associatedContacts, setAssociatedContacts] = useState<any[]>([])
  
  // Filtrar personas que ya están seleccionadas (solo para el dropdown)
  const selectedPeople = availablePeople.filter((person) => formData.contactPeopleIds.includes(person.id))
  
  // Cargar contactos asociados cuando se está editando una empresa
  useEffect(() => {
    if (initialData?.id) {
      fetchAssociatedContacts(initialData.id)
    }
  }, [initialData?.id])

  const fetchAssociatedContacts = async (companyId: string) => {
    try {
      const response = await fetch(`/api/clients/companies/${companyId}`)
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.company.contacts) {
          // Guardar personas asociadas para mostrar en la lista
          setAssociatedContacts(data.company.contacts)
          
          // Extraer IDs de personas asociadas para el formData
          const associatedPersonIds = data.company.contacts.map((contact: any) => contact.id)
          
          setFormData(prev => ({
            ...prev,
            contactPeopleIds: associatedPersonIds
          }))
          
          console.log('✅ Contactos asociados cargados:', data.company.contacts.length)
        }
      }
    } catch (error) {
      console.error('Error fetching associated contacts:', error)
    }
  }

  // Siempre mostrar solo personas independientes (sin empresa asociada) para el dropdown
  // Esto incluye tanto crear nuevas empresas como editar empresas existentes
  const peopleForSelection = independentPeople
  const filteredPeople = peopleForSelection.filter((person) => !formData.contactPeopleIds.includes(person.id))

  // Debug: Log current state
  console.log('🔍 [CompanyForm] Current state:', {
    contactPeopleIds: formData.contactPeopleIds,
    associatedContacts: associatedContacts.length,
    independentPeople: independentPeople.length
  })

  // Combinar personas asociadas (API) con personas seleccionadas localmente (dropdown)
  const allContacts = []
  
  // 1. Agregar personas asociadas cargadas desde la API (modo edición)
  associatedContacts.forEach(contact => {
    allContacts.push({
      id: contact.id,
      type: 'person' as const,
      name: contact.name,
      position: contact.position || 'Sin cargo',
      email: contact.email,
      phone: contact.phone
    })
  })
  
  // 2. Agregar personas seleccionadas localmente que no estén ya en associatedContacts
  formData.contactPeopleIds.forEach(personId => {
    // Solo agregar si no está ya en associatedContacts
    if (!associatedContacts.find(ac => ac.id === personId)) {
      const person = independentPeople.find(p => p.id === personId)
      if (person) {
        allContacts.push({
          id: person.id,
          type: 'person' as const,
          name: `${person.firstName} ${person.lastName}`,
          position: person.position || 'Sin cargo',
          email: person.email || '',
          phone: person.phone || ''
        })
      }
    }
  })

  return (
    <TooltipProvider>
      <form id="company-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="company-name" className="text-gray-300">
              Nombre de la Empresa <span className="text-red-500">*</span>
            </Label>
            <Input
              id="company-name"
              type="text"
              placeholder="Ej: Empresa ABC"
              className="bg-gux-navy border-gux-blue/30 text-gray-200"
              required
              minLength={2}
              maxLength={100}
              value={formData.name}
              onChange={(e) => handleChange("name", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="rut" className="text-gray-300">
              RUT
            </Label>
            <Input
              id="rut"
              type="text"
              placeholder="Ej: 76.123.456-7"
              className="bg-gux-navy border-gux-blue/30 text-gray-200"
              value={formData.rut || ""}
              onChange={(e) => handleChange("rut", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="industry" className="text-gray-300">
              Industria <span className="text-red-500">*</span>
            </Label>
            <Select required value={formData.industry} onValueChange={(value) => handleChange("industry", value)}>
              <SelectTrigger id="industry" className="bg-gux-navy border-gux-blue/30 text-gray-200">
                <SelectValue placeholder="Seleccionar industria" />
              </SelectTrigger>
              <SelectContent className="bg-gux-navy border-gux-blue/30">
                <SelectItem value="Agricultura">Agricultura</SelectItem>
                <SelectItem value="Automotriz">Automotriz</SelectItem>
                <SelectItem value="Construcción">Construcción</SelectItem>
                <SelectItem value="Consultoría">Consultoría</SelectItem>
                <SelectItem value="Datos y Analytics">Datos y Analytics</SelectItem>
                <SelectItem value="Deportes">Deportes</SelectItem>
                <SelectItem value="Educación">Educación</SelectItem>
                <SelectItem value="Energía">Energía</SelectItem>
                <SelectItem value="Energía Renovable">Energía Renovable</SelectItem>
                <SelectItem value="Entretenimiento">Entretenimiento</SelectItem>
                <SelectItem value="Farmacéutica">Farmacéutica</SelectItem>
                <SelectItem value="Industrial">Industrial</SelectItem>
                <SelectItem value="Inmobiliaria">Inmobiliaria</SelectItem>
                <SelectItem value="Investigación">Investigación</SelectItem>
                <SelectItem value="Logística">Logística</SelectItem>
                <SelectItem value="Minería">Minería</SelectItem>
                <SelectItem value="Náutica">Náutica</SelectItem>
                <SelectItem value="Retail">Retail</SelectItem>
                <SelectItem value="Salud">Salud</SelectItem>
                <SelectItem value="Salud y Fitness">Salud y Fitness</SelectItem>
                <SelectItem value="Seguridad">Seguridad</SelectItem>
                <SelectItem value="Seguridad Pública">Seguridad Pública</SelectItem>
                <SelectItem value="Servicios">Servicios</SelectItem>
                <SelectItem value="Servicios Financieros">Servicios Financieros</SelectItem>
                <SelectItem value="Servicios Funerarios">Servicios Funerarios</SelectItem>
                <SelectItem value="Servicios Generales">Servicios Generales</SelectItem>
                <SelectItem value="Servicios Legales">Servicios Legales</SelectItem>
                <SelectItem value="Servicios Profesionales">Servicios Profesionales</SelectItem>
                <SelectItem value="Servicios de Impresión">Servicios de Impresión</SelectItem>
                <SelectItem value="Servicios para Mascotas">Servicios para Mascotas</SelectItem>
                <SelectItem value="Technology">Technology</SelectItem>
                <SelectItem value="Tecnología">Tecnología</SelectItem>
                <SelectItem value="Telecomunicaciones">Telecomunicaciones</SelectItem>
                <SelectItem value="Turismo">Turismo</SelectItem>
                <SelectItem value="Otra">Otra</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Campo Moneda pactada */}
          <div className="space-y-2">
            <Label htmlFor="currency" className="text-gray-300">
              Moneda pactada {!initialData ? <span className="text-red-500">*</span> : null}
            </Label>
            <Select
              required={!initialData}
              value={formData.currency || ""}
              onValueChange={(value) => handleChange("currency", value as Currency)}
            >
              <SelectTrigger id="currency" className="bg-gux-navy border-gux-blue/30 text-gray-200">
                <SelectValue placeholder="Seleccionar moneda" />
              </SelectTrigger>
              <SelectContent className="bg-gux-navy border-gux-blue/30">
                <SelectItem value="UF">UF</SelectItem>
                <SelectItem value="CLP">CLP</SelectItem>
                <SelectItem value="USD">USD</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email" className="text-gray-300">
              Email <span className="text-red-500">*</span>
            </Label>
            <Input
              ref={emailRef}
              id="email"
              type="email"
              title="Por favor ingresa un email válido"
              placeholder="contacto@empresa.com"
              className="bg-gux-navy border-gux-blue/30 text-gray-200"
              required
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
              placeholder="+56 2 1234 5678"
              className="bg-gux-navy border-gux-blue/30 text-gray-200"
              maxLength={20}
              value={formData.phone}
              onChange={(e) => handleChange("phone", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="website" className="text-gray-300">
              Sitio Web
            </Label>
            <Input
              id="website"
              type="url"
              placeholder="https://www.empresa.com"
              className="bg-gux-navy border-gux-blue/30 text-gray-200"
              maxLength={200}
              value={formData.website}
              onChange={(e) => handleChange("website", e.target.value)}
            />
          </div>

          {/* Campo Valor hora */}
          <div className="space-y-2">
            <Label htmlFor="hourly-rate" className="text-gray-300">
              Valor hora {!initialData ? <span className="text-red-500">*</span> : null}
            </Label>
            <Input
              id="hourly-rate"
              type="number"
              min="0"
              max="10000000"
              step="0.01"
              className="bg-gux-navy border-gux-blue/30 text-gray-200"
              required={!initialData}
              value={formData.hourlyRate || ""}
              onChange={(e) => handleChange("hourlyRate", Number(e.target.value))}
              placeholder={`Valor en ${formData.currency || "CLP"}`}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="address" className="text-gray-300">
              Dirección
            </Label>
            <Input
              id="address"
              type="text"
              placeholder="Calle Principal 123, Ciudad"
              className="bg-gux-navy border-gux-blue/30 text-gray-200"
              maxLength={200}
              value={formData.address}
              onChange={(e) => handleChange("address", e.target.value)}
            />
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

        {/* Campo Compromiso con el cliente */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Label htmlFor="client-commitment" className="text-gray-300">
              Compromiso con el cliente {!initialData ? <span className="text-red-500">*</span> : null}
            </Label>
            <Tooltip>
              <TooltipTrigger asChild>
                <HelpCircle className="h-4 w-4 text-gray-400" />
              </TooltipTrigger>
              <TooltipContent className="bg-gux-darkblue border-gux-blue/30 text-gray-200 max-w-xs">
                <p>Describe los entregables, horas pactadas y frecuencia acordada con el cliente.</p>
              </TooltipContent>
            </Tooltip>
          </div>
          <Textarea
            id="client-commitment"
            placeholder="Describe los entregables, horas pactadas y frecuencia..."
            className="bg-gux-navy border-gux-blue/30 text-gray-200 min-h-[100px]"
            required={!initialData}
            value={formData.clientCommitment || ""}
            onChange={(e) => handleChange("clientCommitment", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description" className="text-gray-300">
            Descripción
          </Label>
          <Textarea
            id="description"
            placeholder="Describe brevemente la empresa..."
            className="bg-gux-navy border-gux-blue/30 text-gray-200 min-h-[100px]"
            value={formData.description}
            onChange={(e) => handleChange("description", e.target.value)}
          />
        </div>

        {/* Checkbox para contrato indefinido */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="indefinite-contract"
              checked={formData.isIndefiniteContract || false}
              onCheckedChange={(checked) => handleChange("isIndefiniteContract", checked as boolean)}
              className="data-[state=checked]:bg-gux-blue data-[state=checked]:border-gux-blue"
            />
            <Label htmlFor="indefinite-contract" className="text-gray-300">
              Contrato indefinido
            </Label>
          </div>

          {/* Campo fecha de término (solo si no es indefinido) */}
          {!(formData.isIndefiniteContract || false) && (
            <div className="space-y-2">
              <Label htmlFor="contract-end-date" className="text-gray-300">
                Fecha de término del contrato <span className="text-red-500">*</span>
              </Label>
              <Input
                id="contract-end-date"
                type="date"
                className="bg-gux-navy border-gux-blue/30 text-gray-200"
                required={!(formData.isIndefiniteContract || false)}
                value={formData.contractEndDate || ""}
                onChange={(e) => handleChange("contractEndDate", e.target.value)}
              />
            </div>
          )}
        </div>

        <Card className="border-gux-blue/20 bg-gux-navy">
          <CardHeader className="pb-2">
            <CardTitle className="text-white text-lg">Contactos de la Empresa</CardTitle>
            <CardDescription className="text-gray-400">
              {initialData 
                ? "Agrega los contactos que trabajan en esta empresa"
                : "Selecciona personas independientes para asociarlas a esta empresa o crea nuevos contactos"
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-2">
              <Select value={selectedPersonId} onValueChange={setSelectedPersonId} disabled={filteredPeople.length === 0}>
                <SelectTrigger id="select-person" className="bg-gux-navy border-gux-blue/30 text-gray-200 flex-1">
                  <SelectValue
                    placeholder={
                      filteredPeople.length === 0 
                        ? (initialData ? "No hay personas disponibles" : "No hay personas independientes disponibles")
                        : (initialData ? "Seleccionar persona" : "Seleccionar persona independiente")
                    }
                  />
                </SelectTrigger>
                <SelectContent className="bg-gux-navy border-gux-blue/30">
                  {filteredPeople.map((person) => (
                    <SelectItem key={person.id} value={person.id}>
                      {person.firstName} {person.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <Button
                  type="button"
                  onClick={handleAddPerson}
                  disabled={!selectedPersonId}
                  className="bg-gux-blue hover:bg-gux-blue/90 text-white"
                >
                  <Plus className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  onClick={() => setIsQuickCreatePersonOpen(true)}
                  className="bg-gux-teal hover:bg-gux-teal/90 text-white"
                  title="Crear Nueva Persona"
                >
                  <UserPlus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              {allContacts.length === 0 ? (
                <p className="text-gray-400 text-center py-2 text-sm">No hay contactos asociados</p>
              ) : (
                allContacts.map((contact) => (
                  <div key={contact.id} className="flex items-center justify-between p-2 rounded-md bg-gux-darkblue/50">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8">
                        <AvatarImage
                          src={`/placeholder.svg?height=32&width=32&query=${contact.name}`}
                          alt={contact.name}
                        />
                        <AvatarFallback>
                          {contact.name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium text-white">{contact.name}</p>
                        <p className="text-xs text-gray-400">{contact.position}</p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveContact(contact.id, contact.type)}
                      className="h-8 w-8 p-0 text-gray-400 hover:text-red-400 hover:bg-red-500/10"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {isAdmin && (
          <Card className="border-gux-blue/20 bg-gux-navy">
            <CardHeader className="pb-2">
              <CardTitle className="text-white text-lg">Equipos Asignados</CardTitle>
              <CardDescription className="text-gray-400">
                Selecciona los equipos que tendrán acceso a este cliente
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {availableTeams.map((team) => {
                  const isChecked = formData.assignedTeamIds.includes(team.id)
                  const isDisabled = isChecked && formData.assignedTeamIds.length === 1

                  return (
                    <div
                      key={team.id}
                      className={`flex items-center gap-2 p-3 rounded-md ${
                        isDisabled ? "cursor-not-allowed" : "cursor-pointer"
                      } ${
                        isChecked
                          ? "bg-gux-blue/20 border border-gux-blue/50"
                          : "bg-gux-navy border border-gux-blue/20 hover:bg-gux-navy/80"
                      }`}
                    >
                      <Checkbox
                        id={`team-${team.id}`}
                        checked={isChecked}
                        disabled={isDisabled}
                        onCheckedChange={() => !isDisabled && handleTeamToggle(team.id)}
                        className="data-[state=checked]:bg-gux-blue data-[state=checked]:border-gux-blue"
                      />
                      <label
                        htmlFor={`team-${team.id}`}
                        className={`flex-1 text-sm ${isDisabled ? "text-gray-400" : "text-white"} cursor-pointer`}
                        onClick={() => !isDisabled && handleTeamToggle(team.id)}
                      >
                        {team.name}
                      </label>
                      {isChecked && <Check className="h-4 w-4 text-gux-blue ml-auto" />}
                    </div>
                  )
                })}
              </div>
              <p className="text-gray-400 text-sm mt-2">Se requiere al menos un equipo asignado.</p>
            </CardContent>
          </Card>
        )}
        {/* Modal para crear persona rápidamente */}
        <QuickCreatePersonModal
          open={isQuickCreatePersonOpen}
          onOpenChange={setIsQuickCreatePersonOpen}
          onPersonCreated={handlePersonCreated}
          companyId={initialData?.id} // Pass company ID if editing existing company
        />
        
        <div className="flex justify-end pt-4">
          <Button type="submit" className="bg-gux-blue hover:bg-gux-blue/90 text-white">
            <Save className="h-4 w-4 mr-2" />
            Guardar Empresa
          </Button>
        </div>
      </form>
    </TooltipProvider>
  )
}
