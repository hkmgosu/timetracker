import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"

// Datos de ejemplo
const clientSummary = [
  { name: "Cliente 1", hours: 24, totalHours: 40, color: "bg-gux-blue" },
  { name: "Cliente 2", hours: 16, totalHours: 30, color: "bg-gux-teal" },
  { name: "Cliente 3", hours: 8, totalHours: 20, color: "bg-purple-500" },
]

const totalHours = clientSummary.reduce((acc, client) => acc + client.hours, 0)
const totalCapacity = clientSummary.reduce((acc, client) => acc + client.totalHours, 0)
const capacityPercentage = (totalHours / totalCapacity) * 100

export function Summary() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="border-gux-blue/20 bg-gux-darkblue">
        <CardHeader>
          <CardTitle className="text-white">Resumen por Cliente</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {clientSummary.map((client) => (
              <div key={client.name} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`h-3 w-3 rounded-full ${client.color}`}></div>
                    <span className="text-gray-200">{client.name}</span>
                  </div>
                  <span className="font-medium text-white">
                    {client.hours}h / {client.totalHours}h
                  </span>
                </div>
                <Progress
                  value={(client.hours / client.totalHours) * 100}
                  className="h-2 bg-gux-navy/50"
                  indicatorClassName={client.color}
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="border-gux-blue/20 bg-gux-darkblue">
        <CardHeader>
          <CardTitle className="text-white">Capacidad Total</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Progress value={capacityPercentage} className="h-2 bg-gux-navy/50" indicatorClassName="bg-gux-blue" />
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">
                {totalHours} de {totalCapacity} horas
              </span>
              <span className="text-sm font-medium text-white">{Math.round(capacityPercentage)}%</span>
            </div>
            <div className="rounded-md bg-gux-blue/10 p-3 text-sm text-gray-300">
              <p>
                Las bolsas de horas contratadas por los clientes se consumen a medida que se registran horas en las
                tareas asociadas a sus proyectos.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
