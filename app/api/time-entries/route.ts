import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession } from '@/lib/auth/api-auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Esquemas de validación
const createTimeEntrySchema = z.object({
  duracion: z.number().min(1, 'La duración debe ser mayor a 0 segundos'),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido (YYYY-MM-DD)'),
  descripcion: z.string().optional(),
  tarea_id: z.string().uuid('ID de tarea inválido'),
  proyecto_id: z.string().uuid('ID de proyecto inválido'),
});

const updateTimeEntrySchema = createTimeEntrySchema.partial();

// GET /api/time-entries - Listar registros de horas
export async function GET(request: NextRequest) {
  try {
    const user = await validateApiSession(request);

    const { searchParams } = new URL(request.url);
    const fecha_inicio = searchParams.get('fecha_inicio');
    const fecha_fin = searchParams.get('fecha_fin');
    const usuario_id = searchParams.get('usuario_id');
    const proyecto_id = searchParams.get('proyecto_id');
    const tarea_id = searchParams.get('tarea_id');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    // Construir filtros
    const where: any = {
      organizacion_id: user.organizacion_id,
      eliminado: false,
    };

    // Filtros de fecha
    if (fecha_inicio) {
      where.fecha = { ...where.fecha, gte: new Date(fecha_inicio) };
    }
    if (fecha_fin) {
      where.fecha = { ...where.fecha, lte: new Date(fecha_fin) };
    }

    if (usuario_id) {
      where.usuario_id = usuario_id;
    }

    if (proyecto_id) {
      where.proyecto_id = proyecto_id;
    }

    if (tarea_id) {
      where.tarea_id = tarea_id;
    }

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

    // Consultar registros de horas con relaciones
    const [timeEntries, totalCount] = await Promise.all([
      prisma.registroHora.findMany({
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
        },
        orderBy: [
          { fecha: 'desc' },
          { created_at: 'desc' }
        ],
        take: limit,
        skip: offset,
      }),
      prisma.registroHora.count({ where })
    ]);

    // Transformar datos para el frontend con cálculos financieros
    const transformedTimeEntries = timeEntries.map(entry => {
      const hours = entry.duracion / 3600; // Convert seconds to hours
      const hourlyRate = entry.usuario.valor_hora ? Number(entry.usuario.valor_hora) : 0;
      const cost = hours * hourlyRate;

      return {
        id: entry.id,
        duration_seconds: entry.duracion,
        hours: Math.round(hours * 100) / 100, // Round to 2 decimal places
        date: entry.fecha,
        description: entry.descripcion,
        cost: Math.round(cost * 100) / 100, // Round to 2 decimal places
        user: {
          id: entry.usuario.id,
          name: `${entry.usuario.nombre} ${entry.usuario.apellido}`,
          email: entry.usuario.email,
          hourly_rate: hourlyRate,
        },
        task: {
          id: entry.tarea.id,
          name: entry.tarea.nombre,
          billable: entry.tarea.facturable,
          estimated_hours: entry.tarea.horas_estimadas || 0,
        },
        project: {
          id: entry.proyecto.id,
          name: entry.proyecto.nombre,
          status: entry.proyecto.estado,
          client: entry.proyecto.cliente,
        },
        created_at: entry.created_at,
        updated_at: entry.updated_at,
      };
    });

    // Calcular estadísticas agregadas
    const stats = await prisma.registroHora.aggregate({
      where,
      _sum: {
        duracion: true
      },
      _count: {
        id: true
      }
    });

    const totalHours = stats._sum.duracion ? stats._sum.duracion / 3600 : 0;

    return NextResponse.json({
      time_entries: transformedTimeEntries,
      pagination: {
        total: totalCount,
        limit,
        offset,
        hasMore: offset + limit < totalCount
      },
      stats: {
        total_entries: stats._count.id,
        total_hours: Math.round(totalHours * 100) / 100,
      }
    });

  } catch (error) {
    console.error('Error fetching time entries:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// POST /api/time-entries - Crear nuevo registro de horas
export async function POST(request: NextRequest) {
  try {
    const user = await validateApiSession(request);

    const body = await request.json();
    const validatedData = createTimeEntrySchema.parse(body);

    // Verificar que la tarea existe y pertenece a la organización
    const tarea = await prisma.tarea.findFirst({
      where: {
        id: validatedData.tarea_id,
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

    if (!tarea) {
      return NextResponse.json(
        { error: 'Tarea no encontrada' },
        { status: 404 }
      );
    }

    // Verificar que el proyecto coincide
    if (tarea.proyecto_id !== validatedData.proyecto_id) {
      return NextResponse.json(
        { error: 'La tarea no pertenece al proyecto especificado' },
        { status: 400 }
      );
    }

    // Verificar permisos para registrar horas
    let canLog = false;
    
    if (['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      canLog = true;
    } else {
      // Verificar que el usuario sea miembro del proyecto o propietario de la tarea
      const isMemberOfProject = tarea.proyecto.miembros.some(
        miembro => miembro.usuario_id === user.id
      );
      const isTaskOwner = tarea.propietario_id === user.id;
      
      canLog = isMemberOfProject || isTaskOwner;
    }

    if (!canLog) {
      return NextResponse.json(
        { error: 'Sin permisos para registrar horas en esta tarea' },
        { status: 403 }
      );
    }

    // Validar la fecha (no futura, no más de 30 días atrás)
    const entryDate = new Date(validatedData.fecha);
    const today = new Date();
    const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    if (entryDate > today) {
      return NextResponse.json(
        { error: 'No se pueden registrar horas en fechas futuras' },
        { status: 400 }
      );
    }

    if (entryDate < thirtyDaysAgo) {
      return NextResponse.json(
        { error: 'No se pueden registrar horas de más de 30 días atrás' },
        { status: 400 }
      );
    }

    // Validar que no exceda las 24 horas por día para el usuario
    const dailyEntries = await prisma.registroHora.aggregate({
      where: {
        usuario_id: user.id,
        fecha: entryDate,
        eliminado: false,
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
        { error: `Excede el límite diario de 24 horas. Máximo adicional permitido: ${maxAdditionalHours.toFixed(2)} horas` },
        { status: 400 }
      );
    }

    // Crear registro de horas
    const newTimeEntry = await prisma.registroHora.create({
      data: {
        duracion: validatedData.duracion,
        fecha: new Date(validatedData.fecha),
        descripcion: validatedData.descripcion,
        usuario_id: user.id,
        tarea_id: validatedData.tarea_id,
        proyecto_id: validatedData.proyecto_id,
        organizacion_id: user.organizacion_id,
      },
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
    const hours = newTimeEntry.duracion / 3600;
    const hourlyRate = newTimeEntry.usuario.valor_hora ? Number(newTimeEntry.usuario.valor_hora) : 0;
    const cost = hours * hourlyRate;

    const transformedTimeEntry = {
      id: newTimeEntry.id,
      duration_seconds: newTimeEntry.duracion,
      hours: Math.round(hours * 100) / 100,
      date: newTimeEntry.fecha,
      description: newTimeEntry.descripcion,
      cost: Math.round(cost * 100) / 100,
      user: {
        id: newTimeEntry.usuario.id,
        name: `${newTimeEntry.usuario.nombre} ${newTimeEntry.usuario.apellido}`,
        email: newTimeEntry.usuario.email,
        hourly_rate: hourlyRate,
      },
      task: {
        id: newTimeEntry.tarea.id,
        name: newTimeEntry.tarea.nombre,
        billable: newTimeEntry.tarea.facturable,
        estimated_hours: newTimeEntry.tarea.horas_estimadas || 0,
      },
      project: {
        id: newTimeEntry.proyecto.id,
        name: newTimeEntry.proyecto.nombre,
        status: newTimeEntry.proyecto.estado,
        client: newTimeEntry.proyecto.cliente,
      },
      created_at: newTimeEntry.created_at,
      updated_at: newTimeEntry.updated_at,
    };

    return NextResponse.json({
      time_entry: transformedTimeEntry,
      message: 'Registro de horas creado exitosamente'
    }, { status: 201 });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Datos de entrada inválidos', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error creating time entry:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}