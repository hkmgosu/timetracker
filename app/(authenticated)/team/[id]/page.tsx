"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, Users, User, Mail, MapPin, Calendar, Plus, Trash2 } from "lucide-react"
import { useTeams } from "@/contexts/teams-context"
import { useUser } from "@/contexts/user-context"
import { useToast } from "@/components/ui/use-toast"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { AddMemberModal } from "@/components/team/add-member-modal"
import Link from "next/link"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export default function TeamDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { teams, loading, getTeamById, refreshTeams } = useTeams()
  const { user } = useUser()
  const { toast } = useToast()

  const teamId = params.id as string
  const [team, setTeam] = useState<any>(null)
  const [showAddMemberModal, setShowAddMemberModal] = useState(false)
  const [memberToDelete, setMemberToDelete] = useState<any>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  useEffect(() => {
    if (!loading && teams.length > 0) {
      const foundTeam = teams.find(t => t.id === teamId)
      if (foundTeam) {
        setTeam(foundTeam)
      } else {
        router.push("/team")
      }
    }
  }, [teamId, teams, loading, router])

  const refreshTeamData = async () => {
    try {
      const updatedTeam = await getTeamById(teamId)
      if (updatedTeam) {
        setTeam(updatedTeam)
      }
      // Also refresh the teams context to ensure consistency
      await refreshTeams()
    } catch (error) {
      console.error('Error refreshing team data:', error)
    }
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase()
  }

  const getBadgeClass = (role: string) => {
    return role === "LEADER" ? "border-gux-teal text-gux-teal" : "border-gux-blue text-gux-blue"
  }

  const canManageTeam = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN'

  const handleDeleteMember = (member: any) => {
    setMemberToDelete(member)
    setShowDeleteConfirm(true)
  }

  const confirmDeleteMember = async () => {
    if (!memberToDelete) return

    try {
      const response = await fetch(`/api/users/${memberToDelete.id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        let errorMessage = 'Error al eliminar miembro del equipo'
        try {
          const error = await response.json()
          errorMessage = error.error || error.message || errorMessage
        } catch (e) {
          errorMessage = `Error ${response.status}: ${response.statusText}`
        }
        throw new Error(errorMessage)
      }

      // Success - refresh teams data and close modal
      const result = await response.json()
      console.log('✅ Member deleted successfully:', result)

      toast({
        title: "Miembro eliminado",
        description: `${memberToDelete.name || memberToDelete.nombre} ha sido eliminado del equipo exitosamente.`,
      })

      // Close confirmation modal
      setShowDeleteConfirm(false)
      setMemberToDelete(null)

      // Refresh team data to update member list immediately
      await refreshTeamData()

    } catch (error) {
      console.error('Error deleting member:', error)

      toast({
        variant: "destructive",
        title: "Error al eliminar miembro",
        description: error instanceof Error ? error.message : 'Error desconocido al eliminar miembro',
      })
    }
  }

  if (loading || !team) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-white">Cargando...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild className="mr-2">
            <Link href="/team">
              <ArrowLeft className="h-5 w-5 text-gray-400" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">{team.name}</h1>
            <p className="text-gray-400">
              {team.memberCount} miembro{team.memberCount !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
        {canManageTeam && (
          <Button
            className="bg-gux-blue hover:bg-gux-blue/90 text-white"
            onClick={() => setShowAddMemberModal(true)}
          >
            <Plus className="mr-2 h-4 w-4" />
            Agregar Miembro
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-gux-blue/20 bg-gux-darkblue">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Users className="h-5 w-5 text-gux-blue" />
              Información del Equipo
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-gray-400">Nombre</p>
              <p className="text-white font-medium">{team.name}</p>
            </div>
            {team.description && (
              <div>
                <p className="text-sm text-gray-400">Descripción</p>
                <p className="text-gray-300">{team.description}</p>
              </div>
            )}
            <div>
              <p className="text-sm text-gray-400">Total de Miembros</p>
              <p className="text-white font-medium">{team.memberCount}</p>
            </div>
            <div>
              <p className="text-sm text-gray-400">Proyectos Asignados</p>
              <p className="text-white font-medium">{team.projectCount || 0}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-gux-blue/20 bg-gux-darkblue">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <User className="h-5 w-5 text-gux-blue" />
              Miembros del Equipo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {team.members && team.members.length > 0 ? (
                team.members.map((member: any) => (
                  <div key={member.id} className="flex items-center gap-3 p-3 rounded-md bg-gux-navy">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-gux-blue/20 text-gux-teal">
                        {getInitials(member.name || member.nombre || 'N/A')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-white">
                        {member.name || member.nombre || 'Nombre no disponible'}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <Mail className="h-3 w-3 text-gray-400" />
                        <p className="text-xs text-gray-400">
                          {member.email || 'Email no disponible'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={getBadgeClass(member.role)}>
                        {member.role}
                      </Badge>
                      {canManageTeam && member.id !== user?.id && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                          onClick={() => handleDeleteMember(member)}
                          title={`Eliminar ${member.name || member.nombre} del equipo`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 italic text-center py-4">
                  No hay miembros asignados a este equipo.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-gux-blue/20 bg-gux-darkblue">
        <CardHeader>
          <CardTitle className="text-white">Estadísticas del Equipo</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 rounded-md bg-gux-navy">
              <div className="text-2xl font-bold text-gux-teal">{team.memberCount}</div>
              <div className="text-sm text-gray-400">Miembros Totales</div>
            </div>
            <div className="text-center p-4 rounded-md bg-gux-navy">
              <div className="text-2xl font-bold text-gux-blue">{team.projectCount || 0}</div>
              <div className="text-sm text-gray-400">Proyectos Activos</div>
            </div>
            <div className="text-center p-4 rounded-md bg-gux-navy">
              <div className="text-2xl font-bold text-amber-500">{team.taskCount || 0}</div>
              <div className="text-sm text-gray-400">Tareas Asignadas</div>
            </div>
            <div className="text-center p-4 rounded-md bg-gux-navy">
              <div className="text-2xl font-bold text-green-500">0</div>
              <div className="text-sm text-gray-400">Horas Este Mes</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent className="bg-gux-darkblue border-gux-blue/20 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">¿Eliminar miembro del equipo?</AlertDialogTitle>
            <div className="text-gray-300 space-y-3">
              <AlertDialogDescription>
                ¿Estás seguro de que deseas eliminar a <strong>{memberToDelete?.name || memberToDelete?.nombre}</strong> del equipo <strong>{team.name}</strong>?
              </AlertDialogDescription>
              <div>
                <p className="text-gray-300 mb-2">Esta acción:</p>
                <ul className="list-disc list-inside space-y-1 text-gray-300">
                  <li>Removerá al usuario del equipo</li>
                  <li>Desactivará su cuenta en el sistema</li>
                  <li>No se puede deshacer</li>
                </ul>
              </div>
            </div>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-gux-blue/30 text-gray-300 hover:bg-gux-blue/10">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteMember}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Eliminar Miembro
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AddMemberModal
        open={showAddMemberModal}
        onOpenChange={setShowAddMemberModal}
        teamId={team.id}
        teamName={team.name}
        onMemberAdded={async () => {
          // Refresh team data to show the new member immediately
          await refreshTeamData()
        }}
      />
    </div>
  )
}