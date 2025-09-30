import { NextRequest, NextResponse } from 'next/server'
import { validateApiSession } from '@/lib/auth/api-auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

// GET /api/clients/people - Listar clientes tipo PERSONA (individuos, no empresas)
export async function GET(request: NextRequest) {
  try {
    const user = await validateApiSession(request)
    
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search')
    const status = searchParams.get('status')
    const limit = parseInt(searchParams.get('limit') || '25')
    const offset = parseInt(searchParams.get('offset') || '0')
    const sortBy = searchParams.get('sortBy') || 'updated_at' // nombre, created_at, updated_at
    const sortOrder = searchParams.get('sortOrder') || 'desc' // asc, desc
    

    // Obtener datos del usuario validado
    const userRole = user.role;
    const userId = user.id;
    const organizacionId = user.organizacion_id;
    
    console.log('👤 [API People] User role:', userRole, 'User ID:', userId);
    console.log('🔍 [API People] Search params:', { search, status, limit, offset, sortBy, sortOrder });

    // Filtrar personas según rol
    let where: any = {
      organizacion_id: organizacionId,
      // Una persona se identifica por NO tener razón social
      razon_social: null
      // Mostrar TODAS las personas (activas e inactivas) en el listado
    };

    // Aplicar filtros según rol
    if (userRole === 'ADMIN' || userRole === 'SUPER_ADMIN') {
      // ADMIN ve todas las personas de la organización
      console.log('🔓 [API People] Admin access - showing all people');
    } else if (userRole === 'LEADER') {
      // LEADER ve solo personas de proyectos donde es líder de equipo
      where.proyectos = {
        some: {
          equipo: {
            OR: [
              { lider_id: userId },
              { manager_id: userId }
            ]
          }
        }
      };
      console.log('👔 [API People] Leader access - filtering by team leadership');
    } else if (userRole === 'MEMBER') {
      // MEMBER ve solo personas de proyectos donde su equipo está asignado
      where.proyectos = {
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
      };
      console.log('👤 [API People] Member access - filtering by team/project assignment');
    } else {
      // Rol no reconocido - sin acceso
      console.log('❌ [API People] Unrecognized role - no access');
      return NextResponse.json({ people: [], totalCount: 0 });
    }

    if (search && search.trim()) {
      where = {
        ...where,
        nombre: { contains: search.trim(), mode: 'insensitive' }
      };
    }

    if (status === 'active') {
      where.activo = true
    } else if (status === 'inactive') {
      where.activo = false
    }

    const [people, totalCount] = await Promise.all([
      prisma.cliente.findMany({
        where,
        select: {
          id: true,
          nombre: true,
          first_name: true,
          last_name: true,
          slug: true,
          descripcion: true,
          email: true,
          phone: true,
          posicion: true, // Position field for personas
          client_type: true,
          activo: true,
          empresa_id: true,
          empresa: {
            select: {
              id: true,
              nombre: true
            }
          },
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
    ])

    // Company associations are now handled via empresa relation

    // Transformar a formato Person del frontend
    const transformedPeople = people.map(person => {
      // Use dedicated first_name/last_name fields if available, fallback to splitting nombre
      const firstName = person.first_name || person.nombre.split(' ')[0] || person.nombre
      const lastName = person.last_name || person.nombre.split(' ').slice(1).join(' ') || ''
      
      // Get position from posicion field for personas
      const position = person.posicion || ''
      
      // Company association via empresa relation
      const company = person.empresa ? {
        id: person.empresa.id,
        name: person.empresa.nombre
      } : null;
      
      return {
        id: person.id,
        firstName,
        lastName,
        position,
        company,
        projects: person._count.proyectos,
        status: person.activo ? 'Activo' : 'Inactivo',
        assignedToCurrentUser: true,
        assignedToCurrentTeam: true,
        email: person.email || '',
        phone: person.phone || '',
        clientType: (person.client_type as 'Recurrente' | 'On-demand') || 'Recurrente',
        projectsList: person.proyectos.map(proyecto => ({
          id: proyecto.id,
          name: proyecto.nombre,
          status: proyecto.estado,
        })),
        assignedTeams: [],
        entityType: 'PERSONA' // Las people siempre son personas (razon_social is null)
      }
    })

    const currentPage = Math.floor(offset / limit) + 1;
    const totalPages = Math.ceil(totalCount / limit);
    const startResult = offset + 1;
    const endResult = Math.min(offset + limit, totalCount);

    console.log(`📊 [API People] Pagination: Page ${currentPage}/${totalPages}, showing ${startResult}-${endResult} of ${totalCount} people`);

    return NextResponse.json({
      success: true,
      people: transformedPeople,
      pagination: {
        total: totalCount,
        limit,
        offset,
        currentPage,
        totalPages,
        hasMore: offset + limit < totalCount,
        hasPrevious: offset > 0,
        startResult,
        endResult,
        // Información útil para el frontend
        resultText: totalCount === 0 
          ? "No se encontraron personas" 
          : `Mostrando ${startResult} a ${endResult} de ${totalCount} persona${totalCount !== 1 ? 's' : ''}`,
        searchApplied: !!search,
        statusFilter: status || 'active',
        sortBy,
        sortOrder,
        // URLs para navegación de páginas
        nextPageUrl: offset + limit < totalCount 
          ? `?limit=${limit}&offset=${offset + limit}&search=${search || ''}&status=${status || ''}&sortBy=${sortBy}&sortOrder=${sortOrder}`
          : null,
        prevPageUrl: offset > 0 
          ? `?limit=${limit}&offset=${Math.max(0, offset - limit)}&search=${search || ''}&status=${status || ''}&sortBy=${sortBy}&sortOrder=${sortOrder}`
          : null
      }
    })

  } catch (error) {
    console.error('Error fetching people:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

// Helper functions for people API

// POST /api/clients/people - Crear nueva persona
export async function POST(request: NextRequest) {
  try {
    const user = await validateApiSession(request);
    
    const organizacionId = user.organizacion_id;

    // Obtener rol del usuario para validación
    const userRole = user.role;
    
    // Solo ADMIN y SUPER_ADMIN pueden crear personas
    if (!['ADMIN', 'SUPER_ADMIN'].includes(userRole)) {
      return NextResponse.json(
        { error: 'Sin permisos para crear personas' },
        { status: 403 }
      );
    }

    const body = await request.json();
    console.log('🔍 [API CreatePerson] Request body received:', JSON.stringify(body, null, 2));
    
    // Esquema de validación para personas
    const createPersonSchema = z.object({
      firstName: z.string().min(1, 'El nombre es requerido'),
      lastName: z.string().min(1, 'El apellido es requerido'),
      email: z.union([
        z.string().regex(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z0-9]{2,}$/, 'Email debe incluir dominio válido (ej: usuario@dominio.com)'), 
        z.literal('')
      ]).optional(),
      phone: z.string().optional(),
      position: z.string().optional(),
      clientType: z.enum(['Recurrente', 'On-demand']).optional(),
      status: z.enum(['Activo', 'Inactivo']).optional(),
      companyId: z.union([z.string().uuid(), z.null()]).optional(), // ID de empresa asociada
    });

    const validatedData = createPersonSchema.parse(body);
    console.log('✅ [API CreatePerson] Validation successful:', JSON.stringify(validatedData, null, 2));

    // Generar nombre completo y slug
    const fullName = `${validatedData.firstName} ${validatedData.lastName}`;
    const baseSlug = fullName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

    let slug = baseSlug;
    let counter = 1;

    while (true) {
      const existingClient = await prisma.cliente.findUnique({
        where: { slug }
      });
      
      if (!existingClient) break;
      
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    // Crear la persona como cliente individual
    const person = await prisma.cliente.create({
      data: {
        nombre: fullName,
        first_name: validatedData.firstName, // Store firstName separately
        last_name: validatedData.lastName,   // Store lastName separately
        slug: slug,
        razon_social: null, // Personas no tienen razón social
        rut: null, // Personas individuales por defecto no tienen RUT empresarial
        email: validatedData.email || null,
        phone: validatedData.phone || null,
        posicion: validatedData.position || null, // Store position in posicion field
        client_type: validatedData.clientType || 'Recurrente',
        empresa_id: validatedData.companyId || null, // Direct company association
        organizacion_id: organizacionId,
        activo: validatedData.status ? validatedData.status === 'Activo' : true,
      }
    });

    return NextResponse.json({
      person: {
        id: person.id,
        firstName: validatedData.firstName,
        lastName: validatedData.lastName,
        name: person.nombre,
        email: validatedData.email,
        phone: validatedData.phone,
        position: validatedData.position,
        clientType: validatedData.clientType || 'Recurrente',
        status: validatedData.status || 'Activo',
        slug: person.slug,
        description: person.descripcion,
        created_at: person.created_at,
        updated_at: person.updated_at,
      }
    }, { status: 201 });

  } catch (error) {
    console.error('Error creating person:', error);
    
    if (error instanceof z.ZodError) {
      console.error('❌ [API CreatePerson] Validation error details:', error.errors);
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