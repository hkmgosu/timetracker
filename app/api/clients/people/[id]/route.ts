import { NextRequest, NextResponse } from 'next/server'
import { validateApiSession } from '@/lib/auth/api-auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

// Esquema de validación para actualizar persona
const updatePersonSchema = z.object({
  firstName: z.string().min(1, 'El nombre es requerido').optional(),
  lastName: z.string().min(1, 'El apellido es requerido').optional(),
  email: z.union([z.string().email('Email inválido'), z.literal('')]).optional().nullable(),
  phone: z.string().optional().nullable(),
  position: z.string().optional().nullable(),
  clientType: z.enum(['Recurrente', 'On-demand']).optional(),
  status: z.enum(['Activo', 'Inactivo']).optional(),
  companyId: z.union([z.string().uuid(), z.null(), z.object({}).passthrough()]).optional().transform(val => {
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      return val.id || null
    }
    return val
  }), // ID de empresa asociada
})

// PUT /api/clients/people/[id] - Actualizar persona
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await validateApiSession(request)
    
    // Solo ADMIN y SUPER_ADMIN pueden actualizar personas
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para actualizar personas' },
        { status: 403 }
      )
    }

    const resolvedParams = await params
    const { id: personId } = resolvedParams

    // Verificar que la persona existe y pertenece a la organización
    const existingPerson = await prisma.cliente.findFirst({
      where: {
        id: personId,
        organizacion_id: user.organizacion_id,
        // Verificar que es una persona (no empresa)
        razon_social: null
      }
    })

    if (!existingPerson) {
      return NextResponse.json(
        { error: 'Persona no encontrada' },
        { status: 404 }
      )
    }

    // Validar y procesar los datos
    const body = await request.json()
    console.log('📝 [PUT /api/clients/people] Datos recibidos:', JSON.stringify(body, null, 2))
    
    const validatedData = updatePersonSchema.parse(body)

    // Preparar datos para actualización
    const updateData: any = {};

    // Si se actualizan nombre o apellido, actualizar campos separados y nombre completo
    if (validatedData.firstName !== undefined || validatedData.lastName !== undefined) {
      // Obtener valores actuales de los campos separados si existen, sino del nombre completo
      const currentFirstName = existingPerson.first_name || existingPerson.nombre.split(' ')[0] || ''
      const currentLastName = existingPerson.last_name || existingPerson.nombre.split(' ').slice(1).join(' ') || ''
      
      // Usar los valores del formulario si se proporcionan, sino mantener los actuales
      const newFirstName = validatedData.firstName !== undefined ? validatedData.firstName : currentFirstName
      const newLastName = validatedData.lastName !== undefined ? validatedData.lastName : currentLastName
      const fullName = `${newFirstName} ${newLastName}`.trim()
      
      console.log(`📝 [PUT] Name update: "${currentFirstName}" + "${currentLastName}" → "${newFirstName}" + "${newLastName}" = "${fullName}"`)
      
      // Actualizar campos separados y nombre completo
      updateData.first_name = newFirstName
      updateData.last_name = newLastName
      updateData.nombre = fullName

      // Generar nuevo slug si cambió el nombre
      if (fullName !== existingPerson.nombre) {
        const baseSlug = fullName
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '')

        let slug = baseSlug
        let counter = 1

        while (true) {
          const existingSlug = await prisma.cliente.findFirst({
            where: { 
              slug,
              id: { not: personId } // Excluir la persona actual
            }
          })
          
          if (!existingSlug) break
          
          slug = `${baseSlug}-${counter}`
          counter++
        }

        updateData.slug = slug
      }
    }

    // Store fields in proper database columns
    if (validatedData.email !== undefined) {
      updateData.email = validatedData.email || null
    }
    
    if (validatedData.phone !== undefined) {
      updateData.phone = validatedData.phone || null
    }
    
    if (validatedData.clientType !== undefined) {
      updateData.client_type = validatedData.clientType
    }
    
    // Store position in posicion field for personas
    if (validatedData.position !== undefined) {
      updateData.posicion = validatedData.position || null
    }
    
    // Note: For person-company associations, we now use the empresa_id field directly
    // The companyId in the form is saved to empresa_id field
    
    // Actualizar estado activo/inactivo
    if (validatedData.status !== undefined) {
      updateData.activo = validatedData.status === 'Activo'
    }

    // Handle company association via empresa_id
    if (validatedData.companyId !== undefined) {
      updateData.empresa_id = validatedData.companyId
      console.log(`✅ Setting empresa_id: ${validatedData.companyId || 'null'}`)
    }

    // Actualizar en la base de datos
    const updatedPerson = await prisma.cliente.update({
      where: { id: personId },
      data: {
        ...updateData,
        updated_at: new Date()
      },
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
            proyectos: true
          }
        }
      }
    })

    // Transformar para el frontend
    const transformed = {
      id: updatedPerson.id,
      firstName: updatedPerson.first_name || updatedPerson.nombre.split(' ')[0] || '',
      lastName: updatedPerson.last_name || updatedPerson.nombre.split(' ').slice(1).join(' ') || '',
      email: updatedPerson.email || '',
      phone: updatedPerson.phone || '',
      position: updatedPerson.posicion || '', // Position field for personas
      clientType: (updatedPerson.client_type as 'Recurrente' | 'On-demand') || 'Recurrente',
      status: updatedPerson.activo ? 'Activo' : 'Inactivo',
      companyId: updatedPerson.empresa_id,
      company: updatedPerson.empresa ? {
        id: updatedPerson.empresa.id,
        name: updatedPerson.empresa.nombre
      } : null,
      projects: updatedPerson._count.proyectos,
      createdAt: updatedPerson.created_at.toISOString(),
      updatedAt: updatedPerson.updated_at.toISOString(),
      entityType: 'PERSONA' // Las people siempre son personas (razon_social is null)
    }

    console.log('✅ [PUT /api/clients/people] Persona actualizada exitosamente:', JSON.stringify(transformed, null, 2))
    
    return NextResponse.json({
      success: true,
      data: transformed,
      message: 'Persona actualizada exitosamente'
    })

  } catch (error) {
    console.error('Error updating person:', error)
    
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


// DELETE /api/clients/people/[id] - Eliminar persona
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await validateApiSession(request)
    
    // Solo ADMIN y SUPER_ADMIN pueden eliminar personas
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para eliminar personas' },
        { status: 403 }
      )
    }

    const resolvedParams = await params
    const { id: personId } = resolvedParams

    // Verificar que la persona existe y pertenece a la organización
    const person = await prisma.cliente.findFirst({
      where: {
        id: personId,
        organizacion_id: user.organizacion_id,
        // Verificar que es una persona (no empresa)
        razon_social: null
      }
    })

    if (!person) {
      return NextResponse.json(
        { error: 'Persona no encontrada' },
        { status: 404 }
      )
    }

    // Verificar si la persona tiene proyectos activos
    const activeProjects = await prisma.proyecto.count({
      where: {
        cliente_id: personId,
        estado: { not: 'cancelled' }
      }
    })

    if (activeProjects > 0) {
      return NextResponse.json(
        { error: 'No se puede eliminar una persona con proyectos activos' },
        { status: 400 }
      )
    }

    // Eliminar la persona (soft delete)
    await prisma.cliente.update({
      where: { id: personId },
      data: { 
        activo: false,
        updated_at: new Date()
      }
    })

    return NextResponse.json({ 
      success: true,
      message: 'Persona eliminada correctamente'
    })

  } catch (error) {
    console.error('Error deleting person:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}