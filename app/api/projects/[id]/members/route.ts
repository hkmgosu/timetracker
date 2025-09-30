import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession } from '@/lib/auth/api-auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Esquemas de validación
const addMemberSchema = z.object({
  usuario_id: z.string().uuid('ID de usuario inválido'),
  rol_proyecto: z.string().optional(),
});

const updateMemberSchema = z.object({
  rol_proyecto: z.string().optional(),
});

// GET /api/projects/[id]/members - Listar miembros del proyecto
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateApiSession(request);

    const projectId = params.id;

    // Verificar que el proyecto existe y el usuario tiene acceso
    const project = await prisma.proyecto.findFirst({
      where: {
        id: projectId,
        organizacion_id: user.organizacion_id,
      }
    });

    if (!project) {
      return NextResponse.json(
        { error: 'Proyecto no encontrado' },
        { status: 404 }
      );
    }

    // Role-based access check
    if (user.role === 'MEMBER') {
      // Members can only see members if they're part of the project
      const isMember = await prisma.proyectoMiembro.findFirst({
        where: {
          proyecto_id: projectId,
          usuario_id: user.id
        }
      });

      if (!isMember) {
        return NextResponse.json(
          { error: 'Sin permisos para ver este proyecto' },
          { status: 403 }
        );
      }
    }

    // Obtener miembros del proyecto
    const members = await prisma.proyectoMiembro.findMany({
      where: {
        proyecto_id: projectId,
      },
      select: {
        id: true,
        rol_proyecto: true,
        created_at: true,
        usuario: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            rol: true,
            valor_hora: true,
            posicion: true,
            activo: true,
            equipo: {
              select: {
                id: true,
                nombre: true,
              }
            }
          }
        }
      },
      orderBy: {
        created_at: 'asc'
      }
    });

    // Transformar datos para el frontend
    const transformedMembers = members.map(member => ({
      id: member.id,
      project_role: member.rol_proyecto,
      joined_at: member.created_at,
      user: {
        id: member.usuario.id,
        name: `${member.usuario.nombre} ${member.usuario.apellido}`,
        email: member.usuario.email,
        role: member.usuario.rol,
        position: member.usuario.posicion,
        hourly_rate: member.usuario.valor_hora ? Number(member.usuario.valor_hora) : 0,
        active: member.usuario.activo,
        team: member.usuario.equipo,
      }
    }));

    return NextResponse.json({
      members: transformedMembers,
      total: members.length
    });

  } catch (error) {
    console.error('Error fetching project members:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// POST /api/projects/[id]/members - Agregar miembro al proyecto
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateApiSession(request);

    // Solo ADMIN y LEADER pueden agregar miembros
    if (!['ADMIN', 'SUPER_ADMIN', 'LEADER'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para agregar miembros' },
        { status: 403 }
      );
    }

    const projectId = params.id;
    const body = await request.json();
    const validatedData = addMemberSchema.parse(body);

    // Verificar que el proyecto existe y pertenece a la organización
    const project = await prisma.proyecto.findFirst({
      where: {
        id: projectId,
        organizacion_id: user.organizacion_id,
      },
      include: {
        equipo: true
      }
    });

    if (!project) {
      return NextResponse.json(
        { error: 'Proyecto no encontrado' },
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

    // Verificar que el usuario no sea ya miembro del proyecto
    const existingMember = await prisma.proyectoMiembro.findFirst({
      where: {
        proyecto_id: projectId,
        usuario_id: validatedData.usuario_id,
      }
    });

    if (existingMember) {
      return NextResponse.json(
        { error: 'El usuario ya es miembro del proyecto' },
        { status: 400 }
      );
    }

    // LEADER solo puede agregar miembros de su equipo
    if (user.role === 'LEADER') {
      const canAddUser = await prisma.usuario.findFirst({
        where: {
          id: validatedData.usuario_id,
          equipo: {
            OR: [
              { lider_id: user.id },
              { manager_id: user.id }
            ]
          }
        }
      });

      if (!canAddUser) {
        return NextResponse.json(
          { error: 'Solo puedes agregar miembros de tu equipo' },
          { status: 403 }
        );
      }
    }

    // Agregar miembro al proyecto
    const newMember = await prisma.proyectoMiembro.create({
      data: {
        proyecto_id: projectId,
        usuario_id: validatedData.usuario_id,
        rol_proyecto: validatedData.rol_proyecto || 'MEMBER',
      },
      include: {
        usuario: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            rol: true,
            valor_hora: true,
            posicion: true,
            activo: true,
            equipo: {
              select: {
                id: true,
                nombre: true,
              }
            }
          }
        }
      }
    });

    // Transformar para el frontend
    const transformedMember = {
      id: newMember.id,
      project_role: newMember.rol_proyecto,
      joined_at: newMember.created_at,
      user: {
        id: newMember.usuario.id,
        name: `${newMember.usuario.nombre} ${newMember.usuario.apellido}`,
        email: newMember.usuario.email,
        role: newMember.usuario.rol,
        position: newMember.usuario.posicion,
        hourly_rate: newMember.usuario.valor_hora ? Number(newMember.usuario.valor_hora) : 0,
        active: newMember.usuario.activo,
        team: newMember.usuario.equipo,
      }
    };

    return NextResponse.json({
      member: transformedMember,
      message: 'Miembro agregado exitosamente'
    }, { status: 201 });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Datos de entrada inválidos', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error adding project member:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// DELETE /api/projects/[id]/members - Remover miembro del proyecto
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateApiSession(request);

    // Solo ADMIN y LEADER pueden remover miembros
    if (!['ADMIN', 'SUPER_ADMIN', 'LEADER'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para remover miembros' },
        { status: 403 }
      );
    }

    const projectId = params.id;
    const { searchParams } = new URL(request.url);
    const usuario_id = searchParams.get('usuario_id');

    if (!usuario_id) {
      return NextResponse.json(
        { error: 'ID de usuario requerido' },
        { status: 400 }
      );
    }

    // Verificar que el proyecto existe
    const project = await prisma.proyecto.findFirst({
      where: {
        id: projectId,
        organizacion_id: user.organizacion_id,
      }
    });

    if (!project) {
      return NextResponse.json(
        { error: 'Proyecto no encontrado' },
        { status: 404 }
      );
    }

    // Verificar que el miembro existe
    const member = await prisma.proyectoMiembro.findFirst({
      where: {
        proyecto_id: projectId,
        usuario_id: usuario_id,
      },
      include: {
        usuario: true
      }
    });

    if (!member) {
      return NextResponse.json(
        { error: 'Miembro no encontrado en el proyecto' },
        { status: 404 }
      );
    }

    // LEADER solo puede remover miembros de su equipo
    if (user.role === 'LEADER') {
      const canRemoveUser = await prisma.usuario.findFirst({
        where: {
          id: usuario_id,
          equipo: {
            OR: [
              { lider_id: user.id },
              { manager_id: user.id }
            ]
          }
        }
      });

      if (!canRemoveUser) {
        return NextResponse.json(
          { error: 'Solo puedes remover miembros de tu equipo' },
          { status: 403 }
        );
      }
    }

    // Verificar si el usuario tiene registros de horas en el proyecto
    const timeEntries = await prisma.registroHora.count({
      where: {
        proyecto_id: projectId,
        usuario_id: usuario_id,
        eliminado: false,
      }
    });

    if (timeEntries > 0) {
      return NextResponse.json(
        { error: 'No se puede remover el miembro porque tiene registros de horas en el proyecto' },
        { status: 400 }
      );
    }

    // Remover miembro del proyecto
    await prisma.proyectoMiembro.delete({
      where: {
        id: member.id
      }
    });

    return NextResponse.json({
      message: 'Miembro removido exitosamente'
    });

  } catch (error) {
    console.error('Error removing project member:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}