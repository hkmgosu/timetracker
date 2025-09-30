"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus, Search, Eye, Pencil, Trash2 } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useUser } from "@/contexts/user-context"
import { useTeams, TeamsProvider } from "@/contexts/teams-context"
import { CreateTeamModal } from "@/components/team/create-team-modal"
import { EditTeamModal } from "@/components/team/edit-team-modal"
import { AddMemberModal } from "@/components/team/add-member-modal"
import { EditMemberModal } from "@/components/team/edit-member-modal"
import { useToast } from "@/components/ui/use-toast"
import Link from "next/link"

function TeamPageContent() {
  const { user } = useUser()
  const { teams, loading, createTeam, updateTeam, deleteTeam } = useTeams()
  const { toast } = useToast()

  const [searchTerm, setSearchTerm] = useState("")
  const [activeTab, setActiveTab] = useState("members")
  const [showCreateTeamModal, setShowCreateTeamModal] = useState(false)
  const [showAddMemberModal, setShowAddMemberModal] = useState(false)
  const [selectedTeamForMember, setSelectedTeamForMember] = useState<any>(null)
  const [editingTeam, setEditingTeam] = useState<any>(null)
  const [editingMember, setEditingMember] = useState<any>(null)

  // Filter teams based on search
  const filteredTeams = teams.filter(team =>
    team.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    team.description?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Get all members from all teams
  const allMembers = teams.flatMap(team => 
    team.members.map(member => ({
      ...member,
      teamName: team.name,
      teamId: team.id,
      birthDate: "1990-05-15", // Default for now
      city: "Santiago",
      country: "Chile"
    }))
  )

  const filteredMembers = allMembers.filter(member =>
    member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    member.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    member.teamName.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleDeleteTeam = async (teamId: string, teamName: string) => {
    if (!confirm(`¿Estás seguro de que deseas eliminar el equipo "${teamName}"? Esta acción no se puede deshacer.`)) {
      return
    }

    try {
      await deleteTeam(teamId)
      toast({
        title: "Equipo eliminado",
        description: `El equipo "${teamName}" ha sido eliminado exitosamente.`,
      })
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al eliminar el equipo.",
        variant: "destructive",
      })
    }
  }

  const handleDeleteMember = async (member: any) => {
    if (!confirm(`¿Estás seguro de que deseas eliminar a "${member.name}" del equipo? Esta acción no se puede deshacer.`)) {
      return
    }

    try {
      const response = await fetch(`/api/users/${member.id}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Error al eliminar el miembro')
      }

      toast({
        variant: "success",
        title: "¡Miembro eliminado exitosamente!",
        description: `${member.name} ha sido eliminado del equipo exitosamente.`,
      })

      // Refresh the page to update the member list
      window.location.reload()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al eliminar el miembro.",
        variant: "destructive",
      })
    }
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase()
  }

  const formatBirthDate = (dateString: string) => {
    const date = new Date(dateString)
    return new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "long",
    }).format(date)
  }

  const getBadgeClass = (memberRole: string) => {
    return memberRole === "LEADER" ? "border-gux-teal text-gux-teal" : "border-gux-blue text-gux-blue"
  }

  const canManageTeam = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN'
  const canViewAllTeams = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN'

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-white">Cargando equipos...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Equipo</h1>
          <p className="text-gray-400">
            {user?.role === "MEMBER"
              ? "Visualiza los miembros de tu equipo."
              : user?.role === "LEADER"
                ? "Gestiona los miembros de tu equipo."
                : "Gestiona todos los equipos y miembros de GUX Technologies."}
          </p>
        </div>
        {canManageTeam && (
          <Button
            className="bg-gux-blue hover:bg-gux-blue/90 text-white"
            onClick={() => {
              if (activeTab === "members") {
                // Open member creation modal without pre-selecting a team
                // User will choose the team in the form
                setSelectedTeamForMember(null)
                setShowAddMemberModal(true)
              } else {
                setShowCreateTeamModal(true)
              }
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            {activeTab === "members" ? "Nuevo Miembro" : "Nueva Célula"}
          </Button>
        )}
      </div>

      <Tabs defaultValue="members" onValueChange={setActiveTab}>
        <TabsList className="bg-gux-darkblue border-gux-blue/20">
          <TabsTrigger value="members" className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal">
            Miembros
          </TabsTrigger>
          {canViewAllTeams && (
            <TabsTrigger value="teams" className="data-[state=active]:bg-gux-blue/20 data-[state=active]:text-gux-teal">
              Células
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="members" className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Buscar miembros..."
                className="pl-8 bg-gux-darkblue border-gux-blue/30 text-gray-200"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="rounded-md border border-gux-blue/20 overflow-hidden">
            <Table>
              <TableHeader className="bg-gux-darkblue/60">
                <TableRow className="hover:bg-gux-darkblue/80 border-gux-blue/20">
                  <TableHead className="text-gray-400 w-[50px]"></TableHead>
                  <TableHead className="text-gray-400">Nombre</TableHead>
                  <TableHead className="text-gray-400">Correo electrónico</TableHead>
                  <TableHead className="text-gray-400">Rol</TableHead>
                  <TableHead className="text-gray-400">Cumpleaños</TableHead>
                  <TableHead className="text-gray-400">Ubicación</TableHead>
                  {canManageTeam && <TableHead className="text-gray-400 text-right">Acciones</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMembers.length === 0 ? (
                  <TableRow className="hover:bg-gux-darkblue/80 border-gux-blue/20">
                    <TableCell colSpan={canManageTeam ? 7 : 6} className="text-center text-gray-400 py-6">
                      No se encontraron miembros
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredMembers.map((member) => (
                    <TableRow
                      key={`${member.teamId}-${member.id}`}
                      className="hover:bg-gux-darkblue/80 border-gux-blue/20 cursor-pointer"
                    >
                      <TableCell>
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-gux-blue/20 text-gux-teal text-xs">
                            {getInitials(member.name)}
                          </AvatarFallback>
                        </Avatar>
                      </TableCell>
                      <TableCell className="font-medium text-white">{member.name}</TableCell>
                      <TableCell className="text-gray-300">{member.email}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={getBadgeClass(member.role)}>
                          {member.role}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-gray-300">{formatBirthDate(member.birthDate)}</TableCell>
                      <TableCell className="text-gray-300">{`${member.city}, ${member.country}`}</TableCell>
                      {canManageTeam && (
                        <TableCell className="text-right">
                          <div onClick={(e) => e.stopPropagation()}>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  className="h-8 w-8 p-0 text-gray-300 hover:bg-gux-blue/10 hover:text-white"
                                >
                                  <span className="sr-only">Abrir menú</span>
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-4 w-4"
                                  >
                                    <circle cx="12" cy="12" r="1" />
                                    <circle cx="12" cy="5" r="1" />
                                    <circle cx="12" cy="19" r="1" />
                                  </svg>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                className="bg-gux-darkblue border-gux-blue/20 text-white"
                              >
                                <DropdownMenuItem className="cursor-pointer hover:bg-gux-blue/10" asChild>
                                  <Link href={`/team/${member.teamId}/member/${member.id}`}>
                                    <Eye className="mr-2 h-4 w-4" />
                                    Ver detalle
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  className="cursor-pointer hover:bg-gux-blue/10"
                                  onClick={() => setEditingMember(member)}
                                >
                                  <Pencil className="mr-2 h-4 w-4" />
                                  Editar
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  className="cursor-pointer text-red-500 hover:bg-red-500/10 hover:text-red-500"
                                  onClick={() => handleDeleteMember(member)}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Eliminar
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {canViewAllTeams && (
          <TabsContent value="teams" className="space-y-4">
            <div className="rounded-md border border-gux-blue/20 overflow-hidden">
              <Table>
                <TableHeader className="bg-gux-darkblue/60">
                  <TableRow className="hover:bg-gux-darkblue/80 border-gux-blue/20">
                    <TableHead className="text-gray-400">Nombre</TableHead>
                    <TableHead className="text-gray-400">Miembros</TableHead>
                    <TableHead className="text-gray-400 text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTeams.length === 0 ? (
                    <TableRow className="hover:bg-gux-darkblue/80 border-gux-blue/20">
                      <TableCell colSpan={3} className="text-center text-gray-400 py-6">
                        {loading ? "Cargando equipos..." : "No se encontraron equipos"}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredTeams.map((team) => (
                      <TableRow key={team.id} className="hover:bg-gux-darkblue/80 border-gux-blue/20">
                        <TableCell className="font-medium text-white">{team.name}</TableCell>
                        <TableCell className="text-gray-300">{team.memberCount} miembros</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-gray-300 hover:bg-gux-blue/10 hover:text-white"
                              asChild
                            >
                              <Link href={`/team/${team.id}`}>
                                <Eye className="mr-2 h-4 w-4" />
                                Ver miembros
                              </Link>
                            </Button>
                            {canManageTeam && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-gray-300 hover:bg-gux-blue/10 hover:text-white"
                                onClick={() => setEditingTeam(team)}
                              >
                                <Pencil className="mr-2 h-4 w-4" />
                                Editar
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        )}
      </Tabs>

      {/* Modals */}
      <CreateTeamModal 
        open={showCreateTeamModal} 
        onOpenChange={setShowCreateTeamModal}
        onTeamCreated={() => {
          setShowCreateTeamModal(false)
        }}
      />

      {editingTeam && (
        <EditTeamModal 
          open={true} 
          onOpenChange={(open) => !open && setEditingTeam(null)}
          team={editingTeam}
          onTeamUpdated={() => {
            setEditingTeam(null)
            toast({
              variant: "success",
              title: "¡Célula actualizada exitosamente!",
              description: `La célula ha sido actualizada exitosamente.`,
            })
          }}
        />
      )}

      <AddMemberModal
        open={showAddMemberModal}
        onOpenChange={setShowAddMemberModal}
        teamId={selectedTeamForMember?.id}
        teamName={selectedTeamForMember?.name}
        onMemberAdded={() => {
          setShowAddMemberModal(false)
          setSelectedTeamForMember(null)
          // The toast is handled by the AddMemberModal component
        }}
      />

      {editingMember && (
        <EditMemberModal
          open={true}
          onOpenChange={(open) => !open && setEditingMember(null)}
          member={editingMember}
          onMemberUpdated={() => {
            setEditingMember(null)
            // Refresh teams data if needed
            window.location.reload()
          }}
        />
      )}
    </div>
  )
}

export default function TeamPage() {
  return (
    <TeamsProvider>
      <TeamPageContent />
    </TeamsProvider>
  )
}