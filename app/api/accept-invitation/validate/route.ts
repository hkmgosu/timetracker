import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const token = searchParams.get('token')

    if (!token) {
      return NextResponse.json(
        { error: 'Token de invitación requerido' },
        { status: 400 }
      )
    }

    console.log('🔍 Validating invitation token:', token)

    // Find user by invitation token
    const user = await prisma.usuario.findUnique({
      where: { invitation_token: token },
      include: {
        equipo: true,
        organizacion: true
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'Token de invitación no válido' },
        { status: 404 }
      )
    }

    // Check if invitation has expired
    const now = new Date()
    const isExpired = user.invitation_expires ? user.invitation_expires < now : false
    
    // Check if user is already active
    const isAlreadyActive = user.activo

    if (isAlreadyActive) {
      return NextResponse.json(
        { error: 'Esta invitación ya ha sido aceptada' },
        { status: 400 }
      )
    }

    // Get inviter information
    const inviter = user.invited_by ? await prisma.usuario.findUnique({
      where: { id: user.invited_by },
      select: { nombre: true, apellido: true }
    }) : null

    console.log('✅ Invitation validated:', {
      userId: user.id,
      email: user.email,
      isExpired,
      isAlreadyActive
    })

    return NextResponse.json({
      invitation: {
        id: user.id,
        firstName: user.nombre,
        lastName: user.apellido,
        email: user.email,
        teamName: user.equipo?.nombre || 'Sin equipo',
        role: user.rol,
        inviterName: inviter ? `${inviter.nombre} ${inviter.apellido}` : 'Administrador',
        isValid: !isExpired && !isAlreadyActive,
        isExpired,
        isAlreadyActive
      }
    })

  } catch (error) {
    console.error('❌ Error validating invitation:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}