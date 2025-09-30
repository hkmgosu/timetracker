"use client"

import { useState, Suspense } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useUser } from "@/contexts/user-context"
import { CompaniesList } from "@/components/clients/companies-list"
import { PeopleList } from "@/components/clients/people-list"
import Link from "next/link"

function ClientsContent() {
  const { role, canCreateClient } = useUser()
  const [searchQuery, setSearchQuery] = useState("")

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Clientes</h1>
          <p className="text-gray-400">
            {role === "member"
              ? "Visualiza los clientes asignados a tus proyectos."
              : role === "leader"
                ? "Gestiona los clientes de tu equipo."
                : "Gestiona todos los clientes de GUX Technologies."}
          </p>
        </div>
        {canCreateClient && (
          <Link href="/clients/new">
            <Button className="bg-gux-blue hover:bg-gux-blue/90 text-white">
              <Plus className="mr-2 h-4 w-4" />
              Nuevo Cliente
            </Button>
          </Link>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Input
          placeholder="Buscar clientes..."
          className="max-w-sm bg-gux-darkblue border-gux-blue/30 text-gray-200"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <Tabs defaultValue="companies" className="space-y-4">
        <TabsList className="bg-gux-darkblue border-gux-blue/20">
          <TabsTrigger
            value="companies"
            className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal"
          >
            Empresas
          </TabsTrigger>
          <TabsTrigger value="people" className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal">
            Personas
          </TabsTrigger>
        </TabsList>

        <TabsContent value="companies">
          <CompaniesList searchQuery={searchQuery} />
        </TabsContent>

        <TabsContent value="people">
          <PeopleList searchQuery={searchQuery} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default function ClientsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-64"><p className="text-white">Cargando...</p></div>}>
      <ClientsContent />
    </Suspense>
  )
}
