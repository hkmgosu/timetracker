"use client"

import type React from "react"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { FileIcon, Trash2, FileUp } from "lucide-react"
import type { ProjectDocument } from "@/contexts/projects-context"

interface ProjectFormDocumentsProps {
  projectId?: string
  documents: ProjectDocument[]
  onAddDocument: (document: Omit<ProjectDocument, "id">) => void
  onRemoveDocument: (documentId: number) => void
}

export function ProjectFormDocuments({
  projectId,
  documents,
  onAddDocument,
  onRemoveDocument,
}: ProjectFormDocumentsProps) {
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

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files)
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files)
    }
  }

  const handleFiles = (files: FileList) => {
    Array.from(files).forEach((file) => {
      // En una implementación real, aquí subiríamos el archivo a un servidor
      // y obtendríamos una URL. Por ahora, simulamos esto.

      // Determinar el tipo de documento basado en la extensión
      const fileExtension = file.name.split(".").pop()?.toLowerCase() || ""
      let type = "other"

      if (["pdf"].includes(fileExtension)) {
        type = "pdf"
      } else if (["jpg", "jpeg", "png", "gif", "webp"].includes(fileExtension)) {
        type = "image"
      } else if (["doc", "docx"].includes(fileExtension)) {
        type = "word"
      } else if (["xls", "xlsx"].includes(fileExtension)) {
        type = "excel"
      } else if (["ppt", "pptx"].includes(fileExtension)) {
        type = "powerpoint"
      }

      // Simular una URL para el archivo
      const mockUrl = `#${file.name}`

      onAddDocument({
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

  const getDocumentIcon = (type: string) => {
    switch (type) {
      case "pdf":
        return <FileIcon className="h-4 w-4 text-red-400" />
      case "image":
        return <FileIcon className="h-4 w-4 text-blue-400" />
      case "word":
        return <FileIcon className="h-4 w-4 text-blue-600" />
      case "excel":
        return <FileIcon className="h-4 w-4 text-green-500" />
      case "powerpoint":
        return <FileIcon className="h-4 w-4 text-orange-500" />
      default:
        return <FileIcon className="h-4 w-4 text-gray-400" />
    }
  }

  return (
    <div className="space-y-6">
      <Card className="border-gux-blue/20 bg-gux-navy">
        <CardContent className="pt-6">
          <div className="space-y-4">
            {/* Zona de drag & drop */}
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
              <input type="file" ref={fileInputRef} onChange={handleFileInputChange} className="hidden" multiple />
              <div className="flex flex-col items-center gap-2">
                <FileUp className="h-10 w-10 text-gux-blue/70" />
                <p className="text-gray-300 font-medium">
                  Arrastra y suelta archivos aquí o haz clic para seleccionarlos
                </p>
                <p className="text-gray-400 text-sm">Soporta múltiples archivos</p>
              </div>
            </div>

            {/* Lista de documentos */}
            <div className="mt-6">
              <h3 className="text-white font-medium mb-3">Documentos ({documents.length})</h3>

              {documents.length === 0 ? (
                <p className="text-center text-gray-400 py-4">No hay documentos asociados a este proyecto</p>
              ) : (
                <div className="space-y-2">
                  {documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between p-3 rounded-md bg-gux-darkblue/70">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gux-navy rounded-md">{getDocumentIcon(doc.type)}</div>
                        <div>
                          <p className="text-white font-medium">{doc.name}</p>
                          <p className="text-xs text-gray-400">{doc.size}</p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onRemoveDocument(doc.id)}
                        className="text-red-400 hover:text-red-500 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
