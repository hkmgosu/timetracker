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
import { CalendarIcon, Save, Upload } from "lucide-react"
import { format } from "date-fns"
import { es } from "date-fns/locale"

interface CreateMemberModalProps {
  isOpen: boolean
  onClose: () => void
  teams: { id: string; name: string }[]
  defaultTeam?: { id: string; name: string }
  userRole: string
}

export function CreateMemberModal({ isOpen, onClose, teams, defaultTeam, userRole }: CreateMemberModalProps) {
  const [activeTab, setActiveTab] = useState("basic")
  const [birthDate, setBirthDate] = useState<Date | undefined>()
  const [joinDate, setJoinDate] = useState<Date>(new Date())
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [selectedTeam, setSelectedTeam] = useState<string>(defaultTeam?.id || "")

  // Actualizar el equipo seleccionado cuando cambia el equipo por defecto
  useEffect(() => {
    if (defaultTeam) {
      setSelectedTeam(defaultTeam.id)
    }
  }, [defaultTeam])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // Aquí iría la lógica para guardar el nuevo miembro
    console.log("Nuevo miembro creado")
    onClose()
  }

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

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-3xl bg-gux-darkblue border-gux-blue/20 text-white">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-white">Nuevo miembro</DialogTitle>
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
                    <Label htmlFor="name" className="text-gray-300">
                      Nombre completo *
                    </Label>
                    <Input
                      id="name"
                      placeholder="Nombre y apellido"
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
                      placeholder="correo@gux.com"
                      required
                      className="bg-gux-darkblue border-gux-blue/30 text-white"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="role" className="text-gray-300">
                      Rol *
                    </Label>
                    <Select required>
                      <SelectTrigger className="bg-gux-darkblue border-gux-blue/30 text-white">
                        <SelectValue placeholder="Seleccionar rol" />
                      </SelectTrigger>
                      <SelectContent className="bg-gux-darkblue border-gux-blue/20 text-white">
                        <SelectItem value="developer">Desarrollador</SelectItem>
                        <SelectItem value="designer">Diseñador</SelectItem>
                        <SelectItem value="pm">Project Manager</SelectItem>
                        <SelectItem value="leader">Líder</SelectItem>
                        <SelectItem value="admin">Administrador</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="team" className="text-gray-300">
                      Equipo *
                    </Label>
                    <Select
                      required
                      value={selectedTeam}
                      onValueChange={setSelectedTeam}
                      disabled={userRole === "leader"}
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
                    {userRole === "leader" && defaultTeam && (
                      <p className="text-xs text-gray-400 mt-1">
                        Los nuevos miembros se asignan automáticamente a tu equipo: {defaultTeam.name}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-gray-300">
                      Teléfono
                    </Label>
                    <Input
                      id="phone"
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
                    placeholder="Nombre y teléfono"
                    className="bg-gux-darkblue border-gux-blue/30 text-white"
                  />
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
              >
                Siguiente
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => setActiveTab("basic")}
                className="bg-gux-blue/20 hover:bg-gux-blue/30 text-gux-teal"
              >
                Anterior
              </Button>
            )}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="border-gux-blue/30 text-gray-300 hover:bg-gux-blue/10"
              >
                Cancelar
              </Button>
              <Button type="submit" className="bg-gux-blue hover:bg-gux-blue/90 text-white">
                <Save className="mr-2 h-4 w-4" />
                Guardar
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
