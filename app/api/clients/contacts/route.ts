import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const createContactSchema = z.object({
  nombre: z.string().min(1, 'Nombre es requerido'),
  apellido: z.string().min(1, 'Apellido es requerido'),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  telefono: z.string().optional(),
  cargo: z.string().optional(),
  tipo_contacto: z.string().optional(),
  activo: z.boolean().default(true)
})

// GET /api/clients/contacts - Listar todos los contactos
export async function GET(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.organizacion_id) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const companyId = searchParams.get('company_id')

    // Si se especifica company_id, filtrar por esa empresa
    const contacts = await prisma.contacto.findMany({
      where: {
        organizacion_id: session.user.organizacion_id,
        activo: true,
        ...(companyId && {
          contacto_empresas: {
            some: {
              cliente_id: companyId,
              activo: true
            }
          }
        })
      },
      include: {
        contacto_empresas: {
          where: { activo: true },
          include: {
            cliente: {
              select: {
                id: true,
                nombre: true
              }
            }
          }
        }
      },
      orderBy: [
        { nombre: 'asc' },
        { apellido: 'asc' }
      ]
    })

    // Transformar para el frontend manteniendo compatibilidad con Person interface
    const transformedContacts = contacts.map(contact => ({
      id: contact.id,
      firstName: contact.nombre,
      lastName: contact.apellido,
      position: contact.cargo || '',
      company: contact.contacto_empresas.length > 0 
        ? { 
            id: contact.contacto_empresas[0].cliente.id, 
            name: contact.contacto_empresas[0].cliente.nombre 
          }
        : null,
      projects: 0, // Por ahora
      status: contact.activo ? 'Activo' : 'Inactivo',
      assignedToCurrentUser: true,
      assignedToCurrentTeam: true,
      email: contact.email || '',
      phone: contact.telefono || '',
      clientType: contact.tipo_contacto as any || undefined,
      projectsList: [],
      assignedTeams: []
    }))

    return NextResponse.json({
      success: true,
      people: transformedContacts // Mantener 'people' por compatibilidad
    })

  } catch (error) {
    console.error('Error fetching contacts:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

// POST /api/clients/contacts - Crear nuevo contacto
export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.organizacion_id) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const { cliente_id, ...contactData } = body
    const validatedData = createContactSchema.parse(contactData)

    // Crear el contacto
    const contact = await prisma.contacto.create({
      data: {
        ...validatedData,
        organizacion_id: session.user.organizacion_id
      }
    })

    // Si se proporciona cliente_id, crear la relación en la tabla pivote
    if (cliente_id) {
      await prisma.contactoEmpresa.create({
        data: {
          contacto_id: contact.id,
          cliente_id: cliente_id,
          cargo_en_empresa: validatedData.cargo,
          activo: true
        }
      })
    }

    return NextResponse.json({
      success: true,
      contact: {
        id: contact.id,
        nombre: contact.nombre,
        apellido: contact.apellido,
        email: contact.email || undefined,
        telefono: contact.telefono || undefined,
        cargo: contact.cargo || undefined,
        tipo_contacto: contact.tipo_contacto || undefined,
        activo: contact.activo
      }
    }, { status: 201 })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error creating contact:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}