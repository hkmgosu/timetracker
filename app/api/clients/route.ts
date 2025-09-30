import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Esquemas de validación
const createClientSchema = z.object({
  nombre: z.string().min(1, 'El nombre es requerido'),
  razon_social: z.string().optional(),
  rut: z.string().optional(),
  descripcion: z.string().optional(),
});

const updateClientSchema = createClientSchema.partial();

// GET /api/clients - Listar clientes de la organización
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.organizacion_id) {
      return NextResponse.json(
        { error: 'No autorizado' }, 
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const status = searchParams.get('status'); // 'active' | 'inactive'
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    // Construir filtros
    const where: any = {
      organizacion_id: session.user.organizacion_id,
    };

    if (search) {
      where.OR = [
        { nombre: { contains: search, mode: 'insensitive' } },
        { razon_social: { contains: search, mode: 'insensitive' } },
        { rut: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (status === 'active') {
      where.activo = true;
    } else if (status === 'inactive') {
      where.activo = false;
    }

    // Consultar clientes con proyectos relacionados
    const [clients, totalCount] = await Promise.all([
      prisma.cliente.findMany({
        where,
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
                  // Solo contar proyectos activos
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
            take: 5, // Solo los primeros 5 proyectos
          }
        },
        orderBy: [
          { activo: 'desc' }, // Activos primero
          { updated_at: 'desc' }
        ],
        take: limit,
        skip: offset,
      }),
      prisma.cliente.count({ where })
    ]);

    // Transformar datos para el frontend
    const transformedClients = clients.map(client => ({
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
      })),
      created_at: client.created_at,
      updated_at: client.updated_at,
    }));

    return NextResponse.json({
      clients: transformedClients,
      pagination: {
        total: totalCount,
        limit,
        offset,
        hasMore: offset + limit < totalCount
      }
    });

  } catch (error) {
    console.error('Error fetching clients:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// POST /api/clients - Crear nuevo cliente
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.organizacion_id) {
      return NextResponse.json(
        { error: 'No autorizado' }, 
        { status: 401 }
      );
    }

    // Solo ADMIN y SUPER_ADMIN pueden crear clientes
    if (!['ADMIN', 'SUPER_ADMIN'].includes(session.user.rol)) {
      return NextResponse.json(
        { error: 'Sin permisos para crear clientes' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validatedData = createClientSchema.parse(body);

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
      const existingClient = await prisma.cliente.findUnique({
        where: { slug }
      });
      
      if (!existingClient) break;
      
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    // Crear cliente
    const newClient = await prisma.cliente.create({
      data: {
        nombre: validatedData.nombre,
        slug,
        razon_social: validatedData.razon_social,
        rut: validatedData.rut,
        descripcion: validatedData.descripcion,
        organizacion_id: session.user.organizacion_id,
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
        _count: {
          select: {
            proyectos: true
          }
        }
      }
    });

    // Transformar para el frontend
    const transformedClient = {
      id: newClient.id,
      name: newClient.nombre,
      slug: newClient.slug,
      razon_social: newClient.razon_social,
      rut: newClient.rut,
      description: newClient.descripcion,
      status: newClient.activo ? 'Activo' : 'Inactivo',
      projects: newClient._count.proyectos,
      projectsList: [],
      created_at: newClient.created_at,
      updated_at: newClient.updated_at,
    };

    return NextResponse.json({
      client: transformedClient,
      message: 'Cliente creado exitosamente'
    }, { status: 201 });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Datos de entrada inválidos', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error creating client:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}