import { NextRequest, NextResponse } from "next/server"
import { validateApiSession } from "@/lib/auth/api-auth"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    const user = await validateApiSession(request)
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 })
    }

    // Role-based dashboard access - todos los roles pueden acceder a sus propias métricas
    const userRole = user.role

    const organizacion_id = user.organizacion_id

    // Role-based dashboard metrics según timetracker-v0 mockup
    if (userRole === 'ADMIN' || userRole === 'SUPER_ADMIN') {
      // ADMIN Dashboard: Complete organizational metrics
      return await getAdminDashboardStats(organizacion_id)
    } else if (userRole === 'LEADER') {
      // LEADER Dashboard: Team-specific metrics
      return await getLeaderDashboardStats(organizacion_id, user.id)
    } else if (userRole === 'MEMBER') {
      // MEMBER Dashboard: Personal metrics only
      return await getMemberDashboardStats(organizacion_id, user.id)
    } else {
      return NextResponse.json({ error: "Rol no reconocido" }, { status: 403 })
    }
  } catch (error) {
    console.error('Error fetching dashboard stats:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

// ADMIN Dashboard: Full organizational metrics
async function getAdminDashboardStats(organizacion_id: string) {
  const [
    activeClients,
    activeProjects,
    totalHoursThisMonth,
    teams
  ] = await Promise.all([
    // Clientes activos
    prisma.cliente.count({
      where: {
        organizacion_id,
        activo: true
      }
    }),

    // Proyectos activos
    prisma.proyecto.count({
      where: {
        organizacion_id,
        estado: {
          notIn: ['CANCELADO', 'COMPLETADO']
        }
      }
    }),

    // Horas registradas este mes
    prisma.registroHora.aggregate({
      where: {
        organizacion_id,
        eliminado: false,
        fecha: {
          gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          lt: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1)
        }
      },
      _sum: {
        duracion: true
      }
    }),

    // Equipos con estadísticas
    prisma.equipo.findMany({
      where: {
        organizacion_id,
        activo: true
      },
      include: {
        _count: {
          select: {
            usuarios: {
              where: { activo: true }
            },
            proyectos: {
              where: {
                estado: { notIn: ['CANCELADO', 'COMPLETADO'] }
              }
            }
          }
        },
        proyectos: {
          where: {
            estado: { notIn: ['CANCELADO', 'COMPLETADO'] }
          },
          include: {
            cliente: {
              select: {
                id: true,
                nombre: true
              }
            },
            registro_horas: {
              where: {
                eliminado: false,
                fecha: {
                  gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
                  lt: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1)
                }
              },
              select: {
                duracion: true
              }
            }
          }
        }
      }
    })
  ])

  // Calcular estadísticas por equipo
  const teamsStats = teams.map(team => {
    // Contar clientes únicos del equipo
    const uniqueClients = new Set()
    team.proyectos.forEach(proyecto => {
      if (proyecto.cliente) {
        uniqueClients.add(proyecto.cliente.id)
      }
    })

    // Sumar horas del equipo este mes
    const teamHours = team.proyectos.reduce((total, proyecto) => {
      return total + proyecto.registro_horas.reduce((projectTotal: number, registro: any) => {
        return projectTotal + (registro.duracion || 0)
      }, 0)
    }, 0)

    // Capacidad estimada (8 horas por día * 20 días laborales * número de miembros)
    const estimatedCapacity = team._count.usuarios * 8 * 20 * 3600 // en segundos

    return {
      name: team.nombre,
      clients: uniqueClients.size,
      projects: team._count.proyectos,
      hours: Math.round(teamHours / 3600), // convertir a horas
      capacity: Math.round(estimatedCapacity / 3600), // convertir a horas
      color: getTeamColor(team.nombre)
    }
  })

  const response = {
    activeClients,
    activeProjects,
    totalHours: Math.round((totalHoursThisMonth._sum.duracion || 0) / 3600), // convertir a horas
    teams: teamsStats
  }

  return NextResponse.json(response)
}

// LEADER Dashboard: Team-specific metrics
async function getLeaderDashboardStats(organizacion_id: string, userId: string) {
  // Obtener el equipo del leader
  const leaderTeam = await prisma.equipo.findFirst({
    where: {
      organizacion_id,
      OR: [
        { lider_id: userId },
        { manager_id: userId }
      ],
      activo: true
    },
    include: {
      usuarios: {
        where: { activo: true },
        select: {
          id: true,
          nombre: true,
          apellido: true,
          valor_hora: true
        }
      }
    }
  })

  if (!leaderTeam) {
    return NextResponse.json({
      personalHours: 0,
      personalProjects: 0,
      teamHours: 0,
      teamProjects: 0,
      teamMembers: [],
      message: "No se encontró equipo asignado"
    })
  }

  const [
    personalHours,
    personalProjects,
    teamProjects,
    teamHours
  ] = await Promise.all([
    // Horas personales del leader este mes
    prisma.registroHora.aggregate({
      where: {
        organizacion_id,
        usuario_id: userId,
        eliminado: false,
        fecha: {
          gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          lt: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1)
        }
      },
      _sum: { duracion: true }
    }),

    // Proyectos personales del leader (asignados o de su equipo)
    prisma.proyecto.count({
      where: {
        organizacion_id,
        estado: { notIn: ['CANCELADO', 'COMPLETADO'] },
        OR: [
          { equipo_id: leaderTeam.id },
          { miembros: { some: { usuario_id: userId } } }
        ]
      }
    }),

    // Proyectos del equipo
    prisma.proyecto.findMany({
      where: {
        organizacion_id,
        equipo_id: leaderTeam.id,
        estado: { notIn: ['CANCELADO', 'COMPLETADO'] }
      },
      include: {
        cliente: {
          select: { id: true, nombre: true }
        }
      }
    }),

    // Horas del equipo este mes
    prisma.registroHora.aggregate({
      where: {
        organizacion_id,
        usuario_id: { in: leaderTeam.usuarios.map(u => u.id) },
        eliminado: false,
        fecha: {
          gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          lt: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1)
        }
      },
      _sum: { duracion: true }
    })
  ])

  const response = {
    // Personal metrics
    personalHours: Math.round((personalHours._sum.duracion || 0) / 3600),
    personalProjects,

    // Team metrics
    teamName: leaderTeam.nombre,
    teamHours: Math.round((teamHours._sum.duracion || 0) / 3600),
    teamProjects: teamProjects.length,
    teamMembers: leaderTeam.usuarios.length,

    // Team clients
    teamClients: [...new Set(teamProjects.map(p => p.cliente?.id))].length,

    // Team details
    team: {
      name: leaderTeam.nombre,
      members: leaderTeam.usuarios,
      projects: teamProjects.map(p => ({
        id: p.id,
        nombre: p.nombre,
        cliente: p.cliente?.nombre
      }))
    }
  }

  return NextResponse.json(response)
}

// MEMBER Dashboard: Personal metrics only
async function getMemberDashboardStats(organizacion_id: string, userId: string) {
  const [
    personalHours,
    assignedProjects,
    personalTeam
  ] = await Promise.all([
    // Horas personales este mes
    prisma.registroHora.aggregate({
      where: {
        organizacion_id,
        usuario_id: userId,
        eliminado: false,
        fecha: {
          gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          lt: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1)
        }
      },
      _sum: { duracion: true }
    }),

    // Proyectos asignados al member
    prisma.proyecto.findMany({
      where: {
        organizacion_id,
        estado: { notIn: ['CANCELADO', 'COMPLETADO'] },
        miembros: { some: { usuario_id: userId } }
      },
      include: {
        cliente: {
          select: { id: true, nombre: true }
        }
      }
    }),

    // Equipo del member
    prisma.usuario.findUnique({
      where: { id: userId },
      select: {
        equipo: {
          select: {
            id: true,
            nombre: true
          }
        }
      }
    })
  ])

  const response = {
    personalHours: Math.round((personalHours._sum.duracion || 0) / 3600),
    assignedProjects: assignedProjects.length,
    assignedClients: [...new Set(assignedProjects.map(p => p.cliente?.id))].length,
    teamName: personalTeam?.equipo?.nombre || 'Sin equipo',

    projects: assignedProjects.map(p => ({
      id: p.id,
      nombre: p.nombre,
      cliente: p.cliente?.nombre
    }))
  }

  return NextResponse.json(response)
}

function getTeamColor(teamName: string): string {
  const colorMap: { [key: string]: string } = {
    'Gladiadores': 'bg-gux-blue',
    'Supercampeones': 'bg-gux-teal',
    'Startups': 'bg-purple-500',
    'R:Solver': 'bg-amber-500',
    'R-Solver': 'bg-amber-500',
    'Producto': 'bg-rose-500',
    'GUX ERP': 'bg-emerald-500',
    'Diseño': 'bg-indigo-500'
  }
  
  return colorMap[teamName] || 'bg-gray-500'
}