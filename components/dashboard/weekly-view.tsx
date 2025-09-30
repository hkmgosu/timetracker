"use client"

import React from "react"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight, Plus } from "lucide-react"
import { HoursRegistrationModalReal as HoursRegistrationModal } from "@/components/hours/hours-registration-modal-real"

// Datos de ejemplo con la estructura cliente -> proyecto -> tarea
const clients = [
  {
    id: 1,
    name: "Cliente 1",
    projects: [
      {
        id: 101,
        name: "Proyecto A",
        tasks: [
          { id: 1001, name: "Desarrollo Frontend" },
          { id: 1002, name: "Diseño UI" },
        ],
      },
      {
        id: 102,
        name: "Proyecto B",
        tasks: [
          { id: 1003, name: "Testing" },
          { id: 1004, name: "Documentación" },
        ],
      },
    ],
  },
  {
    id: 2,
    name: "Cliente 2",
    projects: [
      {
        id: 201,
        name: "Proyecto C",
        tasks: [
          { id: 2001, name: "Desarrollo Backend" },
          { id: 2002, name: "Configuración Servidor" },
        ],
      },
    ],
  },
  {
    id: 3,
    name: "Cliente 3",
    projects: [
      {
        id: 301,
        name: "Proyecto D",
        tasks: [
          { id: 3001, name: "Análisis de Datos" },
          { id: 3002, name: "Reportes" },
        ],
      },
    ],
  },
]

// Datos de horas registradas (simulados)
const hoursData = [
  { projectId: 101, day: "Lunes", hours: 4 },
  { projectId: 101, day: "Martes", hours: 6 },
  { projectId: 201, day: "Miércoles", hours: 8 },
  { projectId: 301, day: "Jueves", hours: 3 },
  { projectId: 102, day: "Viernes", hours: 5 },
  { projectId: 102, day: "Lunes", hours: 2 },
  { projectId: 201, day: "Martes", hours: 3 },
  { projectId: 301, day: "Miércoles", hours: 4 },
]

// Función para generar fechas de semanas
const generateWeekDates = (weekOffset = 0) => {
  const today = new Date()
  const currentDay = today.getDay() // 0 = Domingo, 1 = Lunes, ...

  // Ajustar para que la semana comience en lunes
  const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay

  // Fecha del lunes de la semana actual
  const monday = new Date(today)
  monday.setDate(today.getDate() + mondayOffset + weekOffset * 7)

  // Generar los días de la semana con sus fechas
  const weekDays = []
  for (let i = 0; i < 5; i++) {
    const date = new Date(monday)
    date.setDate(monday.getDate() + i)

    const dayNames = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"]

    weekDays.push({
      name: dayNames[i],
      date: date,
      dayNumber: date.getDate(),
      isToday: isSameDay(date, today),
    })
  }

  const monthNames = [
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre",
  ]

  // Formatear la cadena de texto para el título de la semana
  const friday = new Date(monday)
  friday.setDate(monday.getDate() + 4)

  return {
    weekTitle: `Semana del ${monday.getDate()} al ${friday.getDate()} de ${monthNames[friday.getMonth()]}, ${friday.getFullYear()}`,
    weekDays,
  }
}

// Función para comparar si dos fechas son el mismo día
function isSameDay(date1: Date, date2: Date) {
  return (
    date1.getDate() === date2.getDate() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getFullYear() === date2.getFullYear()
  )
}

export function WeeklyView() {
  const [weekOffset, setWeekOffset] = useState(0)
  const [selectedClient, setSelectedClient] = useState<number | null>(null)
  const [selectedProject, setSelectedProject] = useState<number | null>(null)
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const { weekTitle, weekDays } = generateWeekDates(weekOffset)

  const goToPreviousWeek = () => {
    setWeekOffset(weekOffset - 1)
  }

  const goToNextWeek = () => {
    setWeekOffset(weekOffset + 1)
  }

  // Obtener horas para un proyecto y día específicos
  const getHours = (projectId: number, day: string) => {
    const entries = hoursData.filter((h) => h.projectId === projectId && h.day === day)
    return entries.reduce((sum, entry) => sum + entry.hours, 0)
  }

  // Calcular el total de horas por día
  const getDailyTotal = (day: string) => {
    const entries = hoursData.filter((h) => h.day === day)
    return entries.reduce((sum, entry) => sum + entry.hours, 0)
  }

  // Calcular el total de horas de la semana
  const getWeeklyTotal = () => {
    return hoursData.reduce((sum, entry) => sum + entry.hours, 0)
  }

  return (
    <Card className="col-span-full border-gux-blue/20 bg-gux-darkblue">
      <CardHeader className="flex flex-row items-center">
        <div className="flex-1">
          <CardTitle className="text-white">Vista Semanal</CardTitle>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="icon"
            className="border-gux-blue/30 bg-transparent text-gray-300 hover:bg-gux-blue/10"
            onClick={goToPreviousWeek}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium text-gray-300">{weekTitle}</span>
          <Button
            variant="outline"
            size="icon"
            className="border-gux-blue/30 bg-transparent text-gray-300 hover:bg-gux-blue/10"
            onClick={goToNextWeek}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-6 gap-4">
          <div className="col-span-1"></div>
          {weekDays.map((day) => (
            <div key={day.name} className={`text-center ${day.isToday ? "bg-gux-blue/20 rounded-md py-1" : ""}`}>
              <div className="font-medium text-gray-200">{day.name}</div>
              <div className={`text-xs ${day.isToday ? "text-white font-bold" : "text-gray-400"}`}>{day.dayNumber}</div>
            </div>
          ))}

          {clients.flatMap((client) =>
            client.projects.map((project) => (
              <React.Fragment key={project.id}>
                <div className="flex items-center">
                  <div>
                    <div className="font-medium text-white">{project.name}</div>
                    <div className="text-xs text-gray-400">{client.name}</div>
                  </div>
                </div>

                {weekDays.map((day) => {
                  const hours = getHours(project.id, day.name)
                  return (
                    <div
                      key={day.name}
                      className={`relative min-h-16 rounded-md border border-gux-blue/20 ${
                        day.isToday ? "bg-gux-blue/10" : "bg-gux-navy/50"
                      } p-2`}
                    >
                      <div className="text-center text-sm">
                        {hours > 0 ? (
                          <span className="text-white font-medium">{hours}h</span>
                        ) : (
                          <span className="text-gray-500">0h</span>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="absolute right-1 top-1 h-6 w-6 text-gux-blue hover:text-white hover:bg-gux-blue/10"
                        onClick={() => {
                          setSelectedClient(client.id)
                          setSelectedProject(project.id)
                          setSelectedDay(day.date.toISOString().split("T")[0])
                          setIsModalOpen(true)
                        }}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  )
                })}
              </React.Fragment>
            )),
          )}

          {/* Totales por día */}
          <div className="flex items-center">
            <div className="font-medium text-white">Total diario</div>
          </div>
          {weekDays.map((day) => {
            const dailyTotal = getDailyTotal(day.name)
            return (
              <div
                key={`total-${day.name}`}
                className={`flex items-center justify-center rounded-md border border-gux-blue/30 ${
                  day.isToday ? "bg-gux-blue/20" : "bg-gux-navy/70"
                } p-2`}
              >
                <div className="text-center">
                  <span className="text-white font-bold">{dailyTotal}h</span>
                </div>
              </div>
            )
          })}

          {/* Total semanal */}
          <div className="col-span-6 mt-2">
            <div className="flex justify-end items-center p-2 rounded-md bg-gux-blue/10 border border-gux-blue/30">
              <span className="text-gray-300 mr-2">Total semanal:</span>
              <span className="text-white font-bold">{getWeeklyTotal()}h</span>
            </div>
          </div>
        </div>
      </CardContent>

      <HoursRegistrationModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        initialClient={selectedClient || undefined}
        initialProject={selectedProject || undefined}
        initialDay={selectedDay || undefined}
      />
    </Card>
  )
}
