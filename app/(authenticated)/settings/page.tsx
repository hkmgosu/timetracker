"use client"

import type React from "react"

import { useState } from "react"
import { useUser } from "@/contexts/user-context"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { AlertCircle, Camera, Check, Loader2 } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

export default function SettingsPage() {
  const { user } = useUser()
  const [isLoading, setIsLoading] = useState(false)
  const [successMessage, setSuccessMessage] = useState("")
  const [errorMessage, setErrorMessage] = useState("")

  // Estados para los formularios
  const [profileForm, setProfileForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: "+56 9 1234 5678", // Valor de ejemplo
    position: user?.position || "",
    address: "Av. Providencia 1234", // Valor de ejemplo
    city: "Santiago", // Valor de ejemplo
    country: "Chile", // Valor de ejemplo
  })

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  })

  // Manejar cambios en el formulario de perfil
  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setProfileForm((prev) => ({ ...prev, [name]: value }))
  }

  // Manejar cambios en el formulario de contraseña
  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setPasswordForm((prev) => ({ ...prev, [name]: value }))
  }

  // Enviar formulario de perfil
  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setSuccessMessage("")
    setErrorMessage("")

    // Simulación de envío al servidor
    setTimeout(() => {
      setIsLoading(false)
      setSuccessMessage("Perfil actualizado correctamente")

      // Limpiar mensaje después de 3 segundos
      setTimeout(() => setSuccessMessage(""), 3000)
    }, 1000)
  }

  // Enviar formulario de contraseña
  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setSuccessMessage("")
    setErrorMessage("")

    // Validar que las contraseñas coincidan
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setIsLoading(false)
      setErrorMessage("Las contraseñas no coinciden")
      return
    }

    // Simulación de envío al servidor
    setTimeout(() => {
      setIsLoading(false)
      setSuccessMessage("Contraseña actualizada correctamente")

      // Limpiar formulario y mensaje
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      })

      // Limpiar mensaje después de 3 segundos
      setTimeout(() => setSuccessMessage(""), 3000)
    }, 1000)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Configuración de perfil</h1>
        <p className="text-gray-400">Administra tu información personal y contraseña.</p>
      </div>

      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList className="bg-gux-darkblue border-gux-blue/20">
          <TabsTrigger value="profile" className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal">
            Perfil
          </TabsTrigger>
          <TabsTrigger
            value="password"
            className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal"
          >
            Contraseña
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-4">
          <Card className="bg-gux-darkblue border-gux-blue/20 text-white">
            <CardHeader>
              <CardTitle>Información personal</CardTitle>
              <CardDescription className="text-gray-400">
                Actualiza tu información personal y de contacto.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleProfileSubmit} className="space-y-6">
                <div className="flex flex-col md:flex-row gap-6">
                  {/* Columna de avatar */}
                  <div className="flex flex-col items-center space-y-4">
                    <Avatar className="h-32 w-32">
                      <AvatarImage src={user?.avatarUrl || "/placeholder.svg"} alt={user?.name} />
                      <AvatarFallback className="text-2xl bg-gux-blue/20 text-gux-teal">
                        {user?.name
                          ? user.name
                              .split(" ")
                              .map((n: string) => n[0])
                              .join("")
                          : "US"}
                      </AvatarFallback>
                    </Avatar>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="border-gux-blue/30 text-gray-300 hover:bg-gux-blue/10"
                    >
                      <Camera className="mr-2 h-4 w-4" />
                      Cambiar foto
                    </Button>
                  </div>

                  {/* Columna de información */}
                  <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name" className="text-gray-300">
                        Nombre completo
                      </Label>
                      <Input
                        id="name"
                        name="name"
                        value={profileForm.name}
                        onChange={handleProfileChange}
                        className="bg-gux-darkblue border-gux-blue/30 text-white"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-gray-300">
                        Correo electrónico
                      </Label>
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        value={profileForm.email}
                        onChange={handleProfileChange}
                        className="bg-gux-darkblue border-gux-blue/30 text-white"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone" className="text-gray-300">
                        Teléfono
                      </Label>
                      <Input
                        id="phone"
                        name="phone"
                        value={profileForm.phone}
                        onChange={handleProfileChange}
                        className="bg-gux-darkblue border-gux-blue/30 text-white"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="position" className="text-gray-300">
                        Cargo
                      </Label>
                      <Input
                        id="position"
                        name="position"
                        value={profileForm.position}
                        onChange={handleProfileChange}
                        className="bg-gux-darkblue border-gux-blue/30 text-white"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="address" className="text-gray-300">
                        Dirección
                      </Label>
                      <Input
                        id="address"
                        name="address"
                        value={profileForm.address}
                        onChange={handleProfileChange}
                        className="bg-gux-darkblue border-gux-blue/30 text-white"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="city" className="text-gray-300">
                        Ciudad
                      </Label>
                      <Input
                        id="city"
                        name="city"
                        value={profileForm.city}
                        onChange={handleProfileChange}
                        className="bg-gux-darkblue border-gux-blue/30 text-white"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="country" className="text-gray-300">
                        País
                      </Label>
                      <Input
                        id="country"
                        name="country"
                        value={profileForm.country}
                        onChange={handleProfileChange}
                        className="bg-gux-darkblue border-gux-blue/30 text-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" className="bg-gux-blue hover:bg-gux-blue/90 text-white" disabled={isLoading}>
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Guardando...
                      </>
                    ) : (
                      <>Guardar cambios</>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="password" className="space-y-4">
          <Card className="bg-gux-darkblue border-gux-blue/20 text-white">
            <CardHeader>
              <CardTitle>Cambiar contraseña</CardTitle>
              <CardDescription className="text-gray-400">
                Actualiza tu contraseña para mantener tu cuenta segura.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="currentPassword" className="text-gray-300">
                    Contraseña actual
                  </Label>
                  <Input
                    id="currentPassword"
                    name="currentPassword"
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={handlePasswordChange}
                    className="bg-gux-darkblue border-gux-blue/30 text-white"
                  />
                </div>

                <Separator className="my-4 bg-gux-blue/20" />

                <div className="space-y-2">
                  <Label htmlFor="newPassword" className="text-gray-300">
                    Nueva contraseña
                  </Label>
                  <Input
                    id="newPassword"
                    name="newPassword"
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={handlePasswordChange}
                    className="bg-gux-darkblue border-gux-blue/30 text-white"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="text-gray-300">
                    Confirmar nueva contraseña
                  </Label>
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={handlePasswordChange}
                    className="bg-gux-darkblue border-gux-blue/30 text-white"
                  />
                </div>

                {errorMessage && (
                  <Alert variant="destructive" className="bg-red-900/20 border-red-900 text-red-300">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{errorMessage}</AlertDescription>
                  </Alert>
                )}

                <div className="flex justify-end">
                  <Button type="submit" className="bg-gux-blue hover:bg-gux-blue/90 text-white" disabled={isLoading}>
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Actualizando...
                      </>
                    ) : (
                      <>Actualizar contraseña</>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {successMessage && (
        <div className="fixed bottom-4 right-4 bg-green-900/90 border border-green-700 text-white py-2 px-4 rounded-md shadow-lg flex items-center gap-2 animate-in slide-in-from-bottom-5">
          <Check className="h-5 w-5 text-green-400" />
          {successMessage}
        </div>
      )}
    </div>
  )
}
