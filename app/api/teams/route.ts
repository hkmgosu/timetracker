import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession } from '@/lib/auth/api-auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Esquemas de validación
const createTeamSchema = z.object({
  nombre: z.string().min(1, 'El nombre es requerido'),
  descripcion: z.string().optional(),
  lider_id: z.string().uuid('ID de líder inválido').optional(),
  manager_id: z.string().uuid('ID de manager inválido').optional(),
});

const updateTeamSchema = createTeamSchema.partial();

// GET /api/teams - Listar equipos de la organización
export async function GET(request: NextRequest) {
  try {
    const user = await validateApiSession(request);

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const activo = searchParams.get('activo'); // 'true' | 'false'
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    // Construir filtros
    const where: any = {
      organizacion_id: user.organizacion_id,
    };

    if (search) {
      where.OR = [
        { nombre: { contains: search, mode: 'insensitive' } },
        { descripcion: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (activo === 'true') {
      where.activo = true;
    } else if (activo === 'false') {
      where.activo = false;
    }

    // Role-based filtering
    if (user.role === 'LEADER') {
      // Leaders only see teams they lead or manage
      where.OR = [
        { lider_id: user.id },
        { manager_id: user.id }
      ];
    } else if (user.role === 'MEMBER') {
      // Members only see their own team
      where.usuarios = {
        some: {
          id: user.id
        }
      };
    }
    // ADMINs see all teams in their organization (no additional filter)

    // Consultar equipos con relaciones
    const [teams, totalCount] = await Promise.all([
      prisma.equipo.findMany({
        where,
        select: {
          id: true,
          nombre: true,
          descripcion: true,
          activo: true,
          created_at: true,
          updated_at: true,
          lider: {
            select: {
              id: true,
              nombre: true,
              apellido: true,
              email: true,
              valor_hora: true,
            }
          },
          manager: {
            select: {
              id: true,
              nombre: true,
              apellido: true,
              email: true,
              valor_hora: true,
            }
          },
          _count: {
            select: {
              usuarios: {
                where: {
                  activo: true
                }
              },
              proyectos: {
                where: {
                  estado: { not: 'cancelled' }
                }
              },
              tareas: {
                where: {
                  eliminado: false
                }
              }
            }
          },
          usuarios: {
            where: {
              activo: true
            },
            select: {
              id: true,
              nombre: true,
              apellido: true,
              email: true,
              rol: true,
              valor_hora: true,
              posicion: true,
            },
            take: 10, // Primeros 10 miembros
            orderBy: {
              nombre: 'asc'
            }
          }
        },
        orderBy: [
          { activo: 'desc' }, // Active teams first
          { updated_at: 'desc' }
        ],
        take: limit,
        skip: offset,
      }),
      prisma.equipo.count({ where })
    ]);

    // Transformar datos para el frontend
    const transformedTeams = teams.map(team => ({
      id: team.id,
      name: team.nombre,
      description: team.descripcion,
      active: team.activo,
      leader: team.lider ? {
        id: team.lider.id,
        name: `${team.lider.nombre} ${team.lider.apellido}`,
        email: team.lider.email,
        hourly_rate: team.lider.valor_hora ? Number(team.lider.valor_hora) : 0,
      } : null,
      manager: team.manager ? {
        id: team.manager.id,
        name: `${team.manager.nombre} ${team.manager.apellido}`,
        email: team.manager.email,
        hourly_rate: team.manager.valor_hora ? Number(team.manager.valor_hora) : 0,
      } : null,
      members: team.usuarios.map(usuario => ({
        id: usuario.id,
        name: `${usuario.nombre} ${usuario.apellido}`,
        email: usuario.email,
        role: usuario.rol,
        position: usuario.posicion,
        hourly_rate: usuario.valor_hora ? Number(usuario.valor_hora) : 0,
      })),
      stats: {
        members_count: team._count.usuarios,
        projects_count: team._count.proyectos,
        tasks_count: team._count.tareas,
      },
      created_at: team.created_at,
      updated_at: team.updated_at,
    }));

    return NextResponse.json({
      teams: transformedTeams,
      pagination: {
        total: totalCount,
        limit,
        offset,
        hasMore: offset + limit < totalCount
      }
    });

  } catch (error) {
    console.error('Error fetching teams:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// POST /api/teams - Crear nuevo equipo
export async function POST(request: NextRequest) {
  try {
    const user = await validateApiSession(request);

    // Solo ADMIN y SUPER_ADMIN pueden crear equipos
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para crear equipos' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validatedData = createTeamSchema.parse(body);

    // Verificar que el líder existe y pertenece a la organización
    if (validatedData.lider_id) {
      const lider = await prisma.usuario.findFirst({
        where: {
          id: validatedData.lider_id,
          organizacion_id: user.organizacion_id,
          activo: true,
        }
      });

      if (!lider) {
        return NextResponse.json(
          { error: 'Líder no encontrado' },
          { status: 404 }
        );
      }

      // Verificar que el líder tenga rol adecuado
      if (!['ADMIN', 'LEADER'].includes(lider.rol)) {
        return NextResponse.json(
          { error: 'El usuario seleccionado no puede ser líder de equipo' },
          { status: 400 }
        );
      }
    }

    // Verificar que el manager existe y pertenece a la organización
    if (validatedData.manager_id) {
      const manager = await prisma.usuario.findFirst({
        where: {
          id: validatedData.manager_id,
          organizacion_id: user.organizacion_id,
          activo: true,
        }
      });

      if (!manager) {
        return NextResponse.json(
          { error: 'Manager no encontrado' },
          { status: 404 }
        );
      }

      // Verificar que el manager tenga rol adecuado
      if (!['ADMIN', 'LEADER'].includes(manager.rol)) {
        return NextResponse.json(
          { error: 'El usuario seleccionado no puede ser manager de equipo' },
          { status: 400 }
        );
      }
    }

    // Check if there's an active team with the same name
    const activeTeam = await prisma.equipo.findFirst({
      where: {
        nombre: validatedData.nombre,
        organizacion_id: user.organizacion_id,
        activo: true,
      }
    });

    if (activeTeam) {
      return NextResponse.json(
        { error: 'Ya existe un equipo con ese nombre' },
        { status: 400 }
      );
    }

    // Check if there's a soft-deleted team with the same name
    const deletedTeam = await prisma.equipo.findFirst({
      where: {
        nombre: validatedData.nombre,
        organizacion_id: user.organizacion_id,
        activo: false,
      }
    });

    let newTeam;
    let isReactivated = false;

    if (deletedTeam) {
      // Reactivate the soft-deleted team with clean state
      console.log(`♻️ [Team Reactivation] Found inactive team "${validatedData.nombre}" (ID: ${deletedTeam.id})`);

      // First, remove all members from the old team
      const clearedMembers = await prisma.usuario.updateMany({
        where: { equipo_id: deletedTeam.id },
        data: { equipo_id: null }
      });
      console.log(`♻️ [Team Reactivation] Cleared ${clearedMembers.count} members from old team`);

      // Reactivate the team with new data
      newTeam = await prisma.equipo.update({
        where: { id: deletedTeam.id },
        data: {
          descripcion: validatedData.descripcion,
          lider_id: validatedData.lider_id,
          manager_id: validatedData.manager_id,
          activo: true,
          updated_at: new Date(),
        },
        include: {
          lider: {
            select: {
              id: true,
              nombre: true,
              apellido: true,
              email: true,
              valor_hora: true,
            }
          },
          manager: {
            select: {
              id: true,
              nombre: true,
              apellido: true,
              email: true,
              valor_hora: true,
            }
          },
          _count: {
            select: {
              usuarios: {
                where: {
                  activo: true
                }
              },
              proyectos: true,
              tareas: true,
            }
          }
        }
      });

      isReactivated = true;
      console.log(`✅ [Team Reactivation] Team "${newTeam.nombre}" reactivated successfully`);
    } else {
      // Create a new team
      newTeam = await prisma.equipo.create({
        data: {
          nombre: validatedData.nombre,
          descripcion: validatedData.descripcion,
          lider_id: validatedData.lider_id,
          manager_id: validatedData.manager_id,
          organizacion_id: user.organizacion_id,
          activo: true,
        },
        include: {
          lider: {
            select: {
              id: true,
              nombre: true,
              apellido: true,
              email: true,
              valor_hora: true,
            }
          },
          manager: {
            select: {
              id: true,
              nombre: true,
              apellido: true,
              email: true,
              valor_hora: true,
            }
          },
          _count: {
            select: {
              usuarios: {
                where: {
                  activo: true
                }
              },
              proyectos: true,
              tareas: true,
            }
          }
        }
      });
    }

    // Transformar para el frontend
    const transformedTeam = {
      id: newTeam.id,
      name: newTeam.nombre,
      description: newTeam.descripcion,
      active: newTeam.activo,
      leader: newTeam.lider ? {
        id: newTeam.lider.id,
        name: `${newTeam.lider.nombre} ${newTeam.lider.apellido}`,
        email: newTeam.lider.email,
        hourly_rate: newTeam.lider.valor_hora ? Number(newTeam.lider.valor_hora) : 0,
      } : null,
      manager: newTeam.manager ? {
        id: newTeam.manager.id,
        name: `${newTeam.manager.nombre} ${newTeam.manager.apellido}`,
        email: newTeam.manager.email,
        hourly_rate: newTeam.manager.valor_hora ? Number(newTeam.manager.valor_hora) : 0,
      } : null,
      members: [],
      stats: {
        members_count: newTeam._count.usuarios,
        projects_count: newTeam._count.proyectos,
        tasks_count: newTeam._count.tareas,
      },
      created_at: newTeam.created_at,
      updated_at: newTeam.updated_at,
    };

    return NextResponse.json({
      team: transformedTeam,
      message: isReactivated
        ? `Equipo "${newTeam.nombre}" reactivado exitosamente. Los proyectos y tareas anteriores se mantienen.`
        : 'Equipo creado exitosamente',
      isReactivated
    }, { status: 201 });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Datos de entrada inválidos', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error creating team:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}