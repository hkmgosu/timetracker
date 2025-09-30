import { NextRequest, NextResponse } from 'next/server'
import { validateApiSession } from '@/lib/auth/api-auth'
import { prisma } from '@/lib/prisma'

// GET /api/clients/people/independent - Obtener personas independientes (sin empresa asociada)
export async function GET(request: NextRequest) {
  try {
    const user = await validateApiSession(request)
    
    // Solo ADMIN y SUPER_ADMIN pueden ver personas
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para ver personas' },
        { status: 403 }
      )
    }

    // Buscar personas que NO tienen asociación con empresa
    const independentPersonas = await prisma.cliente.findMany({
      where: {
        organizacion_id: user.organizacion_id,
        razon_social: null, // Es persona (no empresa)
        activo: true,
        OR: [
          { descripcion: null }, // Sin descripción
          { 
            descripcion: { 
              not: { contains: 'Asociado a empresa:' } // No contiene asociación
            } 
          }
        ]
      },
      select: {
        id: true,
        nombre: true,
        email: true,
        telefono: true,
        descripcion: true,
        created_at: true
      },
      orderBy: {
        nombre: 'asc'
      }
    })

    // Mapear personas para el dropdown del formulario
    const formattedPersonas = independentPersonas.map(persona => {
      // Extraer campos adicionales de la descripción
      const email = extractFromDescription(persona.descripcion || '', 'Email')
      const phone = extractFromDescription(persona.descripcion || '', 'Teléfono')
      const position = extractFromDescription(persona.descripcion || '', 'Cargo')
      
      return {
        id: persona.id,
        firstName: persona.nombre?.split(' ')[0] || '',
        lastName: persona.nombre?.split(' ').slice(1).join(' ') || '',
        email: email,
        phone: phone,
        position: position || 'Sin cargo',
        status: 'Activo',
        clientType: 'Persona' as const,
        isIndependent: true
      }
    })

    console.log(`✅ [GET /api/clients/people/independent] ${formattedPersonas.length} personas independientes encontradas`)

    return NextResponse.json({
      success: true,
      people: formattedPersonas,
      count: formattedPersonas.length
    })

  } catch (error) {
    console.error('Error obteniendo personas independientes:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

// Función auxiliar para extraer campos de la descripción
function extractFromDescription(description: string, field: string): string {
  if (!description) return ''
  const regex = new RegExp(`${field}: (.*?)(?:\\. (?:[A-Z]|Contrato)|$)`)
  const match = description.match(regex)
  return match ? match[1].trim() : ''
}