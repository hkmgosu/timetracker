import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession } from '@/lib/auth/api-auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Esquemas de validación
const addMemberSchema = z.object({
  usuario_id: z.string().uuid('ID de usuario inválido'),
});

// GET /api/teams/[id]/members - Listar miembros del equipo
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateApiSession(request);

    const teamId = params.id;

    // Verificar que el equipo existe y el usuario tiene acceso
    const team = await prisma.equipo.findFirst({
      where: {
        id: teamId,
        organizacion_id: user.organizacion_id,
      }
    });

    if (!team) {
      return NextResponse.json(
        { error: 'Equipo no encontrado' },
        { status: 404 }
      );
    }

    // Role-based access check
    if (user.role === 'LEADER') {
      // Leaders can only see teams they lead or manage
      const hasAccess = team.lider_id === user.id || team.manager_id === user.id;
      if (!hasAccess) {
        return NextResponse.json(
          { error: 'Sin permisos para ver este equipo' },
          { status: 403 }
        );
      }
    } else if (user.role === 'MEMBER') {
      // Members can only see their own team
      const isMember = await prisma.usuario.findFirst({
        where: {
          id: user.id,
          equipo_id: teamId
        }
      });

      if (!isMember) {
        return NextResponse.json(
          { error: 'Sin permisos para ver este equipo' },
          { status: 403 }
        );
      }
    }

    // Obtener miembros del equipo
    const members = await prisma.usuario.findMany({
      where: {
        equipo_id: teamId,
        activo: true,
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
        created_at: true,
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
            },
            proyectos_miembros: {
              where: {
                proyecto: {
                  estado: { not: 'cancelled' }
                }
              }
            }
          }
        }
      },
      orderBy: [
        { rol: 'asc' }, // ADMINs first, then LEADERs, then MEMBERs
        { nombre: 'asc' }
      ]
    });

    // Transformar datos para el frontend
    const transformedMembers = members.map(member => ({
      id: member.id,
      name: `${member.nombre} ${member.apellido}`,
      email: member.email,
      role: member.rol,
      position: member.posicion,
      hourly_rate: member.valor_hora ? Number(member.valor_hora) : 0,
      weekly_hours: member.horas_semanales || 40,
      last_login: member.ultimo_login,
      joined_at: member.created_at,
      stats: {
        time_entries_last_30_days: member._count.registro_horas,
        active_tasks: member._count.tareas,
        active_projects: member._count.proyectos_miembros,
      }
    }));

    return NextResponse.json({
      members: transformedMembers,
      total: members.length
    });

  } catch (error) {
    console.error('Error fetching team members:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// POST /api/teams/[id]/members - Agregar miembro al equipo
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateApiSession(request);

    // Solo ADMIN y LEADER (del equipo) pueden agregar miembros
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.rol)) {
      return NextResponse.json(
        { error: 'Sin permisos para agregar miembros' },
        { status: 403 }
      );
    }

    const teamId = params.id;
    const body = await request.json();
    const validatedData = addMemberSchema.parse(body);

    // Verificar que el equipo existe y pertenece a la organización
    const team = await prisma.equipo.findFirst({
      where: {
        id: teamId,
        organizacion_id: user.organizacion_id,
        activo: true,
      }
    });

    if (!team) {
      return NextResponse.json(
        { error: 'Equipo no encontrado' },
        { status: 404 }
      );
    }

    // Verificar que el usuario a agregar existe y pertenece a la organización
    const usuario = await prisma.usuario.findFirst({
      where: {
        id: validatedData.usuario_id,
        organizacion_id: user.organizacion_id,
        activo: true,
      }
    });

    if (!usuario) {
      return NextResponse.json(
        { error: 'Usuario no encontrado' },
        { status: 404 }
      );
    }

    // Verificar que el usuario no esté ya en otro equipo
    if (usuario.equipo_id) {
      const currentTeam = await prisma.equipo.findFirst({
        where: { id: usuario.equipo_id },
        select: { nombre: true }
      });

      return NextResponse.json(
        { error: `El usuario ya pertenece al equipo: ${currentTeam?.nombre}` },
        { status: 400 }
      );
    }

    // Agregar usuario al equipo
    const updatedUser = await prisma.usuario.update({
      where: { id: validatedData.usuario_id },
      data: { equipo_id: teamId },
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
        created_at: true,
        _count: {
          select: {
            registro_horas: {
              where: {
                eliminado: false,
                fecha: {
                  gte: new Date(new Date().getTime() - 30 * 24 * 60 * 60 * 1000)
                }
              }
            },
            tareas: {
              where: {
                eliminado: false,
                estado: { not: 'done' }
              }
            },
            proyectos_miembros: {
              where: {
                proyecto: {
                  estado: { not: 'cancelled' }
                }
              }
            }
          }
        }
      }
    });

    // Transformar para el frontend
    const transformedMember = {
      id: updatedUser.id,
      name: `${updatedUser.nombre} ${updatedUser.apellido}`,
      email: updatedUser.email,
      role: updatedUser.rol,
      position: updatedUser.posicion,
      hourly_rate: updatedUser.valor_hora ? Number(updatedUser.valor_hora) : 0,
      weekly_hours: updatedUser.horas_semanales || 40,
      last_login: updatedUser.ultimo_login,
      joined_at: updatedUser.created_at,
      stats: {
        time_entries_last_30_days: updatedUser._count.registro_horas,
        active_tasks: updatedUser._count.tareas,
        active_projects: updatedUser._count.proyectos_miembros,
      }
    };

    return NextResponse.json({
      member: transformedMember,
      message: 'Miembro agregado exitosamente al equipo'
    }, { status: 201 });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Datos de entrada inválidos', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error adding team member:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// DELETE /api/teams/[id]/members - Remover miembro del equipo
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateApiSession(request);

    // Solo ADMIN y LEADER (del equipo) pueden remover miembros
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.rol)) {
      return NextResponse.json(
        { error: 'Sin permisos para remover miembros' },
        { status: 403 }
      );
    }

    const teamId = params.id;
    const { searchParams } = new URL(request.url);
    const usuario_id = searchParams.get('usuario_id');

    if (!usuario_id) {
      return NextResponse.json(
        { error: 'ID de usuario requerido' },
        { status: 400 }
      );
    }

    // Verificar que el equipo existe
    const team = await prisma.equipo.findFirst({
      where: {
        id: teamId,
        organizacion_id: user.organizacion_id,
        activo: true,
      }
    });

    if (!team) {
      return NextResponse.json(
        { error: 'Equipo no encontrado' },
        { status: 404 }
      );
    }

    // Verificar que el usuario existe y pertenece al equipo
    const member = await prisma.usuario.findFirst({
      where: {
        id: usuario_id,
        equipo_id: teamId,
        organizacion_id: user.organizacion_id,
      }
    });

    if (!member) {
      return NextResponse.json(
        { error: 'Miembro no encontrado en el equipo' },
        { status: 404 }
      );
    }

    // No permitir remover al líder o manager del equipo
    if (member.id === team.lider_id) {
      return NextResponse.json(
        { error: 'No se puede remover al líder del equipo. Asigna otro líder primero.' },
        { status: 400 }
      );
    }

    if (member.id === team.manager_id) {
      return NextResponse.json(
        { error: 'No se puede remover al manager del equipo. Asigna otro manager primero.' },
        { status: 400 }
      );
    }

    // Verificar si el usuario tiene tareas activas o registros de horas recientes
    const hasActiveTasks = await prisma.tarea.count({
      where: {
        usuario_id: usuario_id,
        eliminado: false,
        estado: { not: 'done' }
      }
    });

    const hasRecentTimeEntries = await prisma.registroHora.count({
      where: {
        usuario_id: usuario_id,
        eliminado: false,
        fecha: {
          gte: new Date(new Date().getTime() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
        }
      }
    });

    if (hasActiveTasks > 0) {
      return NextResponse.json(
        { error: 'No se puede remover el miembro porque tiene tareas activas asignadas' },
        { status: 400 }
      );
    }

    if (hasRecentTimeEntries > 0) {
      return NextResponse.json(
        { error: 'No se puede remover el miembro porque tiene registros de horas recientes (últimos 7 días)' },
        { status: 400 }
      );
    }

    // Remover usuario del equipo
    await prisma.usuario.update({
      where: { id: usuario_id },
      data: { equipo_id: null }
    });

    return NextResponse.json({
      message: 'Miembro removido exitosamente del equipo'
    });

  } catch (error) {
    console.error('Error removing team member:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}