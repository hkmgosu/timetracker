"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, Save, Loader2 } from "lucide-react"
import { useProjects } from "@/contexts/projects-context"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ProjectFormGeneral, type ProjectGeneralFormData } from "@/components/projects/project-form-general"
import { ProjectFormEpics } from "@/components/projects/project-form-epics"
import { ProjectFormLinks } from "@/components/projects/project-form-links"
import { useToast } from "@/components/ui/use-toast"
import Link from "next/link"

export default function NewProjectPage() {
  const router = useRouter()
  const { addProject, getAvailableTeams } = useProjects()
  const { toast } = useToast()

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState("general")
  const [generalData, setGeneralData] = useState<ProjectGeneralFormData | null>(null)
  const [epicsStatus, setEpicsStatus] = useState({ hasEpics: false, noEpicsReason: "not-defined" as const })
  const [epicsFiles, setEpicsFiles] = useState<
    { name: string; type: string; url: string; uploadedBy: string; uploadDate: string; size: string }[]
  >([])
  const [links, setLinks] = useState<{ title: string; url: string; description: string; type: string }[]>([])
  const [googleDriveFolder, setGoogleDriveFolder] = useState("")

  const validateRequiredFields = () => {
    if (!generalData) return false

    // Basic required fields
    if (!generalData.name?.trim()) return false
    if (!generalData.clientId) return false
    if (!generalData.description?.trim()) return false
    if (!generalData.startDate) return false
    if (!generalData.hourlyRate || generalData.hourlyRate <= 0) return false
    if (!generalData.clientCommitment?.trim()) return false

    // Project type specific validation
    if (generalData.projectType === "Recurrente" && (!generalData.agreedHours || generalData.agreedHours <= 0)) {
      return false
    }

    if (generalData.projectType === "Contra entrega" && (!generalData.estimatedHours || generalData.estimatedHours <= 0)) {
      return false
    }

    // Contract end date required if not indefinite
    if (!generalData.isIndefiniteContract && !generalData.contractEndDate) {
      return false
    }

    return true
  }

  const handleSubmit = async () => {
    if (!generalData || isSubmitting) return

    // Validate all required fields
    if (!validateRequiredFields()) {
      toast({
        title: "Campos requeridos",
        description: "Por favor completa todos los campos marcados con asterisco (*)",
        variant: "destructive"
      })
      return
    }

    setIsSubmitting(true)
    
    try {
      // Map form types to API types
      const projectType = generalData.projectType === "Recurrente" ? "recurrent" : "fixed"
      const projectStatus = generalData.status === "Activo" ? "active" : "paused"
      
      // Get team ID (use first assigned team)
      const teamId = generalData.assignedTeamIds.length > 0 ?
        generalData.assignedTeamIds[0] :
        undefined

      console.log("🚀 [NewProject] Creating project with team assignments:", {
        allAssignedTeams: generalData.assignedTeamIds,
        selectedTeamId: teamId,
        note: "Only first team is used due to current API limitation"
      })

      // Calculate estimated hours based on project type
      const estimatedHours = generalData.projectType === "Recurrente" ? 
        (generalData.agreedHours || 0) : 
        generalData.estimatedHours

      // Create project using API
      const newProject = await addProject({
        name: generalData.name,
        description: generalData.description,
        status: projectStatus,
        type: projectType,
        estimated_hours: estimatedHours,
        client_id: generalData.clientId,
        team_id: teamId,
        currency: generalData.currency,
        // Additional fields from form
        start_date: generalData.startDate,
        hourly_rate: generalData.hourlyRate,
        client_commitment: generalData.clientCommitment,
        indefinite_contract: generalData.isIndefiniteContract,
        contract_end_date: generalData.contractEndDate,
        agreed_hours: generalData.agreedHours,
        tentative_end_date: generalData.tentativeEndDate,
      })

      console.log('✅ [NewProject] Project created:', newProject)
      
      // Redirect to projects list
      router.push("/projects")
    } catch (error) {
      console.error('❌ [NewProject] Error creating project:', error)
      toast({
        title: "Error",
        description: "No se pudo crear el proyecto. Inténtalo de nuevo.",
        variant: "destructive"
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAddEpicsFile = (file: {
    name: string
    type: string
    url: string
    uploadedBy: string
    uploadDate: string
    size: string
  }) => {
    setEpicsFiles([...epicsFiles, file])
  }

  const handleRemoveEpicsFile = (index: number) => {
    setEpicsFiles(epicsFiles.filter((_, i) => i !== index))
  }

  const handleAddLink = (link: { title: string; url: string; description: string; type: string }) => {
    setLinks([...links, link])
  }

  const handleRemoveLink = (index: number) => {
    setLinks(links.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild className="mr-2">
            <Link href="/projects">
              <ArrowLeft className="h-5 w-5 text-gray-400" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">Nuevo Proyecto</h1>
          </div>
        </div>
        <Button
          onClick={handleSubmit}
          className="bg-gux-blue hover:bg-gux-blue/90 text-white"
          disabled={!generalData || !validateRequiredFields() || isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Creando...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Crear Proyecto
            </>
          )}
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gux-darkblue border-gux-blue/20">
          <TabsTrigger value="general" className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal">
            Información General
          </TabsTrigger>
          {/* Hidden for MVP - Not working yet */}
          {/* <TabsTrigger value="epics" className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal">
            Épicas y HU
          </TabsTrigger>
          <TabsTrigger value="links" className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal">
            Links de Interés
          </TabsTrigger> */}
        </TabsList>

        <TabsContent value="general">
          <Card className="border-gux-blue/20 bg-gux-darkblue">
            <CardHeader>
              <CardTitle className="text-white">Información General del Proyecto</CardTitle>
            </CardHeader>
            <CardContent>
              <ProjectFormGeneral onDataChange={setGeneralData} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Hidden for MVP - Not working yet */}
        {/* <TabsContent value="epics">
          <Card className="border-gux-blue/20 bg-gux-darkblue">
            <CardHeader>
              <CardTitle className="text-white">Épicas y Historias de Usuario</CardTitle>
            </CardHeader>
            <CardContent>
              <ProjectFormEpics
                epicsStatus={epicsStatus}
                epicsFiles={epicsFiles.map((file, index) => ({ ...file, id: index + 1 }))}
                onUpdateEpicsStatus={setEpicsStatus}
                onAddEpicsFile={handleAddEpicsFile}
                onRemoveEpicsFile={handleRemoveEpicsFile}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="links">
          <Card className="border-gux-blue/20 bg-gux-darkblue">
            <CardHeader>
              <CardTitle className="text-white">Links de Interés</CardTitle>
            </CardHeader>
            <CardContent>
              <ProjectFormLinks
                links={links.map((link, index) => ({ ...link, id: index + 1 }))}
                googleDriveFolder={googleDriveFolder}
                onAddLink={handleAddLink}
                onRemoveLink={handleRemoveLink}
                onUpdateGoogleDriveFolder={setGoogleDriveFolder}
              />
            </CardContent>
          </Card>
        </TabsContent> */}
      </Tabs>
    </div>
  )
}
