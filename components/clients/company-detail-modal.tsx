"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Building2, ExternalLink, Mail, MapPin, Phone, User, Trash2 } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useUser } from "@/contexts/user-context"
import { useClients } from "@/contexts/clients-context"
import { QuickCreatePersonModal } from "@/components/clients/quick-create-person-modal"
import { useToast } from "@/components/ui/use-toast"
import Link from "next/link"

interface CompanyDetailModalProps {
  companyId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CompanyDetailModal({ companyId, open, onOpenChange }: CompanyDetailModalProps) {
  const { canEditClient, role } = useUser()
  const { getCompanyById, updateCompany, refreshData, getAvailablePeopleForContacts, deleteCompany } = useClients()
  const isAdmin = role === "admin"
  const [isQuickCreatePersonOpen, setIsQuickCreatePersonOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [realCompanyData, setRealCompanyData] = useState(null)
  const [isLoadingContacts, setIsLoadingContacts] = useState(false)
  const { toast } = useToast()

  const company = getCompanyById(companyId)
  const activePeople = getAvailablePeopleForContacts()
  
  // Debug logging for modal data
  console.log('🔍 [CompanyDetailModal] Context company data:', company)
  console.log('🔍 [CompanyDetailModal] Company ID:', companyId)

  // Obtener datos reales de la empresa desde la API
  useEffect(() => {
    if (open && companyId) {
      fetchCompanyDetails()
    }
  }, [open, companyId])

  const fetchCompanyDetails = async () => {
    setIsLoadingContacts(true)
    try {
      const response = await fetch(`/api/clients/companies/${companyId}`)
      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          setRealCompanyData(data.company)
          console.log('✅ Datos reales de empresa obtenidos:', data.company)
          console.log('✅ Contactos encontrados:', data.company.contacts?.length || 0, data.company.contacts)
        }
      } else {
        console.error('Error obteniendo datos de empresa:', response.status)
      }
    } catch (error) {
      console.error('Error fetching company details:', error)
    } finally {
      setIsLoadingContacts(false)
    }
  }

  // If no company data from context and no real data from API yet, don't render
  if (!company && !realCompanyData) return null

  // Use real company data if available, fallback to context data
  const displayCompany = realCompanyData || company

  // Usar contactos reales de la API si están disponibles, sino usar mock
  const displayContacts = realCompanyData?.contacts || []
  const contactCount = realCompanyData?.contactCount || 0
  
  // Debug log para ver qué contactos se están mostrando
  console.log('🔍 Debug displayContacts:', {
    realCompanyDataExists: !!realCompanyData,
    contactsFromAPI: realCompanyData?.contacts?.length || 0,
    displayContactsLength: displayContacts.length,
    contactCount,
    displayContacts
  })

  const handlePersonCreated = async (personId: string) => {
    try {
      // Cerrar solo el modal de creación
      setIsQuickCreatePersonOpen(false)
      
      // Actualizar los datos para que aparezca en las listas
      await refreshData()
      
      // Refrescar los datos reales de la empresa
      await fetchCompanyDetails()
      
      // Mostrar mensaje de éxito
      console.log(`✅ Persona creada exitosamente (ID: ${personId}). Modal de empresa permanece abierto.`)
      
      // El modal principal permanece abierto para mostrar la actualización
      // En una implementación completa, aquí se asociaría la persona a la empresa
      // TODO: Implementar API endpoint para asociar persona existente a empresa
      // await associatePersonToCompany(personId, companyId)
      
    } catch (error) {
      console.error('Error actualizando datos después de crear persona:', error)
    }
  }

  const handleDeleteCompany = async () => {
    if (!company) return
    
    const confirmed = window.confirm(
      `¿Estás seguro de que quieres eliminar la empresa "${displayCompany?.name || displayCompany?.nombre}"? Esta acción no se puede deshacer.`
    )
    
    if (!confirmed) return
    
    setIsDeleting(true)
    
    try {
      await deleteCompany(companyId)
      
      toast({
        title: "Empresa eliminada",
        description: `La empresa "${displayCompany?.name || displayCompany?.nombre}" ha sido eliminada exitosamente.`,
      })
      
      // Cerrar el modal después de eliminar
      onOpenChange(false)
      
    } catch (error) {
      console.error('Error eliminando empresa:', error)
      
      toast({
        title: "Error",
        description: "No se pudo eliminar la empresa. Inténtalo de nuevo.",
        variant: "destructive"
      })
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-gux-darkblue border-gux-blue/30 text-white max-w-3xl p-0 pt-6">
        <DialogHeader className="px-6">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-gux-blue" />
            <DialogTitle className="text-xl">{displayCompany?.name || displayCompany?.nombre || 'Cargando...'}</DialogTitle>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-6">
          {/* Columna de información principal */}
          <div className="md:col-span-2 space-y-4">
            <Card className="border-gux-blue/20 bg-gux-navy">
              <CardHeader className="pb-2">
                <CardTitle className="text-white text-lg">Información General</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-gray-400">Industria</p>
                    <p className="text-sm text-white">{displayCompany?.industry}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-400">Estado</p>
                    <Badge
                      variant="outline"
                      className={
                        displayCompany?.status === "Activo" ? "border-gux-teal text-gux-teal" : "border-gray-500 text-gray-500"
                      }
                    >
                      {displayCompany?.status}
                    </Badge>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-400">Tipo de Cliente</p>
                    <Badge
                      variant="outline"
                      className={
                        displayCompany?.clientType === "Recurrente"
                          ? "border-green-500 text-green-500"
                          : "border-amber-500 text-amber-500"
                      }
                    >
                      {displayCompany?.clientType || displayCompany?.client_type || "No definido"}
                    </Badge>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-400">Sitio Web</p>
                    <div className="flex items-center gap-1">
                      <a
                        href={displayCompany?.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-gux-blue hover:text-gux-teal flex items-center gap-1"
                      >
                        {displayCompany?.website} <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-400">Email</p>
                    <div className="flex items-center gap-1">
                      <Mail className="h-4 w-4 text-gux-blue" />
                      <p className="text-sm text-white">{displayCompany?.email}</p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-400">Teléfono</p>
                    <div className="flex items-center gap-1">
                      <Phone className="h-4 w-4 text-gux-blue" />
                      <p className="text-sm text-white">{displayCompany?.phone}</p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-400">Dirección</p>
                    <div className="flex items-center gap-1">
                      <MapPin className="h-4 w-4 text-gux-blue" />
                      <p className="text-sm text-white">{displayCompany?.address}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-xs text-gray-400">Descripción</p>
                  <p className="text-sm text-white">{displayCompany?.description || displayCompany?.descripcion}</p>
                </div>

                {isAdmin && displayCompany?.assignedTeams && displayCompany?.assignedTeams.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs text-gray-400">Equipos Asignados</p>
                    <div className="flex flex-wrap gap-1">
                      {displayCompany?.assignedTeams.map((team) => (
                        <Badge key={team.id} variant="outline" className="border-gux-blue text-gux-blue">
                          {team.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-gux-blue/20 bg-gux-navy">
              <CardHeader className="pb-2">
                <CardTitle className="text-white text-lg">Proyectos</CardTitle>
                <CardDescription className="text-gray-400">
                  {(displayCompany?.projectsList || realCompanyData?.projects || []).length} proyecto{(displayCompany?.projectsList || realCompanyData?.projects || []).length !== 1 ? "s" : ""} activo
                  {(displayCompany?.projectsList || realCompanyData?.projects || []).length !== 1 ? "s" : ""}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {(displayCompany?.projectsList || realCompanyData?.projects || []).length === 0 ? (
                    <p className="text-gray-400 text-center py-2">No hay proyectos asociados</p>
                  ) : (
                    (displayCompany?.projectsList || realCompanyData?.projects || []).map((project) => (
                      <div
                        key={project.id}
                        className="flex items-center justify-between p-2 rounded-md bg-gux-darkblue/50"
                      >
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-2 rounded-full bg-gux-blue"></div>
                          <span className="text-sm font-medium text-white">{project.name}</span>
                        </div>
                        <Badge
                          variant="outline"
                          className={
                            project.status === "En progreso"
                              ? "border-gux-blue text-gux-blue"
                              : project.status === "Completado"
                                ? "border-gux-teal text-gux-teal"
                                : "border-gray-500 text-gray-500"
                          }
                        >
                          {project.status}
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Columna de contactos */}
          <div className="space-y-4">
            <Card className="border-gux-blue/20 bg-gux-navy">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-white text-lg">Contactos</CardTitle>
                  {canEditClient && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 border-gux-blue/30 text-gux-blue hover:bg-gux-blue/10"
                      onClick={() => setIsQuickCreatePersonOpen(true)}
                    >
                      <User className="h-4 w-4 mr-1" />
                      Agregar
                    </Button>
                  )}
                </div>
                <CardDescription className="text-gray-400">
                  {isLoadingContacts ? "Cargando..." : `${displayContacts.length} persona${displayContacts.length !== 1 ? "s" : ""} asociada${displayContacts.length !== 1 ? "s" : ""} activa${displayContacts.length !== 1 ? "s" : ""}`}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {isLoadingContacts ? (
                    <p className="text-gray-400 text-center py-2">Cargando contactos...</p>
                  ) : displayContacts.length === 0 ? (
                    <p className="text-gray-400 text-center py-2">No hay contactos asociados</p>
                  ) : (
                    displayContacts.map((contact) => (
                      <div key={contact.id} className="flex items-center gap-3 p-2 rounded-md bg-gux-darkblue/50">
                        <Avatar className="h-8 w-8">
                          <AvatarImage
                            src={`/abstract-geometric-shapes.png?height=32&width=32&query=${contact.name}`}
                            alt={contact.name}
                          />
                          <AvatarFallback>
                            {contact.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-white truncate">{contact.name}</p>
                          <p className="text-xs text-gray-400 truncate">{contact.position || 'Sin cargo'}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {canEditClient && (
              <div className="flex flex-col gap-2">
                <Button className="bg-gux-blue hover:bg-gux-blue/90 text-white w-full" asChild>
                  <Link href={`/clients/companies/${displayCompany?.id || companyId}`}>Editar Empresa</Link>
                </Button>
                <Button
                  variant="outline"
                  className="border-red-500/30 text-red-500 hover:bg-red-500/10 hover:text-red-400 w-full"
                  onClick={handleDeleteCompany}
                  disabled={isDeleting}
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  {isDeleting ? "Eliminando..." : "Eliminar Empresa"}
                </Button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>

      {/* Modal para crear persona rápidamente */}
      <QuickCreatePersonModal
        open={isQuickCreatePersonOpen}
        onOpenChange={setIsQuickCreatePersonOpen}
        onPersonCreated={handlePersonCreated}
        companyId={companyId}
      />
    </Dialog>
  )
}
