import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const acceptInvitationSchema = z.object({
  token: z.string().min(1, 'Token es requerido'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = acceptInvitationSchema.parse(body)

    console.log('🎯 Processing invitation acceptance:', {
      token: validatedData.token.substring(0, 10) + '...'
    })

    // Find user by invitation token
    const user = await prisma.usuario.findUnique({
      where: { invitation_token: validatedData.token },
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
    
    if (isExpired) {
      return NextResponse.json(
        { error: 'Esta invitación ha expirado' },
        { status: 400 }
      )
    }

    // Check if user is already active
    if (user.activo) {
      return NextResponse.json(
        { error: 'Esta invitación ya ha sido aceptada' },
        { status: 400 }
      )
    }

    // Hash the new password
    const hashedPassword = await bcrypt.hash(validatedData.password, 12)

    // Activate user and clear invitation data
    const updatedUser = await prisma.usuario.update({
      where: { id: user.id },
      data: {
        password_hash: hashedPassword,
        activo: true,
        email_verificado: true,
        invitation_token: null,
        invitation_expires: null,
        ultimo_login: new Date(),
        updated_at: new Date(),
      }
    })

    console.log('✅ Invitation accepted successfully:', {
      userId: updatedUser.id,
      email: updatedUser.email,
      teamName: user.equipo?.nombre
    })

    return NextResponse.json({
      success: true,
      message: 'Invitación aceptada exitosamente',
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: `${updatedUser.nombre} ${updatedUser.apellido}`,
        role: updatedUser.rol,
        teamName: user.equipo?.nombre || 'Sin equipo'
      }
    })

  } catch (error) {
    console.error('❌ Error accepting invitation:', error)
    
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