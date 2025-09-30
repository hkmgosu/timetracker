import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession } from '@/lib/auth/api-auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Esquemas de validación
const createProjectSchema = z.object({
  nombre: z.string().min(1, 'El nombre es requerido'),
  descripcion: z.string().min(1, 'La descripción es requerida'),
  estado: z.enum(['active', 'done', 'paused', 'cancelled']).default('active'),
  tipo: z.enum(['recurrent', 'fixed', 'maintenance']).default('fixed'),
  costo: z.number().min(0).optional(),
  valor_proyecto: z.number().min(0).optional(),
  moneda: z.string().default('CLP'),
  horas_estimadas: z.number().min(0).optional(),
  horas_mensuales: z.number().min(0).optional(),
  cliente_id: z.string().uuid('ID de cliente inválido'),
  equipo_id: z.string().uuid('ID de equipo inválido').optional(),
  envio_reporte_automatico: z.boolean().default(false),
  dia_envio_reporte: z.number().min(1).max(31).optional(),
  // Required fields from project form
  fecha_inicio: z.string().min(1, 'La fecha de inicio es requerida'),
  valor_hora: z.number().min(0.01, 'El valor hora es requerido y debe ser mayor a 0'),
  compromiso_cliente: z.string().min(1, 'El compromiso con el cliente es requerido'),
  contrato_indefinido: z.boolean().optional(),
  fecha_fin_contrato: z.string().optional(),
}).refine((data) => {
  // Contract end date is required if not indefinite contract
  if (!data.contrato_indefinido && (!data.fecha_fin_contrato || data.fecha_fin_contrato.trim() === '')) {
    return false
  }
  return true
}, {
  message: 'La fecha de fin de contrato es requerida cuando el contrato no es indefinido',
  path: ['fecha_fin_contrato']
});

const updateProjectSchema = z.object({
  nombre: z.string().min(1, 'El nombre es requerido').optional(),
  descripcion: z.string().min(1, 'La descripción es requerida').optional(),
  estado: z.enum(['active', 'done', 'paused', 'cancelled']).optional(),
  tipo: z.enum(['recurrent', 'fixed', 'maintenance']).optional(),
  costo: z.number().min(0).optional(),
  valor_proyecto: z.number().min(0).optional(),
  moneda: z.string().optional(),
  horas_estimadas: z.number().min(0).optional(),
  horas_mensuales: z.number().min(0).optional(),
  cliente_id: z.string().uuid('ID de cliente inválido').optional(),
  equipo_id: z.string().uuid('ID de equipo inválido').optional(),
  envio_reporte_automatico: z.boolean().optional(),
  dia_envio_reporte: z.number().min(1).max(31).optional(),
  fecha_inicio: z.string().optional(),
  valor_hora: z.number().min(0).optional(),
  compromiso_cliente: z.string().optional(),
  contrato_indefinido: z.boolean().optional(),
  fecha_fin_contrato: z.string().optional(),
});

// GET /api/projects - Listar proyectos de la organización
export async function GET(request: NextRequest) {
  try {
    const user = await validateApiSession(request);

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const estado = searchParams.get('estado');
    const cliente_id = searchParams.get('cliente_id');
    const equipo_id = searchParams.get('equipo_id');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    // Construir filtros base
    const baseFilters: any = {
      organizacion_id: user.organizacion_id,
    };

    if (estado) {
      baseFilters.estado = estado;
    }

    if (cliente_id) {
      baseFilters.cliente_id = cliente_id;
    }

    if (equipo_id) {
      baseFilters.equipo_id = equipo_id;
    }

    // Construir filtros de búsqueda y rol
    let where: any;

    // Role-based filtering
    if (user.role === 'MEMBER') {
      // Members only see projects they're assigned to
      const roleFilter = {
        miembros: {
          some: {
            usuario_id: user.id
          }
        }
      };

      if (search) {
        where = {
          AND: [
            baseFilters,
            roleFilter,
            {
              OR: [
                { nombre: { contains: search, mode: 'insensitive' } },
                { descripcion: { contains: search, mode: 'insensitive' } },
              ]
            }
          ]
        };
      } else {
        where = {
          ...baseFilters,
          ...roleFilter
        };
      }
    } else if (user.role === 'LEADER') {
      // Leaders see their team's projects + projects they're assigned to
      const roleFilter = {
        OR: [
          {
            equipo: {
              OR: [
                { lider_id: user.id },
                { manager_id: user.id }
              ]
            }
          },
          {
            miembros: {
              some: {
                usuario_id: user.id
              }
            }
          }
        ]
      };

      if (search) {
        where = {
          AND: [
            baseFilters,
            roleFilter,
            {
              OR: [
                { nombre: { contains: search, mode: 'insensitive' } },
                { descripcion: { contains: search, mode: 'insensitive' } },
              ]
            }
          ]
        };
      } else {
        where = {
          AND: [
            baseFilters,
            roleFilter
          ]
        };
      }
    } else {
      // ADMINs see all projects in their organization
      if (search) {
        where = {
          AND: [
            baseFilters,
            {
              OR: [
                { nombre: { contains: search, mode: 'insensitive' } },
                { descripcion: { contains: search, mode: 'insensitive' } },
              ]
            }
          ]
        };
      } else {
        where = baseFilters;
      }
    }

    // Consultar proyectos con relaciones
    const [projects, totalCount] = await Promise.all([
      prisma.proyecto.findMany({
        where,
        select: {
          id: true,
          nombre: true,
          slug: true,
          descripcion: true,
          estado: true,
          tipo: true,
          costo: true,
          valor_proyecto: true,
          moneda: true,
          horas_estimadas: true,
          horas_mensuales: true,
          created_at: true,
          updated_at: true,
          cliente: {
            select: {
              id: true,
              nombre: true,
              razon_social: true,
              slug: true,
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
                  email: true,
                }
              }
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
              registro_horas: {
                where: {
                  eliminado: false
                }
              }
            }
          },
          miembros: {
            select: {
              id: true,
              usuario: {
                select: {
                  id: true,
                  nombre: true,
                  email: true,
                  valor_hora: true,
                }
              },
              rol_proyecto: true,
            }
          }
        },
        orderBy: [
          { estado: 'asc' }, // Active projects first
          { updated_at: 'desc' }
        ],
        take: limit,
        skip: offset,
      }),
      prisma.proyecto.count({ where })
    ]);

    // Transformar datos para el frontend
    const transformedProjects = projects.map(project => ({
      id: project.id,
      name: project.nombre,
      slug: project.slug,
      description: project.descripcion,
      status: project.estado,
      type: project.tipo,
      cost: project.costo ? Number(project.costo) : 0,
      project_value: project.valor_proyecto ? Number(project.valor_proyecto) : 0,
      currency: project.moneda,
      estimated_hours: project.horas_estimadas || 0,
      monthly_hours: project.horas_mensuales || 0,
      client: project.cliente ? {
        id: project.cliente.id,
        name: project.cliente.razon_social || project.cliente.nombre,
        slug: project.cliente.slug
      } : null,
      team: project.equipo ? {
        id: project.equipo.id,
        name: project.equipo.nombre,
        lider: project.equipo.lider
      } : null,
      tasks_count: project._count.tareas,
      members_count: project._count.miembros,
      hours_count: project._count.registro_horas,
      members: project.miembros.map(miembro => ({
        id: miembro.id,
        user: miembro.usuario,
        project_role: miembro.rol_proyecto,
      })),
      created_at: project.created_at,
      updated_at: project.updated_at,
    }));

    // Calculate pagination info like clients API
    const startResult = totalCount === 0 ? 0 : offset + 1;
    const endResult = Math.min(offset + limit, totalCount);

    return NextResponse.json({
      projects: transformedProjects,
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
          ? "No se encontraron proyectos"
          : `Mostrando ${startResult} a ${endResult} de ${totalCount} proyecto${totalCount !== 1 ? 's' : ''}`,
        searchApplied: !!search,
        statusFilter: estado || 'all',
        sortBy: 'updated_at',
        sortOrder: 'desc'
      }
    });

  } catch (error) {
    console.error('Error fetching projects:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// POST /api/projects - Crear nuevo proyecto
export async function POST(request: NextRequest) {
  try {
    const user = await validateApiSession(request);

    // Solo ADMIN y SUPER_ADMIN pueden crear proyectos
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para crear proyectos' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validatedData = createProjectSchema.parse(body);

    console.log("🎯 [API Projects POST] Creating project with data:", {
      name: validatedData.nombre,
      team_id: validatedData.equipo_id,
      client_id: validatedData.cliente_id
    });

    // Verificar que el cliente existe y pertenece a la organización
    const cliente = await prisma.cliente.findFirst({
      where: {
        id: validatedData.cliente_id,
        organizacion_id: user.organizacion_id,
        activo: true,
      }
    });

    if (!cliente) {
      return NextResponse.json(
        { error: 'Cliente no encontrado' },
        { status: 404 }
      );
    }

    // Verificar equipo si se proporciona
    if (validatedData.equipo_id) {
      const equipo = await prisma.equipo.findFirst({
        where: {
          id: validatedData.equipo_id,
          organizacion_id: user.organizacion_id,
          activo: true,
        }
      });

      if (!equipo) {
        return NextResponse.json(
          { error: 'Equipo no encontrado' },
          { status: 404 }
        );
      }
    }

    // Generar slug único
    const baseSlug = validatedData.nombre
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

    let slug = baseSlug;
    let counter = 1;

    // Verificar que el slug sea único
    while (true) {
      const existingProject = await prisma.proyecto.findUnique({
        where: { slug }
      });
      
      if (!existingProject) break;
      
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    // Crear proyecto
    const newProject = await prisma.proyecto.create({
      data: {
        nombre: validatedData.nombre,
        slug,
        descripcion: validatedData.descripcion,
        estado: validatedData.estado,
        tipo: validatedData.tipo,
        costo: validatedData.costo,
        valor_proyecto: validatedData.valor_proyecto,
        moneda: validatedData.moneda,
        horas_estimadas: validatedData.horas_estimadas,
        horas_mensuales: validatedData.horas_mensuales,
        cliente_id: validatedData.cliente_id,
        equipo_id: validatedData.equipo_id,
        organizacion_id: user.organizacion_id,
        envio_reporte_automatico: validatedData.envio_reporte_automatico,
        dia_envio_reporte: validatedData.dia_envio_reporte,
        // New fields from project form
        fecha_inicio: validatedData.fecha_inicio && validatedData.fecha_inicio !== '' ? new Date(validatedData.fecha_inicio) : null,
        valor_hora: validatedData.valor_hora,
        compromiso_cliente: validatedData.compromiso_cliente,
        contrato_indefinido: validatedData.contrato_indefinido,
        fecha_fin_contrato: validatedData.fecha_fin_contrato && validatedData.fecha_fin_contrato !== '' ? new Date(validatedData.fecha_fin_contrato) : null,
      },
      include: {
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
            lider: {
              select: {
                id: true,
                nombre: true,
                email: true,
              }
            }
          }
        },
        _count: {
          select: {
            tareas: true,
            miembros: true,
            registro_horas: true,
          }
        }
      }
    });

    // Transformar para el frontend
    const transformedProject = {
      id: newProject.id,
      name: newProject.nombre,
      slug: newProject.slug,
      description: newProject.descripcion,
      status: newProject.estado,
      type: newProject.tipo,
      cost: newProject.costo ? Number(newProject.costo) : 0,
      project_value: newProject.valor_proyecto ? Number(newProject.valor_proyecto) : 0,
      currency: newProject.moneda,
      estimated_hours: newProject.horas_estimadas || 0,
      monthly_hours: newProject.horas_mensuales || 0,
      client: newProject.cliente,
      team: newProject.equipo,
      tasks_count: newProject._count.tareas,
      members_count: newProject._count.miembros,
      hours_count: newProject._count.registro_horas,
      members: [],
      created_at: newProject.created_at,
      updated_at: newProject.updated_at,
    };

    return NextResponse.json({
      project: transformedProject,
      message: 'Proyecto creado exitosamente'
    }, { status: 201 });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Datos de entrada inválidos', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error creating project:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}