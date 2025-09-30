import { NextRequest, NextResponse } from 'next/server'
import { validateApiSession } from '@/lib/auth/api-auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

// GET /api/clients/companies/[id] - Obtener empresa específica con contactos
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await validateApiSession(request)
    
    // Solo ADMIN y SUPER_ADMIN pueden ver empresas
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para ver empresas' },
        { status: 403 }
      )
    }

    const resolvedParams = await params
    const companyId = resolvedParams.id

    // Obtener empresa con todos los campos necesarios para el formulario
    const company = await prisma.cliente.findFirst({
      where: {
        id: companyId,
        organizacion_id: user.organizacion_id,
        razon_social: { not: null } // Es empresa (activo: true restriction removed)
      },
      select: {
        id: true,
        nombre: true,
        slug: true,
        razon_social: true,
        rut: true,
        descripcion: true,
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
        industry: true,
        logo_url: true,
        activo: true,
        created_at: true,
        updated_at: true,
        proyectos: {
          where: {
            estado: { not: 'cancelled' }
          },
          select: {
            id: true,
            nombre: true,
            estado: true,
            created_at: true
          },
          orderBy: {
            updated_at: 'desc'
          }
        }
      }
    })

    if (!company) {
      return NextResponse.json(
        { error: 'Empresa no encontrada' },
        { status: 404 }
      )
    }

    // Buscar personas asociadas via empresa_id
    const associatedPersonas = await prisma.cliente.findMany({
      where: {
        organizacion_id: user.organizacion_id,
        razon_social: null, // Es persona
        activo: true,
        empresa_id: company.id // Direct association via empresa_id
      },
      select: {
        id: true,
        nombre: true,
        email: true,
        phone: true,
        posicion: true, // Position field for personas
        client_type: true
      }
    })

    const contacts = associatedPersonas.map(persona => ({
      id: persona.id,
      name: persona.nombre,
      position: persona.posicion || 'Sin cargo', // Using posicion field for personas
      email: persona.email, // Now using database field instead of extraction
      phone: persona.phone, // Now using database field instead of extraction
      type: 'associated'
    }))

    // Preparar respuesta de empresa usando campos reales de la base de datos
    const companyData = {
      id: company.id,
      name: company.nombre,
      legalName: company.razon_social,
      rut: company.rut,
      description: company.descripcion,
      status: company.activo ? 'Activo' : 'Inactivo',
      // Campos de contacto
      email: company.email,
      phone: company.phone,
      website: company.website,
      address: company.address,
      industry: company.industry,
      // Campos de contrato y negocio
      currency: company.currency || 'CLP',
      hourlyRate: company.hourly_rate ? parseFloat(company.hourly_rate.toString()) : 0,
      contractType: company.contract_type,
      contractEndDate: company.contract_end_date ? company.contract_end_date.toISOString().split('T')[0] : '',
      isIndefiniteContract: company.contract_type === 'Indefinido',
      clientCommitment: company.client_commitment,
      clientType: company.client_type || 'Recurrente',
      logoUrl: company.logo_url,
      contacts: contacts,
      projects: company.proyectos.map(proyecto => ({
        id: proyecto.id,
        name: proyecto.nombre,
        status: proyecto.estado,
        createdAt: proyecto.created_at.toISOString()
      })),
      contactCount: contacts.length,
      createdAt: company.created_at,
      updatedAt: company.updated_at
    }

    console.log(`✅ [GET /api/clients/companies/${companyId}] Empresa obtenida:`, {
      name: companyData.name,
      contactCount: companyData.contactCount,
      associatedPersonas: contacts.length
    })

    return NextResponse.json({
      success: true,
      company: companyData
    })

  } catch (error) {
    console.error('Error obteniendo empresa:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

// Functions for person extraction from description (still needed for contacts)
function extractFromDescription(description: string, field: string): string {
  if (!description) return ''
  const regex = new RegExp(`${field}: (.*?)(?:\\. [A-Z][a-zA-ZáéíóúÁÉÍÓÚñÑ ]+:|$)`)
  const match = description.match(regex)
  return match ? match[1].trim() : ''
}

// Schema de validación para actualizar empresa
const updateCompanySchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  razon_social: z.string().nullable().optional(),
  rut: z.string().nullable().optional(),
  descripcion: z.string().optional(),
  activo: z.boolean().optional(),
  // Campos adicionales que pueden venir del frontend
  industry: z.string().optional(),
  website: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  isIndefiniteContract: z.boolean().optional(),
  contractEndDate: z.string().optional(),
  clientCommitment: z.string().optional(),
  currency: z.string().optional(),
  hourlyRate: z.number().optional(),
  // Agregar soporte para asociaciones de personas
  contactPeopleIds: z.array(z.string()).optional()
})

// PUT /api/clients/companies/[id] - Actualizar empresa
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateApiSession(request)
    
    // Solo ADMIN y SUPER_ADMIN pueden actualizar empresas
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para actualizar empresas' },
        { status: 403 }
      )
    }

    const resolvedParams = await params
    const companyId = resolvedParams.id
    const body = await request.json()
    
    console.log('📝 [PUT /api/clients/companies] Datos recibidos:', body)

    // Validar los datos
    const validatedData = updateCompanySchema.parse(body)

    // Verificar que la empresa existe y pertenece a la organización
    const existingCompany = await prisma.cliente.findFirst({
      where: {
        id: companyId,
        organizacion_id: user.organizacion_id
      }
    })

    if (!existingCompany) {
      return NextResponse.json(
        { error: 'Empresa no encontrada' },
        { status: 404 }
      )
    }

    // Preparar datos de actualización usando campos reales de la base de datos
    const updateData: any = {
      nombre: validatedData.nombre,
      updated_at: new Date()
    }
    
    // Campos básicos
    if (validatedData.razon_social !== undefined) {
      updateData.razon_social = validatedData.razon_social
    }
    if (validatedData.rut !== undefined) {
      updateData.rut = validatedData.rut
    }
    if (validatedData.descripcion !== undefined) {
      updateData.descripcion = validatedData.descripcion
    }
    
    // Campos de contacto
    if (validatedData.email !== undefined) {
      updateData.email = validatedData.email
    }
    if (validatedData.phone !== undefined) {
      updateData.phone = validatedData.phone
    }
    if (validatedData.website !== undefined) {
      updateData.website = validatedData.website
    }
    if (validatedData.address !== undefined) {
      updateData.address = validatedData.address
    }
    if (validatedData.industry !== undefined) {
      updateData.industry = validatedData.industry
    }
    
    // Campos de contrato y negocio
    if (validatedData.currency !== undefined) {
      updateData.currency = validatedData.currency
    }
    if (validatedData.hourlyRate !== undefined) {
      updateData.hourly_rate = validatedData.hourlyRate
    }
    if (validatedData.clientCommitment !== undefined) {
      updateData.client_commitment = validatedData.clientCommitment
    }
    if (validatedData.contractEndDate !== undefined) {
      updateData.contract_end_date = validatedData.contractEndDate ? new Date(validatedData.contractEndDate) : null
    }
    if (validatedData.isIndefiniteContract !== undefined) {
      updateData.contract_type = validatedData.isIndefiniteContract ? 'Indefinido' : 'Temporal'
    }
    
    if (validatedData.activo !== undefined) {
      updateData.activo = validatedData.activo
    }

    console.log('📝 [PUT /api/clients/companies] Datos a actualizar:', updateData)
    
    // Actualizar la empresa
    const updatedCompany = await prisma.cliente.update({
      where: { id: companyId },
      data: updateData
    })
    
    // Manejar asociaciones de personas si se enviaron contactPeopleIds
    if (validatedData.contactPeopleIds !== undefined) {
      console.log('👥 [PUT /api/clients/companies] Procesando asociaciones de personas:', validatedData.contactPeopleIds)
      
      // Primero, desasociar todas las personas que estaban asociadas a esta empresa
      await prisma.cliente.updateMany({
        where: {
          organizacion_id: user.organizacion_id,
          razon_social: null, // Son personas
          empresa_id: companyId // Asociadas a esta empresa
        },
        data: {
          empresa_id: null, // Desasociar
          updated_at: new Date()
        }
      })
      
      console.log(`🔄 Desasociadas todas las personas de empresa ${existingCompany.nombre}`)
      
      // Luego, asociar las personas seleccionadas
      if (validatedData.contactPeopleIds.length > 0) {
        await prisma.cliente.updateMany({
          where: {
            id: { in: validatedData.contactPeopleIds },
            organizacion_id: user.organizacion_id,
            razon_social: null // Son personas
          },
          data: {
            empresa_id: companyId, // Asociar a esta empresa
            updated_at: new Date()
          }
        })
        
        console.log(`✅ Asociadas ${validatedData.contactPeopleIds.length} personas a empresa ${existingCompany.nombre}`)
      }
    }
    
    console.log('✅ [PUT /api/clients/companies] Empresa actualizada:', {
      id: updatedCompany.id,
      nombre: updatedCompany.nombre,
      activo: updatedCompany.activo
    })

    return NextResponse.json({
      success: true,
      company: {
        id: updatedCompany.id,
        name: updatedCompany.nombre,
        rut: updatedCompany.rut,
        description: updatedCompany.descripcion,
        status: updatedCompany.activo ? 'Activo' : 'Inactivo'
      }
    })

  } catch (error) {
    console.error('Error updating company:', error)
    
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

// DELETE /api/clients/companies/[id] - Eliminar empresa
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateApiSession(request)
    
    // Solo ADMIN y SUPER_ADMIN pueden eliminar empresas
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para eliminar empresas' },
        { status: 403 }
      )
    }

    const resolvedParams = await params
    const companyId = resolvedParams.id

    // Verificar que la empresa existe y pertenece a la organización
    const company = await prisma.cliente.findFirst({
      where: {
        id: companyId,
        organizacion_id: user.organizacion_id
      }
    })

    if (!company) {
      return NextResponse.json(
        { error: 'Empresa no encontrada' },
        { status: 404 }
      )
    }

    // Verificar si la empresa tiene proyectos activos
    const activeProjects = await prisma.proyecto.count({
      where: {
        cliente_id: companyId,
        estado: { not: 'cancelled' }
      }
    })

    if (activeProjects > 0) {
      return NextResponse.json(
        { error: 'No se puede eliminar una empresa con proyectos activos' },
        { status: 400 }
      )
    }

    // Eliminar la empresa (soft delete)
    await prisma.cliente.update({
      where: { id: companyId },
      data: { 
        activo: false,
        updated_at: new Date()
      }
    })

    return NextResponse.json({ 
      success: true,
      message: 'Empresa eliminada correctamente'
    })

  } catch (error) {
    console.error('Error deleting company:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}