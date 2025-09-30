"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useUser } from "@/contexts/user-context"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts"
import { ChevronLeft, ChevronRight, Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

interface TeamMember {
  id: string
  name: string
  role: string
  team: string
  image?: string
}

// Función para generar datos diarios para un período de 15 días
const generateDailyData = (dayOffset = 0, userId = 1, isTeamData = false, teamId = "Producto") => {
  const today = new Date()
  const startDate = new Date(today)
  startDate.setDate(1) // Primer día del mes actual

  const dailyData = []
  const targetHours = 8 // Horas objetivo por día

  // Generar datos para 15 días
  for (let i = 0; i < 15; i++) {
    const currentDate = new Date(startDate)
    currentDate.setDate(startDate.getDate() + i + dayOffset)

    // Determinar si el día es futuro o fin de semana (para no mostrar datos)
    const isFutureDate = currentDate > today
    const isWeekend = currentDate.getDay() === 0 || currentDate.getDay() === 6

    let hours = 0

    if (!isFutureDate && !isWeekend) {
      // Generate unique data patterns based on userId
      const dayPattern = (userId + i) % 5
      
      switch (dayPattern) {
        case 0:
          hours = 8 // Full day (green)
          break
        case 1:
          hours = 7 // Almost full (yellow)
          break
        case 2:
          hours = 6 // Medium day
          break
        case 3:
          hours = 4 // Short day
          break
        case 4:
          hours = 0 // No work day
          break
        default:
          hours = 8
      }
      
      // Add some random variation based on userId
      if (userId % 3 === 0 && i % 4 === 0) hours = 1 // Occasional red bar
      if (userId % 7 === 0 && i % 6 === 0) hours = 0 // Occasional empty day
    }

    // Formatear la fecha como en la imagen: YYYY-MM-DD
    const formattedDate = currentDate.toISOString().split("T")[0]

    dailyData.push({
      date: formattedDate,
      hours: hours,
      // Determinar el color basado en las horas trabajadas
      status: hours === 0 ? "none" : hours < 2 ? "bajo" : hours < 7 ? "medio" : "completo",
    })
  }

  return dailyData
}

// Función para obtener el tamaño del equipo
const getTeamSize = (teamId) => {
  return 1 // Simplified for MVP
}

export function WeeklyHoursChart() {
  const { role, user } = useUser()
  const [dayOffset, setDayOffset] = useState(0)
  const [selectedMember, setSelectedMember] = useState<string>(user?.id || "")
  const [chartData, setChartData] = useState<any[]>([])
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)

  // MVP FOCUS: Only ADMIN role functionality for tomorrow
  const isAdmin = role === "ADMIN" || role === "SUPER_ADMIN"

  // Load all users for admin dropdown (MVP focus)
  useEffect(() => {
    const loadUsers = async () => {
      if (!isAdmin) {
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        console.log('🔄 [WeeklyHoursChart] Loading users for admin dropdown...')
        
        // Admin can see all users in the system
        const response = await fetch('/api/users')
        if (!response.ok) {
          throw new Error(`Failed to fetch users: ${response.status}`)
        }
        
        const users = await response.json()
        console.log(`✅ [WeeklyHoursChart] Loaded ${users.length} users for admin dropdown`)
        
        const members: TeamMember[] = users.map((u: any) => ({
          id: u.id,
          name: `${u.nombre} ${u.apellido}`.trim(),
          role: u.rol,
          team: u.equipo?.nombre || 'Sin equipo',
          image: u.imagen || undefined
        }))
        
        setTeamMembers(members)
        
        // Set first user as default if no selection
        if (!selectedMember && members.length > 0) {
          setSelectedMember(members[0].id)
        }
      } catch (error) {
        console.error('❌ [WeeklyHoursChart] Error loading users:', error)
        setTeamMembers([])
      } finally {
        setLoading(false)
      }
    }

    if (user && role) {
      loadUsers()
    }
  }, [role, user, isAdmin])

  // For MVP: Only show users to admin, others get simple view
  const availableMembers = isAdmin ? teamMembers : []

  // Obtener el tamaño del equipo del usuario actual (si es líder)
  const userTeamSize = role === "LEADER" ? teamMembers.filter((m) => m.team === user?.equipo?.nombre).length : 1

  // Generate chart data (MVP focus: only for admin with user selection)
  useEffect(() => {
    if (loading) return
    
    console.log(`🔄 [WeeklyHoursChart] Loading chart data - isAdmin: ${isAdmin}, selectedMember: ${selectedMember}`)
    
    if (isAdmin && selectedMember) {
      // Admin viewing specific user's data
      console.log(`🔄 [WeeklyHoursChart] Generating data for admin viewing user: ${selectedMember}`)
      const selectedUser = teamMembers.find(m => m.id === selectedMember)
      console.log(`📊 [WeeklyHoursChart] Selected user: ${selectedUser?.name || 'Unknown'}`)
      
      // Use selectedMember hash for data generation
      const userHash = selectedMember.split('').reduce((a, b) => {
        a = ((a << 5) - a) + b.charCodeAt(0)
        return a & a
      }, 0)
      
      const generatedData = generateDailyData(dayOffset, Math.abs(userHash % 1000))
      console.log(`📊 [WeeklyHoursChart] Generated ${generatedData.length} data points:`, generatedData)
      setChartData(generatedData)
    } else if (!isAdmin) {
      // Non-admin gets basic view (MVP: simplified)
      const generatedData = generateDailyData(dayOffset, 1)
      console.log(`📊 [WeeklyHoursChart] Generated ${generatedData.length} data points for non-admin:`, generatedData)
      setChartData(generatedData)
    } else {
      console.log(`⚠️ [WeeklyHoursChart] No data generated - isAdmin: ${isAdmin}, selectedMember: ${selectedMember}`)
    }
  }, [dayOffset, selectedMember, isAdmin, loading, teamMembers])

  // Navegar al período anterior
  const goToPreviousPeriod = () => {
    setDayOffset(dayOffset - 15)
  }

  // Navegar al período siguiente (limitado al período actual)
  const goToNextPeriod = () => {
    if (dayOffset < 0) {
      setDayOffset(dayOffset + 15)
    }
  }

  // Formatear el título del período
  const getPeriodTitle = () => {
    if (chartData.length === 0) return ""

    const firstDate = chartData[0].date
    const lastDate = chartData[chartData.length - 1].date

    return `Del ${firstDate} al ${lastDate}`
  }

  // Calcular el total de horas del período
  const periodTotal = chartData.reduce((sum, day) => sum + day.hours, 0)

  // Calcular el porcentaje de cumplimiento (basado en 8 horas por día laborable)
  const workDays = chartData.filter((day) => day.hours > 0).length
  const completionPercentage = Math.round((periodTotal / (8 * workDays)) * 100)

  // Personalizar el tooltip del gráfico
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="bg-black p-3 border-2 border-gray-600 rounded-md text-center shadow-lg">
          <p className="text-white font-medium">{data.date}</p>
          <p className="text-white text-3xl font-bold mt-1">{data.hours}</p>
          <p className="text-gray-300 text-sm mt-1">horas registradas</p>
        </div>
      )
    }
    return null
  }

  // Obtener el color de la barra según el estado
  const getBarColor = (entry: any) => {
    switch (entry.status) {
      case "bajo":
        return "#ef4444" // Rojo
      case "medio":
        return "#f59e0b" // Amarillo
      case "completo":
        return "#22c55e" // Verde
      default:
        return "transparent" // Sin datos
    }
  }

  return (
    <Card className="border-gray-800 bg-black">
      <CardHeader className="flex flex-col items-start pb-2 space-y-3">
        <div className="w-full">
          <CardTitle className="text-blue-400 text-xl">Mis HH registradas por día</CardTitle>
        </div>

        <div className="flex items-center space-x-2 w-full justify-start">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 border-gray-700 bg-transparent text-gray-300 hover:bg-gray-800"
            onClick={goToPreviousPeriod}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <span className="text-sm font-medium text-gray-300 whitespace-nowrap">{getPeriodTitle()}</span>

          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 border-gray-700 bg-transparent text-gray-300 hover:bg-gray-800"
            disabled={dayOffset >= 0}
            onClick={goToNextPeriod}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {/* Selector de miembro (solo visible para admins, no para líderes) - DISEÑO ORIGINAL */}
        {isAdmin && !loading && (
          <div className="mb-4">
            <Select value={selectedMember} onValueChange={(value) => {
              console.log(`🔄 [WeeklyHoursChart] Dropdown changed from ${selectedMember} to ${value}`)
              setSelectedMember(value)
            }}>
              <SelectTrigger className="w-[250px] bg-gray-900 border-gray-700 text-gray-200">
                <SelectValue placeholder="Seleccionar miembro" />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-gray-700">
                {availableMembers.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    <div className="flex items-center">
                      <Avatar className="h-6 w-6 mr-2">
                        <AvatarImage src={member.image || "/placeholder.svg"} alt={member.name} />
                        <AvatarFallback>{member.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      {member.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Gráfico de barras */}
        <div className="h-[350px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 20, right: 10, left: 0, bottom: 50 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" horizontal={true} vertical={false} />
              <XAxis
                dataKey="date"
                stroke="#9ca3af"
                tick={{ fill: "#9ca3af", fontSize: 10 }}
                angle={-45}
                textAnchor="end"
                height={60}
              />
              <YAxis stroke="#9ca3af" tick={{ fill: "#9ca3af" }} domain={[0, 8]} ticks={[0, 2, 4, 6, 8]} />
              <Tooltip
                content={<CustomTooltip />}
                cursor={{ fill: "rgba(255, 255, 255, 0.1)" }}
                wrapperStyle={{ zIndex: 1000, outline: "none" }}
                position={{ y: 0 }}
                isAnimationActive={true}
                animationDuration={200}
                animationEasing="ease-out"
              />
              <ReferenceLine y={8} stroke="#555" strokeWidth={1} />
              <Bar
                dataKey="hours"
                fill="#22c55e"
                name="Horas registradas"
                radius={[0, 0, 0, 0]}
                isAnimationActive={true}
                animationDuration={500}
                onMouseOver={(data) => {
                  // Asegurarse de que el tooltip sea visible al pasar el mouse
                  console.log(`Mostrando tooltip para: ${data.date} - ${data.hours} horas`)
                }}
              >
                {chartData.map((entry, index) => (
                  <rect key={`rect-${index}`} fill={getBarColor(entry)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Resumen del período */}
        <div className="mt-4 pt-4 border-t border-gray-800">
          <div className="flex justify-between items-center">
            <div className="flex items-center">
              <span className="text-gray-300 mr-2">Total del período:</span>
              <span className="text-white font-bold">{periodTotal}h</span>
              <span className="text-gray-400 ml-2">de {8 * workDays}h esperadas</span>

              <HoverCard>
                <HoverCardTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-6 w-6 ml-1 text-gray-400">
                    <Info className="h-4 w-4" />
                  </Button>
                </HoverCardTrigger>
                <HoverCardContent className="w-80 bg-gray-900 border-gray-700">
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-white">Indicadores de carga</h4>
                    <div className="space-y-1">
                      <div className="flex items-center text-sm">
                        <div className="h-3 w-3 rounded-full bg-red-500 mr-2"></div>
                        <span className="text-gray-300">Menos de 2 horas: Por debajo del objetivo</span>
                      </div>
                      <div className="flex items-center text-sm">
                        <div className="h-3 w-3 rounded-full bg-amber-500 mr-2"></div>
                        <span className="text-gray-300">Entre 2 y 7 horas: Cerca del objetivo</span>
                      </div>
                      <div className="flex items-center text-sm">
                        <div className="h-3 w-3 rounded-full bg-green-500 mr-2"></div>
                        <span className="text-gray-300">8 horas: Objetivo cumplido</span>
                      </div>
                    </div>
                  </div>
                </HoverCardContent>
              </HoverCard>
            </div>

            <div className="flex items-center">
              <span className="text-gray-300 mr-2">Cumplimiento:</span>
              <span
                className={`font-bold ${
                  completionPercentage < 75
                    ? "text-red-400"
                    : completionPercentage < 95
                      ? "text-amber-400"
                      : "text-green-400"
                }`}
              >
                {completionPercentage}%
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
