"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, Save, Upload, Mail, UserPlus } from "lucide-react"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { useToast } from "@/components/ui/use-toast"
import { useTeams } from "@/contexts/teams-context"

interface AddMemberModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  teamId?: string
  teamName?: string
  onMemberAdded?: () => void
}

export function AddMemberModal({ 
  open, 
  onOpenChange, 
  teamId: initialTeamId, 
  teamName: initialTeamName,
  onMemberAdded 
}: AddMemberModalProps) {
  const [activeTab, setActiveTab] = useState("basic")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [role, setRole] = useState<"MEMBER" | "LEADER">("MEMBER")
  const [selectedTeam, setSelectedTeam] = useState(initialTeamId || "")
  const [birthDate, setBirthDate] = useState<Date | undefined>()
  const [joinDate, setJoinDate] = useState<Date>(new Date())
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [address, setAddress] = useState("")
  const [city, setCity] = useState("")
  const [country, setCountry] = useState("")
  const [nationality, setNationality] = useState("")
  const [emergencyContact, setEmergencyContact] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()
  const { teams } = useTeams()

  // Update selected team when default team changes
  useEffect(() => {
    if (initialTeamId) {
      setSelectedTeam(initialTeamId)
    }
  }, [initialTeamId])

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    const selectedTeamData = teams.find(team => team.id === selectedTeam)
    if (!selectedTeamData) {
      toast({
        title: "Error",
        description: "Por favor selecciona un equipo válido.",
        variant: "destructive"
      })
      setIsSubmitting(false)
      return
    }

    try {
      const response = await fetch('/api/team-invitations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          phone,
          role,
          teamId: selectedTeam,
          teamName: selectedTeamData.name,
          birthDate: birthDate?.toISOString(),
          joinDate: joinDate.toISOString(),
          address,
          city,
          country,
          nationality,
          emergencyContact,
        })
      })

      if (response.ok) {
        const data = await response.json()
        const selectedTeamData = teams.find(team => team.id === selectedTeam)
        
        // Show detailed success message
        toast({
          variant: "success",
          title: "¡Miembro agregado exitosamente!",
          description: `${firstName} ${lastName} ha sido invitado al equipo ${selectedTeamData?.name || 'seleccionado'}. Se ha enviado un correo de invitación a ${email}.`,
        })

        // Reset form
        setFirstName("")
        setLastName("")
        setEmail("")
        setPhone("")
        setRole("MEMBER")
        setSelectedTeam(initialTeamId || "")
        setBirthDate(undefined)
        setJoinDate(new Date())
        setAvatarPreview(null)
        setAddress("")
        setCity("")
        setCountry("")
        setNationality("")
        setEmergencyContact("")
        setActiveTab("basic")
        
        // Close modal and refresh data after a brief delay to show the toast
        setTimeout(() => {
          onOpenChange(false)
          onMemberAdded?.()
        }, 1000)
      } else {
        const errorData = await response.json()
        
        // Handle specific error cases with user-friendly messages
        let errorMessage = "No se pudo enviar la invitación."
        let errorTitle = "Error"
        
        if (response.status === 400) {
          if (errorData.error?.includes('Ya existe un usuario')) {
            errorTitle = "Email ya registrado"
            errorMessage = `El email ${email} ya está registrado en el sistema. Por favor usa un email diferente.`
          } else if (errorData.error?.includes('Datos inválidos')) {
            errorTitle = "Datos inválidos"
            errorMessage = "Por favor revisa que todos los campos requeridos estén completos y sean válidos."
          } else {
            errorMessage = errorData.error || errorMessage
          }
        } else if (response.status === 403) {
          errorTitle = "Sin permisos"
          errorMessage = "No tienes permisos para invitar miembros a este equipo."
        } else if (response.status === 404) {
          errorTitle = "Equipo no encontrado"
          errorMessage = "El equipo seleccionado no existe o fue eliminado."
        } else if (response.status === 500) {
          errorTitle = "Error del servidor"
          errorMessage = "Ocurrió un error interno. Por favor intenta nuevamente."
        } else {
          errorMessage = errorData.error || errorMessage
        }
        
        // Show error toast for HTTP errors
        toast({
          title: errorTitle,
          description: errorMessage,
          variant: "destructive",
        })
        return
      }
    } catch (error) {
      console.error('Error sending team invitation:', error)
      
      let title = "Error"
      let description = "No se pudo enviar la invitación."
      
      if (error instanceof Error) {
        // Check if it's a network error
        if (error.message.includes('fetch')) {
          title = "Error de conexión"
          description = "No se pudo conectar al servidor. Verifica tu conexión a internet."
        } else {
          description = error.message
          
          // Extract title from message if it contains specific error info
          if (error.message.includes('Email ya registrado')) {
            title = "Email ya registrado"
          } else if (error.message.includes('Sin permisos')) {
            title = "Sin permisos"
          } else if (error.message.includes('Equipo no encontrado')) {
            title = "Equipo no encontrado"
          } else if (error.message.includes('Error del servidor')) {
            title = "Error del servidor"
          }
        }
      }
      
      toast({
        title,
        description,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl bg-gux-darkblue border-gux-blue/20 text-white">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-white">
            Nuevo miembro
          </DialogTitle>
          <p className="text-gray-400 text-sm">
            {initialTeamName ? `Agregar al equipo ${initialTeamName}` : 'Crear nueva cuenta e invitar al equipo'}
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="bg-gux-darkblue/60 border border-gux-blue/20 w-full">
              <TabsTrigger
                value="basic"
                className="flex-1 data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal"
              >
                Información básica
              </TabsTrigger>
              <TabsTrigger
                value="additional"
                className="flex-1 data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal"
              >
                Información adicional
              </TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="mt-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Columna izquierda con avatar */}
                <div className="flex flex-col items-center space-y-4">
                  <Avatar className="h-32 w-32">
                    <AvatarImage src={avatarPreview || "/placeholder.svg"} alt="Avatar" />
                    <AvatarFallback className="text-2xl bg-gux-blue/20 text-gux-teal">?</AvatarFallback>
                  </Avatar>
                  <div className="relative">
                    <input
                      type="file"
                      id="avatar-upload"
                      className="sr-only"
                      accept="image/*"
                      onChange={handleImageUpload}
                    />
                    <label
                      htmlFor="avatar-upload"
                      className="flex items-center justify-center gap-2 px-3 py-2 text-sm rounded-md border border-gux-blue/30 text-gray-300 hover:bg-gux-blue/10 cursor-pointer"
                    >
                      <Upload className="h-4 w-4" />
                      Subir foto
                    </label>
                  </div>
                </div>

                {/* Columna derecha con campos básicos */}
                <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName" className="text-gray-300">
                      Nombre *
                    </Label>
                    <Input
                      id="firstName"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Nombre"
                      required
                      className="bg-gux-darkblue border-gux-blue/30 text-white"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="lastName" className="text-gray-300">
                      Apellido *
                    </Label>
                    <Input
                      id="lastName"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Apellido"
                      required
                      className="bg-gux-darkblue border-gux-blue/30 text-white"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-gray-300">
                      Correo electrónico *
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="correo@gux.com"
                      required
                      className="bg-gux-darkblue border-gux-blue/30 text-white"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="role" className="text-gray-300">
                      Rol *
                    </Label>
                    <Select value={role} onValueChange={(value) => setRole(value as "MEMBER" | "LEADER")} required>
                      <SelectTrigger className="bg-gux-darkblue border-gux-blue/30 text-white">
                        <SelectValue placeholder="Seleccionar rol" />
                      </SelectTrigger>
                      <SelectContent className="bg-gux-darkblue border-gux-blue/20 text-white">
                        <SelectItem value="MEMBER">Miembro</SelectItem>
                        <SelectItem value="LEADER">Líder</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {!initialTeamId && (
                    <div className="space-y-2">
                      <Label htmlFor="team" className="text-gray-300">
                        Equipo *
                      </Label>
                      <Select
                        required
                        value={selectedTeam}
                        onValueChange={setSelectedTeam}
                      >
                        <SelectTrigger className="bg-gux-darkblue border-gux-blue/30 text-white">
                          <SelectValue placeholder="Seleccionar equipo" />
                        </SelectTrigger>
                        <SelectContent className="bg-gux-darkblue border-gux-blue/20 text-white">
                          {teams.map((team) => (
                            <SelectItem key={team.id} value={team.id}>
                              {team.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-gray-300">
                      Teléfono
                    </Label>
                    <Input
                      id="phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+56 9 1234 5678"
                      className="bg-gux-darkblue border-gux-blue/30 text-white"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="birthDate" className="text-gray-300">
                      Fecha de nacimiento *
                    </Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left font-normal border-gux-blue/30 text-gray-300 hover:bg-gux-blue/10"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {birthDate ? format(birthDate, "PPP", { locale: es }) : "Seleccionar fecha"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0 bg-gux-darkblue border-gux-blue/20">
                        <Calendar
                          mode="single"
                          selected={birthDate}
                          onSelect={setBirthDate}
                          initialFocus
                          className="bg-gux-darkblue text-white"
                          fromYear={1950}
                          toYear={2010}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="additional" className="mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="address" className="text-gray-300">
                    Dirección
                  </Label>
                  <Input
                    id="address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Dirección completa"
                    className="bg-gux-darkblue border-gux-blue/30 text-white"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="city" className="text-gray-300">
                    Ciudad *
                  </Label>
                  <Input
                    id="city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ej: Santiago"
                    required
                    className="bg-gux-darkblue border-gux-blue/30 text-white"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="country" className="text-gray-300">
                    País *
                  </Label>
                  <Input
                    id="country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="Ej: Chile"
                    required
                    className="bg-gux-darkblue border-gux-blue/30 text-white"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="nationality" className="text-gray-300">
                    Nacionalidad
                  </Label>
                  <Input
                    id="nationality"
                    value={nationality}
                    onChange={(e) => setNationality(e.target.value)}
                    placeholder="Ej: Chilena"
                    className="bg-gux-darkblue border-gux-blue/30 text-white"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="joinDate" className="text-gray-300">
                    Fecha de ingreso *
                  </Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal border-gux-blue/30 text-gray-300 hover:bg-gux-blue/10"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {joinDate ? format(joinDate, "PPP", { locale: es }) : "Seleccionar fecha"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 bg-gux-darkblue border-gux-blue/20">
                      <Calendar
                        mode="single"
                        selected={joinDate}
                        onSelect={(date) => date && setJoinDate(date)}
                        initialFocus
                        className="bg-gux-darkblue text-white"
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="emergencyContact" className="text-gray-300">
                    Contacto de emergencia
                  </Label>
                  <Input
                    id="emergencyContact"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    placeholder="Nombre y teléfono"
                    className="bg-gux-darkblue border-gux-blue/30 text-white"
                  />
                </div>

                <div className="md:col-span-2 bg-gux-blue/10 border border-gux-blue/20 rounded-md p-3">
                  <div className="flex items-start gap-2">
                    <Mail className="h-4 w-4 text-gux-blue mt-0.5" />
                    <div className="text-sm text-gray-300">
                      <p className="font-medium mb-1">¿Qué sucede después?</p>
                      <ul className="text-xs space-y-1 text-gray-400">
                        <li>• Se creará la cuenta del usuario con todos los datos</li>
                        <li>• Se enviará un correo de invitación al email proporcionado</li>
                        <li>• El usuario deberá aceptar para acceder al sistema</li>
                        <li>• Podrá iniciar sesión una vez aceptada la invitación</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <div className="flex justify-between mt-6">
            {activeTab === "basic" ? (
              <Button
                type="button"
                onClick={() => setActiveTab("additional")}
                className="bg-gux-blue/20 hover:bg-gux-blue/30 text-gux-teal"
                disabled={isSubmitting}
              >
                Siguiente
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => setActiveTab("basic")}
                className="bg-gux-blue/20 hover:bg-gux-blue/30 text-gux-teal"
                disabled={isSubmitting}
              >
                Anterior
              </Button>
            )}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="border-gux-blue/30 text-gray-300 hover:bg-gux-blue/10"
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
              <Button 
                type="submit" 
                className="bg-gux-blue hover:bg-gux-blue/90 text-white" 
                disabled={isSubmitting}
              >
                <Save className="mr-2 h-4 w-4" />
                {isSubmitting ? "Enviando..." : "Crear e Invitar"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}