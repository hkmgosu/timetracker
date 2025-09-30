import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession } from '@/lib/auth/api-auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Esquema de validación para actualización
const updateTaskSchema = z.object({
  nombre: z.string().min(1, 'El nombre es requerido').optional(),
  descripcion: z.string().optional(),
  estado: z.enum(['active', 'completed', 'paused', 'cancelled']).optional(),
  prioridad: z.number().min(1).max(5).optional(),
  horas_estimadas: z.number().min(0).optional(),
  costo: z.number().min(0).optional(),
  facturable: z.boolean().optional(),
  propietario_id: z.string().uuid('ID de propietario inválido').optional(),
  fecha_inicio: z.string().optional().nullable().transform((val) => {
    if (!val || val === '') return null;
    // Handle YYYY-MM-DD format from date inputs
    if (val.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return `${val}T00:00:00.000Z`;
    }
    return val;
  }),
  fecha_vencimiento: z.string().optional().nullable().transform((val) => {
    if (!val || val === '') return null;
    // Handle YYYY-MM-DD format from date inputs
    if (val.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return `${val}T23:59:59.999Z`;
    }
    return val;
  }),
});

// GET /api/tasks/[id] - Obtener tarea específica
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await validateApiSession(request);

    const resolvedParams = await params;
    const taskId = resolvedParams.id;
    
    // Construir filtros base
    const where: any = {
      id: taskId,
      organizacion_id: user.organizacion_id,
      eliminado: false,
    };

    // Role-based filtering
    if (user.role === 'MEMBER') {
      // Members only see tasks assigned to them or in projects they're part of
      where.OR = [
        { propietario_id: user.id },
        {
          proyecto: {
            miembros: {
              some: {
                usuario_id: user.id
              }
            }
          }
        }
      ];
    } else if (user.role === 'LEADER') {
      // Leaders see tasks in their team's projects + tasks assigned to them
      where.OR = [
        { propietario_id: user.id },
        {
          equipo: {
            OR: [
              { lider_id: user.id },
              { manager_id: user.id }
            ]
          }
        },
        {
          proyecto: {
            equipo: {
              OR: [
                { lider_id: user.id },
                { manager_id: user.id }
              ]
            }
          }
        }
      ];
    }
    // ADMINs see all tasks in their organization (no additional filter)

    const task = await prisma.tarea.findFirst({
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
        proyecto: {
          select: {
            id: true,
            nombre: true,
            estado: true,
            tipo: true,
            cliente: {
              select: {
                id: true,
                nombre: true,
                slug: true,
              }
            },
            equipo: {
              select: {
                id: true,
                nombre: true,
              }
            },
            miembros: {
              select: {
                usuario: {
                  select: {
                    id: true,
                    nombre: true,
                    apellido: true,
                    email: true,
                  }
                }
              }
            }
          }
        },
        propietario: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            valor_hora: true,
            rol: true,
            equipo: {
              select: {
                id: true,
                nombre: true,
              }
            }
          }
        },
        equipo: {
          select: {
            id: true,
            nombre: true,
            lider: {
              select: {
                id: true,
                nombre: true,
                apellido: true,
              }
            }
          }
        },
        registro_horas: {
          where: {
            eliminado: false
          },
          select: {
            id: true,
            fecha: true,
            horas: true,
            descripcion: true,
            facturable: true,
            usuario: {
              select: {
                id: true,
                nombre: true,
                apellido: true,
              }
            }
          },
          orderBy: {
            fecha: 'desc'
          },
          take: 10 // Last 10 time entries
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
      }
    });

    if (!task) {
      return NextResponse.json(
        { error: 'Tarea no encontrada' },
        { status: 404 }
      );
    }

    // Calculate total hours worked
    const totalHours = await prisma.registroHora.aggregate({
      where: {
        tarea_id: taskId,
        eliminado: false
      },
      _sum: {
        horas: true
      }
    });

    // Transformar datos para el frontend
    const transformedTask = {
      id: task.id,
      name: task.nombre,
      description: task.descripcion,
      status: task.estado,
      priority: task.prioridad || 3,
      estimated_hours: task.horas_estimadas || 0,
      worked_hours: totalHours._sum.horas || 0,
      cost: task.costo ? Number(task.costo) : 0,
      billable: task.facturable,
      start_date: task.fecha_inicio,
      due_date: task.fecha_vencimiento,
      project: {
        id: task.proyecto.id,
        name: task.proyecto.nombre,
        status: task.proyecto.estado,
        type: task.proyecto.tipo,
        client: task.proyecto.cliente,
        team: task.proyecto.equipo,
        members: task.proyecto.miembros.map(m => ({
          id: m.usuario.id,
          name: `${m.usuario.nombre} ${m.usuario.apellido}`,
          email: m.usuario.email,
        }))
      },
      owner: {
        id: task.propietario.id,
        name: `${task.propietario.nombre} ${task.propietario.apellido}`,
        email: task.propietario.email,
        role: task.propietario.rol,
        hourly_rate: task.propietario.valor_hora ? Number(task.propietario.valor_hora) : 0,
        team: task.propietario.equipo,
      },
      team: task.equipo,
      time_entries: task.registro_horas.map(entry => ({
        id: entry.id,
        date: entry.fecha,
        hours: entry.horas,
        description: entry.descripcion,
        billable: entry.facturable,
        user: {
          id: entry.usuario.id,
          name: `${entry.usuario.nombre} ${entry.usuario.apellido}`,
        }
      })),
      stats: {
        total_time_entries: task._count.registro_horas,
        completion_percentage: task.horas_estimadas > 0 
          ? Math.min((totalHours._sum.horas || 0) / task.horas_estimadas * 100, 100)
          : 0,
      },
      created_at: task.created_at,
      updated_at: task.updated_at,
    };

    return NextResponse.json({
      task: transformedTask
    });

  } catch (error) {
    console.error('Error fetching task:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// PUT /api/tasks/[id] - Actualizar tarea
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await validateApiSession(request);

    const resolvedParams = await params;
    const taskId = resolvedParams.id;
    const body = await request.json();

    console.log(`📝 [UPDATE TASK] Task ID: ${taskId}`);
    console.log(`📝 [UPDATE TASK] Request body:`, JSON.stringify(body, null, 2));

    const validatedData = updateTaskSchema.parse(body);

    // Verificar que la tarea existe y pertenece a la organización
    const existingTask = await prisma.tarea.findFirst({
      where: {
        id: taskId,
        organizacion_id: user.organizacion_id,
        eliminado: false,
      },
      include: {
        proyecto: {
          include: {
            miembros: true
          }
        }
      }
    });

    if (!existingTask) {
      return NextResponse.json(
        { error: 'Tarea no encontrada' },
        { status: 404 }
      );
    }

    // Verificar permisos para editar la tarea
    let canEdit = false;

    if (['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      canEdit = true;
    } else if (user.role === 'LEADER') {
      // Leaders can edit tasks in their team's projects
      if (existingTask.proyecto.equipo_id) {
        const team = await prisma.equipo.findFirst({
          where: {
            id: existingTask.proyecto.equipo_id,
            OR: [
              { lider_id: user.id },
              { manager_id: user.id }
            ]
          }
        });
        canEdit = !!team;
      }
    } else if (user.role === 'MEMBER') {
      // Members can edit their own tasks
      canEdit = existingTask.propietario_id === user.id;
    }

    if (!canEdit) {
      return NextResponse.json(
        { error: 'Sin permisos para editar esta tarea' },
        { status: 403 }
      );
    }

    // Verificar propietario si se está actualizando
    if (validatedData.propietario_id) {
      const propietario = await prisma.usuario.findFirst({
        where: {
          id: validatedData.propietario_id,
          organizacion_id: user.organizacion_id,
          activo: true,
        }
      });

      if (!propietario) {
        return NextResponse.json(
          { error: 'Propietario no encontrado' },
          { status: 404 }
        );
      }

      // Verificar que el propietario sea miembro del proyecto
      const isMemberOfProject = existingTask.proyecto.miembros.some(
        miembro => miembro.usuario_id === validatedData.propietario_id
      );

      if (!isMemberOfProject && !['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
        return NextResponse.json(
          { error: 'El propietario debe ser miembro del proyecto' },
          { status: 400 }
        );
      }
    }

    // Preparar datos de actualización
    const updateData: any = {};
    
    if (validatedData.nombre !== undefined) updateData.nombre = validatedData.nombre;
    if (validatedData.descripcion !== undefined) updateData.descripcion = validatedData.descripcion;
    if (validatedData.estado !== undefined) updateData.estado = validatedData.estado;
    if (validatedData.prioridad !== undefined) updateData.prioridad = validatedData.prioridad;
    if (validatedData.horas_estimadas !== undefined) updateData.horas_estimadas = validatedData.horas_estimadas;
    if (validatedData.costo !== undefined) updateData.costo = validatedData.costo;
    if (validatedData.facturable !== undefined) updateData.facturable = validatedData.facturable;
    if (validatedData.propietario_id !== undefined) updateData.propietario_id = validatedData.propietario_id;
    if (validatedData.fecha_inicio !== undefined) {
      updateData.fecha_inicio = validatedData.fecha_inicio ? new Date(validatedData.fecha_inicio) : null;
    }
    if (validatedData.fecha_vencimiento !== undefined) {
      updateData.fecha_vencimiento = validatedData.fecha_vencimiento ? new Date(validatedData.fecha_vencimiento) : null;
    }

    // Actualizar tarea
    const updatedTask = await prisma.tarea.update({
      where: { id: taskId },
      data: updateData,
      include: {
        proyecto: {
          select: {
            id: true,
            nombre: true,
            estado: true,
            cliente: {
              select: {
                id: true,
                nombre: true,
              }
            }
          }
        },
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
      }
    });

    // Transformar para el frontend
    const transformedTask = {
      id: updatedTask.id,
      name: updatedTask.nombre,
      description: updatedTask.descripcion,
      status: updatedTask.estado,
      priority: updatedTask.prioridad || 3,
      estimated_hours: updatedTask.horas_estimadas || 0,
      cost: updatedTask.costo ? Number(updatedTask.costo) : 0,
      billable: updatedTask.facturable,
      start_date: updatedTask.fecha_inicio,
      due_date: updatedTask.fecha_vencimiento,
      project: updatedTask.proyecto,
      owner: {
        id: updatedTask.propietario.id,
        name: `${updatedTask.propietario.nombre} ${updatedTask.propietario.apellido}`,
        email: updatedTask.propietario.email,
        hourly_rate: updatedTask.propietario.valor_hora ? Number(updatedTask.propietario.valor_hora) : 0,
      },
      team: updatedTask.equipo,
      time_entries_count: updatedTask._count.registro_horas,
      created_at: updatedTask.created_at,
      updated_at: updatedTask.updated_at,
    };

    return NextResponse.json({
      task: transformedTask,
      message: 'Tarea actualizada exitosamente'
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('🚨 [UPDATE TASK] Validation errors:', error.errors);
      return NextResponse.json(
        {
          error: 'Datos de entrada inválidos',
          details: error.errors,
          message: 'Error de validación en los datos enviados. Revisa los campos de fecha.'
        },
        { status: 400 }
      );
    }

    console.error('Error updating task:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// DELETE /api/tasks/[id] - Eliminar tarea (soft delete)
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await validateApiSession(request);
    const resolvedParams = await context.params;
    const taskId = resolvedParams.id;

    console.log(`🗑️ [DELETE] User: ${user.id} (${user.role}) trying to delete task: ${taskId}`);

    // Verificar que la tarea existe y pertenece a la organización
    const existingTask = await prisma.tarea.findFirst({
      where: {
        id: taskId,
        organizacion_id: user.organizacion_id,
        eliminado: false,
      },
      include: {
        _count: {
          select: {
            registro_horas: {
              where: {
                eliminado: false
              }
            }
          }
        }
      }
    });

    if (!existingTask) {
      return NextResponse.json(
        { error: 'Tarea no encontrada' },
        { status: 404 }
      );
    }

    // Solo ADMIN, LEADER del equipo o propietario pueden eliminar
    let canDelete = false;

    console.log(`🗑️ [DELETE TASK] User role: ${user.role}, Task owner: ${existingTask.propietario_id}, User ID: ${user.id}`);

    if (['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      canDelete = true;
    } else if (user.role === 'LEADER') {
      // Leaders can delete tasks in their team's projects
      if (existingTask.equipo_id) {
        const team = await prisma.equipo.findFirst({
          where: {
            id: existingTask.equipo_id,
            OR: [
              { lider_id: user.id },
              { manager_id: user.id }
            ]
          }
        });
        canDelete = !!team;
        console.log(`📋 [DELETE TASK] Leader team check: ${canDelete ? 'granted' : 'denied'}`);
      } else {
        console.log('❌ [DELETE TASK] No team assigned to task');
      }
    } else if (user.role === 'MEMBER') {
      // Members can delete their own tasks if no time entries
      canDelete = existingTask.propietario_id === user.id && existingTask._count.registro_horas === 0;
      console.log(`👤 [DELETE TASK] Member ownership check: ${canDelete ? 'granted' : 'denied'}`);
    }

    if (!canDelete) {
      console.log(`❌ [DELETE TASK] Permission denied for user ${user.role}`);
      return NextResponse.json(
        { error: `Sin permisos para eliminar esta tarea. Rol: ${user.role}` },
        { status: 403 }
      );
    }

    // Verificar si hay registros de horas asociados
    if (existingTask._count.registro_horas > 0) {
      return NextResponse.json(
        { error: 'No se puede eliminar la tarea porque tiene registros de horas asociados' },
        { status: 400 }
      );
    }

    // Soft delete de la tarea
    await prisma.tarea.update({
      where: { id: taskId },
      data: { 
        eliminado: true,
        fecha_eliminacion: new Date()
      }
    });

    return NextResponse.json({
      message: 'Tarea eliminada exitosamente'
    });

  } catch (error) {
    console.error('🚨 [DELETE TASK] Error deleting task:', error);
    if (error instanceof Error) {
      console.error('🚨 [DELETE TASK] Error message:', error.message);
    }
    return NextResponse.json(
      { error: 'Error interno del servidor', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}