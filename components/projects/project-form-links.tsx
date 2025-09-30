"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Trash2, Plus, ExternalLink } from "lucide-react"
import type { ProjectLink } from "@/contexts/projects-context"

interface ProjectFormLinksProps {
  projectId?: string
  links: ProjectLink[]
  googleDriveFolder: string
  onAddLink: (link: Omit<ProjectLink, "id">) => void
  onRemoveLink: (linkId: number) => void
  onUpdateGoogleDriveFolder: (url: string) => void
}

export function ProjectFormLinks({
  projectId,
  links,
  googleDriveFolder,
  onAddLink,
  onRemoveLink,
  onUpdateGoogleDriveFolder,
}: ProjectFormLinksProps) {
  const [newLink, setNewLink] = useState({
    title: "",
    url: "",
    description: "",
    type: "other" as const,
  })

  const handleAddLink = () => {
    if (!newLink.title || !newLink.url) return

    // Validar que la URL tenga un formato válido
    let url = newLink.url
    if (!/^https?:\/\//i.test(url)) {
      url = "https://" + url
    }

    onAddLink({
      ...newLink,
      url,
    })

    // Limpiar el formulario
    setNewLink({
      title: "",
      url: "",
      description: "",
      type: "other",
    })
  }

  const getLinkIcon = (type: string) => {
    switch (type) {
      case "figma":
        return "🎨"
      case "github":
        return "💻"
      case "notion":
        return "📝"
      case "trello":
        return "📋"
      case "discord":
        return "💬"
      case "drive":
        return "📁"
      default:
        return "🔗"
    }
  }

  return (
    <div className="space-y-6">
      <Card className="border-gux-blue/20 bg-gux-navy">
        <CardContent className="pt-6">
          <div className="space-y-6">
            {/* Google Drive Folder */}
            <div className="space-y-2">
              <Label htmlFor="google-drive-folder" className="text-gray-300">
                Carpeta de Google Drive del Proyecto
              </Label>
              <div className="flex gap-2">
                <Input
                  id="google-drive-folder"
                  placeholder="https://drive.google.com/drive/folders/..."
                  className="bg-gux-darkblue border-gux-blue/30 text-gray-200 flex-1"
                  value={googleDriveFolder}
                  onChange={(e) => onUpdateGoogleDriveFolder(e.target.value)}
                />
                {googleDriveFolder && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="border-gux-blue/30 text-gux-blue hover:bg-gux-blue/10"
                    onClick={() => window.open(googleDriveFolder, "_blank")}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <p className="text-gray-400 text-xs">
                Vincula la carpeta de Google Drive donde se almacenará la documentación no técnica del proyecto
              </p>
            </div>

            <div className="border-t border-gux-blue/20 pt-6">
              <h3 className="text-white font-medium mb-4">Otros Links de Interés</h3>

              {/* Formulario para agregar nuevo link */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="space-y-2">
                  <Label htmlFor="link-title" className="text-gray-300">
                    Título
                  </Label>
                  <Input
                    id="link-title"
                    placeholder="Ej: Diseño en Figma"
                    className="bg-gux-darkblue border-gux-blue/30 text-gray-200"
                    value={newLink.title}
                    onChange={(e) => setNewLink({ ...newLink, title: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="link-url" className="text-gray-300">
                    URL
                  </Label>
                  <Input
                    id="link-url"
                    placeholder="Ej: https://figma.com/file/123"
                    className="bg-gux-darkblue border-gux-blue/30 text-gray-200"
                    value={newLink.url}
                    onChange={(e) => setNewLink({ ...newLink, url: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="link-type" className="text-gray-300">
                    Tipo
                  </Label>
                  <Select
                    value={newLink.type}
                    onValueChange={(value) => setNewLink({ ...newLink, type: value as any })}
                  >
                    <SelectTrigger id="link-type" className="bg-gux-darkblue border-gux-blue/30 text-gray-200">
                      <SelectValue placeholder="Seleccionar tipo" />
                    </SelectTrigger>
                    <SelectContent className="bg-gux-darkblue border-gux-blue/30">
                      <SelectItem value="figma">Figma</SelectItem>
                      <SelectItem value="github">GitHub</SelectItem>
                      <SelectItem value="notion">Notion</SelectItem>
                      <SelectItem value="trello">Trello</SelectItem>
                      <SelectItem value="discord">Discord</SelectItem>
                      <SelectItem value="other">Otro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="link-description" className="text-gray-300">
                    Descripción (opcional)
                  </Label>
                  <Textarea
                    id="link-description"
                    placeholder="Breve descripción del enlace..."
                    className="bg-gux-darkblue border-gux-blue/30 text-gray-200 h-10 min-h-[40px]"
                    value={newLink.description}
                    onChange={(e) => setNewLink({ ...newLink, description: e.target.value })}
                  />
                </div>
              </div>

              <Button
                type="button"
                onClick={handleAddLink}
                disabled={!newLink.title || !newLink.url}
                className="bg-gux-blue hover:bg-gux-blue/90 text-white w-full"
              >
                <Plus className="h-4 w-4 mr-2" />
                Añadir Link
              </Button>

              {/* Lista de links */}
              <div className="mt-6">
                <h3 className="text-white font-medium mb-3">Links ({links.length})</h3>

                {links.length === 0 ? (
                  <p className="text-center text-gray-400 py-4">No hay links asociados a este proyecto</p>
                ) : (
                  <div className="space-y-2">
                    {links.map((link) => (
                      <div
                        key={link.id}
                        className="flex items-center justify-between p-3 rounded-md bg-gux-darkblue/70"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-gux-navy rounded-md text-lg">{getLinkIcon(link.type)}</div>
                          <div className="flex-1 min-w-0">
                            <p className="text-white font-medium truncate">{link.title}</p>
                            <p className="text-xs text-gray-400 truncate">{link.url}</p>
                            {link.description && <p className="text-xs text-gray-400 mt-1">{link.description}</p>}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => window.open(link.url, "_blank")}
                            className="text-gray-400 hover:text-white hover:bg-gux-blue/10"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onRemoveLink(link.id)}
                            className="text-red-400 hover:text-red-500 hover:bg-red-500/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
