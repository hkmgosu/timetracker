"use client"

import { useState, useEffect } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Building2, Layers, User, Loader2, AlertCircle, RefreshCw } from "lucide-react"
import { useUser } from "@/contexts/user-context"
import { useClients } from "@/contexts/clients-context"
import { PersonDetailModal } from "@/components/clients/person-detail-modal"
import Link from "next/link"

interface PeopleListProps {
  searchQuery: string
}

export function PeopleList({ searchQuery }: PeopleListProps) {
  const { canEditClient } = useUser()
  const { people, loading, error, peoplePagination, loadPeople, setSearchQuery } = useClients()
  const [selectedPerson, setSelectedPerson] = useState<string | null>(null)

  // Use API search instead of client-side filtering
  useEffect(() => {
    console.log('🔍 [PeopleList] Search query changed:', searchQuery)
    const timeoutId = setTimeout(() => {
      console.log('🔄 [PeopleList] Calling loadPeople with search:', searchQuery)
      loadPeople({ search: searchQuery, limit: 25, offset: 0 })
    }, 300) // Debounce search

    return () => clearTimeout(timeoutId)
  }, [searchQuery]) // Only depend on searchQuery to avoid infinite loops

  return (
    <>
      <Card className="border-gux-blue/20 bg-gux-darkblue">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-white">Personas</CardTitle>
              <CardDescription className="text-gray-400">
                {loading ? (
                  <div className="flex items-center gap-1">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>Cargando...</span>
                  </div>
                ) : error ? (
                  <span className="text-red-400">Error al cargar</span>
                ) : peoplePagination ? (
                  peoplePagination.resultText
                ) : (
                  "No hay datos de paginación"
                )}
              </CardDescription>
            </div>
            <User className="h-5 w-5 text-gux-blue" />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-gux-blue/20">
                <TableHead className="text-gray-300">Nombre</TableHead>
                <TableHead className="text-gray-300">Cargo</TableHead>
                <TableHead className="text-gray-300">Empresa</TableHead>
                <TableHead className="text-gray-300">Tipo</TableHead>
                <TableHead className="text-gray-300">Proyectos</TableHead>
                <TableHead className="text-gray-300">Estado</TableHead>
                <TableHead className="text-right text-gray-300">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow className="border-gux-blue/20">
                  <TableCell colSpan={7} className="text-center text-gray-400 py-8">
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="h-5 w-5 animate-spin text-gux-blue" />
                      <span>Cargando personas...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow className="border-gux-blue/20">
                  <TableCell colSpan={7} className="text-center text-gray-400 py-8">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <AlertCircle className="h-8 w-8 text-red-500" />
                      <div className="text-center">
                        <p className="text-red-400 font-medium">Error al cargar personas</p>
                        <p className="text-sm text-gray-500 mt-1">
                          {error.includes('NetworkError') || error.includes('fetch') 
                            ? 'Error de conexión. Verifica tu conexión a internet.'
                            : error.includes('401') || error.includes('autorizado')
                            ? 'Error de autenticación. Recarga la página.'
                            : error.includes('500')
                            ? 'Error del servidor. Intenta de nuevo en unos minutos.'
                            : error
                          }
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => loadPeople({ search: searchQuery })}
                        className="border-gux-blue/30 text-gux-blue hover:bg-gux-blue/10"
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Reintentar
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : people.length === 0 ? (
                <TableRow className="border-gux-blue/20">
                  <TableCell colSpan={7} className="text-center text-gray-400 py-8">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <User className="h-8 w-8 text-gray-600" />
                      <div className="text-center">
                        <p className="font-medium">No se encontraron personas</p>
                        <p className="text-sm text-gray-500 mt-1">
                          {searchQuery 
                            ? `No hay personas que coincidan con "${searchQuery}"`
                            : 'No hay personas registradas aún'
                          }
                        </p>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                people.map((person) => (
                  <TableRow key={person.id} className="border-gux-blue/20">
                    <TableCell className="font-medium text-white">
                      {person.firstName} {person.lastName}
                    </TableCell>
                    <TableCell className="text-gray-300">
                      {person.position || <span className="text-gray-500 italic">Sin cargo</span>}
                    </TableCell>
                    <TableCell className="text-gray-300">
                      {person.company ? (
                        <div className="flex items-center gap-1">
                          <Building2 className="h-4 w-4 text-gux-blue" />
                          <span>{person.company.name}</span>
                        </div>
                      ) : (
                        <span className="text-gray-500">Independiente</span>
                      )}
                    </TableCell>
                    <TableCell>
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
                    </TableCell>
                    <TableCell className="text-gray-300">
                      <div className="flex items-center gap-1">
                        <Layers className="h-4 w-4 text-gux-blue" />
                        <span>{person.projects}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          person.status === "Activo" ? "border-gux-teal text-gux-teal" : "border-gray-500 text-gray-500"
                        }
                      >
                        {person.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-gux-blue hover:text-gux-teal hover:bg-gux-blue/10"
                          onClick={() => setSelectedPerson(person.id)}
                        >
                          Ver
                        </Button>
                        {canEditClient && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-gux-blue hover:text-gux-teal hover:bg-gux-blue/10"
                            asChild
                          >
                            <Link href={`/clients/people/${person.id}`}>Editar</Link>
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {selectedPerson !== null && (
        <PersonDetailModal
          personId={selectedPerson}
          open={selectedPerson !== null}
          onOpenChange={(open) => !open && setSelectedPerson(null)}
        />
      )}
    </>
  )
}
