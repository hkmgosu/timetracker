import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { validateApiSession } from '@/lib/auth/api-auth'
import { testLogger as log } from '@/lib/test-logger'

/**
 * GET /api/users - Get all users (for admin dropdown)
 * Only accessible by ADMIN and SUPER_ADMIN roles
 */
export async function GET(request: NextRequest) {
  try {
    log.debug('🔄 [API Users] Loading all users for admin dropdown...')

    // Validate user session
    const user = await validateApiSession(request)
    
    // Only admins can access all users
    const userRole = user.role || user.rol || 'MEMBER' // Handle both field names with fallback
    if (!['ADMIN', 'SUPER_ADMIN'].includes(userRole)) {
      log.debug(`❌ [API Users] Access denied for role: ${userRole}`)
      return NextResponse.json(
        { error: 'Sin permisos para ver todos los usuarios' }, 
        { status: 403 }
      )
    }

    log.debug(`✅ [API Users] Admin access granted for user: ${user.nombre}`)

    // Get all active users with team information
    const users = await prisma.usuario.findMany({
      where: {
        organizacion_id: user.organizacion_id,
        activo: true
      },
      select: {
        id: true,
        nombre: true,
        apellido: true,
        email: true,
        rol: true,
        valor_hora: true,
        equipo: {
          select: {
            id: true,
            nombre: true
          }
        }
      },
      orderBy: [
        { nombre: 'asc' },
        { apellido: 'asc' }
      ]
    })

    log.debug(`✅ [API Users] Found ${users.length} active users for admin dropdown`)

    return NextResponse.json(users)

  } catch (error) {
    console.error('❌ [API Users] Error loading users:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}