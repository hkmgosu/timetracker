"use client"

import { BarChart3, Building2, Clock, Layers } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import Link from "next/link"
import { useEffect, useState } from "react"

interface DashboardStats {
  activeClients: number
  activeProjects: number
  totalHours: number
  teams: Array<{
    name: string
    clients: number
    projects: number
    hours: number
    capacity: number
    color: string
  }>
}

export function AdminDashboard() {
  const [systemData, setSystemData] = useState<DashboardStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        const response = await fetch('/api/dashboard/stats')
        if (response.ok) {
          const data = await response.json()
          setSystemData(data)
        } else {
          console.error('Error fetching dashboard stats:', response.statusText)
        }
      } catch (error) {
        console.error('Error fetching dashboard stats:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchDashboardStats()
  }, [])

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Dashboard</h1>
          <p className="text-gray-400">Cargando datos del sistema...</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="border-gux-blue/20 bg-gux-darkblue animate-pulse">
              <CardHeader className="pb-2">
                <div className="h-4 bg-gray-600 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-600 rounded w-1/3 mb-2"></div>
                <div className="h-2 bg-gray-600 rounded mb-2"></div>
                <div className="h-3 bg-gray-600 rounded w-2/3"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (!systemData) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Dashboard</h1>
          <p className="text-gray-400">Error cargando los datos del sistema</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Dashboard</h1>
        <p className="text-gray-400">Panel de control global de GUX Technologies</p>
      </div>

      {/* KPIs globales */}
      <div className="grid gap-4 md:grid-cols-3">
        <Link href="/clients" className="block">
          <Card className="border-gux-blue/20 bg-gux-darkblue transition-all hover:bg-gux-darkblue/80 hover:border-gux-blue/40 hover:shadow-md h-full">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-white text-lg">Clientes Activos</CardTitle>
                <Building2 className="h-5 w-5 text-gux-blue" />
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-white">{systemData.activeClients || 0}</span>
                <span className="text-sm font-medium text-gux-blue">Total</span>
              </div>
              <Progress value={100} className="h-2 bg-gux-navy/50" indicatorClassName="bg-gux-teal" />
              <p className="text-xs text-gray-400">Total de clientes con proyectos activos</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/projects" className="block">
          <Card className="border-gux-blue/20 bg-gux-darkblue transition-all hover:bg-gux-darkblue/80 hover:border-gux-blue/40 hover:shadow-md h-full">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-white text-lg">Proyectos Activos</CardTitle>
                <Layers className="h-5 w-5 text-gux-blue" />
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-white">{systemData.activeProjects || 0}</span>
                <span className="text-sm font-medium text-gux-blue">Total</span>
              </div>
              <Progress value={100} className="h-2 bg-gux-navy/50" indicatorClassName="bg-gux-blue" />
              <p className="text-xs text-gray-400">Total de proyectos en desarrollo</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/tasks" className="block">
          <Card className="border-gux-blue/20 bg-gux-darkblue transition-all hover:bg-gux-darkblue/80 hover:border-gux-blue/40 hover:shadow-md h-full">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-white text-lg">Horas Registradas</CardTitle>
                <Clock className="h-5 w-5 text-gux-blue" />
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-white">{systemData.totalHours || 0}h</span>
                <span className="text-sm font-medium text-gux-blue">Este mes</span>
              </div>
              <Progress value={80} className="h-2 bg-gux-navy/50" indicatorClassName="bg-gux-blue" />
              <p className="text-xs text-gray-400">Total de horas registradas este mes</p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Resumen por equipos */}
      <Card className="border-gux-blue/20 bg-gux-darkblue">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-white">Rendimiento por Equipos</CardTitle>
          <BarChart3 className="h-5 w-5 text-gux-blue" />
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {systemData.teams.map((team) => {
              const percentage = team.capacity > 0 ? Math.min((team.hours / team.capacity) * 100, 100) : 0
              const availableHours = Math.max(team.capacity - team.hours, 0)
              return (
                <Link href="/team" key={team.name} className="block">
                  <Card className="border-gux-blue/20 bg-gux-navy transition-all hover:bg-gux-navy/80 hover:border-gux-blue/40 hover:shadow-md">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg text-white">{team.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <p className="text-gray-400">Clientes</p>
                          <p className="font-medium text-white">{team.clients || 0}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Proyectos</p>
                          <p className="font-medium text-white">{team.projects || 0}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Horas</p>
                          <p className="font-medium text-white">{team.hours || 0}h</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Disponibilidad</p>
                          <p className="font-medium text-white">{availableHours || 0}h</p>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-400">Capacidad</span>
                          <span className="font-medium text-white">{Math.round(percentage || 0)}%</span>
                        </div>
                        <Progress
                          value={percentage || 0}
                          className="h-2 bg-gux-darkblue/50"
                          indicatorClassName={team.color}
                        />
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-400">
                            {team.hours || 0}h / {team.capacity || 0}h
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
