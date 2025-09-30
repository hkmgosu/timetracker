"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

// Datos de ejemplo
const clients = [
  {
    id: 1,
    name: "Cliente 1",
    projects: [
      { id: 101, name: "Proyecto A" },
      { id: 102, name: "Proyecto B" },
    ],
  },
  { id: 2, name: "Cliente 2", projects: [{ id: 201, name: "Proyecto C" }] },
  { id: 3, name: "Cliente 3", projects: [{ id: 301, name: "Proyecto D" }] },
]

export function TaskForm() {
  const [selectedClient, setSelectedClient] = useState<number | null>(null)
  const [selectedProject, setSelectedProject] = useState<number | null>(null)

  // Filtrar proyectos basados en el cliente seleccionado
  const availableProjects = selectedClient ? clients.find((c) => c.id === selectedClient)?.projects || [] : []

  return (
    <Card className="border-gux-blue/20 gux-gradient-card">
      <CardHeader>
        <CardTitle className="text-white">Nueva Tarea</CardTitle>
        <CardDescription className="text-gray-400">Crea una nueva tarea asociada a un proyecto</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="client" className="text-gray-300">
              Cliente
            </Label>
            <Select
              onValueChange={(value) => {
                setSelectedClient(Number(value))
                setSelectedProject(null) // Reset project when client changes
              }}
            >
              <SelectTrigger id="client" className="bg-gux-navy border-gux-blue/30 text-gray-200">
                <SelectValue placeholder="Seleccionar cliente" />
              </SelectTrigger>
              <SelectContent className="bg-gux-navy border-gux-blue/30">
                {clients.map((client) => (
                  <SelectItem key={client.id} value={client.id.toString()}>
                    {client.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="project" className="text-gray-300">
              Proyecto
            </Label>
            <Select onValueChange={(value) => setSelectedProject(Number(value))} disabled={!selectedClient}>
              <SelectTrigger id="project" className="bg-gux-navy border-gux-blue/30 text-gray-200">
                <SelectValue placeholder={selectedClient ? "Seleccionar proyecto" : "Primero selecciona un cliente"} />
              </SelectTrigger>
              <SelectContent className="bg-gux-navy border-gux-blue/30">
                {availableProjects.map((project) => (
                  <SelectItem key={project.id} value={project.id.toString()}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="task-name" className="text-gray-300">
            Nombre de la Tarea
          </Label>
          <Input
            id="task-name"
            placeholder="Ej: Desarrollo Frontend"
            className="bg-gux-navy border-gux-blue/30 text-gray-200"
            disabled={!selectedProject}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="task-description" className="text-gray-300">
            Descripción
          </Label>
          <Textarea
            id="task-description"
            placeholder="Describe brevemente la tarea"
            className="bg-gux-navy border-gux-blue/30 text-gray-200"
            disabled={!selectedProject}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="estimated-hours" className="text-gray-300">
              Horas Estimadas
            </Label>
            <Input
              id="estimated-hours"
              type="number"
              min="0.5"
              step="0.5"
              className="bg-gux-navy border-gux-blue/30 text-gray-200"
              disabled={!selectedProject}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-type" className="text-gray-300">
              Tipo de Tarea
            </Label>
            <Select disabled={!selectedProject}>
              <SelectTrigger id="task-type" className="bg-gux-navy border-gux-blue/30 text-gray-200">
                <SelectValue placeholder="Seleccionar tipo" />
              </SelectTrigger>
              <SelectContent className="bg-gux-navy border-gux-blue/30">
                <SelectItem value="development">Desarrollo</SelectItem>
                <SelectItem value="design">Diseño</SelectItem>
                <SelectItem value="meeting">Reunión</SelectItem>
                <SelectItem value="planning">Planificación</SelectItem>
                <SelectItem value="testing">Testing</SelectItem>
                <SelectItem value="documentation">Documentación</SelectItem>
                <SelectItem value="incident-resolution">Resolución de incidentes</SelectItem>
                <SelectItem value="warranty">Garantía</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
      <CardFooter>
        <Button
          className="bg-gradient-to-r from-gux-blue to-gux-teal hover:from-gux-teal hover:to-gux-blue text-gux-navy font-medium w-full"
          disabled={!selectedProject}
        >
          Crear Tarea
        </Button>
      </CardFooter>
    </Card>
  )
}
