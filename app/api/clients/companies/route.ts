import { NextRequest, NextResponse } from 'next/server'
import { validateApiSession } from '@/lib/auth/api-auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { testLogger as log } from '@/lib/test-logger'

// Esquema de validación para crear empresa
const createCompanySchema = z.object({
  nombre: z.string().min(1, 'El nombre es requerido'),
  industry: z.string().optional(),
  rut: z.string().optional(),
  website: z.string().optional(),
  email: z.string().email('Email inválido').optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  description: z.string().optional(),
  currency: z.string().optional(),
  hourlyRate: z.number().optional(),
  contractType: z.string().optional().nullable(),
  contractEndDate: z.string().optional(),
  isIndefiniteContract: z.boolean().optional(),
  clientCommitment: z.string().optional(),
  clientType: z.enum(['Recurrente', 'On-demand']).optional(),
  // Soporte para asociaciones de personas
  contactPeopleIds: z.array(z.string()).optional(),
  status: z.enum(['Activo', 'Inactivo']).optional(),
})

// GET /api/clients/companies - Obtener todas las empresas
export async function GET(request: NextRequest) {
  try {
    const user = await validateApiSession(request)
    
    // Obtener parámetros de consulta
    const searchParams = request.nextUrl.searchParams
    const search = searchParams.get('search') || ''
    const status = searchParams.get('status') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const sortBy = searchParams.get('sortBy') || 'updated_at'
    const sortOrder = searchParams.get('sortOrder') as 'asc' | 'desc' || 'desc'
    
    const offset = (page - 1) * limit

    // Construir filtros base
    const baseFilters: any = {
      organizacion_id: user.organizacion_id,
      razon_social: { not: null } // Solo empresas (no personas)
    };

    // Construir filtros de búsqueda y rol
    let where: any;

    // Role-based filtering según timetracker-v0 mockup
    if (user.role === 'MEMBER') {
      // Members only see clients related to their assigned projects
      const roleFilter = {
        proyectos: {
          some: {
            miembros: {
              some: {
                usuario_id: user.id
              }
            }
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
                { rut: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { descripcion: { contains: search, mode: 'insensitive' } }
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
      // Leaders see clients related to their team projects + assigned projects
      const roleFilter = {
        proyectos: {
          some: {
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
                { rut: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { descripcion: { contains: search, mode: 'insensitive' } }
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
      // ADMINs see all clients in their organization
      if (search) {
        where = {
          AND: [
            baseFilters,
            {
              OR: [
                { nombre: { contains: search, mode: 'insensitive' } },
                { rut: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { descripcion: { contains: search, mode: 'insensitive' } }
              ]
            }
          ]
        };
      } else {
        where = baseFilters;
      }
    }

    // Filtrar por status si se proporciona
    if (status && status !== 'all') {
      if (where.AND) {
        where.AND.push({ activo: status === 'active' });
      } else {
        where.activo = status === 'active';
      }
    }

    // Obtener empresas con relaciones
    const [companies, total] = await Promise.all([
      prisma.cliente.findMany({
        where,
        include: {
          _count: {
            select: {
              proyectos: {
                where: {
                  estado: { not: 'cancelled' }
                }
              },
              personas: true // Count associated people via empresa_id
            }
          },
          personas: {
            where: {
              activo: true
            },
            select: {
              id: true,
              nombre: true,
              email: true,
              phone: true,
              posicion: true // Position field for personas
            },
            take: 10
          },
          proyectos: {
            where: {
              estado: { not: 'cancelled' }
            },
            select: {
              id: true,
              nombre: true,
              estado: true,
            },
            take: 5,
          }
        },
        orderBy: (() => {
          const orderClause: any = [{ activo: 'desc' }];
          
          // Agregar ordenamiento dinámico
          if (sortBy === 'nombre') {
            orderClause.push({ nombre: sortOrder });
          } else if (sortBy === 'created_at') {
            orderClause.push({ created_at: sortOrder });
          } else {
            // Por defecto ordenar por updated_at
            orderClause.push({ updated_at: sortOrder });
          }
          
          return orderClause;
        })(),
        take: limit,
        skip: offset,
      }),
      prisma.cliente.count({ where })
    ]);

    // Transformar a formato Company del frontend
    const transformedCompanies = companies.map(company => {
      // Total people count from direct personas via empresa_id relationship
      const totalPeopleCount = company._count.personas;
      
      return {
        id: company.id, // Usar UUID string directamente
        name: company.nombre,
        industry: company.industry || 'No especificada',
        rut: company.rut,
        projects: company._count.proyectos,
        people: totalPeopleCount,
        status: company.activo ? 'Activo' : 'Inactivo',
        assignedToCurrentUser: true, // Por simplificación, todas están asignadas
        assignedToCurrentTeam: true,
        website: company.website || '',
        email: company.email || '',
        phone: company.phone || '',
        address: company.address || '',
        description: company.descripcion || '',
        clientType: company.client_type || 'Recurrente',
        // Additional fields needed for edit form
        currency: company.currency || 'CLP',
        hourlyRate: company.hourly_rate ? parseFloat(company.hourly_rate.toString()) : 0,
        contractType: company.contract_type || null,
        contractEndDate: company.contract_end_date ? company.contract_end_date.toISOString().split('T')[0] : '',
        isIndefiniteContract: company.contract_type === 'Indefinido',
        clientCommitment: company.client_commitment || '',
        contactPeople: company.personas?.map(persona => ({
          id: persona.id,
          name: persona.nombre,
          position: persona.posicion || '', // Using posicion field for personas
          email: persona.email || '',
          phone: persona.phone || ''
        })) || [],
        projectsList: company.proyectos.map(proyecto => ({
          id: proyecto.id, // Usar UUID string directamente
          name: proyecto.nombre,
          status: proyecto.estado,
        })),
        assignedTeams: [], // Por ahora vacío
        entityType: 'EMPRESA', // Las companies siempre son empresas (razon_social not null)
      };
    });

    const currentPage = Math.floor(offset / limit) + 1;
    const totalPages = Math.ceil(total / limit);
    const startResult = offset + 1;
    const endResult = Math.min(offset + limit, total);

    return NextResponse.json({
      success: true,
      companies: transformedCompanies,
      pagination: {
        total,
        limit,
        offset,
        currentPage,
        totalPages,
        hasMore: offset + limit < total,
        hasPrevious: offset > 0,
        startResult,
        endResult,
        resultText: total === 0 
          ? "No se encontraron empresas" 
          : `Mostrando ${startResult} a ${endResult} de ${total} empresa${total !== 1 ? 's' : ''}`,
        searchApplied: !!search,
        statusFilter: status || 'all',
        sortBy,
        sortOrder
      }
    })

  } catch (error) {
    console.error('Error fetching companies:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

// POST /api/clients/companies - Crear nueva empresa
export async function POST(request: NextRequest) {
  try {
    const user = await validateApiSession(request)
    
    // Solo ADMIN y SUPER_ADMIN pueden crear empresas
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para crear empresas' },
        { status: 403 }
      )
    }

    const body = await request.json()
    log.debug('🔍 [POST /api/clients/companies] Datos recibidos:', body)

    const validatedData = createCompanySchema.parse(body)

    // Generar slug único desde el nombre
    const baseSlug = validatedData.nombre
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')

    let slug = baseSlug
    let counter = 1

    while (true) {
      const existingSlug = await prisma.cliente.findFirst({
        where: { slug }
      })
      
      if (!existingSlug) break
      
      slug = `${baseSlug}-${counter}`
      counter++
    }

    // Crear empresa en la base de datos
    const newCompany = await prisma.cliente.create({
      data: {
        nombre: validatedData.nombre,
        razon_social: validatedData.nombre, // Para empresas, razon_social = nombre
        slug,
        industry: validatedData.industry,
        rut: validatedData.rut,
        website: validatedData.website,
        email: validatedData.email,
        phone: validatedData.phone,
        address: validatedData.address,
        descripcion: validatedData.description,
        currency: validatedData.currency || 'CLP',
        hourly_rate: validatedData.hourlyRate,
        contract_type: validatedData.isIndefiniteContract ? 'Indefinido' : validatedData.contractType,
        contract_end_date: validatedData.isIndefiniteContract ? null : (validatedData.contractEndDate ? new Date(validatedData.contractEndDate) : null),
        client_commitment: validatedData.clientCommitment,
        client_type: validatedData.clientType || 'Recurrente',
        activo: validatedData.status ? validatedData.status === 'Activo' : true, // Default to true if no status provided
        organizacion_id: user.organizacion_id,
      },
      include: {
        _count: {
          select: {
            proyectos: true,
            personas: true
          }
        },
        personas: {
          where: {
            activo: true
          },
          select: {
            id: true,
            nombre: true,
            email: true,
            phone: true,
            posicion: true
          }
        },
        proyectos: {
          select: {
            id: true,
            nombre: true,
            estado: true
          },
          take: 5
        }
      }
    })

    // Manejar asociaciones de personas si se enviaron contactPeopleIds
    if (validatedData.contactPeopleIds && validatedData.contactPeopleIds.length > 0) {
      log.debug('👥 [POST /api/clients/companies] Procesando asociaciones de personas:', validatedData.contactPeopleIds)
      
      // Asociar las personas seleccionadas a la nueva empresa
      await prisma.cliente.updateMany({
        where: {
          id: { in: validatedData.contactPeopleIds },
          organizacion_id: user.organizacion_id,
          razon_social: null // Son personas
        },
        data: {
          empresa_id: newCompany.id, // Asociar a la nueva empresa
          updated_at: new Date()
        }
      })
      
      log.debug(`✅ Asociadas ${validatedData.contactPeopleIds.length} personas a la nueva empresa ${newCompany.nombre}`)
    }

    // Transformar para el frontend
    const transformed = {
      id: newCompany.id,
      name: newCompany.nombre,
      industry: newCompany.industry || 'No especificada',
      rut: newCompany.rut,
      projects: newCompany._count.proyectos,
      people: newCompany._count.personas,
      status: newCompany.activo ? 'Activo' : 'Inactivo',
      assignedToCurrentUser: true,
      assignedToCurrentTeam: true,
      website: newCompany.website || '',
      email: newCompany.email || '',
      phone: newCompany.phone || '',
      address: newCompany.address || '',
      description: newCompany.descripcion || '',
      clientType: newCompany.client_type || 'Recurrente',
      currency: newCompany.currency || 'CLP',
      hourlyRate: newCompany.hourly_rate ? parseFloat(newCompany.hourly_rate.toString()) : 0,
      contractType: newCompany.contract_type || null,
      contractEndDate: newCompany.contract_end_date ? newCompany.contract_end_date.toISOString().split('T')[0] : '',
      isIndefiniteContract: newCompany.contract_type === 'Indefinido',
      clientCommitment: newCompany.client_commitment || '',
      contactPeople: newCompany.personas?.map(persona => ({
        id: persona.id,
        name: persona.nombre,
        position: persona.posicion || '',
        email: persona.email || '',
        phone: persona.phone || ''
      })) || [],
      projectsList: newCompany.proyectos.map(proyecto => ({
        id: proyecto.id,
        name: proyecto.nombre,
        status: proyecto.estado,
      })),
      assignedTeams: [],
      entityType: 'EMPRESA'
    }

    log.debug('✅ [POST /api/clients/companies] Empresa creada:', transformed.name)
    
    return NextResponse.json({
      success: true,
      data: transformed,
      message: 'Empresa creada exitosamente'
    })

  } catch (error) {
    console.error('Error creating company:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: error.errors },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}