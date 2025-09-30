"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { useToast } from "@/components/ui/use-toast"
import { useSession } from "next-auth/react"

// Tipos para los clientes
export type ClientType = "Recurrente" | "On-demand"

// Tipos para paginación
export interface PaginationInfo {
  total: number
  limit: number
  offset: number
  currentPage: number
  totalPages: number
  hasMore: boolean
  hasPrevious: boolean
  startResult: number
  endResult: number
  resultText: string
  searchApplied: boolean
  statusFilter: string
  sortBy: string
  sortOrder: string
  nextPageUrl?: string | null
  prevPageUrl?: string | null
}

export interface Person {
  id: string
  firstName: string
  lastName: string
  position: string
  company: { id: string; name: string } | null
  projects: number
  status: "Activo" | "Inactivo"
  assignedToCurrentUser: boolean
  assignedToCurrentTeam: boolean
  email: string
  phone: string
  clientType?: ClientType
  projectsList: Array<{
    id: string
    name: string
    status: string
  }>
  assignedTeams?: Array<{
    id: string
    name: string
  }>
}

export interface Company {
  id: string
  name: string
  industry: string
  rut?: string // Nuevo campo opcional para RUT
  projects: number
  people: number
  status: "Activo" | "Inactivo"
  assignedToCurrentUser: boolean
  assignedToCurrentTeam: boolean
  website: string
  email: string
  phone: string
  address: string
  description: string
  clientType?: ClientType
  contactPeople: Array<{
    id: string
    name: string
    position: string
    email: string
    phone: string
  }>
  projectsList: Array<{
    id: string
    name: string
    status: string
  }>
  assignedTeams?: Array<{
    id: string
    name: string
  }>
}

// Datos iniciales vacíos - se cargan desde API
const initialCompanies: Company[] = []
const initialPeople: Person[] = []

interface ClientsContextType {
  companies: Company[]
  people: Person[]
  loading: boolean
  error: string | null
  companiesPagination: PaginationInfo | null
  peoplePagination: PaginationInfo | null
  searchQuery: string
  setSearchQuery: (query: string) => void
  loadCompanies: (params?: { search?: string; limit?: number; offset?: number; sortBy?: string; sortOrder?: string; status?: string }) => Promise<void>
  loadPeople: (params?: { search?: string; limit?: number; offset?: number; sortBy?: string; sortOrder?: string; status?: string }) => Promise<void>
  createCompany: (company: Omit<Company, "id" | "projects" | "people" | "status" | "assignedToCurrentUser" | "assignedToCurrentTeam" | "contactPeople" | "projectsList" | "assignedTeams">) => Promise<void>
  createPerson: (person: Omit<Person, "id" | "projects" | "assignedToCurrentUser" | "assignedToCurrentTeam" | "assignedTeams" | "projectsList">) => Promise<string>
  createContact: (contact: { nombre: string; apellido: string; email?: string; telefono?: string; cargo?: string; tipo_contacto?: string }, clienteId: string) => Promise<void>
  updateCompany: (id: string, company: Partial<Company>) => Promise<void>
  updatePerson: (id: string, person: Partial<Person>) => Promise<void>
  deleteCompany: (id: string) => Promise<void>
  deletePerson: (id: string) => Promise<void>
  getCompanyById: (id: string) => Promise<Company | undefined>
  getPersonById: (id: string) => Person | undefined
  getAvailableCompanies: () => { id: string; name: string }[]
  getAvailablePeople: () => Person[]
  getAvailablePeopleForContacts: () => Person[] // Solo personas activas para selector de contactos
  getIndependentPeople: () => Person[] // Solo personas independientes (sin empresa) y activas
  // Funciones de utilidad
  getAvailableTeams: () => { id: string; name: string }[]
  refreshData: () => Promise<void>
}

const ClientsContext = createContext<ClientsContextType | undefined>(undefined)

export function useClients() {
  const context = useContext(ClientsContext)
  if (!context) {
    throw new Error("useClients must be used within a ClientsProvider")
  }
  return context
}

interface ClientsProviderProps {
  children: ReactNode
}

export function ClientsProvider({ children }: ClientsProviderProps) {
  const [companies, setCompanies] = useState<Company[]>(initialCompanies)
  const [people, setPeople] = useState<Person[]>(initialPeople)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [companiesPagination, setCompaniesPagination] = useState<PaginationInfo | null>(null)
  const [peoplePagination, setPeoplePagination] = useState<PaginationInfo | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const { toast } = useToast()
  const { data: session } = useSession()

  // Función para cargar empresas con paginación
  const loadCompanies = async (params?: { search?: string; limit?: number; offset?: number; sortBy?: string; sortOrder?: string; status?: string }) => {
    if (!session?.user) return

    try {
      setLoading(true)
      setError(null)

      // Construir URL con parámetros
      const searchParams = new URLSearchParams()
      if (params?.search) searchParams.set('search', params.search)
      if (params?.limit) searchParams.set('limit', params.limit.toString())
      if (params?.offset) searchParams.set('offset', params.offset.toString())
      if (params?.sortBy) searchParams.set('sortBy', params.sortBy)
      if (params?.sortOrder) searchParams.set('sortOrder', params.sortOrder)
      if (params?.status) searchParams.set('status', params.status)

      const url = `/api/clients/companies?${searchParams.toString()}`
      console.log('🔄 [ClientsContext] Cargando empresas:', url)

      const response = await fetch(url, {
        headers: { 'Content-Type': 'application/json' }
      })

      if (response.ok) {
        const data = await response.json()
        console.log('✅ [ClientsContext] Empresas cargadas:', {
          count: data.companies?.length || 0,
          pagination: data.pagination
        })

        setCompanies(data.companies || [])
        setCompaniesPagination(data.pagination || null)
      } else {
        const errorText = response.status === 401 
          ? 'Error de autenticación. Por favor, recarga la página.'
          : response.status >= 500 
          ? 'Error del servidor. Intenta de nuevo en unos minutos.'
          : `Error cargando empresas (${response.status})`
        
        setError(errorText)
        setCompanies(initialCompanies)
        setCompaniesPagination(null)
      }
    } catch (error) {
      console.error('❌ [ClientsContext] Error cargando empresas:', error)
      
      const errorMessage = error instanceof TypeError && error.message.includes('fetch')
        ? 'Error de conexión. Verifica tu conexión a internet.'
        : error instanceof Error
        ? `Error: ${error.message}`
        : 'Error desconocido cargando empresas'
      
      setError(errorMessage)
      setCompanies(initialCompanies)
      setCompaniesPagination(null)
    } finally {
      setLoading(false)
    }
  }

  // Función para cargar personas con paginación
  const loadPeople = async (params?: { search?: string; limit?: number; offset?: number; sortBy?: string; sortOrder?: string; status?: string }) => {
    if (!session?.user) return

    try {
      setLoading(true)
      setError(null)

      // Construir URL con parámetros
      const searchParams = new URLSearchParams()
      if (params?.search) searchParams.set('search', params.search)
      if (params?.limit) searchParams.set('limit', params.limit.toString())
      if (params?.offset) searchParams.set('offset', params.offset.toString())
      if (params?.sortBy) searchParams.set('sortBy', params.sortBy)
      if (params?.sortOrder) searchParams.set('sortOrder', params.sortOrder)
      if (params?.status) searchParams.set('status', params.status)

      const url = `/api/clients/people?${searchParams.toString()}`
      console.log('🔄 [ClientsContext] Cargando personas:', url)
      console.log('🔍 [ClientsContext] People search params:', params)

      const response = await fetch(url, {
        headers: { 'Content-Type': 'application/json' }
      })

      if (response.ok) {
        const data = await response.json()
        console.log('✅ [ClientsContext] Personas cargadas:', {
          count: data.people?.length || 0,
          pagination: data.pagination
        })

        setPeople(data.people || [])
        setPeoplePagination(data.pagination || null)
      } else {
        const errorText = response.status === 401 
          ? 'Error de autenticación. Por favor, recarga la página.'
          : response.status >= 500 
          ? 'Error del servidor. Intenta de nuevo en unos minutos.'
          : `Error cargando personas (${response.status})`
        
        setError(errorText)
        setPeople(initialPeople)
        setPeoplePagination(null)
      }
    } catch (error) {
      console.error('❌ [ClientsContext] Error cargando personas:', error)
      
      const errorMessage = error instanceof TypeError && error.message.includes('fetch')
        ? 'Error de conexión. Verifica tu conexión a internet.'
        : error instanceof Error
        ? `Error: ${error.message}`
        : 'Error desconocido cargando personas'
      
      setError(errorMessage)
      setPeople(initialPeople)
      setPeoplePagination(null)
    } finally {
      setLoading(false)
    }
  }

  // Función para cargar datos iniciales
  const loadData = async () => {
    if (!session?.user) return

    try {
      setLoading(true)
      setError(null)

      console.log('🔄 [ClientsContext] Cargando datos iniciales...')

      // Cargar companies y people en paralelo con parámetros por defecto - TODOS los elementos (activos e inactivos)
      // Los activos aparecerán primero debido al orderBy en las APIs
      await Promise.all([
        loadCompanies({ limit: 25, offset: 0 }),
        loadPeople({ limit: 25, offset: 0 })
      ])
    } catch (error) {
      console.error('❌ [ClientsContext] Error cargando datos iniciales:', error)
    }
  }

  // Cargar datos al montar y cuando cambie la sesión
  useEffect(() => {
    loadData()
  }, [session])

  // Crear nueva empresa
  const createCompany = async (companyData: Omit<Company, "id" | "projects" | "people" | "status" | "assignedToCurrentUser" | "assignedToCurrentTeam" | "contactPeople" | "projectsList" | "assignedTeams">) => {
    try {
      const response = await fetch('/api/clients/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: companyData.name,
          razon_social: companyData.name,
          rut: companyData.rut,
          descripcion: companyData.description,
          industry: companyData.industry,
          website: companyData.website,
          email: companyData.email,
          phone: companyData.phone,
          address: companyData.address,
          contactPeople: (companyData as any).contactPeople || [],
          contactPeopleIds: (companyData as any).contactPeopleIds || []
        })
      })

      if (response.ok) {
        const result = await response.json()
        setCompanies(prev => [...prev, result.company])
        // Refrescar datos para actualizar las asociaciones de personas
        await refreshData()
        toast({ title: "Empresa creada exitosamente" })
      } else {
        const error = await response.json()
        throw new Error(error.error || 'Error creando empresa')
      }
    } catch (error) {
      console.error('Error creating company:', error)
      toast({ 
        title: "Error", 
        description: error instanceof Error ? error.message : "No se pudo crear la empresa",
        variant: "destructive" 
      })
      throw error
    }
  }

  // Crear nueva persona
  const createPerson = async (personData: Omit<Person, "id" | "projects" | "assignedToCurrentUser" | "assignedToCurrentTeam" | "assignedTeams" | "projectsList">): Promise<string> => {
    try {
      const response = await fetch('/api/clients/people', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: personData.firstName,
          lastName: personData.lastName,
          email: personData.email,
          phone: personData.phone,
          position: personData.position,
          clientType: personData.clientType,
          status: personData.status,
          companyId: personData.company?.id || null // Enviar el ID de la empresa asociada
        })
      })

      if (response.ok) {
        const result = await response.json()
        const newPerson = result.person
        
        // Crear el objeto Person para agregar al estado
        const personForState: Person = {
          id: newPerson.id,
          firstName: newPerson.firstName,
          lastName: newPerson.lastName,
          position: newPerson.position || '',
          email: newPerson.email || '',
          phone: newPerson.phone || '',
          company: personData.company || null,
          status: newPerson.status || 'Activo',
          clientType: newPerson.clientType || 'Recurrente',
          projects: 0,
          assignedToCurrentUser: true,
          assignedToCurrentTeam: true,
          projectsList: [],
          assignedTeams: []
        }
        
        setPeople(prev => [...prev, personForState])
        toast({ title: "Persona creada exitosamente" })
        return newPerson.id
      } else {
        const error = await response.json()
        throw new Error(error.error || 'Error creando persona')
      }
    } catch (error) {
      console.error('Error creating person:', error)
      toast({ 
        title: "Error", 
        description: error instanceof Error ? error.message : "No se pudo crear la persona",
        variant: "destructive" 
      })
      throw error
    }
  }

  // Crear nuevo contacto para una empresa
  const createContact = async (contactData: { nombre: string; apellido: string; email?: string; telefono?: string; cargo?: string; tipo_contacto?: string }, clienteId: string) => {
    try {
      const response = await fetch('/api/clients/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...contactData,
          cliente_id: clienteId
        })
      })

      if (response.ok) {
        const result = await response.json()
        // Actualizar la empresa para incluir el nuevo contacto en contactPeople
        setCompanies(prev => prev.map(company => 
          company.id === clienteId 
            ? {
                ...company,
                contactPeople: [
                  ...company.contactPeople,
                  {
                    id: result.contact.id,
                    name: `${contactData.nombre} ${contactData.apellido}`,
                    position: contactData.cargo || '',
                    email: contactData.email || '',
                    phone: contactData.telefono || ''
                  }
                ]
              }
            : company
        ))
        toast({ title: "Contacto creado exitosamente" })
      } else {
        const error = await response.json()
        throw new Error(error.error || 'Error creando contacto')
      }
    } catch (error) {
      console.error('Error creating contact:', error)
      toast({ 
        title: "Error", 
        description: error instanceof Error ? error.message : "No se pudo crear el contacto",
        variant: "destructive" 
      })
      throw error
    }
  }

  // Actualizar empresa
  const updateCompany = async (id: string, companyData: Partial<Company>) => {
    try {
      const response = await fetch(`/api/clients/companies/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: companyData.name,
          razon_social: companyData.name, // Para empresas usamos el nombre como razón social
          rut: (companyData as any).rut,
          descripcion: companyData.description || '',
          activo: companyData.status ? companyData.status === 'Activo' : true,
          // Enviar todos los campos adicionales
          industry: (companyData as any).industry,
          website: (companyData as any).website,
          email: (companyData as any).email,
          phone: (companyData as any).phone,
          address: (companyData as any).address,
          isIndefiniteContract: (companyData as any).isIndefiniteContract,
          contractEndDate: (companyData as any).contractEndDate,
          clientCommitment: (companyData as any).clientCommitment,
          currency: (companyData as any).currency,
          hourlyRate: (companyData as any).hourlyRate,
          // Agregar asociaciones de personas
          contactPeopleIds: (companyData as any).contactPeopleIds
        })
      })

      if (response.ok) {
        const result = await response.json()
        setCompanies(prev => prev.map(c => c.id === id ? { ...c, ...result.company } : c))
        // Refrescar datos para asegurar consistencia
        await refreshData()
        toast({ title: "Empresa actualizada exitosamente" })
      } else {
        const error = await response.json()
        throw new Error(error.error || 'Error actualizando empresa')
      }
    } catch (error) {
      console.error('Error updating company:', error)
      toast({ 
        title: "Error", 
        description: error instanceof Error ? error.message : "No se pudo actualizar la empresa",
        variant: "destructive" 
      })
      throw error
    }
  }

  // Actualizar persona
  const updatePerson = async (id: string, personData: Partial<Person>) => {
    try {
      const response = await fetch(`/api/clients/people/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: personData.firstName,
          lastName: personData.lastName,
          email: personData.email,
          phone: personData.phone,
          position: personData.position,
          clientType: personData.clientType,
          status: personData.status,
          companyId: personData.company?.id || null // Enviar el ID de la empresa asociada
        })
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success && result.data) {
          // Transformar los datos de la API al formato del contexto
          const apiData = result.data
          
          // Use the company object returned by the API (already includes complete data)
          const company = apiData.company
          
          setPeople(prev => prev.map(person => 
            person.id === id ? {
              ...person,
              firstName: apiData.firstName,
              lastName: apiData.lastName,
              email: apiData.email || '',
              phone: apiData.phone || '',
              position: apiData.position || '',
              status: apiData.status,
              clientType: apiData.clientType,
              company: company
            } : person
          ))
          
          // If persona was associated with a company, refresh companies data to update person counts
          if (company) {
            console.log('🔄 Persona associated with company - refreshing companies data')
            loadCompanies({ limit: 25, offset: 0 })
          }
          
          toast({ title: "Persona actualizada exitosamente" })
        }
      } else {
        const error = await response.json()
        toast({ 
          title: "Error", 
          description: error.error || 'Error actualizando persona',
          variant: "destructive" 
        })
      }
    } catch (error) {
      console.error('Error updating person:', error)
      toast({ 
        title: "Error", 
        description: 'Error de conexión',
        variant: "destructive" 
      })
      throw error
    }
  }

  // Obtener empresa por ID - Obtiene datos detallados de la API individual
  const getCompanyById = async (id: string) => {
    try {
      const response = await fetch(`/api/clients/companies/${id}`)
      if (!response.ok) {
        throw new Error('Error obteniendo empresa')
      }
      const result = await response.json()
      return result.company
    } catch (error) {
      console.error('Error obteniendo empresa:', error)
      // Fallback: buscar en la lista cargada
      return companies.find(company => company.id === id)
    }
  }

  // Obtener persona por ID
  const getPersonById = (id: string) => {
    return people.find(person => person.id === id)
  }

  // Obtener empresas disponibles para selects
  const getAvailableCompanies = () => {
    console.log('🏢 [ClientsContext] getAvailableCompanies called, companies:', companies.length)
    const availableCompanies = companies.map(company => ({ id: company.id, name: company.name }))
    console.log('🏢 [ClientsContext] Returning available companies:', availableCompanies.length, 'items')
    return availableCompanies
  }

  // Obtener personas disponibles
  const getAvailablePeople = () => {
    return people
  }

  // Obtener personas activas para selector de contactos
  const getAvailablePeopleForContacts = () => {
    return people.filter(person => person.status === 'Activo')
  }

  // Obtener personas independientes desde API (sin empresa asociada) y activas
  const getIndependentPeople = () => {
    // TODO: Implementar llamada a /api/clients/people/independent
    // Por ahora usar filtro de datos locales
    return people.filter(person => {
      const isActive = person.status === 'Activo';
      const hasNoCompany = (!person.company || person.company === null);
      // También verificar que no esté asociada a ninguna empresa en un proyecto o descripción
      const isIndependent = !person.projectsList.some(project => project.name.includes('Empresa:'));
      return isActive && hasNoCompany && isIndependent;
    })
  }

  // Eliminar empresa
  const deleteCompany = async (id: string) => {
    try {
      const response = await fetch(`/api/clients/companies/${id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error('Error al eliminar la empresa')
      }

      // Actualizar el estado local
      setCompanies(prev => prev.filter(company => company.id !== id))
      
    } catch (error) {
      console.error('Error deleting company:', error)
      throw error
    }
  }

  // Eliminar persona
  const deletePerson = async (id: string) => {
    try {
      const response = await fetch(`/api/clients/people/${id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error('Error al eliminar la persona')
      }

      // Actualizar el estado local
      setPeople(prev => prev.filter(person => person.id !== id))
      
    } catch (error) {
      console.error('Error deleting person:', error)
      throw error
    }
  }

  // Obtener equipos disponibles (mock por ahora)
  const getAvailableTeams = () => {
    return [
      { id: "1", name: "Gladiadores" },
      { id: "2", name: "Supercampeones" },
      { id: "3", name: "Startups" },
      { id: "4", name: "R:Solver" },
      { id: "5", name: "Producto" },
      { id: "6", name: "GUX ERP" },
    ]
  }

  const refreshData = async () => {
    await Promise.all([
      loadCompanies({ search: searchQuery }),
      loadPeople({ search: searchQuery })
    ])
  }

  const value: ClientsContextType = {
    companies,
    people,
    loading,
    error,
    companiesPagination,
    peoplePagination,
    searchQuery,
    setSearchQuery,
    loadCompanies,
    loadPeople,
    createCompany,
    createPerson,
    createContact,
    updateCompany,
    updatePerson,
    deleteCompany,
    deletePerson,
    getCompanyById,
    getPersonById,
    getAvailableCompanies,
    getAvailablePeople,
    getAvailablePeopleForContacts,
    getIndependentPeople,
    getAvailableTeams,
    refreshData,
  }

  return (
    <ClientsContext.Provider value={value}>
      {children}
    </ClientsContext.Provider>
  )
}