"use client"

import type React from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Clock, Code, FileText, Lightbulb, MessageSquare, Palette, Settings, CheckCircle, AlertTriangle, Shield, TrendingUp } from "lucide-react"

interface ActivityData {
  name: string
  hours: number
  color: string
}

interface ActivityDistributionChartProps {
  data: ActivityData[]
  title?: string
}

export function ActivityDistributionChart({
  data,
  title = "Distribución por Tipo de Actividad",
}: ActivityDistributionChartProps) {
  // Calculate total hours
  const totalHours = data.reduce((sum, activity) => sum + activity.hours, 0)

  // Get icon based on activity name
  const getActivityIcon = (name: string) => {
    switch (name.toLowerCase()) {
      case "desarrollo":
        return <Code className="h-5 w-5 text-blue-400" />
      case "diseño":
        return <Palette className="h-5 w-5 text-teal-400" />
      case "gestión":
        return <TrendingUp className="h-5 w-5 text-pink-500" />
      case "reunión":
      case "reuniones":
        return <MessageSquare className="h-5 w-5 text-indigo-400" />
      case "testing":
        return <CheckCircle className="h-5 w-5 text-purple-400" />
      case "investigación":
        return <Lightbulb className="h-5 w-5 text-emerald-400" />
      case "documentación":
        return <FileText className="h-5 w-5 text-amber-400" />
      case "resolución de incidentes":
      case "resolucion_incidentes":
        return <AlertTriangle className="h-5 w-5 text-orange-400" />
      case "garantía":
      case "garantia":
        return <Shield className="h-5 w-5 text-violet-400" />
      default:
        return <Clock className="h-5 w-5 text-gray-400" />
    }
  }

  // Sort activities by hours (descending)
  const sortedData = [...data].sort((a, b) => b.hours - a.hours)

  return (
    <Card className="border-gux-blue/20 bg-gux-darkblue">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-white text-lg">{title}</CardTitle>
            <p className="text-gray-400 text-sm mt-1">Desglose de horas según tipo de actividad</p>
          </div>
          <Clock className="h-5 w-5 text-gux-blue" />
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {sortedData.map((activity) => {
          const percentage = Math.round((activity.hours / totalHours) * 100)
          return (
            <div key={activity.name} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {getActivityIcon(activity.name)}
                  <span className="text-white font-medium">{activity.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-white font-bold">{activity.hours}h</span>
                  <span className="text-gray-400 text-sm">{percentage}%</span>
                </div>
              </div>
              <Progress
                value={percentage}
                className="h-2 bg-gux-navy/50"
                indicatorClassName="bg-gux-blue"
                style={
                  {
                    "--progress-background": "rgba(17, 24, 39, 0.5)",
                    "--progress-foreground": activity.color,
                  } as React.CSSProperties
                }
              />
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
