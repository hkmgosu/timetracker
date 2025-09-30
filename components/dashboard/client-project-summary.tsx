"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Briefcase } from "lucide-react"

interface ClientProjectData {
  id: number
  client: string
  project: string
  hours: number
}

interface ClientProjectSummaryProps {
  data: ClientProjectData[]
  title?: string
}

export function ClientProjectSummary({ data, title = "Proyectos y Clientes" }: ClientProjectSummaryProps) {
  // Calcular el total de horas para los porcentajes
  const totalHours = data.reduce((sum, item) => sum + item.hours, 0)

  // Ordenar por horas (descendente)
  const sortedData = [...data].sort((a, b) => b.hours - a.hours)

  return (
    <Card className="border-gux-blue/20 bg-gux-darkblue">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-white text-lg">{title}</CardTitle>
            <CardDescription className="text-gray-400">Distribución de horas por proyecto</CardDescription>
          </div>
          <Briefcase className="h-5 w-5 text-gux-blue" />
        </div>
      </CardHeader>
      <div className="h-px bg-gradient-to-r from-transparent via-gux-blue/20 to-transparent mx-4" />
      <CardContent className="space-y-4 pt-4">
        {sortedData.map((item) => {
          const percentage = Math.round((item.hours / totalHours) * 100)
          return (
            <div key={item.id} className="space-y-1">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-white">{item.project}</div>
                  <div className="text-xs text-gray-400">{item.client}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-white">{item.hours}h</span>
                  <span className="text-xs text-gray-400">{percentage}%</span>
                </div>
              </div>
              <Progress
                value={percentage}
                className="h-2 bg-gux-navy/50"
                indicatorClassName="bg-gradient-to-r from-gux-blue to-gux-teal"
              />
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
