import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession } from '@/lib/auth/api-auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Esquemas de validación
const createTaskSchema = z.object({
  nombre: z.string().min(1, 'El nombre es requerido'),
  descripcion: z.string().optional(),
  estado: z.enum(['active', 'completed', 'paused', 'cancelled']).default('active'),
  prioridad: z.number().min(1).max(5).default(3),
  horas_estimadas: z.number().min(0).optional(),
  costo: z.number().min(0).optional(),
  facturable: z.boolean().default(true),
  proyecto_id: z.string().uuid('ID de proyecto inválido'),
  propietario_id: z.string().uuid('ID de propietario inválido').optional().nullable(),
  equipo_id: z.string().uuid('ID de equipo inválido').optional(),
  actividad_tipo: z.string().optional(),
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

const updateTaskSchema = createTaskSchema.partial();

// GET /api/tasks - Listar tareas de la organización
export async function GET(request: NextRequest) {
  try {
    const user = await validateApiSession(request);

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const estado = searchParams.get('estado');
    const proyecto_id = searchParams.get('proyecto_id');
    const propietario_id = searchParams.get('propietario_id');
    const equipo_id = searchParams.get('equipo_id');
    const prioridad = searchParams.get('prioridad');
    const facturable = searchParams.get('facturable'); // 'true' | 'false'
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    // Construir filtros
    const where: any = {
      organizacion_id: user.organizacion_id,
      eliminado: false,
    };

    if (search) {
      where.OR = [
        { nombre: { contains: search, mode: 'insensitive' } },
        { descripcion: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (estado) {
      where.estado = estado;
    }

    if (proyecto_id) {
      where.proyecto_id = proyecto_id;
    }

    if (propietario_id) {
      where.propietario_id = propietario_id;
    }

    if (equipo_id) {
      where.equipo_id = equipo_id;
    }

    if (prioridad) {
      where.prioridad = parseInt(prioridad);
    }

    if (facturable === 'true') {
      where.facturable = true;
    } else if (facturable === 'false') {
      where.facturable = false;
    }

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

    // Consultar tareas con relaciones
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
        },
        orderBy: [
          { prioridad: 'desc' }, // High priority first
          { estado: 'asc' }, // Active tasks first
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
      project: task.proyecto,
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

    // Calculate pagination info like other APIs
    const startResult = totalCount === 0 ? 0 : offset + 1;
    const endResult = Math.min(offset + limit, totalCount);

    return NextResponse.json({
      tasks: transformedTasks,
      pagination: {
        total: totalCount,
        limit,
        offset,
        currentPage: Math.floor(offset / limit) + 1,
        totalPages: Math.ceil(totalCount / limit),
        hasMore: offset + limit < totalCount,
        hasPrevious: offset > 0,
        startResult,
        endResult,
        resultText: totalCount === 0
          ? "No se encontraron tareas"
          : `Mostrando ${startResult} a ${endResult} de ${totalCount} tarea${totalCount !== 1 ? 's' : ''}`,
        searchApplied: !!search,
        statusFilter: estado || 'all',
        sortBy: 'prioridad',
        sortOrder: 'desc'
      }
    });

  } catch (error) {
    console.error('Error fetching tasks:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// POST /api/tasks - Crear nueva tarea
export async function POST(request: NextRequest) {
  try {
    const user = await validateApiSession(request);

    // ADMIN, LEADER, MEMBER pueden crear tareas
    if (!['ADMIN', 'SUPER_ADMIN', 'LEADER', 'MEMBER'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para crear tareas' },
        { status: 403 }
      );
    }

    let body;
    try {
      body = await request.json();
      console.log('🔍 [Task API] Raw request body:', body);
      console.log('🔍 [Task API] Body type:', typeof body);
    } catch (jsonError) {
      console.error('❌ [Task API] JSON parsing failed:', jsonError);
      return NextResponse.json(
        { error: 'Invalid JSON in request body' },
        { status: 400 }
      );
    }

    // Set default propietario_id if null before validation
    if (body.propietario_id === null || body.propietario_id === undefined) {
      body.propietario_id = user.id;
    }

    const validatedData = createTaskSchema.parse(body);

    // Verificar que el proyecto existe y pertenece a la organización
    const proyecto = await prisma.proyecto.findFirst({
      where: {
        id: validatedData.proyecto_id,
        organizacion_id: user.organizacion_id,
        estado: { not: 'cancelled' }
      },
      include: {
        miembros: true,
        equipo: true,
      }
    });

    if (!proyecto) {
      return NextResponse.json(
        { error: 'Proyecto no encontrado' },
        { status: 404 }
      );
    }

    // Verificar que el propietario existe y pertenece a la organización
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

    // Verificar que el propietario sea miembro del proyecto (si no es ADMIN)
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      const isMemberOfProject = proyecto.miembros.some(
        miembro => miembro.usuario_id === validatedData.propietario_id
      );

      if (!isMemberOfProject) {
        return NextResponse.json(
          { error: 'El propietario debe ser miembro del proyecto' },
          { status: 400 }
        );
      }
    }

    // Verificar equipo si se proporciona
    let equipo_id = validatedData.equipo_id;
    if (!equipo_id && proyecto.equipo_id) {
      equipo_id = proyecto.equipo_id; // Usar el equipo del proyecto
    }

    // Validate team if provided, but allow task creation without team if team doesn't exist
    if (equipo_id) {
      const equipo = await prisma.equipo.findFirst({
        where: {
          id: equipo_id,
          organizacion_id: user.organizacion_id,
          activo: true,
        }
      });

      if (!equipo) {
        console.log(`⚠️ Warning: Team ${equipo_id} not found or inactive, creating task without team assignment`);
        equipo_id = null; // Allow task creation without team
      }
    }

    // Crear tarea
    const newTask = await prisma.tarea.create({
      data: {
        nombre: validatedData.nombre,
        descripcion: validatedData.descripcion,
        estado: validatedData.estado,
        prioridad: validatedData.prioridad,
        horas_estimadas: validatedData.horas_estimadas,
        costo: validatedData.costo,
        facturable: validatedData.facturable,
        proyecto_id: validatedData.proyecto_id,
        propietario_id: validatedData.propietario_id || user.id,
        equipo_id: equipo_id,
        organizacion_id: user.organizacion_id,
        actividad_tipo: validatedData.actividad_tipo,
        fecha_inicio: validatedData.fecha_inicio ? new Date(validatedData.fecha_inicio) : null,
        fecha_vencimiento: validatedData.fecha_vencimiento ? new Date(validatedData.fecha_vencimiento) : null,
      },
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
      id: newTask.id,
      name: newTask.nombre,
      description: newTask.descripcion,
      status: newTask.estado,
      priority: newTask.prioridad || 3,
      estimated_hours: newTask.horas_estimadas || 0,
      cost: newTask.costo ? Number(newTask.costo) : 0,
      billable: newTask.facturable,
      start_date: newTask.fecha_inicio,
      due_date: newTask.fecha_vencimiento,
      project: newTask.proyecto,
      owner: {
        id: newTask.propietario.id,
        name: `${newTask.propietario.nombre} ${newTask.propietario.apellido}`,
        email: newTask.propietario.email,
        hourly_rate: newTask.propietario.valor_hora ? Number(newTask.propietario.valor_hora) : 0,
      },
      team: newTask.equipo,
      time_entries_count: newTask._count.registro_horas,
      created_at: newTask.created_at,
      updated_at: newTask.updated_at,
    };

    return NextResponse.json({
      task: transformedTask,
      message: 'Tarea creada exitosamente'
    }, { status: 201 });

  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('❌ Task creation validation error:', error.errors);
      console.error('❌ Received data:', JSON.stringify(body, null, 2));
      return NextResponse.json(
        { error: 'Datos de entrada inválidos', details: error.errors },
        { status: 400 }
      );
    }

    console.error('❌ Error creating task:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}