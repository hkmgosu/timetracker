import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession } from '@/lib/auth/api-auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Esquema de validación para actualización
const updateProjectSchema = z.object({
  nombre: z.string().min(1, 'El nombre es requerido').optional(),
  descripcion: z.string().optional(),
  estado: z.enum(['active', 'done', 'paused', 'cancelled']).optional(),
  tipo: z.enum(['recurrent', 'fixed', 'maintenance']).optional(),
  costo: z.number().min(0).optional(),
  valor_proyecto: z.number().min(0).optional(),
  moneda: z.string().optional(),
  horas_estimadas: z.number().min(0).optional(),
  horas_mensuales: z.number().min(0).optional(),
  equipo_id: z.string().uuid('ID de equipo inválido').optional().nullable(),
  envio_reporte_automatico: z.boolean().optional(),
  dia_envio_reporte: z.number().min(1).max(31).optional(),
  // New fields from project form (matching create schema)
  fecha_inicio: z.string().optional(),
  valor_hora: z.number().min(0).optional(),
  compromiso_cliente: z.string().optional(),
  contrato_indefinido: z.boolean().optional(),
  fecha_fin_contrato: z.string().optional(),
});

// GET /api/projects/[id] - Obtener proyecto específico
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await validateApiSession(request);

    const resolvedParams = await params;
    const projectId = resolvedParams.id;
    
    // Construir filtros base
    const where: any = {
      id: projectId,
      organizacion_id: user.organizacion_id,
    };

    // Role-based filtering
    if (user.role === 'MEMBER') {
      // Members only see projects they're assigned to
      where.miembros = {
        some: {
          usuario_id: user.id
        }
      };
    } else if (user.role === 'LEADER') {
      // Leaders see their team's projects + projects they're assigned to
      where.OR = [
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
      ];
    }
    // ADMINs see all projects in their organization (no additional filter)

    const project = await prisma.proyecto.findFirst({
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
        envio_reporte_automatico: true,
        dia_envio_reporte: true,
        // New project form fields
        fecha_inicio: true,
        valor_hora: true,
        compromiso_cliente: true,
        contrato_indefinido: true,
        fecha_fin_contrato: true,
        created_at: true,
        updated_at: true,
        cliente: {
          select: {
            id: true,
            nombre: true,
            slug: true,
            razon_social: true,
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
            },
            manager: {
              select: {
                id: true,
                nombre: true,
                email: true,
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
                apellido: true,
                email: true,
                valor_hora: true,
                rol: true,
              }
            },
            rol_proyecto: true,
            created_at: true,
          }
        },
        tareas: {
          where: {
            eliminado: false
          },
          select: {
            id: true,
            nombre: true,
            estado: true,
            prioridad: true,
            horas_estimadas: true,
            facturable: true,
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
          orderBy: {
            created_at: 'desc'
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
        }
      }
    });

    if (!project) {
      return NextResponse.json(
        { error: 'Proyecto no encontrado' },
        { status: 404 }
      );
    }

    // Transformar datos para el frontend
    const transformedProject = {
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
      auto_report: project.envio_reporte_automatico,
      report_day: project.dia_envio_reporte,
      // New project form fields
      start_date: project.fecha_inicio?.toISOString().split('T')[0] || null,
      hourly_rate: project.valor_hora ? Number(project.valor_hora) : 0,
      client_commitment: project.compromiso_cliente || '',
      indefinite_contract: project.contrato_indefinido || false,
      contract_end_date: project.fecha_fin_contrato?.toISOString().split('T')[0] || null,
      // Map horas_mensuales to agreed_hours for frontend compatibility
      agreed_hours: project.horas_mensuales || 0,
      // Map contract_end_date to tentative_end_date for "Contra entrega" projects
      tentative_end_date: project.fecha_fin_contrato?.toISOString().split('T')[0] || null,
      client: project.cliente,
      team: project.equipo,
      members: project.miembros.map(miembro => ({
        id: miembro.id,
        user: {
          id: miembro.usuario.id,
          name: `${miembro.usuario.nombre} ${miembro.usuario.apellido}`,
          email: miembro.usuario.email,
          hourly_rate: miembro.usuario.valor_hora ? Number(miembro.usuario.valor_hora) : 0,
          role: miembro.usuario.rol,
        },
        project_role: miembro.rol_proyecto,
        joined_at: miembro.created_at,
      })),
      tasks: project.tareas.map(tarea => ({
        id: tarea.id,
        name: tarea.nombre,
        status: tarea.estado,
        priority: tarea.prioridad,
        estimated_hours: tarea.horas_estimadas || 0,
        billable: tarea.facturable,
        time_entries_count: tarea._count.registro_horas,
      })),
      stats: {
        tasks_count: project._count.tareas,
        members_count: project._count.miembros,
        hours_count: project._count.registro_horas,
      },
      created_at: project.created_at,
      updated_at: project.updated_at,
    };

    return NextResponse.json({
      project: transformedProject
    });

  } catch (error) {
    console.error('Error fetching project:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// PUT /api/projects/[id] - Actualizar proyecto
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await validateApiSession(request);

    // Solo ADMIN pueden editar proyectos (o LEADER si es de su equipo)
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para editar proyectos' },
        { status: 403 }
      );
    }

    const resolvedParams = await params;
    const projectId = resolvedParams.id;
    const body = await request.json();
    console.log('🔄 [UpdateProject API] Request body received:', body);

    try {
      const validatedData = updateProjectSchema.parse(body);
      console.log('✅ [UpdateProject API] Validation successful:', validatedData);
    } catch (validationError) {
      console.error('❌ [UpdateProject API] Validation failed:', validationError);
      throw validationError;
    }
    const validatedData = updateProjectSchema.parse(body);

    // Verificar que el proyecto existe y pertenece a la organización
    const existingProject = await prisma.proyecto.findFirst({
      where: {
        id: projectId,
        organizacion_id: user.organizacion_id,
      }
    });

    if (!existingProject) {
      return NextResponse.json(
        { error: 'Proyecto no encontrado' },
        { status: 404 }
      );
    }

    // Verificar equipo si se está actualizando
    if (validatedData.equipo_id !== undefined) {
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
    }

    // Actualizar slug si se cambió el nombre
    let updateData: any = { ...validatedData };

    // Convert date strings to Date objects for new fields
    if (updateData.fecha_inicio && updateData.fecha_inicio !== '') {
      updateData.fecha_inicio = new Date(updateData.fecha_inicio);
    } else if (updateData.fecha_inicio === '') {
      updateData.fecha_inicio = null;
    }
    if (updateData.fecha_fin_contrato && updateData.fecha_fin_contrato !== '') {
      updateData.fecha_fin_contrato = new Date(updateData.fecha_fin_contrato);
    } else if (updateData.fecha_fin_contrato === '') {
      updateData.fecha_fin_contrato = null;
    }
    
    if (validatedData.nombre && validatedData.nombre !== existingProject.nombre) {
      const baseSlug = validatedData.nombre
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');

      let slug = baseSlug;
      let counter = 1;

      // Verificar que el slug sea único
      while (true) {
        const existingSlug = await prisma.proyecto.findFirst({
          where: { 
            slug,
            id: { not: projectId }
          }
        });
        
        if (!existingSlug) break;
        
        slug = `${baseSlug}-${counter}`;
        counter++;
      }

      updateData.slug = slug;
    }

    // Actualizar proyecto
    const updatedProject = await prisma.proyecto.update({
      where: { id: projectId },
      data: updateData,
      include: {
        cliente: {
          select: {
            id: true,
            nombre: true,
            slug: true,
            razon_social: true,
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
        }
      }
    });

    // Transformar para el frontend
    const transformedProject = {
      id: updatedProject.id,
      name: updatedProject.nombre,
      slug: updatedProject.slug,
      description: updatedProject.descripcion,
      status: updatedProject.estado,
      type: updatedProject.tipo,
      cost: updatedProject.costo ? Number(updatedProject.costo) : 0,
      project_value: updatedProject.valor_proyecto ? Number(updatedProject.valor_proyecto) : 0,
      currency: updatedProject.moneda,
      estimated_hours: updatedProject.horas_estimadas || 0,
      monthly_hours: updatedProject.horas_mensuales || 0,
      auto_report: updatedProject.envio_reporte_automatico,
      report_day: updatedProject.dia_envio_reporte,
      client: updatedProject.cliente,
      team: updatedProject.equipo,
      stats: {
        tasks_count: updatedProject._count.tareas,
        members_count: updatedProject._count.miembros,
        hours_count: updatedProject._count.registro_horas,
      },
      created_at: updatedProject.created_at,
      updated_at: updatedProject.updated_at,
    };

    return NextResponse.json({
      project: transformedProject,
      message: 'Proyecto actualizado exitosamente'
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Datos de entrada inválidos', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error updating project:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// DELETE /api/projects/[id] - Eliminar proyecto (soft delete)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await validateApiSession(request);

    // Solo ADMIN pueden eliminar proyectos
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para eliminar proyectos' },
        { status: 403 }
      );
    }

    const resolvedParams = await params;
    const projectId = resolvedParams.id;

    // Verificar que el proyecto existe y pertenece a la organización
    const existingProject = await prisma.proyecto.findFirst({
      where: {
        id: projectId,
        organizacion_id: user.organizacion_id,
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

    if (!existingProject) {
      return NextResponse.json(
        { error: 'Proyecto no encontrado' },
        { status: 404 }
      );
    }

    // Verificar si hay registros de horas asociados
    if (existingProject._count.registro_horas > 0) {
      // En lugar de eliminar, cambiar estado a cancelled
      await prisma.proyecto.update({
        where: { id: projectId },
        data: { estado: 'cancelled' }
      });

      return NextResponse.json({
        message: 'Proyecto cancelado exitosamente (tiene registros de horas asociados)'
      });
    } else {
      // Soft delete del proyecto y entidades relacionadas
      await prisma.$transaction([
        // Soft delete de tareas
        prisma.tarea.updateMany({
          where: { proyecto_id: projectId },
          data: { eliminado: true }
        }),
        // Eliminar miembros del proyecto
        prisma.proyectoMiembro.deleteMany({
          where: { proyecto_id: projectId }
        }),
        // Cambiar estado a cancelled
        prisma.proyecto.update({
          where: { id: projectId },
          data: { estado: 'cancelled' }
        })
      ]);

      return NextResponse.json({
        message: 'Proyecto eliminado exitosamente'
      });
    }

  } catch (error) {
    console.error('Error deleting project:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}