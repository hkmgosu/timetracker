"use client"

import { useRouter } from "next/navigation"
import { ArrowLeft, Building2, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"

export default function NewClientPage() {
  const router = useRouter()

  return (
    <div className="space-y-6">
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
          <h1 className="text-3xl font-bold tracking-tight text-white">Nuevo Cliente</h1>
          <p className="text-gray-400">Selecciona el tipo de cliente que deseas crear</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link href="/clients/new/company" className="block">
          <Card className="border-gux-blue/20 bg-gux-darkblue hover:bg-gux-navy transition-colors h-full">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <div className="flex items-center justify-center w-10 h-10 rounded-md bg-gux-blue/20 text-gux-blue">
                  <Building2 className="h-5 w-5" />
                </div>
                <CardTitle className="text-xl text-white">Empresa</CardTitle>
              </div>
              <CardDescription className="text-gray-400">
                Crea una nueva empresa cliente para GUX Technologies
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-300">
                Selecciona esta opción si deseas registrar una empresa como cliente. Podrás agregar información como
                nombre, industria, contactos asociados y más.
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/clients/new/person" className="block">
          <Card className="border-gux-blue/20 bg-gux-darkblue hover:bg-gux-navy transition-colors h-full">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <div className="flex items-center justify-center w-10 h-10 rounded-md bg-gux-blue/20 text-gux-blue">
                  <User className="h-5 w-5" />
                </div>
                <CardTitle className="text-xl text-white">Persona</CardTitle>
              </div>
              <CardDescription className="text-gray-400">
                Crea un nuevo contacto cliente para GUX Technologies
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-300">
                Selecciona esta opción si deseas registrar una persona como cliente. Podrás agregar información como
                nombre, cargo, empresa asociada y más.
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  )
}
