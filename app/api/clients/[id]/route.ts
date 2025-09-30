import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const updateClientSchema = z.object({
  nombre: z.string().min(1, 'El nombre es requerido').optional(),
  razon_social: z.string().optional(),
  rut: z.string().optional(),
  descripcion: z.string().optional(),
  activo: z.boolean().optional(),
});

// GET /api/clients/[id] - Obtener cliente específico
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    
    if (!session?.user?.organizacion_id) {
      return NextResponse.json(
        { error: 'No autorizado' }, 
        { status: 401 }
      );
    }

    const client = await prisma.cliente.findFirst({
      where: {
        id: params.id,
        organizacion_id: session.user.organizacion_id, // Multi-tenancy
      },
      select: {
        id: true,
        nombre: true,
        slug: true,
        razon_social: true,
        rut: true,
        descripcion: true,
        activo: true,
        created_at: true,
        updated_at: true,
        _count: {
          select: {
            proyectos: {
              where: {
                estado: { not: 'cancelled' }
              }
            }
          }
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
            horas_estimadas: true,
            valor_proyecto: true,
            moneda: true,
            created_at: true,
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
          },
          orderBy: {
            updated_at: 'desc'
          }
        }
      }
    });

    if (!client) {
      return NextResponse.json(
        { error: 'Cliente no encontrado' },
        { status: 404 }
      );
    }

    // Transformar para el frontend
    const transformedClient = {
      id: client.id,
      name: client.nombre,
      slug: client.slug,
      razon_social: client.razon_social,
      rut: client.rut,
      description: client.descripcion,
      status: client.activo ? 'Activo' : 'Inactivo',
      projects: client._count.proyectos,
      projectsList: client.proyectos.map(proyecto => ({
        id: proyecto.id,
        name: proyecto.nombre,
        status: proyecto.estado,
        type: proyecto.tipo,
        estimated_hours: proyecto.horas_estimadas,
        budget: proyecto.valor_proyecto,
        currency: proyecto.moneda,
        created_at: proyecto.created_at,
        team: proyecto.equipo ? {
          id: proyecto.equipo.id,
          name: proyecto.equipo.nombre,
        } : null,
        members: proyecto.miembros.map(miembro => ({
          id: miembro.usuario.id,
          name: `${miembro.usuario.nombre} ${miembro.usuario.apellido}`,
          email: miembro.usuario.email,
        }))
      })),
      created_at: client.created_at,
      updated_at: client.updated_at,
    };

    return NextResponse.json({ client: transformedClient });

  } catch (error) {
    console.error('Error fetching client:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// PUT /api/clients/[id] - Actualizar cliente
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    
    if (!session?.user?.organizacion_id) {
      return NextResponse.json(
        { error: 'No autorizado' }, 
        { status: 401 }
      );
    }

    // Solo ADMIN y SUPER_ADMIN pueden editar clientes
    if (!['ADMIN', 'SUPER_ADMIN'].includes(session.user.rol)) {
      return NextResponse.json(
        { error: 'Sin permisos para editar clientes' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validatedData = updateClientSchema.parse(body);

    // Verificar que el cliente existe y pertenece a la organización
    const existingClient = await prisma.cliente.findFirst({
      where: {
        id: params.id,
        organizacion_id: session.user.organizacion_id,
      }
    });

    if (!existingClient) {
      return NextResponse.json(
        { error: 'Cliente no encontrado' },
        { status: 404 }
      );
    }

    // Si se está cambiando el nombre, regenerar slug
    let updateData: any = validatedData;
    
    if (validatedData.nombre && validatedData.nombre !== existingClient.nombre) {
      const baseSlug = validatedData.nombre
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');

      let slug = baseSlug;
      let counter = 1;

      // Verificar que el nuevo slug sea único
      while (true) {
        const existingSlug = await prisma.cliente.findFirst({
          where: { 
            slug,
            id: { not: params.id } // Excluir el cliente actual
          }
        });
        
        if (!existingSlug) break;
        
        slug = `${baseSlug}-${counter}`;
        counter++;
      }

      updateData.slug = slug;
    }

    // Actualizar cliente
    const updatedClient = await prisma.cliente.update({
      where: { id: params.id },
      data: updateData,
      select: {
        id: true,
        nombre: true,
        slug: true,
        razon_social: true,
        rut: true,
        descripcion: true,
        activo: true,
        updated_at: true,
        _count: {
          select: {
            proyectos: {
              where: {
                estado: { not: 'cancelled' }
              }
            }
          }
        }
      }
    });

    // Transformar para el frontend
    const transformedClient = {
      id: updatedClient.id,
      name: updatedClient.nombre,
      slug: updatedClient.slug,
      razon_social: updatedClient.razon_social,
      rut: updatedClient.rut,
      description: updatedClient.descripcion,
      status: updatedClient.activo ? 'Activo' : 'Inactivo',
      projects: updatedClient._count.proyectos,
      updated_at: updatedClient.updated_at,
    };

    return NextResponse.json({
      client: transformedClient,
      message: 'Cliente actualizado exitosamente'
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Datos de entrada inválidos', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error updating client:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// DELETE /api/clients/[id] - Soft delete del cliente
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    
    if (!session?.user?.organizacion_id) {
      return NextResponse.json(
        { error: 'No autorizado' }, 
        { status: 401 }
      );
    }

    // Solo ADMIN y SUPER_ADMIN pueden eliminar clientes
    if (!['ADMIN', 'SUPER_ADMIN'].includes(session.user.rol)) {
      return NextResponse.json(
        { error: 'Sin permisos para eliminar clientes' },
        { status: 403 }
      );
    }

    // Verificar que el cliente existe y pertenece a la organización
    const existingClient = await prisma.cliente.findFirst({
      where: {
        id: params.id,
        organizacion_id: session.user.organizacion_id,
      },
      select: {
        id: true,
        nombre: true,
        _count: {
          select: {
            proyectos: {
              where: {
                estado: { in: ['active', 'paused'] } // Proyectos activos
              }
            }
          }
        }
      }
    });

    if (!existingClient) {
      return NextResponse.json(
        { error: 'Cliente no encontrado' },
        { status: 404 }
      );
    }

    // Verificar que no tenga proyectos activos
    if (existingClient._count.proyectos > 0) {
      return NextResponse.json(
        { 
          error: 'No se puede eliminar el cliente porque tiene proyectos activos',
          details: `El cliente "${existingClient.nombre}" tiene ${existingClient._count.proyectos} proyecto(s) activo(s)`
        },
        { status: 409 }
      );
    }

    // Soft delete: marcar como inactivo
    await prisma.cliente.update({
      where: { id: params.id },
      data: { 
        activo: false,
        updated_at: new Date()
      }
    });

    return NextResponse.json({
      message: `Cliente "${existingClient.nombre}" desactivado exitosamente`
    });

  } catch (error) {
    console.error('Error deleting client:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}