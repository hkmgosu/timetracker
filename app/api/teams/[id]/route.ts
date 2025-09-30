import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession } from '@/lib/auth/api-auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Esquema de validación para actualización
const updateTeamSchema = z.object({
  nombre: z.string().min(1, 'El nombre es requerido').optional(),
  descripcion: z.string().optional(),
  lider_id: z.string().uuid('ID de líder inválido').optional().nullable(),
  manager_id: z.string().uuid('ID de manager inválido').optional().nullable(),
  activo: z.boolean().optional(),
});

// GET /api/teams/[id] - Obtener equipo específico
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await validateApiSession(request);

    const resolvedParams = await params;
    const teamId = resolvedParams.id;
    
    // Construir filtros base
    const where: any = {
      id: teamId,
      organizacion_id: user.organizacion_id,
    };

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

    const team = await prisma.equipo.findFirst({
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
            rol: true,
            posicion: true,
          }
        },
        manager: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            valor_hora: true,
            rol: true,
            posicion: true,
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
            horas_semanales: true,
            ultimo_login: true,
            _count: {
              select: {
                registro_horas: {
                  where: {
                    eliminado: false,
                    fecha: {
                      gte: new Date(new Date().getTime() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
                    }
                  }
                },
                tareas: {
                  where: {
                    eliminado: false,
                    estado: { not: 'done' }
                  }
                }
              }
            }
          },
          orderBy: [
            { rol: 'asc' }, // ADMINs first, then LEADERs, then MEMBERs
            { nombre: 'asc' }
          ]
        },
        proyectos: {
          where: {
            estado: { not: 'cancelled' }
          },
          select: {
            id: true,
            nombre: true,
            estado: true,
            tipo: true,
            cliente: {
              select: {
                id: true,
                nombre: true,
              }
            },
            _count: {
              select: {
                tareas: {
                  where: {
                    eliminado: false
                  }
                },
                miembros: true,
              }
            }
          },
          orderBy: {
            updated_at: 'desc'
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
        }
      }
    });

    if (!team) {
      return NextResponse.json(
        { error: 'Equipo no encontrado' },
        { status: 404 }
      );
    }

    // Transformar datos para el frontend
    const transformedTeam = {
      id: team.id,
      name: team.nombre,
      description: team.descripcion,
      active: team.activo,
      leader: team.lider ? {
        id: team.lider.id,
        name: `${team.lider.nombre} ${team.lider.apellido}`,
        email: team.lider.email,
        role: team.lider.rol,
        position: team.lider.posicion,
        hourly_rate: team.lider.valor_hora ? Number(team.lider.valor_hora) : 0,
      } : null,
      manager: team.manager ? {
        id: team.manager.id,
        name: `${team.manager.nombre} ${team.manager.apellido}`,
        email: team.manager.email,
        role: team.manager.rol,
        position: team.manager.posicion,
        hourly_rate: team.manager.valor_hora ? Number(team.manager.valor_hora) : 0,
      } : null,
      members: team.usuarios.map(usuario => ({
        id: usuario.id,
        name: `${usuario.nombre} ${usuario.apellido}`,
        email: usuario.email,
        role: usuario.rol,
        position: usuario.posicion,
        hourly_rate: usuario.valor_hora ? Number(usuario.valor_hora) : 0,
        weekly_hours: usuario.horas_semanales || 40,
        last_login: usuario.ultimo_login,
        stats: {
          time_entries_last_30_days: usuario._count.registro_horas,
          active_tasks: usuario._count.tareas,
        }
      })),
      projects: team.proyectos.map(proyecto => ({
        id: proyecto.id,
        name: proyecto.nombre,
        status: proyecto.estado,
        type: proyecto.tipo,
        client: proyecto.cliente,
        stats: {
          tasks_count: proyecto._count.tareas,
          members_count: proyecto._count.miembros,
        }
      })),
      stats: {
        members_count: team._count.usuarios,
        projects_count: team._count.proyectos,
        tasks_count: team._count.tareas,
      },
      created_at: team.created_at,
      updated_at: team.updated_at,
    };

    return NextResponse.json({
      team: transformedTeam
    });

  } catch (error) {
    console.error('Error fetching team:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// PUT /api/teams/[id] - Actualizar equipo
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await validateApiSession(request);

    // Solo ADMIN pueden editar equipos
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para editar equipos' },
        { status: 403 }
      );
    }

    const resolvedParams = await params;
    const teamId = resolvedParams.id;
    const body = await request.json();
    const validatedData = updateTeamSchema.parse(body);

    // Verificar que el equipo existe y pertenece a la organización
    const existingTeam = await prisma.equipo.findFirst({
      where: {
        id: teamId,
        organizacion_id: user.organizacion_id,
      }
    });

    if (!existingTeam) {
      return NextResponse.json(
        { error: 'Equipo no encontrado' },
        { status: 404 }
      );
    }

    // Verificar que no exista otro equipo con el mismo nombre
    if (validatedData.nombre && validatedData.nombre !== existingTeam.nombre) {
      const duplicateTeam = await prisma.equipo.findFirst({
        where: {
          nombre: validatedData.nombre,
          organizacion_id: user.organizacion_id,
          id: { not: teamId }
        }
      });

      if (duplicateTeam) {
        return NextResponse.json(
          { error: 'Ya existe un equipo con ese nombre' },
          { status: 400 }
        );
      }
    }

    // Verificar líder si se está actualizando
    if (validatedData.lider_id !== undefined) {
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

        if (!['ADMIN', 'LEADER'].includes(lider.rol)) {
          return NextResponse.json(
            { error: 'El usuario seleccionado no puede ser líder de equipo' },
            { status: 400 }
          );
        }
      }
    }

    // Verificar manager si se está actualizando
    if (validatedData.manager_id !== undefined) {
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

        if (!['ADMIN', 'LEADER'].includes(manager.rol)) {
          return NextResponse.json(
            { error: 'El usuario seleccionado no puede ser manager de equipo' },
            { status: 400 }
          );
        }
      }
    }

    // Actualizar equipo
    const updatedTeam = await prisma.equipo.update({
      where: { id: teamId },
      data: validatedData,
      include: {
        lider: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            valor_hora: true,
            rol: true,
            posicion: true,
          }
        },
        manager: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            valor_hora: true,
            rol: true,
            posicion: true,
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
        }
      }
    });

    // Transformar para el frontend
    const transformedTeam = {
      id: updatedTeam.id,
      name: updatedTeam.nombre,
      description: updatedTeam.descripcion,
      active: updatedTeam.activo,
      leader: updatedTeam.lider ? {
        id: updatedTeam.lider.id,
        name: `${updatedTeam.lider.nombre} ${updatedTeam.lider.apellido}`,
        email: updatedTeam.lider.email,
        role: updatedTeam.lider.rol,
        position: updatedTeam.lider.posicion,
        hourly_rate: updatedTeam.lider.valor_hora ? Number(updatedTeam.lider.valor_hora) : 0,
      } : null,
      manager: updatedTeam.manager ? {
        id: updatedTeam.manager.id,
        name: `${updatedTeam.manager.nombre} ${updatedTeam.manager.apellido}`,
        email: updatedTeam.manager.email,
        role: updatedTeam.manager.rol,
        position: updatedTeam.manager.posicion,
        hourly_rate: updatedTeam.manager.valor_hora ? Number(updatedTeam.manager.valor_hora) : 0,
      } : null,
      stats: {
        members_count: updatedTeam._count.usuarios,
        projects_count: updatedTeam._count.proyectos,
        tasks_count: updatedTeam._count.tareas,
      },
      created_at: updatedTeam.created_at,
      updated_at: updatedTeam.updated_at,
    };

    return NextResponse.json({
      team: transformedTeam,
      message: 'Equipo actualizado exitosamente'
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Datos de entrada inválidos', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error updating team:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// DELETE /api/teams/[id] - Eliminar equipo (soft delete)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await validateApiSession(request);

    // Solo ADMIN pueden eliminar equipos
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para eliminar equipos' },
        { status: 403 }
      );
    }

    const resolvedParams = await params;
    const teamId = resolvedParams.id;

    console.log(`🗑️ [DELETE TEAM] User ${user.role} trying to delete team: ${teamId}`);

    // Verificar que el equipo existe y pertenece a la organización
    const existingTeam = await prisma.equipo.findFirst({
      where: {
        id: teamId,
        organizacion_id: user.organizacion_id,
      },
      include: {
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
            }
          }
        }
      }
    });

    if (!existingTeam) {
      return NextResponse.json(
        { error: 'Equipo no encontrado' },
        { status: 404 }
      );
    }

    // Verificar si hay miembros o proyectos activos
    console.log(`🗑️ [DELETE TEAM] Team has ${existingTeam._count.usuarios} active members and ${existingTeam._count.proyectos} active projects`);

    if (existingTeam._count.usuarios > 0) {
      console.log(`❌ [DELETE TEAM] Cannot delete team - has ${existingTeam._count.usuarios} active members`);
      return NextResponse.json(
        { error: 'No se puede eliminar el equipo porque tiene miembros activos' },
        { status: 400 }
      );
    }

    if (existingTeam._count.proyectos > 0) {
      console.log(`❌ [DELETE TEAM] Cannot delete team - has ${existingTeam._count.proyectos} active projects`);
      return NextResponse.json(
        { error: 'No se puede eliminar el equipo porque tiene proyectos activos' },
        { status: 400 }
      );
    }

    console.log(`✅ [DELETE TEAM] Team can be deleted - no active members or projects`);

    // Soft delete del equipo
    await prisma.equipo.update({
      where: { id: teamId },
      data: { activo: false }
    });

    return NextResponse.json({
      message: 'Equipo eliminado exitosamente'
    });

  } catch (error) {
    console.error('Error deleting team:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}