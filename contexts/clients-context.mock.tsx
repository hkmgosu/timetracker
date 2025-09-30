"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { useToast } from "@/components/ui/use-toast"

// Tipos para los clientes
export type ClientType = "Recurrente" | "On-demand"

export interface Person {
  id: number
  firstName: string
  lastName: string
  position: string
  company: { id: number; name: string } | null
  projects: number
  status: "Activo" | "Inactivo"
  assignedToCurrentUser: boolean
  assignedToCurrentTeam: boolean
  email: string
  phone: string
  clientType?: ClientType
  projectsList: Array<{
    id: number
    name: string
    status: string
  }>
  assignedTeams?: Array<{
    id: number
    name: string
  }>
}

export interface Company {
  id: number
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
    id: number
    name: string
    position: string
    email: string
    phone: string
  }>
  projectsList: Array<{
    id: number
    name: string
    status: string
  }>
  assignedTeams?: Array<{
    id: number
    name: string
  }>
}

// Datos iniciales
const initialCompanies: Company[] = [
  {
    id: 1,
    name: "Empresa ABC",
    industry: "Tecnología",
    rut: "76.123.456-7", // Añadir RUT a los datos de ejemplo
    projects: 3,
    people: 2,
    status: "Activo",
    assignedToCurrentUser: true,
    assignedToCurrentTeam: true,
    website: "https://www.empresaabc.com",
    email: "contacto@empresaabc.com",
    phone: "+123456789",
    address: "Calle Principal 123, Ciudad",
    description: "Empresa líder en soluciones tecnológicas",
    clientType: "Recurrente",
    contactPeople: [
      {
        id: 101,
        name: "Juan Pérez",
        position: "Gerente de Tecnología",
        email: "juan@empresaabc.com",
        phone: "+123456789",
      },
      {
        id: 102,
        name: "María López",
        position: "Directora de Proyectos",
        email: "maria@empresaabc.com",
        phone: "+123456788",
      },
    ],
    projectsList: [
      { id: 201, name: "Proyecto Web", status: "En progreso" },
      { id: 202, name: "App Móvil", status: "En progreso" },
      { id: 203, name: "Sistema Interno", status: "Completado" },
    ],
    assignedTeams: [
      { id: 1, name: "Gladiadores" },
      { id: 5, name: "Producto" },
    ],
  },
  {
    id: 2,
    name: "Corporación XYZ",
    industry: "Finanzas",
    rut: "96.789.123-4", // Añadir RUT a los datos de ejemplo
    projects: 2,
    people: 3,
    status: "Activo",
    assignedToCurrentUser: true,
    assignedToCurrentTeam: true,
    website: "https://www.corpxyz.com",
    email: "info@corpxyz.com",
    phone: "+123456780",
    address: "Avenida Central 456, Ciudad",
    description: "Corporación especializada en servicios financieros",
    clientType: "On-demand",
    contactPeople: [
      { id: 103, name: "Roberto Gómez", position: "CFO", email: "roberto@corpxyz.com", phone: "+123456781" },
      {
        id: 104,
        name: "Ana Martínez",
        position: "Gerente de Operaciones",
        email: "ana@corpxyz.com",
        phone: "+123456782",
      },
      { id: 105, name: "Carlos Sánchez", position: "Director de IT", email: "carlos@corpxyz.com", phone: "+123456783" },
    ],
    projectsList: [
      { id: 204, name: "Sistema de Gestión Financiera", status: "En progreso" },
      { id: 205, name: "Portal de Clientes", status: "Planificación" },
    ],
    assignedTeams: [
      { id: 2, name: "Supercampeones" },
      { id: 3, name: "Startups" },
    ],
  },
  {
    id: 3,
    name: "Industrias 123",
    industry: "Manufactura",
    rut: "77.456.789-0", // Añadir RUT a los datos de ejemplo
    projects: 1,
    people: 1,
    status: "Inactivo",
    assignedToCurrentUser: false,
    assignedToCurrentTeam: true,
    website: "https://www.industrias123.com",
    email: "contacto@industrias123.com",
    phone: "+123456784",
    address: "Zona Industrial 789, Ciudad",
    description: "Empresa manufacturera de productos industriales",
    clientType: "Recurrente",
    contactPeople: [
      {
        id: 106,
        name: "Luis Torres",
        position: "Gerente General",
        email: "luis@industrias123.com",
        phone: "+123456785",
      },
    ],
    projectsList: [{ id: 206, name: "Sistema de Control de Inventario", status: "Pausado" }],
    assignedTeams: [{ id: 1, name: "Gladiadores" }],
  },
  {
    id: 4,
    name: "Servicios Globales",
    industry: "Consultoría",
    rut: "88.234.567-8", // Añadir RUT a los datos de ejemplo
    projects: 4,
    people: 2,
    status: "Activo",
    assignedToCurrentUser: false,
    assignedToCurrentTeam: false,
    website: "https://www.serviciosglobales.com",
    email: "info@serviciosglobales.com",
    phone: "+123456786",
    address: "Calle Comercial 321, Ciudad",
    description: "Empresa de consultoría y servicios profesionales",
    clientType: "On-demand",
    contactPeople: [
      {
        id: 107,
        name: "Elena Ramírez",
        position: "Directora de Consultoría",
        email: "elena@serviciosglobales.com",
        phone: "+123456787",
      },
      {
        id: 108,
        name: "Pedro Díaz",
        position: "Consultor Senior",
        email: "pedro@serviciosglobales.com",
        phone: "+123456788",
      },
    ],
    projectsList: [
      { id: 207, name: "Consultoría Estratégica", status: "En progreso" },
      { id: 208, name: "Implementación ERP", status: "En progreso" },
      { id: 209, name: "Transformación Digital", status: "Planificación" },
      { id: 210, name: "Auditoría de Sistemas", status: "Completado" },
    ],
    assignedTeams: [
      { id: 4, name: "R:Solver" },
      { id: 6, name: "GUX ERP" },
    ],
  },
]

const initialPeople: Person[] = [
  {
    id: 1,
    firstName: "Juan",
    lastName: "Pérez",
    position: "Gerente de Tecnología",
    company: { id: 1, name: "Empresa ABC" },
    projects: 2,
    status: "Activo",
    assignedToCurrentUser: true,
    assignedToCurrentTeam: true,
    email: "juan@empresaabc.com",
    phone: "+123456789",
    clientType: "Recurrente",
    projectsList: [
      { id: 201, name: "Proyecto Web", status: "En progreso" },
      { id: 202, name: "App Móvil", status: "En progreso" },
    ],
    assignedTeams: [
      { id: 1, name: "Gladiadores" },
      { id: 5, name: "Producto" },
    ],
  },
  {
    id: 2,
    firstName: "María",
    lastName: "López",
    position: "Directora de Proyectos",
    company: { id: 1, name: "Empresa ABC" },
    projects: 1,
    status: "Activo",
    assignedToCurrentUser: true,
    assignedToCurrentTeam: true,
    email: "maria@empresaabc.com",
    phone: "+123456788",
    clientType: "Recurrente",
    projectsList: [{ id: 203, name: "Sistema Interno", status: "Completado" }],
    assignedTeams: [{ id: 1, name: "Gladiadores" }],
  },
  {
    id: 3,
    firstName: "Carlos",
    lastName: "Rodríguez",
    position: "Consultor Independiente",
    company: null,
    projects: 3,
    status: "Activo",
    assignedToCurrentUser: true,
    assignedToCurrentTeam: true,
    email: "carlos@consultor.com",
    phone: "+123456787",
    clientType: "On-demand",
    projectsList: [
      { id: 204, name: "Consultoría UX", status: "En progreso" },
      { id: 205, name: "Diseño de Interfaces", status: "En progreso" },
      { id: 206, name: "Auditoría de Usabilidad", status: "Planificación" },
    ],
    assignedTeams: [
      { id: 2, name: "Supercampeones" },
      { id: 3, name: "Startups" },
    ],
  },
  {
    id: 4,
    firstName: "Ana",
    lastName: "Martínez",
    position: "Gerente de Operaciones",
    company: { id: 2, name: "Corporación XYZ" },
    projects: 1,
    status: "Activo",
    assignedToCurrentUser: false,
    assignedToCurrentTeam: true,
    email: "ana@corpxyz.com",
    phone: "+123456782",
    clientType: "On-demand",
    projectsList: [{ id: 207, name: "Sistema de Gestión Financiera", status: "En progreso" }],
    assignedTeams: [{ id: 2, name: "Supercampeones" }],
  },
  {
    id: 5,
    firstName: "Roberto",
    lastName: "Gómez",
    position: "CFO",
    company: { id: 2, name: "Corporación XYZ" },
    projects: 0,
    status: "Inactivo",
    assignedToCurrentUser: false,
    assignedToCurrentTeam: false,
    email: "roberto@corpxyz.com",
    phone: "+123456781",
    clientType: "Recurrente",
    projectsList: [],
    assignedTeams: [{ id: 4, name: "R:Solver" }],
  },
  {
    id: 6,
    firstName: "Laura",
    lastName: "Sánchez",
    position: "Freelancer",
    company: null,
    projects: 2,
    status: "Activo",
    assignedToCurrentUser: false,
    assignedToCurrentTeam: false,
    email: "laura@freelancer.com",
    phone: "+123456780",
    clientType: "On-demand",
    projectsList: [
      { id: 208, name: "Diseño de Logo", status: "Completado" },
      { id: 209, name: "Branding Corporativo", status: "En progreso" },
    ],
    assignedTeams: [
      { id: 3, name: "Startups" },
      { id: 6, name: "GUX ERP" },
    ],
  },
]

// Tipos para el contexto
interface ClientsContextType {
  companies: Company[]
  people: Person[]
  addCompany: (company: Omit<Company, "id">) => void
  addPerson: (person: Omit<Person, "id">) => number
  updateCompany: (id: number, company: Partial<Company>) => void
  updatePerson: (id: number, person: Partial<Person>) => void
  getCompanyById: (id: number) => Company | undefined
  getPersonById: (id: number) => Person | undefined
  getAvailableCompanies: () => { id: number; name: string }[]
  getAvailablePeople: () => Person[]
  getAvailableTeams: () => { id: number; name: string }[]
  isClientAssignedToCurrentUserOrTeam: (client: Company | Person) => { user: boolean; team: boolean }
}

export const ClientsContext = createContext<ClientsContextType | undefined>(undefined)

export function ClientsProvider({ children }: { children: ReactNode }) {
  const [companies, setCompanies] = useState<Company[]>([])
  const [people, setPeople] = useState<Person[]>([])
  const { toast } = useToast()

  // Cargar datos iniciales
  useEffect(() => {
    setCompanies(initialCompanies)
    setPeople(initialPeople)
  }, [])

  // Añadir una nueva empresa
  const addCompany = (company: Omit<Company, "id">) => {
    const newId = companies.length > 0 ? Math.max(...companies.map((c) => c.id)) + 1 : 1
    const newCompany = {
      ...company,
      id: newId,
      assignedTeams: company.assignedTeams || [],
      // Determinar si está asignado al usuario o equipo actual basado en los equipos asignados
      assignedToCurrentUser: company.assignedToCurrentUser || false,
      assignedToCurrentTeam: company.assignedToCurrentTeam || false,
    }
    setCompanies([...companies, newCompany as Company])

    toast({
      title: "Empresa creada",
      description: `${company.name} ha sido añadida correctamente.`,
      className: "bg-gux-darkblue border-gux-blue/30 text-white",
    })
  }

  // Añadir una nueva persona
  const addPerson = (person: Omit<Person, "id">) => {
    const newId = people.length > 0 ? Math.max(...people.map((p) => p.id)) + 1 : 1
    const newPerson = {
      ...person,
      id: newId,
      assignedTeams: person.assignedTeams || [],
      // Determinar si está asignado al usuario o equipo actual basado en los equipos asignados
      assignedToCurrentUser: person.assignedToCurrentUser || false,
      assignedToCurrentTeam: person.assignedToCurrentTeam || false,
    }
    setPeople([...people, newPerson as Person])

    toast({
      title: "Persona creada",
      description: `${person.firstName} ${person.lastName} ha sido añadido/a correctamente.`,
      className: "bg-gux-darkblue border-gux-blue/30 text-white",
    })

    return newId
  }

  // Actualizar una empresa existente
  const updateCompany = (id: number, companyData: Partial<Company>) => {
    setCompanies(companies.map((company) => (company.id === id ? { ...company, ...companyData } : company)))

    toast({
      title: "Empresa actualizada",
      description: "Los cambios han sido guardados correctamente.",
      className: "bg-gux-darkblue border-gux-blue/30 text-white",
    })
  }

  // Actualizar una persona existente
  const updatePerson = (id: number, personData: Partial<Person>) => {
    setPeople(people.map((person) => (person.id === id ? { ...person, ...personData } : person)))

    toast({
      title: "Persona actualizada",
      description: "Los cambios han sido guardados correctamente.",
      className: "bg-gux-darkblue border-gux-blue/30 text-white",
    })
  }

  // Obtener una empresa por su ID
  const getCompanyById = (id: number) => {
    return companies.find((company) => company.id === id)
  }

  // Obtener una persona por su ID
  const getPersonById = (id: number) => {
    return people.find((person) => person.id === id)
  }

  // Obtener empresas disponibles para asociar
  const getAvailableCompanies = () => {
    return companies.map((company) => ({ id: company.id, name: company.name }))
  }

  // Obtener personas disponibles para asociar
  const getAvailablePeople = () => {
    return people
  }

  // Obtener equipos disponibles para asociar
  const getAvailableTeams = () => {
    return [
      { id: 1, name: "Gladiadores" },
      { id: 2, name: "Supercampeones" },
      { id: 3, name: "Startups" },
      { id: 4, name: "R:Solver" },
      { id: 5, name: "Producto" },
      { id: 6, name: "GUX ERP" },
    ]
  }

  // Verificar si un cliente está asignado al usuario o equipo actual
  const isClientAssignedToCurrentUserOrTeam = (client: Company | Person): { user: boolean; team: boolean } => {
    // Si no tiene equipos asignados, usar los valores por defecto
    if (!client.assignedTeams || client.assignedTeams.length === 0) {
      return {
        user: client.assignedToCurrentUser,
        team: client.assignedToCurrentTeam,
      }
    }

    // Si tiene equipos asignados, verificar si el equipo actual está entre ellos
    // Aquí asumimos que el equipo actual es "Producto" (id: 5)
    // En una implementación real, esto vendría del contexto de usuario
    const currentTeamId = 5 // ID de "Producto"
    const isTeamAssigned = client.assignedTeams.some((team) => team.id === currentTeamId)

    return {
      user: client.assignedToCurrentUser || isTeamAssigned, // Si el equipo está asignado, el usuario también
      team: client.assignedToCurrentTeam || isTeamAssigned,
    }
  }

  return (
    <ClientsContext.Provider
      value={{
        companies,
        people,
        addCompany,
        addPerson,
        updateCompany,
        updatePerson,
        getCompanyById,
        getPersonById,
        getAvailableCompanies,
        getAvailablePeople,
        getAvailableTeams,
        isClientAssignedToCurrentUserOrTeam,
      }}
    >
      {children}
    </ClientsContext.Provider>
  )
}

export function useClients() {
  const context = useContext(ClientsContext)
  if (context === undefined) {
    throw new Error("useClients must be used within a ClientsProvider")
  }
  return context
}
