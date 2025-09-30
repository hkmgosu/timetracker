import { NextRequest, NextResponse } from 'next/server'
import { validateApiSession } from '@/lib/auth/api-auth'
import { prisma } from '@/lib/prisma'
import { sendTeamInvitationEmail, sendTeamAssignmentEmail } from '@/lib/email'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

// Schema for team invitation request
const invitationSchema = z.object({
  firstName: z.string().min(1, 'Nombre es requerido'),
  lastName: z.string().min(1, 'Apellido es requerido'),
  email: z.string().email('Email inválido'),
  phone: z.string().optional(),
  role: z.enum(['MEMBER', 'LEADER'], { required_error: 'Rol es requerido' }),
  teamId: z.string().uuid('Team ID inválido'),
  teamName: z.string().min(1, 'Nombre del equipo es requerido'),
  // Additional fields
  birthDate: z.string().optional(),
  joinDate: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  nationality: z.string().optional(),
  emergencyContact: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    // Validate user session and permissions
    const user = await validateApiSession(request)
    if (!['ADMIN', 'SUPER_ADMIN', 'LEADER'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Sin permisos para invitar miembros al equipo' },
        { status: 403 }
      )
    }

    // Parse and validate request body
    const body = await request.json()
    const validatedData = invitationSchema.parse(body)

    console.log('📧 Processing team invitation request:', {
      email: validatedData.email,
      teamName: validatedData.teamName,
      role: validatedData.role,
      inviter: user.email
    })

    // Verify team exists FIRST before doing anything else
    const team = await prisma.equipo.findUnique({
      where: { id: validatedData.teamId }
    })

    if (!team) {
      return NextResponse.json(
        { error: 'Equipo no encontrado' },
        { status: 404 }
      )
    }

    // Check if user has permission to invite to this team
    if (user.role === 'LEADER') {
      // Leaders can only invite to teams they lead or are members of
      if (user.equipo_id !== validatedData.teamId && team.lider_id !== user.id) {
        return NextResponse.json(
          { error: 'Solo puedes invitar miembros a equipos que lideras o en los que participas' },
          { status: 403 }
        )
      }
    }

    // Check if user already exists
    const existingUser = await prisma.usuario.findUnique({
      where: { email: validatedData.email }
    })

    let finalUser

    if (existingUser) {
      // User exists - check if they're already ACTIVE in another team
      if (existingUser.equipo_id &&
          existingUser.equipo_id !== validatedData.teamId &&
          existingUser.activo) {
        return NextResponse.json(
          { error: 'Este usuario ya pertenece a otro equipo' },
          { status: 400 }
        )
      }

      // Check if user needs invitation (inactive user regardless of team)
      const needsInvitation = !existingUser.activo

      let updateData: any = {
        equipo: { connect: { id: validatedData.teamId } },
        rol: validatedData.role,
        nombre: validatedData.firstName, // Always update name
        apellido: validatedData.lastName, // Always update last name
        telefono: validatedData.phone || existingUser.telefono,
        fecha_nacimiento: validatedData.birthDate ? new Date(validatedData.birthDate) : existingUser.fecha_nacimiento,
        fecha_ingreso: validatedData.joinDate ? new Date(validatedData.joinDate) : existingUser.fecha_ingreso,
        direccion: validatedData.address || existingUser.direccion,
        ciudad: validatedData.city || existingUser.ciudad,
        pais: validatedData.country || existingUser.pais,
        nacionalidad: validatedData.nationality || existingUser.nacionalidad,
        contacto_emergencia: validatedData.emergencyContact || existingUser.contacto_emergencia,
        updated_at: new Date()
      }

      // If user needs invitation, generate token and keep inactive until acceptance
      if (needsInvitation) {
        const invitationToken = Math.random().toString(36).substring(2) + Date.now().toString(36)
        const invitationExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
        
        updateData = {
          ...updateData,
          invitation_token: invitationToken,
          invitation_expires: invitationExpires,
          invited_by: user.id,
          activo: false // Keep inactive until they accept
        }
      } else {
        // User already has access, just activate
        updateData.activo = true
      }

      // User exists but not in any team or in the same team - update their team assignment
      finalUser = await prisma.usuario.update({
        where: { id: existingUser.id },
        data: updateData
      })

      console.log('✅ Existing user added to team:', {
        userId: finalUser.id,
        email: finalUser.email,
        teamId: validatedData.teamId,
        needsInvitation
      })

    } else {
      // Generate temporary password for the new user
      const tempPassword = Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8)
      const hashedPassword = await bcrypt.hash(tempPassword, 12)

      // Generate invitation token (expires in 7 days)
      const invitationToken = Math.random().toString(36).substring(2) + Date.now().toString(36)
      const invitationExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

      // Create the new user with pending status
      finalUser = await prisma.usuario.create({
        data: {
          nombre: validatedData.firstName,
          apellido: validatedData.lastName,
          email: validatedData.email,
          username: validatedData.email, // Use email as username initially
          password_hash: hashedPassword,
          rol: validatedData.role,
          organizacion: { connect: { id: user.organizacion_id } }, // Same organization as inviter
          equipo: { connect: { id: validatedData.teamId } }, // Assign to team directly
          activo: false, // User is inactive until they accept invitation
          invitation_token: invitationToken,
          invitation_expires: invitationExpires,
          invited_by: user.id,
          dias_laborables: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], // Default working days
          // Personal information from form
          telefono: validatedData.phone || null,
          fecha_nacimiento: validatedData.birthDate ? new Date(validatedData.birthDate) : null,
          fecha_ingreso: validatedData.joinDate ? new Date(validatedData.joinDate) : new Date(),
          direccion: validatedData.address || null,
          ciudad: validatedData.city || null,
          pais: validatedData.country || null,
          nacionalidad: validatedData.nationality || null,
          contacto_emergencia: validatedData.emergencyContact || null,
        }
      })

      console.log('✅ New user created and added to team:', {
        newUserId: finalUser.id,
        email: finalUser.email,
        teamId: validatedData.teamId
      })
    }

    // Always send email - different types based on user status
    const inviterName = user.nombre && user.apellido 
      ? `${user.nombre} ${user.apellido}`
      : user.email || 'Administrador'
    
    if (existingUser) {
      const needsInvitation = !existingUser.equipo_id && !existingUser.activo
      
      if (needsInvitation) {
        // User exists but needs invitation (no team + inactive) - send invitation email
        const acceptUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/accept-invitation?token=${finalUser.invitation_token}`
        
        await sendTeamInvitationEmail({
          to: validatedData.email,
          userName: `${validatedData.firstName} ${validatedData.lastName}`,
          teamName: validatedData.teamName,
          inviterName,
          acceptUrl,
          userRole: validatedData.role,
        })

        console.log('✅ Team invitation sent to existing user:', {
          userId: finalUser.id,
          email: validatedData.email,
          token: finalUser.invitation_token
        })
      } else {
        // User exists and has access - send assignment notification email (no password logic)
        const isNewAssignment = !existingUser.equipo_id
        
        await sendTeamAssignmentEmail({
          to: validatedData.email,
          userName: `${validatedData.firstName} ${validatedData.lastName}`,
          teamName: validatedData.teamName,
          inviterName,
          userRole: validatedData.role,
          isNewAssignment
        })

        console.log('✅ Team assignment notification sent:', {
          userId: finalUser.id,
          email: validatedData.email,
          assignmentType: isNewAssignment ? 'new' : 'transfer'
        })
      }
    } else {
      // New user - send invitation email with password setup
      const acceptUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/accept-invitation?token=${finalUser.invitation_token}`
      
      await sendTeamInvitationEmail({
        to: validatedData.email,
        userName: `${validatedData.firstName} ${validatedData.lastName}`,
        teamName: validatedData.teamName,
        inviterName,
        acceptUrl,
        userRole: validatedData.role,
      })

      console.log('✅ Team invitation sent to new user:', {
        newUserId: finalUser.id,
        email: validatedData.email,
        token: finalUser.invitation_token
      })
    }

    // Determine message and status based on the scenario
    let message: string
    let status: string
    
    if (existingUser) {
      const needsInvitation = !existingUser.equipo_id && !existingUser.activo
      if (needsInvitation) {
        message = 'Invitación enviada exitosamente'
        status = 'pending'
      } else {
        const isNewAssignment = !existingUser.equipo_id
        message = `Usuario ${isNewAssignment ? 'asignado' : 'transferido'} al equipo ${validatedData.teamName} exitosamente. Email de notificación enviado.`
        status = 'active'
      }
    } else {
      message = 'Invitación enviada exitosamente'
      status = 'pending'
    }

    return NextResponse.json({
      success: true,
      message,
      user: {
        id: finalUser.id,
        email: finalUser.email,
        name: `${finalUser.nombre} ${finalUser.apellido}`,
        role: finalUser.rol,
        status
      }
    })

  } catch (error) {
    console.error('❌ Error processing team invitation:', error)
    console.error('❌ Full error details:', {
      name: error instanceof Error ? error.name : 'Unknown',
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    })

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: error.errors },
        { status: 400 }
      )
    }

    if (error instanceof Error && error.message.includes('No se pudo enviar')) {
      return NextResponse.json(
        { error: 'Error al enviar el correo de invitación' },
        { status: 500 }
      )
    }

    return NextResponse.json(
      {
        error: 'Error interno del servidor',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}