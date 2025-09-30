"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Building2, Mail, Phone, Trash2 } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useUser } from "@/contexts/user-context"
import { useClients } from "@/contexts/clients-context"
import { useToast } from "@/components/ui/use-toast"
import Link from "next/link"

interface PersonDetailModalProps {
  personId: number
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function PersonDetailModal({ personId, open, onOpenChange }: PersonDetailModalProps) {
  const { canEditClient } = useUser()
  const { getPersonById, deletePerson } = useClients()
  const [isDeleting, setIsDeleting] = useState(false)
  const { toast } = useToast()

  const person = getPersonById(personId)

  if (!person) return null

  const handleDeletePerson = async () => {
    if (!person) return
    
    const confirmed = window.confirm(
      `¿Estás seguro de que quieres eliminar a "${person.firstName} ${person.lastName}"? Esta acción no se puede deshacer.`
    )
    
    if (!confirmed) return
    
    setIsDeleting(true)
    
    try {
      await deletePerson(person.id)
      
      toast({
        title: "Persona eliminada",
        description: `${person.firstName} ${person.lastName} ha sido eliminado exitosamente.`,
      })
      
      // Cerrar el modal después de eliminar
      onOpenChange(false)
      
    } catch (error) {
      console.error('Error eliminando persona:', error)
      
      toast({
        title: "Error",
        description: "No se pudo eliminar la persona. Inténtalo de nuevo.",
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
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage
                src={`/abstract-geometric-shapes.png?height=40&width=40&query=${person.firstName} ${person.lastName}`}
                alt={`${person.firstName} ${person.lastName}`}
              />
              <AvatarFallback>
                {person.firstName[0]}
                {person.lastName[0]}
              </AvatarFallback>
            </Avatar>
            <div>
              <DialogTitle className="text-xl">
                {person.firstName} {person.lastName}
              </DialogTitle>
              <p className="text-sm text-gray-400">{person.position}</p>
            </div>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-6">
          {/* Columna de información principal */}
          <div className="md:col-span-2 space-y-4">
            <Card className="border-gux-blue/20 bg-gux-navy">
              <CardHeader className="pb-2">
                <CardTitle className="text-white text-lg">Información de Contacto</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-gray-400">Email</p>
                    <div className="flex items-center gap-1">
                      <Mail className="h-4 w-4 text-gux-blue" />
                      <p className="text-sm text-white">{person.email}</p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-400">Teléfono</p>
                    <div className="flex items-center gap-1">
                      <Phone className="h-4 w-4 text-gux-blue" />
                      <p className="text-sm text-white">{person.phone}</p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-400">Empresa</p>
                    {person.company ? (
                      <div className="flex items-center gap-1">
                        <Building2 className="h-4 w-4 text-gux-blue" />
                        <p className="text-sm text-white">{person.company.name}</p>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">Independiente</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-400">Estado</p>
                    <Badge
                      variant="outline"
                      className={
                        person.status === "Activo" ? "border-gux-teal text-gux-teal" : "border-gray-500 text-gray-500"
                      }
                    >
                      {person.status}
                    </Badge>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-400">Tipo de Cliente</p>
                    <Badge
                      variant="outline"
                      className={
                        person.clientType === "Recurrente"
                          ? "border-green-500 text-green-500"
                          : "border-amber-500 text-amber-500"
                      }
                    >
                      {person.clientType || "No definido"}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-gux-blue/20 bg-gux-navy">
              <CardHeader className="pb-2">
                <CardTitle className="text-white text-lg">Proyectos</CardTitle>
                <CardDescription className="text-gray-400">
                  {person.projectsList.length} proyecto{person.projectsList.length !== 1 ? "s" : ""} asociado
                  {person.projectsList.length !== 1 ? "s" : ""}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {person.projectsList.length === 0 ? (
                    <p className="text-gray-400 text-center py-2">No hay proyectos asociados</p>
                  ) : (
                    person.projectsList.map((project) => (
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

          {/* Columna de acciones */}
          <div className="space-y-4">
            {canEditClient && (
              <div className="flex flex-col gap-2">
                <Button className="bg-gux-blue hover:bg-gux-blue/90 text-white w-full" asChild>
                  <Link href={`/clients/people/${person.id}`}>Editar Persona</Link>
                </Button>
                {person.company && (
                  <Button
                    variant="outline"
                    className="border-gux-blue/30 text-gux-blue hover:bg-gux-blue/10 w-full"
                    asChild
                  >
                    <Link href={`/clients/companies/${person.company.id}`}>
                      <Building2 className="h-4 w-4 mr-1" />
                      Ver Empresa
                    </Link>
                  </Button>
                )}
                <Button
                  variant="outline"
                  className="border-red-500/30 text-red-500 hover:bg-red-500/10 hover:text-red-400 w-full"
                  onClick={handleDeletePerson}
                  disabled={isDeleting}
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  {isDeleting ? "Eliminando..." : "Eliminar Persona"}
                </Button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
