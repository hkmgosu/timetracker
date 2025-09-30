import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession } from '@/lib/auth/api-auth';
import { prisma } from '@/lib/prisma';

// GET /api/projects/[id]/tasks - Listar tareas del proyecto
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateApiSession(request);

    const projectId = params.id;
    const { searchParams } = new URL(request.url);
    const estado = searchParams.get('estado');
    const propietario_id = searchParams.get('propietario_id');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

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
      // Members can only see project tasks if they're part of the project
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

    // Construir filtros
    const where: any = {
      proyecto_id: projectId,
      eliminado: false,
    };

    if (estado) {
      where.estado = estado;
    }

    if (propietario_id) {
      where.propietario_id = propietario_id;
    }

    // Consultar tareas del proyecto
    const [tasks, totalCount] = await Promise.all([
      prisma.tarea.findMany({
        where,
        select: {
          id: true,
          nombre: true,
          descripcion: true,
          estado: true,
          prioridad: true,
          horas_estimadas: true,
          costo: true,
          facturable: true,
          fecha_inicio: true,
          fecha_vencimiento: true,
          created_at: true,
          updated_at: true,
          propietario: {
            select: {
              id: true,
              nombre: true,
              apellido: true,
              email: true,
              valor_hora: true,
            }
          },
          equipo: {
            select: {
              id: true,
              nombre: true,
            }
          },
          _count: {
            select: {
              registro_horas: {
                where: {
                  eliminado: false
                }
              }
            }
          }
        },
        orderBy: [
          { prioridad: 'desc' },
          { estado: 'asc' },
          { updated_at: 'desc' }
        ],
        take: limit,
        skip: offset,
      }),
      prisma.tarea.count({ where })
    ]);

    // Transformar datos para el frontend
    const transformedTasks = tasks.map(task => ({
      id: task.id,
      name: task.nombre,
      description: task.descripcion,
      status: task.estado,
      priority: task.prioridad || 3,
      estimated_hours: task.horas_estimadas || 0,
      cost: task.costo ? Number(task.costo) : 0,
      billable: task.facturable,
      start_date: task.fecha_inicio,
      due_date: task.fecha_vencimiento,
      owner: {
        id: task.propietario.id,
        name: `${task.propietario.nombre} ${task.propietario.apellido}`,
        email: task.propietario.email,
        hourly_rate: task.propietario.valor_hora ? Number(task.propietario.valor_hora) : 0,
      },
      team: task.equipo,
      time_entries_count: task._count.registro_horas,
      created_at: task.created_at,
      updated_at: task.updated_at,
    }));

    return NextResponse.json({
      tasks: transformedTasks,
      pagination: {
        total: totalCount,
        limit,
        offset,
        hasMore: offset + limit < totalCount
      }
    });

  } catch (error) {
    console.error('Error fetching project tasks:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}