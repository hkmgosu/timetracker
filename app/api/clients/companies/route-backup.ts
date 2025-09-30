import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession } from '@/lib/auth/api-auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const createCompanySchema = z.object({
  nombre: z.string().min(1, 'El nombre de la empresa es requerido'),
  razon_social: z.string().optional().transform(val => val === '' ? undefined : val),
  rut: z.string().optional().transform(val => val === '' ? undefined : val),
  descripcion: z.string().optional().transform(val => val === '' ? undefined : val),
  industry: z.string().optional().transform(val => val === '' ? undefined : val), // Campo adicional para empresas
  website: z.string().optional().transform(val => {
    // Si es un string vacío o no es una URL válida, devolver undefined
    if (!val || val === '') return undefined;
    try {
      new URL(val);
      return val;
    } catch {
      return undefined;
    }
  }),
  email: z.string().optional().transform(val => {
    // Si es un string vacío, devolver undefined
    if (!val || val === '') return undefined;
    // Usar regex más estricto que requiere dominio válido
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z0-9]{2,}$/;
    if (!emailRegex.test(val)) {
      throw new Error('Email debe incluir dominio válido (ej: usuario@dominio.com)');
    }
    return val;
  }),
  phone: z.string().optional().transform(val => val === '' ? undefined : val),
  address: z.string().optional().transform(val => val === '' ? undefined : val),
  contactPeople: z.array(z.object({
    name: z.string(),
    position: z.string().optional().transform(val => val === '' ? undefined : val),
    email: z.string().optional().transform(val => {
      if (!val || val === '') return undefined;
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z0-9]{2,}$/;
      if (!emailRegex.test(val)) {
        throw new Error('Email debe incluir dominio válido (ej: usuario@dominio.com)');
      }
      return val;
    }),
    phone: z.string().optional().transform(val => val === '' ? undefined : val)
  })).optional(),
  contactPeopleIds: z.array(z.string()).optional(), // IDs de personas independientes a asociar
  // Campos de contrato
  isIndefiniteContract: z.boolean().optional(),
  contractEndDate: z.string().optional().transform(val => val === '' ? undefined : val),
  clientCommitment: z.string().optional().transform(val => val === '' ? undefined : val),
  currency: z.string().optional(),
  hourlyRate: z.number().optional(),
});

// GET /api/clients/companies - Listar solo empresas (clientes con razón social)
export async function GET(request: NextRequest) {
  try {
    // Validate session with new API auth system
    const user = await validateApiSession(request);
    
    console.log('🔍 [API] Authenticated user:', {
      id: user.id,
      email: user.email,
      role: user.role,
      org_id: user.organizacion_id
    });

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');
    const sortBy = searchParams.get('sortBy') || 'updated_at'; // nombre, created_at, updated_at
    const sortOrder = searchParams.get('sortOrder') || 'desc'; // asc, desc

    console.log('👤 [API] User role:', user.role, 'User ID:', user.id);

    // Filtrar empresas según rol
    let where: any = {
      organizacion_id: user.organizacion_id,
      // Una empresa se identifica por tener razón social (nombre legal de la empresa)
      razon_social: { not: null }
    };

    // Aplicar filtros según rol
    if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
      // ADMIN ve todas las empresas de la organización
      console.log('🔓 [API] Admin access - showing all companies');
    } else if (user.role === 'LEADER') {
      // LEADER ve solo empresas de proyectos donde es líder de equipo
      where.proyectos = {
        some: {
          equipo: {
            OR: [
              { lider_id: user.id },
              { manager_id: user.id }
            ]
          }
        }
      };
      console.log('👔 [API] Leader access - filtering by team leadership');
    } else if (user.role === 'MEMBER') {
      // MEMBER ve solo empresas de proyectos donde su equipo está asignado
      where.proyectos = {
        some: {
          OR: [
            // Proyectos donde el usuario está en el equipo asignado
            {
              equipo: {
                usuarios: {
                  some: { id: user.id }
                }
              }
            },
            // Proyectos donde el usuario está como miembro directo
            {
              miembros: {
                some: { usuario_id: user.id }
              }
            }
          ]
        }
      };
      console.log('👤 [API] Member access - filtering by team/project assignment');
    } else {
      // Rol no reconocido - sin acceso
      console.log('❌ [API] Unrecognized role - no access');
      return NextResponse.json({ companies: [], totalCount: 0 });
    }

    if (search) {
      where.AND = [
        {
          OR: [
            { nombre: { contains: search, mode: 'insensitive' } },
            { razon_social: { contains: search, mode: 'insensitive' } },
            { rut: { contains: search, mode: 'insensitive' } },
            { descripcion: { contains: search, mode: 'insensitive' } },
            // Búsqueda en contactos de la empresa
            {
              contacto_empresas: {
                some: {
                  contacto: {
                    OR: [
                      { nombre: { contains: search, mode: 'insensitive' } },
                      { apellido: { contains: search, mode: 'insensitive' } },
                      { email: { contains: search, mode: 'insensitive' } }
                    ]
                  }
                }
              }
            }
          ]
        }
      ];
    }

    // Por defecto mostrar solo activos, a menos que se especifique otro status
    if (status === 'inactive') {
      where.activo = false;
    } else if (status === 'all') {
      // No filtrar por activo
    } else {
      // Por defecto o status === 'active'
      where.activo = true;
    }

    const [companies, totalCount] = await Promise.all([
      prisma.cliente.findMany({
        where,
        select: {
          id: true,
          nombre: true,
          slug: true,
          razon_social: true,
          rut: true,
          descripcion: true,
          industry: true,
          email: true,
          phone: true,
          website: true,
          address: true,
          currency: true,
          hourly_rate: true,
          contract_type: true,
          contract_end_date: true,
          client_commitment: true,
          client_type: true,
          activo: true,
          created_at: true,
          updated_at: true,
          _count: {
            select: {
              proyectos: {
                where: {
                  estado: { not: 'cancelled' }
                }
              },
              contacto_empresas: true,
              personas: true // Count associated people via empresa_id
            }
          },
          contacto_empresas: {
            where: {
              activo: true
            },
            include: {
              contacto: {
                select: {
                  id: true,
                  nombre: true,
                  apellido: true,
                  cargo: true,
                  email: true,
                  telefono: true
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
    ]);

    // Obtener conteo de personas (clientes sin razón social) asociadas a cada empresa
    const companyIds = companies.map(c => c.id);
    const personaCounts = await Promise.all(
      companyIds.map(async (companyId) => {
        const company = companies.find(c => c.id === companyId);
        if (!company) return { companyId, count: 0 };
        
        const count = await prisma.cliente.count({
          where: {
            organizacion_id: user.organizacion_id,
            razon_social: null, // Personas (no empresas)
            activo: true,
            descripcion: {
              contains: `Asociado a empresa: ${company.nombre}`
            }
          }
        });
        
        return { companyId, count };
      })
    );

    // Transformar a formato Company del frontend
    const transformedCompanies = companies.map(company => {
      // Total people count includes both ContactoEmpresa and direct personas via empresa_id
      const totalPeopleCount = company._count.contacto_empresas + company._count.personas;
      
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
        contactPeople: company.contacto_empresas?.map(ce => ({
          id: ce.contacto.id,
          name: `${ce.contacto.nombre} ${ce.contacto.apellido}`,
          position: ce.contacto.cargo || ce.cargo_en_empresa || '',
          email: ce.contacto.email || '',
          phone: ce.contacto.telefono || ''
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
    const totalPages = Math.ceil(totalCount / limit);
    const startResult = offset + 1;
    const endResult = Math.min(offset + limit, totalCount);

    console.log(`📊 [API] Pagination: Page ${currentPage}/${totalPages}, showing ${startResult}-${endResult} of ${totalCount} companies`);

    return NextResponse.json({
      companies: transformedCompanies,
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
          ? "No se encontraron empresas" 
          : `Mostrando ${startResult} a ${endResult} de ${totalCount} empresa${totalCount !== 1 ? 's' : ''}`,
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
    });

  } catch (error) {
    console.error('Error fetching companies:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// POST /api/clients/companies - Crear nueva empresa
export async function POST(request: NextRequest) {
  try {
    const user = await validateApiSession(request);
    
    // Solo ADMIN y SUPER_ADMIN pueden crear empresas
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para crear empresas' },
        { status: 403 }
      );
    }

    const body = await request.json();
    console.log('🔍 [DEBUG] Body received:', JSON.stringify(body, null, 2));
    
    const validatedData = createCompanySchema.parse(body);

    // Generar slug único
    const baseSlug = validatedData.nombre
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

    // Construir descripción con datos adicionales solo si hay información
    let descripcion = validatedData.descripcion || '';
    
    // Agregar información adicional a la descripción solo si hay valores
    const additionalInfo = [];
    if (validatedData.industry && validatedData.industry.trim()) additionalInfo.push(`Industria: ${validatedData.industry}`);
    if (validatedData.website && validatedData.website.trim()) additionalInfo.push(`Website: ${validatedData.website}`);
    if (validatedData.email && validatedData.email.trim()) additionalInfo.push(`Email: ${validatedData.email}`);
    if (validatedData.phone && validatedData.phone.trim()) additionalInfo.push(`Teléfono: ${validatedData.phone}`);
    if (validatedData.address && validatedData.address.trim()) additionalInfo.push(`Dirección: ${validatedData.address}`);
    
    if (additionalInfo.length > 0) {
      descripcion += (descripcion ? '\n\n' : '') + additionalInfo.join('\n');
    }
    
    // Solo establecer descripción si no está vacía
    const finalDescripcion = descripcion.trim() || null;

    // Agregar información de contrato a la descripción si existe
    let contractInfo = '';
    if (validatedData.isIndefiniteContract !== undefined || validatedData.contractEndDate) {
      const contractParts = [];
      if (validatedData.isIndefiniteContract) {
        contractParts.push('Contrato: Indefinido');
      } else if (validatedData.contractEndDate) {
        contractParts.push(`Contrato hasta: ${validatedData.contractEndDate}`);
      }
      if (validatedData.clientCommitment) contractParts.push(`Compromiso: ${validatedData.clientCommitment}`);
      if (validatedData.hourlyRate && validatedData.currency) {
        contractParts.push(`Tarifa: ${validatedData.currency} ${validatedData.hourlyRate}/hr`);
      }
      
      if (contractParts.length > 0) {
        contractInfo = contractParts.join('. ');
      }
    }
    
    // Combinar descripción con información de contrato
    let fullDescription = finalDescripcion;
    if (contractInfo) {
      fullDescription = fullDescription ? `${fullDescription}\n\n${contractInfo}` : contractInfo;
    }

    // Crear empresa usando campos reales de la base de datos
    const newCompany = await prisma.cliente.create({
      data: {
        nombre: validatedData.nombre,
        slug,
        razon_social: validatedData.razon_social || validatedData.nombre,
        rut: validatedData.rut,
        descripcion: validatedData.descripcion,
        // Campos de contacto
        email: validatedData.email,
        phone: validatedData.phone,
        website: validatedData.website,
        address: validatedData.address,
        industry: validatedData.industry,
        // Campos de contrato y negocio
        currency: validatedData.currency || 'CLP',
        hourly_rate: validatedData.hourlyRate,
        client_commitment: validatedData.clientCommitment,
        contract_end_date: validatedData.contractEndDate ? new Date(validatedData.contractEndDate) : null,
        contract_type: validatedData.isIndefiniteContract ? 'Indefinido' : 'Temporal',
        client_type: 'Recurrente', // Default for new companies
        organizacion_id: user.organizacion_id,
        activo: true,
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
      }
    });

    // Crear contactos si se proporcionaron
    let createdContacts = [];
    if (validatedData.contactPeople && validatedData.contactPeople.length > 0) {
      for (const contactPerson of validatedData.contactPeople) {
        const [nombre, ...apellidoParts] = contactPerson.name.split(' ');
        const apellido = apellidoParts.join(' ') || '';
        
        // Primero crear el contacto
        const createdContact = await prisma.contacto.create({
          data: {
            nombre,
            apellido,
            cargo: contactPerson.position,
            email: contactPerson.email,
            telefono: contactPerson.phone,
            organizacion_id: user.organizacion_id,
            activo: true,
          },
          select: {
            id: true,
            nombre: true,
            apellido: true,
            cargo: true,
            email: true,
            telefono: true,
          }
        });
        
        // Luego crear la relación en la tabla pivote
        await prisma.contactoEmpresa.create({
          data: {
            contacto_id: createdContact.id,
            cliente_id: newCompany.id,
            cargo_en_empresa: contactPerson.position,
            activo: true,
          }
        });
        
        createdContacts.push(createdContact);
      }
    }

    // Asociar personas independientes existentes si se proporcionaron
    if (validatedData.contactPeopleIds && validatedData.contactPeopleIds.length > 0) {
      for (const personId of validatedData.contactPeopleIds) {
        // Verificar que la persona existe y es independiente (no tiene empresa asociada)
        const person = await prisma.cliente.findFirst({
          where: {
            id: personId,
            organizacion_id: user.organizacion_id,
            razon_social: null, // Es una persona, no empresa
            activo: true
          },
          select: {
            id: true,
            nombre: true,
            descripcion: true
          }
        });

        if (person) {
          // Extraer información de contacto de la descripción de la persona
          const email = extractEmailFromDescription(person.descripcion || '');
          const phone = extractPhoneFromDescription(person.descripcion || '');
          const position = extractPositionFromDescription(person.descripcion || '');

          // Dividir el nombre completo en nombre y apellido
          const [nombre, ...apellidoParts] = person.nombre.split(' ');
          const apellido = apellidoParts.join(' ') || '';

          // Crear el contacto basado en la persona existente
          const createdContact = await prisma.contacto.create({
            data: {
              nombre,
              apellido,
              cargo: position,
              email: email,
              telefono: phone,
              organizacion_id: user.organizacion_id,
              activo: true,
            },
            select: {
              id: true,
              nombre: true,
              apellido: true,
              cargo: true,
              email: true,
              telefono: true,
            }
          });
          
          // Crear la relación en la tabla pivote
          await prisma.contactoEmpresa.create({
            data: {
              contacto_id: createdContact.id,
              cliente_id: newCompany.id,
              cargo_en_empresa: position,
              activo: true,
            }
          });

          // Actualizar la persona para asociarla a la empresa
          // Actualizamos la descripción para indicar la asociación
          let updatedDescription = person.descripcion || '';
          if (!updatedDescription.includes('Asociado a empresa:')) {
            updatedDescription += `\n\nAsociado a empresa: ${newCompany.nombre}`;
          }
          
          await prisma.cliente.update({
            where: { id: personId },
            data: {
              descripcion: updatedDescription
            }
          });

          createdContacts.push(createdContact);
        }
      }
    }

    // Transformar para el frontend
    const transformedCompany = {
      id: newCompany.id, // Usar UUID string directamente
      name: newCompany.nombre,
      industry: validatedData.industry || 'No especificada',
      rut: newCompany.rut,
      projects: 0,
      people: createdContacts.length,
      status: 'Activo',
      assignedToCurrentUser: true,
      assignedToCurrentTeam: true,
      website: validatedData.website || '',
      email: validatedData.email || '',
      phone: validatedData.phone || '',
      address: validatedData.address || '',
      description: newCompany.descripcion || '',
      clientType: 'On-demand',
      contactPeople: createdContacts.map(contacto => ({
        id: contacto.id,
        name: `${contacto.nombre} ${contacto.apellido}`,
        position: contacto.cargo || '',
        email: contacto.email || '',
        phone: contacto.telefono || '',
      })),
      projectsList: [],
      assignedTeams: [],
      created_at: newCompany.created_at,
      updated_at: newCompany.updated_at,
    };

    return NextResponse.json({
      company: transformedCompany,
      message: 'Empresa creada exitosamente'
    }, { status: 201 });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Datos de entrada inválidos', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error creating company:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// Funciones auxiliares para extraer información de la descripción
function extractIndustryFromDescription(description: string): string {
  const industryMatch = description.match(/Industria:\s*(.*?)(?:\.\s[A-Z][a-zA-ZáéíóúÁÉÍÓÚñÑ ]+:|$)/i);
  return industryMatch ? industryMatch[1].trim() : 'No especificada';
}

function extractWebsiteFromDescription(description: string): string {
  const websiteMatch = description.match(/Website:\s*(.*?)(?:\.\s[A-Z][a-zA-ZáéíóúÁÉÍÓÚñÑ ]+:|$)/i);
  return websiteMatch ? websiteMatch[1].trim() : '';
}

function extractEmailFromDescription(description: string): string {
  const emailMatch = description.match(/Email:\s*([^\n]*?)(?:\n|$)/i);
  return emailMatch ? emailMatch[1].trim() : '';
}

function extractPhoneFromDescription(description: string): string {
  const phoneMatch = description.match(/Teléfono:\s*(.*?)(?:\.\s[A-Z][a-zA-ZáéíóúÁÉÍÓÚñÑ ]+:|$)/i);
  return phoneMatch ? phoneMatch[1].trim() : '';
}

function extractAddressFromDescription(description: string): string {
  const addressMatch = description.match(/Dirección:\s*(.*?)(?:\.\s[A-Z][a-zA-ZáéíóúÁÉÍÓÚñÑ ]+:|$)/i);
  return addressMatch ? addressMatch[1].trim() : '';
}

function extractPositionFromDescription(description: string): string {
  // Buscar patrones comunes de cargos
  const positions = [
    'Gerente de Tecnología', 'Directora de Proyectos', 'Gerente de Operaciones',
    'CFO', 'CEO', 'CTO', 'Director', 'Gerente', 'Consultor', 'Freelancer',
    'Desarrollador', 'Diseñador', 'Analista', 'Coordinador'
  ]
  
  for (const position of positions) {
    if (description.toLowerCase().includes(position.toLowerCase())) {
      return position
    }
  }
  
  return ''
}