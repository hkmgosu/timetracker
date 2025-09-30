"use client"

import { useState, useEffect } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Building2, Users, Loader2, AlertCircle, RefreshCw } from "lucide-react"
import { useUser } from "@/contexts/user-context"
import { useClients } from "@/contexts/clients-context"
import { CompanyDetailModal } from "@/components/clients/company-detail-modal"
import Link from "next/link"
import { useSearchParams, useRouter } from "next/navigation"

interface CompaniesListProps {
  searchQuery: string
}

export function CompaniesList({ searchQuery }: CompaniesListProps) {
  const { canEditClient } = useUser()
  const { companies, loading, error, companiesPagination, loadCompanies, setSearchQuery } = useClients()
  const searchParams = useSearchParams()
  const router = useRouter()
  const [selectedCompany, setSelectedCompany] = useState<string | null>(null)

  // Leer el company ID de la URL al cargar
  useEffect(() => {
    const companyParam = searchParams.get('company')
    if (companyParam) {
      setSelectedCompany(companyParam)
    }
  }, [searchParams])

  const handleSelectCompany = (companyId: string) => {
    setSelectedCompany(companyId)
    // Agregar el company ID a la URL
    const params = new URLSearchParams(searchParams.toString())
    params.set('company', companyId)
    router.push(`/clients?${params.toString()}`)
  }

  const handleCloseModal = () => {
    setSelectedCompany(null)
    // Remover el company ID de la URL
    const params = new URLSearchParams(searchParams.toString())
    params.delete('company')
    const newUrl = params.toString() ? `/clients?${params.toString()}` : '/clients'
    router.push(newUrl)
  }

  // Use API search instead of client-side filtering
  useEffect(() => {
    console.log('🔍 [CompaniesList] Search query changed:', searchQuery)
    const timeoutId = setTimeout(() => {
      console.log('🔄 [CompaniesList] Calling loadCompanies with search:', searchQuery)
      loadCompanies({ search: searchQuery, limit: 25, offset: 0 })
    }, 300) // Debounce search

    return () => clearTimeout(timeoutId)
  }, [searchQuery]) // Only depend on searchQuery to avoid infinite loops

  return (
    <>
      <Card className="border-gux-blue/20 bg-gux-darkblue">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-white">Empresas</CardTitle>
              <CardDescription className="text-gray-400">
                {loading ? (
                  <div className="flex items-center gap-1">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>Cargando...</span>
                  </div>
                ) : error ? (
                  <span className="text-red-400">Error al cargar</span>
                ) : companiesPagination ? (
                  companiesPagination.resultText
                ) : (
                  "No hay datos de paginación"
                )}
              </CardDescription>
            </div>
            <Building2 className="h-5 w-5 text-gux-blue" />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-gux-blue/20">
                <TableHead className="text-gray-300">Nombre</TableHead>
                <TableHead className="text-gray-300">Industria</TableHead>
                <TableHead className="text-gray-300">Tipo</TableHead>
                <TableHead className="text-gray-300">Proyectos</TableHead>
                <TableHead className="text-gray-300">Contactos</TableHead>
                <TableHead className="text-right text-gray-300">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow className="border-gux-blue/20">
                  <TableCell colSpan={7} className="text-center text-gray-400 py-8">
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="h-5 w-5 animate-spin text-gux-blue" />
                      <span>Cargando empresas...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow className="border-gux-blue/20">
                  <TableCell colSpan={7} className="text-center text-gray-400 py-8">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <AlertCircle className="h-8 w-8 text-red-500" />
                      <div className="text-center">
                        <p className="text-red-400 font-medium">Error al cargar empresas</p>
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
                        onClick={() => loadCompanies({ search: searchQuery })}
                        className="border-gux-blue/30 text-gux-blue hover:bg-gux-blue/10"
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Reintentar
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : companies.length === 0 ? (
                <TableRow className="border-gux-blue/20">
                  <TableCell colSpan={7} className="text-center text-gray-400 py-8">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Building2 className="h-8 w-8 text-gray-600" />
                      <div className="text-center">
                        <p className="font-medium">No se encontraron empresas</p>
                        <p className="text-sm text-gray-500 mt-1">
                          {searchQuery 
                            ? `No hay empresas que coincidan con "${searchQuery}"`
                            : 'No hay empresas registradas aún'
                          }
                        </p>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                companies.map((company) => (
                  <TableRow key={company.id} className="border-gux-blue/20">
                    <TableCell className="font-medium text-white">{company.name}</TableCell>
                    <TableCell className="text-gray-300">{company.industry}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          company.clientType === "Recurrente"
                            ? "border-gux-teal text-gux-teal"
                            : "border-gux-blue text-gux-blue"
                        }
                      >
                        {company.clientType || "No definido"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-gray-300">
                      <div className="flex items-center gap-1">
                        <span>{company.projects}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-gray-300">
                      <div className="flex items-center gap-1">
                        <Users className="h-4 w-4 text-gux-blue" />
                        <span>{company.people}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-gux-blue hover:text-gux-teal hover:bg-gux-blue/10"
                          onClick={() => handleSelectCompany(company.id)}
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
                            <Link href={`/clients/companies/${company.id}`}>Editar</Link>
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

      {selectedCompany !== null && (
        <CompanyDetailModal
          companyId={selectedCompany}
          open={selectedCompany !== null}
          onOpenChange={(open) => !open && handleCloseModal()}
        />
      )}
    </>
  )
}
