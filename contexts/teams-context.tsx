"use client"

import React, { createContext, useContext, useState, useEffect } from 'react'

// Types based on API response
export interface Team {
  id: string
  name: string
  description?: string
  active: boolean
  leader?: {
    id: string
    name: string
    email: string
    hourly_rate: number
  }
  manager?: {
    id: string
    name: string
    email: string
    hourly_rate: number
  }
  members: TeamMember[]
  memberCount: number
  projectCount: number
  taskCount: number
  status: 'Activo' | 'Inactivo'
  createdAt: string
  updatedAt: string
}

export interface TeamMember {
  id: string
  name: string
  email: string
  role: string
  position?: string
  hourly_rate: number
  isActive: boolean
}

export interface CreateTeamData {
  name: string
  description?: string
  leaderId?: string
  managerId?: string
}

interface TeamsContextType {
  teams: Team[]
  loading: boolean
  createTeam: (team: CreateTeamData) => Promise<void>
  updateTeam: (id: string, team: Partial<CreateTeamData>) => Promise<void>
  deleteTeam: (id: string) => Promise<void>
  getTeamById: (id: string) => Promise<Team | undefined>
  refreshTeams: () => Promise<void>
}

const TeamsContext = createContext<TeamsContextType | undefined>(undefined)

export function useTeams() {
  const context = useContext(TeamsContext)
  if (context === undefined) {
    throw new Error('useTeams must be used within a TeamsProvider')
  }
  return context
}

export function TeamsProvider({ children }: { children: React.ReactNode }) {
  const [teams, setTeams] = useState<Team[]>([])
  const [loading, setLoading] = useState(true)

  // Load teams on mount
  useEffect(() => {
    loadTeams()
  }, [])

  const loadTeams = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/teams?activo=true')
      if (!response.ok) {
        throw new Error('Failed to fetch teams')
      }
      const data = await response.json()
      
      // Transform API data to match our interface
      const transformedTeams = (data.teams || []).map((team: any) => ({
        ...team,
        status: team.active ? 'Activo' : 'Inactivo',
        memberCount: team.stats?.members_count || team.members?.length || 0,
        projectCount: team.stats?.projects_count || 0,
        taskCount: team.stats?.tasks_count || 0,
        members: team.members?.map((member: any) => ({
          id: member.id,
          name: member.name,
          email: member.email,
          role: member.role,
          position: member.position,
          hourly_rate: member.hourly_rate || 0,
          isActive: true
        })) || [],
        createdAt: team.created_at,
        updatedAt: team.updated_at
      }))
      
      setTeams(transformedTeams)
    } catch (error) {
      console.error('Error loading teams:', error)
      setTeams([])
    } finally {
      setLoading(false)
    }
  }

  const createTeam = async (teamData: CreateTeamData) => {
    try {
      const response = await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: teamData.name,
          descripcion: teamData.description,
          lider_id: teamData.leaderId,
          manager_id: teamData.managerId
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Error creating team')
      }

      await loadTeams() // Refresh list
    } catch (error) {
      console.error('Error creating team:', error)
      throw error
    }
  }

  const updateTeam = async (id: string, teamData: Partial<CreateTeamData>) => {
    try {
      const response = await fetch(`/api/teams/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: teamData.name,
          descripcion: teamData.description,
          lider_id: teamData.leaderId,
          manager_id: teamData.managerId
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Error updating team')
      }

      await loadTeams() // Refresh list
    } catch (error) {
      console.error('Error updating team:', error)
      throw error
    }
  }

  const deleteTeam = async (id: string) => {
    try {
      const response = await fetch(`/api/teams/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        }
      })

      if (!response.ok) {
        let errorMessage = 'Error al eliminar el equipo'
        try {
          const error = await response.json()
          errorMessage = error.error || error.message || errorMessage
        } catch (e) {
          errorMessage = `Error ${response.status}: ${response.statusText}`
        }
        throw new Error(errorMessage)
      }

      await loadTeams() // Refresh list
    } catch (error) {
      console.error('Error deleting team:', error)
      throw error
    }
  }

  const getTeamById = async (id: string): Promise<Team | undefined> => {
    try {
      const response = await fetch(`/api/teams/${id}`)
      if (!response.ok) {
        throw new Error('Error fetching team')
      }
      const result = await response.json()
      return result.team
    } catch (error) {
      console.error('Error fetching team:', error)
      // Fallback: search in loaded teams
      return teams.find(team => team.id === id)
    }
  }

  const refreshTeams = async () => {
    await loadTeams()
  }

  return (
    <TeamsContext.Provider
      value={{
        teams,
        loading,
        createTeam,
        updateTeam,
        deleteTeam,
        getTeamById,
        refreshTeams
      }}
    >
      {children}
    </TeamsContext.Provider>
  )
}