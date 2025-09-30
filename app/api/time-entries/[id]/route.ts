import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession } from '@/lib/auth/api-auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Esquema de validación para actualización
const updateTimeEntrySchema = z.object({
  duracion: z.number().min(1, 'La duración debe ser mayor a 0 segundos').optional(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido (YYYY-MM-DD)').optional(),
  descripcion: z.string().optional(),
});

// GET /api/time-entries/[id] - Obtener registro específico
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateApiSession(request);

    const timeEntryId = params.id;
    
    // Construir filtros base
    const where: any = {
      id: timeEntryId,
      organizacion_id: user.organizacion_id,
      eliminado: false,
    };

    // Role-based filtering
    if (user.role === 'MEMBER') {
      // Members only see their own time entries
      where.usuario_id = user.id;
    } else if (user.role === 'LEADER') {
      // Leaders see their team's time entries
      where.OR = [
        { usuario_id: user.id },
        {
          usuario: {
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
    // ADMINs see all time entries in their organization (no additional filter)

    const timeEntry = await prisma.registroHora.findFirst({
      where,
      select: {
        id: true,
        duracion: true,
        fecha: true,
        descripcion: true,
        created_at: true,
        updated_at: true,
        usuario: {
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
        tarea: {
          select: {
            id: true,
            nombre: true,
            descripcion: true,
            facturable: true,
            horas_estimadas: true,
            estado: true,
            prioridad: true,
          }
        },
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
            }
          }
        }
      }
    });

    if (!timeEntry) {
      return NextResponse.json(
        { error: 'Registro de horas no encontrado' },
        { status: 404 }
      );
    }

    // Calcular estadísticas adicionales
    const hours = timeEntry.duracion / 3600;
    const hourlyRate = timeEntry.usuario.valor_hora ? Number(timeEntry.usuario.valor_hora) : 0;
    const cost = hours * hourlyRate;

    // Obtener estadísticas de la tarea
    const taskStats = await prisma.registroHora.aggregate({
      where: {
        tarea_id: timeEntry.tarea.id,
        eliminado: false
      },
      _sum: {
        duracion: true
      },
      _count: {
        id: true
      }
    });

    const taskTotalHours = taskStats._sum.duracion ? taskStats._sum.duracion / 3600 : 0;

    // Transformar datos para el frontend
    const transformedTimeEntry = {
      id: timeEntry.id,
      duration_seconds: timeEntry.duracion,
      hours: Math.round(hours * 100) / 100,
      date: timeEntry.fecha,
      description: timeEntry.descripcion,
      cost: Math.round(cost * 100) / 100,
      user: {
        id: timeEntry.usuario.id,
        name: `${timeEntry.usuario.nombre} ${timeEntry.usuario.apellido}`,
        email: timeEntry.usuario.email,
        role: timeEntry.usuario.rol,
        hourly_rate: hourlyRate,
        team: timeEntry.usuario.equipo,
      },
      task: {
        id: timeEntry.tarea.id,
        name: timeEntry.tarea.nombre,
        description: timeEntry.tarea.descripcion,
        status: timeEntry.tarea.estado,
        priority: timeEntry.tarea.prioridad,
        billable: timeEntry.tarea.facturable,
        estimated_hours: timeEntry.tarea.horas_estimadas || 0,
        total_logged_hours: Math.round(taskTotalHours * 100) / 100,
        total_entries: taskStats._count.id,
        completion_percentage: timeEntry.tarea.horas_estimadas > 0 
          ? Math.min(taskTotalHours / timeEntry.tarea.horas_estimadas * 100, 100)
          : 0,
      },
      project: {
        id: timeEntry.proyecto.id,
        name: timeEntry.proyecto.nombre,
        status: timeEntry.proyecto.estado,
        type: timeEntry.proyecto.tipo,
        client: timeEntry.proyecto.cliente,
        team: timeEntry.proyecto.equipo,
      },
      created_at: timeEntry.created_at,
      updated_at: timeEntry.updated_at,
    };

    return NextResponse.json({
      time_entry: transformedTimeEntry
    });

  } catch (error) {
    console.error('Error fetching time entry:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// PUT /api/time-entries/[id] - Actualizar registro de horas
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateApiSession(request);

    const timeEntryId = params.id;
    const body = await request.json();
    const validatedData = updateTimeEntrySchema.parse(body);

    // Verificar que el registro existe y pertenece a la organización
    const existingTimeEntry = await prisma.registroHora.findFirst({
      where: {
        id: timeEntryId,
        organizacion_id: user.organizacion_id,
        eliminado: false,
      }
    });

    if (!existingTimeEntry) {
      return NextResponse.json(
        { error: 'Registro de horas no encontrado' },
        { status: 404 }
      );
    }

    // Verificar permisos para editar
    let canEdit = false;
    
    if (['ADMIN', 'SUPER_ADMIN'].includes(user.rol)) {
      canEdit = true;
    } else if (user.rol === 'LEADER') {
      // Leaders can edit time entries from their team members
      const isFromTeamMember = await prisma.usuario.findFirst({
        where: {
          id: existingTimeEntry.usuario_id,
          equipo: {
            OR: [
              { lider_id: user.id },
              { manager_id: user.id }
            ]
          }
        }
      });
      canEdit = !!isFromTeamMember;
    } else if (user.rol === 'MEMBER') {
      // Members can only edit their own entries
      canEdit = existingTimeEntry.usuario_id === user.id;
    }

    if (!canEdit) {
      return NextResponse.json(
        { error: 'Sin permisos para editar este registro' },
        { status: 403 }
      );
    }

    // Verificar restricciones de tiempo para edición
    const entryAge = Date.now() - existingTimeEntry.created_at.getTime();
    const maxEditAge = 7 * 24 * 60 * 60 * 1000; // 7 days

    if (entryAge > maxEditAge && !['ADMIN', 'SUPER_ADMIN'].includes(user.rol)) {
      return NextResponse.json(
        { error: 'Solo se pueden editar registros de menos de 7 días' },
        { status: 400 }
      );
    }

    // Validaciones adicionales si se está cambiando la fecha o duración
    const updateData: any = {};
    
    if (validatedData.descripcion !== undefined) {
      updateData.descripcion = validatedData.descripcion;
    }

    if (validatedData.fecha !== undefined) {
      const newDate = new Date(validatedData.fecha);
      const today = new Date();
      const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

      if (newDate > today) {
        return NextResponse.json(
          { error: 'No se pueden registrar horas en fechas futuras' },
          { status: 400 }
        );
      }

      if (newDate < thirtyDaysAgo) {
        return NextResponse.json(
          { error: 'No se pueden registrar horas de más de 30 días atrás' },
          { status: 400 }
        );
      }

      updateData.fecha = newDate;
    }

    if (validatedData.duracion !== undefined) {
      // Validar límite diario si se cambia la duración
      const targetDate = updateData.fecha || existingTimeEntry.fecha;
      
      const dailyEntries = await prisma.registroHora.aggregate({
        where: {
          usuario_id: existingTimeEntry.usuario_id,
          fecha: targetDate,
          eliminado: false,
          id: { not: timeEntryId } // Exclude current entry
        },
        _sum: {
          duracion: true
        }
      });

      const existingDurationSeconds = dailyEntries._sum.duracion || 0;
      const totalDurationSeconds = existingDurationSeconds + validatedData.duracion;
      const maxDailySeconds = 24 * 60 * 60; // 24 hours

      if (totalDurationSeconds > maxDailySeconds) {
        const maxAdditionalHours = (maxDailySeconds - existingDurationSeconds) / 3600;
        return NextResponse.json(
          { error: `Excede el límite diario de 24 horas. Máximo permitido: ${maxAdditionalHours.toFixed(2)} horas` },
          { status: 400 }
        );
      }

      updateData.duracion = validatedData.duracion;
    }

    // Actualizar registro
    const updatedTimeEntry = await prisma.registroHora.update({
      where: { id: timeEntryId },
      data: updateData,
      include: {
        usuario: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            valor_hora: true,
          }
        },
        tarea: {
          select: {
            id: true,
            nombre: true,
            facturable: true,
            horas_estimadas: true,
          }
        },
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
        }
      }
    });

    // Transformar para el frontend
    const hours = updatedTimeEntry.duracion / 3600;
    const hourlyRate = updatedTimeEntry.usuario.valor_hora ? Number(updatedTimeEntry.usuario.valor_hora) : 0;
    const cost = hours * hourlyRate;

    const transformedTimeEntry = {
      id: updatedTimeEntry.id,
      duration_seconds: updatedTimeEntry.duracion,
      hours: Math.round(hours * 100) / 100,
      date: updatedTimeEntry.fecha,
      description: updatedTimeEntry.descripcion,
      cost: Math.round(cost * 100) / 100,
      user: {
        id: updatedTimeEntry.usuario.id,
        name: `${updatedTimeEntry.usuario.nombre} ${updatedTimeEntry.usuario.apellido}`,
        email: updatedTimeEntry.usuario.email,
        hourly_rate: hourlyRate,
      },
      task: {
        id: updatedTimeEntry.tarea.id,
        name: updatedTimeEntry.tarea.nombre,
        billable: updatedTimeEntry.tarea.facturable,
        estimated_hours: updatedTimeEntry.tarea.horas_estimadas || 0,
      },
      project: {
        id: updatedTimeEntry.proyecto.id,
        name: updatedTimeEntry.proyecto.nombre,
        status: updatedTimeEntry.proyecto.estado,
        client: updatedTimeEntry.proyecto.cliente,
      },
      created_at: updatedTimeEntry.created_at,
      updated_at: updatedTimeEntry.updated_at,
    };

    return NextResponse.json({
      time_entry: transformedTimeEntry,
      message: 'Registro de horas actualizado exitosamente'
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Datos de entrada inválidos', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error updating time entry:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// DELETE /api/time-entries/[id] - Eliminar registro de horas (soft delete)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateApiSession(request);

    const timeEntryId = params.id;

    // Verificar que el registro existe
    const existingTimeEntry = await prisma.registroHora.findFirst({
      where: {
        id: timeEntryId,
        organizacion_id: user.organizacion_id,
        eliminado: false,
      }
    });

    if (!existingTimeEntry) {
      return NextResponse.json(
        { error: 'Registro de horas no encontrado' },
        { status: 404 }
      );
    }

    // Verificar permisos para eliminar
    let canDelete = false;
    
    if (['ADMIN', 'SUPER_ADMIN'].includes(user.rol)) {
      canDelete = true;
    } else if (user.rol === 'LEADER') {
      // Leaders can delete time entries from their team members
      const isFromTeamMember = await prisma.usuario.findFirst({
        where: {
          id: existingTimeEntry.usuario_id,
          equipo: {
            OR: [
              { lider_id: user.id },
              { manager_id: user.id }
            ]
          }
        }
      });
      canDelete = !!isFromTeamMember;
    } else if (user.rol === 'MEMBER') {
      // Members can only delete their own entries within 24 hours
      const entryAge = Date.now() - existingTimeEntry.created_at.getTime();
      const maxDeleteAge = 24 * 60 * 60 * 1000; // 24 hours
      
      canDelete = existingTimeEntry.usuario_id === user.id && entryAge <= maxDeleteAge;
    }

    if (!canDelete) {
      return NextResponse.json(
        { error: 'Sin permisos para eliminar este registro o tiempo excedido (24 horas)' },
        { status: 403 }
      );
    }

    // Soft delete del registro
    await prisma.registroHora.update({
      where: { id: timeEntryId },
      data: { 
        eliminado: true,
        fecha_eliminacion: new Date()
      }
    });

    return NextResponse.json({
      message: 'Registro de horas eliminado exitosamente'
    });

  } catch (error) {
    console.error('Error deleting time entry:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}