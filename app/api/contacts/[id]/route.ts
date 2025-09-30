import { NextRequest, NextResponse } from 'next/server'
import { validateApiSession } from '@/lib/auth/api-auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

// GET /api/contacts/[id] - Obtener contacto por ID
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateApiSession(request)
    const contactId = params.id

    if (!contactId) {
      return NextResponse.json(
        { error: 'ID de contacto requerido' },
        { status: 400 }
      )
    }

    const userRole = user.role;
    const userId = user.id;
    const organizacionId = user.organizacion_id;

    // Buscar el contacto con filtros según rol
    let where: any = {
      id: contactId,
      organizacion_id: organizacionId,
    };

    // Aplicar filtros según rol (similar a la lista)
    if (userRole === 'ADMIN' || userRole === 'SUPER_ADMIN') {
      // ADMIN ve todos los contactos
    } else if (userRole === 'LEADER') {
      // LEADER ve solo contactos de empresas relacionadas con sus proyectos
      where.contacto_empresas = {
        some: {
          cliente: {
            proyectos: {
              some: {
                equipo: {
                  OR: [
                    { lider_id: userId },
                    { manager_id: userId }
                  ]
                }
              }
            }
          }
        }
      };
    } else if (userRole === 'MEMBER') {
      // MEMBER ve solo contactos de empresas relacionadas con sus proyectos
      where.contacto_empresas = {
        some: {
          cliente: {
            proyectos: {
              some: {
                OR: [
                  {
                    equipo: {
                      usuarios: {
                        some: { id: userId }
                      }
                    }
                  },
                  {
                    miembros: {
                      some: { usuario_id: userId }
                    }
                  }
                ]
              }
            }
          }
        }
      };
    } else {
      return NextResponse.json(
        { error: 'Sin permisos para ver este contacto' },
        { status: 403 }
      );
    }

    const contact = await prisma.contacto.findFirst({
      where,
      select: {
        id: true,
        nombre: true,
        apellido: true,
        email: true,
        telefono: true,
        cargo: true,
        tipo_contacto: true,
        activo: true,
        created_at: true,
        updated_at: true,
        contacto_empresas: {
          where: { activo: true },
          select: {
            id: true,
            cargo_en_empresa: true,
            cliente: {
              select: {
                id: true,
                nombre: true,
                slug: true,
                razon_social: true
              }
            }
          }
        }
      }
    });

    if (!contact) {
      return NextResponse.json(
        { error: 'Contacto no encontrado' },
        { status: 404 }
      );
    }

    // Transformar a formato del frontend
    const transformedContact = {
      id: contact.id,
      firstName: contact.nombre,
      lastName: contact.apellido,
      fullName: `${contact.nombre} ${contact.apellido}`,
      email: contact.email,
      phone: contact.telefono,
      position: contact.cargo,
      contactType: contact.tipo_contacto,
      status: contact.activo ? 'Activo' : 'Inactivo',
      companies: contact.contacto_empresas.map(ce => ({
        id: ce.cliente.id,
        name: ce.cliente.nombre,
        slug: ce.cliente.slug,
        razonSocial: ce.cliente.razon_social,
        position: ce.cargo_en_empresa || contact.cargo,
        relationshipId: ce.id
      })),
      created_at: contact.created_at,
      updated_at: contact.updated_at
    };

    return NextResponse.json({
      success: true,
      contact: transformedContact
    });

  } catch (error) {
    console.error('Error fetching contact:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

// PUT /api/contacts/[id] - Actualizar contacto
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateApiSession(request);
    const contactId = params.id

    if (!contactId) {
      return NextResponse.json(
        { error: 'ID de contacto requerido' },
        { status: 400 }
      )
    }

    const organizacionId = user.organizacion_id;
    const userRole = user.role;

    // Solo ADMIN y SUPER_ADMIN pueden actualizar contactos
    if (!['ADMIN', 'SUPER_ADMIN'].includes(userRole)) {
      return NextResponse.json(
        { error: 'Sin permisos para actualizar contactos' },
        { status: 403 }
      );
    }

    // Verificar que el contacto existe y pertenece a la organización
    const existingContact = await prisma.contacto.findFirst({
      where: {
        id: contactId,
        organizacion_id: organizacionId
      }
    });

    if (!existingContact) {
      return NextResponse.json(
        { error: 'Contacto no encontrado' },
        { status: 404 }
      );
    }

    const body = await request.json();
    
    // Esquema de validación para actualización
    const updateContactSchema = z.object({
      firstName: z.string().min(1, 'El nombre es requerido').optional(),
      lastName: z.string().min(1, 'El apellido es requerido').optional(),
      email: z.string().email('Email inválido').optional(),
      phone: z.string().optional(),
      position: z.string().optional(),
      contactType: z.enum(['Comercial', 'Técnico', 'Administrativo', 'Financiero', 'Otros']).optional(),
      status: z.enum(['Activo', 'Inactivo']).optional(),
      companies: z.array(z.object({
        id: z.string(),
        position: z.string().optional(),
        action: z.enum(['add', 'update', 'remove']).optional()
      })).optional()
    });

    const validatedData = updateContactSchema.parse(body);

    // Actualizar contacto
    const updatedContact = await prisma.contacto.update({
      where: { id: contactId },
      data: {
        ...(validatedData.firstName && { nombre: validatedData.firstName }),
        ...(validatedData.lastName && { apellido: validatedData.lastName }),
        ...(validatedData.email !== undefined && { email: validatedData.email }),
        ...(validatedData.phone !== undefined && { telefono: validatedData.phone }),
        ...(validatedData.position !== undefined && { cargo: validatedData.position }),
        ...(validatedData.contactType && { tipo_contacto: validatedData.contactType }),
        ...(validatedData.status && { activo: validatedData.status === 'Activo' }),
      }
    });

    // Manejar relaciones con empresas si se proporcionan
    if (validatedData.companies) {
      for (const company of validatedData.companies) {
        switch (company.action) {
          case 'add':
            await prisma.contactoEmpresa.create({
              data: {
                contacto_id: contactId,
                cliente_id: company.id,
                cargo_en_empresa: company.position,
                activo: true
              }
            });
            break;
          case 'update':
            await prisma.contactoEmpresa.updateMany({
              where: {
                contacto_id: contactId,
                cliente_id: company.id
              },
              data: {
                cargo_en_empresa: company.position
              }
            });
            break;
          case 'remove':
            await prisma.contactoEmpresa.updateMany({
              where: {
                contacto_id: contactId,
                cliente_id: company.id
              },
              data: {
                activo: false
              }
            });
            break;
        }
      }
    }

    return NextResponse.json({
      success: true,
      contact: {
        id: updatedContact.id,
        firstName: updatedContact.nombre,
        lastName: updatedContact.apellido,
        fullName: `${updatedContact.nombre} ${updatedContact.apellido}`,
        email: updatedContact.email,
        phone: updatedContact.telefono,
        position: updatedContact.cargo,
        contactType: updatedContact.tipo_contacto,
        status: updatedContact.activo ? 'Activo' : 'Inactivo',
        updated_at: updatedContact.updated_at
      }
    });

  } catch (error) {
    console.error('Error updating contact:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: 'Datos de entrada inválidos',
          details: error.errors
        },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// DELETE /api/contacts/[id] - Eliminar contacto (soft delete)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateApiSession(request);
    const contactId = params.id

    if (!contactId) {
      return NextResponse.json(
        { error: 'ID de contacto requerido' },
        { status: 400 }
      )
    }

    const organizacionId = user.organizacion_id;
    const userRole = user.role;

    // Solo ADMIN y SUPER_ADMIN pueden eliminar contactos
    if (!['ADMIN', 'SUPER_ADMIN'].includes(userRole)) {
      return NextResponse.json(
        { error: 'Sin permisos para eliminar contactos' },
        { status: 403 }
      );
    }

    // Verificar que el contacto existe y pertenece a la organización
    const existingContact = await prisma.contacto.findFirst({
      where: {
        id: contactId,
        organizacion_id: organizacionId
      }
    });

    if (!existingContact) {
      return NextResponse.json(
        { error: 'Contacto no encontrado' },
        { status: 404 }
      );
    }

    // Soft delete: marcar como inactivo
    await prisma.contacto.update({
      where: { id: contactId },
      data: { activo: false }
    });

    // También desactivar todas las relaciones con empresas
    await prisma.contactoEmpresa.updateMany({
      where: { contacto_id: contactId },
      data: { activo: false }
    });

    return NextResponse.json({
      success: true,
      message: 'Contacto eliminado correctamente'
    });

  } catch (error) {
    console.error('Error deleting contact:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}