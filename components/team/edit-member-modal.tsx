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
import { useToast } from "@/components/ui/use-toast"

interface EditMemberModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  member: any
  onMemberUpdated?: () => void
}

export function EditMemberModal({ open, onOpenChange, member, onMemberUpdated }: EditMemberModalProps) {
  const [activeTab, setActiveTab] = useState("basic")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [role, setRole] = useState<"MEMBER" | "LEADER">("MEMBER")
  const [birthDate, setBirthDate] = useState<Date | undefined>()
  const [joinDate, setJoinDate] = useState<Date>(new Date())
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [address, setAddress] = useState("")
  const [city, setCity] = useState("")
  const [country, setCountry] = useState("")
  const [nationality, setNationality] = useState("")
  const [emergencyContact, setEmergencyContact] = useState("")
  const [position, setPosition] = useState("")
  const [hourlyRate, setHourlyRate] = useState("")
  const [weeklyHours, setWeeklyHours] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()

  // Load member data when modal opens
  useEffect(() => {
    if (open && member) {
      const nameParts = (member.name || "").split(' ')
      setFirstName(nameParts[0] || "")
      setLastName(nameParts.slice(1).join(' ') || "")
      setEmail(member.email || "")
      setPhone(member.phone || "")
      setRole(member.role || "MEMBER")
      setAddress(member.address || "")
      setCity(member.city || "")
      setCountry(member.country || "")
      setNationality(member.nationality || "")
      setEmergencyContact(member.emergencyContact || "")
      setPosition(member.position || member.posicion || "")
      setHourlyRate(member.valor_hora?.toString() || "")
      setWeeklyHours(member.horas_semanales?.toString() || "")
      
      // Parse dates
      if (member.birthDate) {
        setBirthDate(new Date(member.birthDate))
      }
      if (member.joinDate) {
        setJoinDate(new Date(member.joinDate))
      }
      
      setAvatarPreview(member.avatarUrl || null)
    }
  }, [open, member])

  const getInitials = (fullName: string) => {
    return fullName.split(' ').map(n => n[0]).join('').toUpperCase()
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    
    try {
      const updateData = {
        nombre: firstName,
        apellido: lastName,
        email: email,
        telefono: phone,
        rol: role,
        direccion: address,
        ciudad: city,
        pais: country,
        nacionalidad: nationality,
        contacto_emergencia: emergencyContact,
        posicion: position,
        valor_hora: hourlyRate ? parseFloat(hourlyRate) : null,
        horas_semanales: weeklyHours ? parseInt(weeklyHours) : null,
        fecha_nacimiento: birthDate?.toISOString(),
        fecha_ingreso: joinDate?.toISOString(),
      }

      const response = await fetch(`/api/users/${member.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData)
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Error al actualizar el miembro')
      }

      const result = await response.json()
      console.log("Miembro actualizado:", result)

      toast({
        variant: "success",
        title: "¡Miembro actualizado exitosamente!",
        description: `${firstName} ${lastName} ha sido actualizado correctamente.`,
      })
      
      onOpenChange(false)
      onMemberUpdated?.()
      
    } catch (error) {
      console.error("Error al actualizar el miembro:", error)
      
      toast({
        title: "Error al actualizar miembro",
        description: error instanceof Error ? error.message : "No se pudo actualizar el miembro. Por favor intenta nuevamente.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!member) return null

  const handleCancel = () => {
    onOpenChange(false)
  }

  if (!member) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl bg-gux-darkblue border-gux-blue/20 text-white">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-white">
            Editar miembro
          </DialogTitle>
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
                    <AvatarImage src="/placeholder.svg" alt="Avatar" />
                    <AvatarFallback className="text-2xl bg-gux-blue/20 text-gux-teal">
                      {firstName && lastName ? getInitials(`${firstName} ${lastName}`) : '?'}
                    </AvatarFallback>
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
                      className="flex items-center justify-center gap-2 px-3 py-2 bg-gux-blue hover:bg-gux-blue/80 text-white rounded-md cursor-pointer transition-colors text-sm"
                    >
                      <Upload className="h-4 w-4" />
                      Subir foto
                    </label>
                  </div>
                </div>

                {/* Columna central e información principal */}
                <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName" className="text-gray-300">
                      Nombre *
                    </Label>
                    <Input
                      id="firstName"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="bg-gux-navy border-gux-blue/30 text-white"
                      required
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
                      className="bg-gux-navy border-gux-blue/30 text-white"
                      required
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
                      className="bg-gux-navy border-gux-blue/30 text-white"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="role" className="text-gray-300">
                      Rol *
                    </Label>
                    <Select value={role} onValueChange={(value: "MEMBER" | "LEADER") => setRole(value)}>
                      <SelectTrigger className="bg-gux-navy border-gux-blue/30 text-white">
                        <SelectValue placeholder="Seleccionar rol" />
                      </SelectTrigger>
                      <SelectContent className="bg-gux-navy border-gux-blue/30">
                        <SelectItem value="MEMBER">Miembro</SelectItem>
                        <SelectItem value="LEADER">Líder</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-gray-300">
                      Teléfono
                    </Label>
                    <Input
                      id="phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="bg-gux-navy border-gux-blue/30 text-white"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="position" className="text-gray-300">
                      Posición/Cargo
                    </Label>
                    <Input
                      id="position"
                      value={position}
                      onChange={(e) => setPosition(e.target.value)}
                      className="bg-gux-navy border-gux-blue/30 text-white"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="hourlyRate" className="text-gray-300">
                      Valor por Hora (CLP)
                    </Label>
                    <Input
                      id="hourlyRate"
                      type="number"
                      value={hourlyRate}
                      onChange={(e) => setHourlyRate(e.target.value)}
                      className="bg-gux-navy border-gux-blue/30 text-white"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="weeklyHours" className="text-gray-300">
                      Horas Semanales
                    </Label>
                    <Input
                      id="weeklyHours"
                      type="number"
                      value={weeklyHours}
                      onChange={(e) => setWeeklyHours(e.target.value)}
                      className="bg-gux-navy border-gux-blue/30 text-white"
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="additional" className="mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="birthDate" className="text-gray-300">
                    Fecha de Nacimiento
                  </Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal bg-gux-navy border-gux-blue/30 text-white hover:bg-gux-blue/10"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {birthDate ? format(birthDate, "PPP", { locale: es }) : "Seleccionar fecha"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 bg-gux-navy border-gux-blue/30">
                      <Calendar
                        mode="single"
                        selected={birthDate}
                        onSelect={setBirthDate}
                        initialFocus
                        className="bg-gux-navy text-white"
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="joinDate" className="text-gray-300">
                    Fecha de Ingreso *
                  </Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal bg-gux-navy border-gux-blue/30 text-white hover:bg-gux-blue/10"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {joinDate ? format(joinDate, "PPP", { locale: es }) : "Seleccionar fecha"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 bg-gux-navy border-gux-blue/30">
                      <Calendar
                        mode="single"
                        selected={joinDate}
                        onSelect={(date) => date && setJoinDate(date)}
                        initialFocus
                        className="bg-gux-navy text-white"
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address" className="text-gray-300">
                    Dirección
                  </Label>
                  <Input
                    id="address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="bg-gux-navy border-gux-blue/30 text-white"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="city" className="text-gray-300">
                    Ciudad
                  </Label>
                  <Input
                    id="city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="bg-gux-navy border-gux-blue/30 text-white"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="country" className="text-gray-300">
                    País
                  </Label>
                  <Input
                    id="country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="bg-gux-navy border-gux-blue/30 text-white"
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
                    className="bg-gux-navy border-gux-blue/30 text-white"
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="emergencyContact" className="text-gray-300">
                    Contacto de Emergencia
                  </Label>
                  <Input
                    id="emergencyContact"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    className="bg-gux-navy border-gux-blue/30 text-white"
                  />
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end gap-2 mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="border-gux-blue/30 text-gray-300 hover:bg-gux-blue/10"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-gux-blue hover:bg-gux-blue/90 text-white"
              disabled={isSubmitting}
            >
              <Save className="mr-2 h-4 w-4" />
              {isSubmitting ? "Guardando..." : "Guardar Cambios"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}