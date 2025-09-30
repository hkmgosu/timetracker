import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { LucideIcon } from "lucide-react"

interface KpiCardProps {
  title: string
  value: string | number
  description?: string
  icon: LucideIcon
}

export function KpiCard({ title, value, description, icon: Icon }: KpiCardProps) {
  return (
    <Card className="bg-gux-darkblue border-gux-blue/20">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-gray-200">{title}</CardTitle>
        <Icon className="h-4 w-4 text-gux-blue" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-white">{value}</div>
        {description && <p className="text-xs text-gray-400">{description}</p>}
      </CardContent>
    </Card>
  )
}
