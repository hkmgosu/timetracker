import { NextRequest, NextResponse } from 'next/server'
import { validateApiSession } from '@/lib/auth/api-auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

// GET /api/contacts - Listar contactos
export async function GET(request: NextRequest) {
  try {
    const user = await validateApiSession(request)
    
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search')
    const status = searchParams.get('status')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')
    const companyId = searchParams.get('companyId')

    // Obtener datos del usuario validado
    const userRole = user.role;
    const userId = user.id;
    const organizacionId = user.organizacion_id;
    
    console.log('📞 [API Contacts] User role:', userRole, 'User ID:', userId);

    // Filtrar contactos según rol
    let where: any = {
      organizacion_id: organizacionId,
    };

    // Aplicar filtros según rol
    if (userRole === 'ADMIN' || userRole === 'SUPER_ADMIN') {
      // ADMIN ve todos los contactos de la organización
      console.log('🔓 [API Contacts] Admin access - showing all contacts');
    } else if (userRole === 'LEADER') {
      // LEADER ve solo contactos de empresas relacionadas con proyectos donde es líder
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
      console.log('👔 [API Contacts] Leader access - filtering by team leadership');
    } else if (userRole === 'MEMBER') {
      // MEMBER ve solo contactos de empresas relacionadas con proyectos donde su equipo está asignado
      where.contacto_empresas = {
        some: {
          cliente: {
            proyectos: {
              some: {
                OR: [
                  // Proyectos donde el usuario está en el equipo asignado
                  {
                    equipo: {
                      usuarios: {
                        some: { id: userId }
                      }
                    }
                  },
                  // Proyectos donde el usuario está como miembro directo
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
      console.log('👤 [API Contacts] Member access - filtering by team/project assignment');
    } else {
      // Rol no reconocido - sin acceso
      console.log('❌ [API Contacts] Unrecognized role - no access');
      return NextResponse.json({ contacts: [], totalCount: 0 });
    }

    if (search) {
      where.OR = [
        { nombre: { contains: search, mode: 'insensitive' } },
        { apellido: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } }
      ]
    }

    if (status === 'active') {
      where.activo = true
    } else if (status === 'inactive') {
      where.activo = false
    }

    // Filtrar por empresa específica si se proporciona
    if (companyId) {
      where.contacto_empresas = {
        some: {
          cliente_id: companyId,
          activo: true
        }
      };
    }

    const [contacts, totalCount] = await Promise.all([
      prisma.contacto.findMany({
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
                  slug: true
                }
              }
            }
          }
        },
        orderBy: [
          { activo: 'desc' },
          { apellido: 'asc' },
          { nombre: 'asc' }
        ],
        take: limit,
        skip: offset,
      }),
      prisma.contacto.count({ where })
    ])

    // Transformar a formato del frontend
    const transformedContacts = contacts.map(contact => ({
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
        position: ce.cargo_en_empresa || contact.cargo,
        relationshipId: ce.id
      })),
      created_at: contact.created_at,
      updated_at: contact.updated_at
    }))

    return NextResponse.json({
      success: true,
      contacts: transformedContacts,
      totalCount,
      page: Math.floor(offset / limit) + 1,
      totalPages: Math.ceil(totalCount / limit)
    })

  } catch (error) {
    console.error('Error fetching contacts:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

// POST /api/contacts - Crear nuevo contacto
export async function POST(request: NextRequest) {
  try {
    const user = await validateApiSession(request);
    
    const organizacionId = user.organizacion_id;
    const userRole = user.role;

    // Solo ADMIN y SUPER_ADMIN pueden crear contactos
    if (!['ADMIN', 'SUPER_ADMIN'].includes(userRole)) {
      return NextResponse.json(
        { error: 'Sin permisos para crear contactos' },
        { status: 403 }
      );
    }

    const body = await request.json();
    
    // Esquema de validación para contactos
    const createContactSchema = z.object({
      firstName: z.string().min(1, 'El nombre es requerido'),
      lastName: z.string().min(1, 'El apellido es requerido'),
      email: z.string().email('Email inválido').optional(),
      phone: z.string().optional(),
      position: z.string().optional(),
      contactType: z.enum(['Comercial', 'Técnico', 'Administrativo', 'Financiero', 'Otros']).optional(),
      status: z.enum(['Activo', 'Inactivo']).optional(),
      companies: z.array(z.object({
        id: z.string(),
        position: z.string().optional()
      })).optional()
    });

    const validatedData = createContactSchema.parse(body);

    // Crear el contacto
    const contact = await prisma.contacto.create({
      data: {
        nombre: validatedData.firstName,
        apellido: validatedData.lastName,
        email: validatedData.email,
        telefono: validatedData.phone,
        cargo: validatedData.position,
        tipo_contacto: validatedData.contactType,
        organizacion_id: organizacionId,
        activo: validatedData.status === 'Activo' ?? true,
      }
    });

    // Crear relaciones con empresas si se proporcionan
    if (validatedData.companies && validatedData.companies.length > 0) {
      await prisma.contactoEmpresa.createMany({
        data: validatedData.companies.map(company => ({
          contacto_id: contact.id,
          cliente_id: company.id,
          cargo_en_empresa: company.position || validatedData.position,
          activo: true
        }))
      });
    }

    return NextResponse.json({
      contact: {
        id: contact.id,
        firstName: contact.nombre,
        lastName: contact.apellido,
        fullName: `${contact.nombre} ${contact.apellido}`,
        email: contact.email,
        phone: contact.telefono,
        position: contact.cargo,
        contactType: contact.tipo_contacto,
        status: contact.activo ? 'Activo' : 'Inactivo',
        created_at: contact.created_at,
        updated_at: contact.updated_at,
      }
    }, { status: 201 });

  } catch (error) {
    console.error('Error creating contact:', error);
    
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