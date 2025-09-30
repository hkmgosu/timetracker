"use client"

import type React from "react"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { FileIcon, Trash2, FileUp, FileSpreadsheet } from "lucide-react"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import type { ProjectEpicsStatus, ProjectEpicsFile } from "@/contexts/projects-context"

interface ProjectFormEpicsProps {
  projectId?: string
  epicsStatus: ProjectEpicsStatus
  epicsFiles: ProjectEpicsFile[]
  onUpdateEpicsStatus: (status: ProjectEpicsStatus) => void
  onAddEpicsFile: (file: Omit<ProjectEpicsFile, "id">) => void
  onRemoveEpicsFile: (fileId: number) => void
}

export function ProjectFormEpics({
  projectId,
  epicsStatus,
  epicsFiles,
  onUpdateEpicsStatus,
  onAddEpicsFile,
  onRemoveEpicsFile,
}: ProjectFormEpicsProps) {
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    if (epicsStatus.hasEpics && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files)
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (epicsStatus.hasEpics && e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files)
    }
  }

  const handleFiles = (files: FileList) => {
    Array.from(files).forEach((file) => {
      // Verificar que el archivo sea Excel, CSV o XLSX
      const fileExtension = file.name.split(".").pop()?.toLowerCase() || ""
      if (!["xlsx", "xls", "csv"].includes(fileExtension)) {
        alert("Solo se permiten archivos Excel (.xlsx, .xls) o CSV (.csv)")
        return
      }

      // Determinar el tipo de documento basado en la extensión
      let type = "excel"
      if (fileExtension === "csv") {
        type = "csv"
      }

      // Simular una URL para el archivo
      const mockUrl = `#${file.name}`

      onAddEpicsFile({
        name: file.name,
        type,
        url: mockUrl,
        uploadedBy: "Usuario Actual", // En una implementación real, esto vendría del contexto de usuario
        uploadDate: new Date().toISOString().split("T")[0],
        size: formatFileSize(file.size),
      })
    })

    // Limpiar el input de archivos
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const getFileIcon = (type: string) => {
    switch (type) {
      case "excel":
        return <FileSpreadsheet className="h-4 w-4 text-green-500" />
      case "csv":
        return <FileSpreadsheet className="h-4 w-4 text-blue-400" />
      default:
        return <FileIcon className="h-4 w-4 text-gray-400" />
    }
  }

  const handleStatusChange = (value: string) => {
    if (value === "has-epics") {
      onUpdateEpicsStatus({ hasEpics: true, noEpicsReason: null })
    } else if (value === "no-epics-discovery") {
      onUpdateEpicsStatus({ hasEpics: false, noEpicsReason: "product-discovery" })
    } else if (value === "no-epics-undefined") {
      onUpdateEpicsStatus({ hasEpics: false, noEpicsReason: "not-defined" })
    }
  }

  return (
    <div className="space-y-6">
      <Card className="border-gux-blue/20 bg-gux-navy">
        <CardContent className="pt-6">
          <div className="space-y-6">
            {/* Opciones de estado de Épicas y HU */}
            <div className="space-y-4">
              <h3 className="text-white font-medium mb-3">Estado de Épicas y Historias de Usuario</h3>

              <RadioGroup
                value={
                  epicsStatus.hasEpics
                    ? "has-epics"
                    : epicsStatus.noEpicsReason === "product-discovery"
                      ? "no-epics-discovery"
                      : "no-epics-undefined"
                }
                onValueChange={handleStatusChange}
                className="space-y-4"
              >
                <div className="flex items-start space-x-2">
                  <RadioGroupItem
                    value="has-epics"
                    id="has-epics"
                    className="mt-1 data-[state=checked]:bg-gux-blue data-[state=checked]:border-gux-blue"
                  />
                  <div className="space-y-1">
                    <Label htmlFor="has-epics" className="text-white font-medium">
                      Este proyecto ya tiene Épicas e Historias de Usuario
                    </Label>
                    <p className="text-gray-400 text-sm">
                      Sube un archivo Excel o CSV con las Épicas y HU ya definidas
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-2">
                  <RadioGroupItem
                    value="no-epics-discovery"
                    id="no-epics-discovery"
                    className="mt-1 data-[state=checked]:bg-gux-blue data-[state=checked]:border-gux-blue"
                  />
                  <div className="space-y-1">
                    <Label htmlFor="no-epics-discovery" className="text-white font-medium">
                      Este proyecto aún no tiene Épicas ni Historias de Usuario
                    </Label>
                    <p className="text-gray-400 text-sm">Está en etapa de Product Discovery</p>
                  </div>
                </div>

                <div className="flex items-start space-x-2">
                  <RadioGroupItem
                    value="no-epics-undefined"
                    id="no-epics-undefined"
                    className="mt-1 data-[state=checked]:bg-gux-blue data-[state=checked]:border-gux-blue"
                  />
                  <div className="space-y-1">
                    <Label htmlFor="no-epics-undefined" className="text-white font-medium">
                      Este proyecto aún no tiene Épicas ni Historias de Usuario
                    </Label>
                    <p className="text-gray-400 text-sm">Todavía no se han definido</p>
                  </div>
                </div>
              </RadioGroup>
            </div>

            {/* Zona de carga de archivos (solo visible si hasEpics es true) */}
            {epicsStatus.hasEpics && (
              <>
                <div
                  className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                    isDragging
                      ? "border-gux-blue bg-gux-blue/10"
                      : "border-gux-blue/30 hover:border-gux-blue/50 hover:bg-gux-blue/5"
                  }`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileInputChange}
                    className="hidden"
                    accept=".xlsx,.xls,.csv"
                  />
                  <div className="flex flex-col items-center gap-2">
                    <FileUp className="h-10 w-10 text-gux-blue/70" />
                    <p className="text-gray-300 font-medium">
                      Arrastra y suelta archivos Excel o CSV aquí o haz clic para seleccionarlos
                    </p>
                    <p className="text-gray-400 text-sm">Soporta archivos .xlsx, .xls y .csv</p>
                  </div>
                </div>

                {/* Lista de archivos */}
                <div className="mt-6">
                  <h3 className="text-white font-medium mb-3">Archivos de Épicas y HU ({epicsFiles.length})</h3>

                  {epicsFiles.length === 0 ? (
                    <p className="text-center text-gray-400 py-4">
                      No hay archivos de Épicas y HU asociados a este proyecto
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {epicsFiles.map((file) => (
                        <div
                          key={file.id}
                          className="flex items-center justify-between p-3 rounded-md bg-gux-darkblue/70"
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-gux-navy rounded-md">{getFileIcon(file.type)}</div>
                            <div>
                              <p className="text-white font-medium">{file.name}</p>
                              <p className="text-xs text-gray-400">
                                {file.size} • Subido el {file.uploadDate}
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onRemoveEpicsFile(file.id)}
                            className="text-red-400 hover:text-red-500 hover:bg-red-500/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
