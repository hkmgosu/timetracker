import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { validateApiSession } from '@/lib/auth/api-auth'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Validate user session
    const user = await validateApiSession(request)
    if (!user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    // Get user ID from params
    const resolvedParams = await params
    const { id } = resolvedParams
    
    // Get request body
    const body = await request.json()
    const { 
      nombre, 
      apellido, 
      email, 
      telefono,
      posicion, 
      valor_hora, 
      horas_semanales,
      rol,
      salario,
      direccion,
      ciudad,
      pais,
      nacionalidad,
      contacto_emergencia,
      fecha_nacimiento,
      fecha_ingreso,
      dias_laborables
    } = body

    // Check permissions - users can edit themselves, or admins can edit anyone
    const isOwnProfile = user.id === id
    const canEditOthers = ['ADMIN', 'SUPER_ADMIN'].includes(user.role)
    
    if (!isOwnProfile && !canEditOthers) {
      return NextResponse.json({ error: 'Sin permisos para editar este usuario' }, { status: 403 })
    }

    // Validate required fields
    if (!nombre || !apellido || !email) {
      return NextResponse.json({ 
        error: 'Nombre, apellido y email son requeridos' 
      }, { status: 400 })
    }

    // Update user
    const updatedUser = await prisma.usuario.update({
      where: { 
        id: id,
        organizacion_id: user.organizacion_id, // Ensure same organization
      },
      data: {
        nombre,
        apellido,
        email,
        posicion,
        valor_hora: valor_hora ? parseFloat(valor_hora) : null,
        horas_semanales: horas_semanales ? parseInt(horas_semanales) : null,
        // Only update rol if user has permission and it's provided
        ...(canEditOthers && rol && { rol }),
        ...(salario && { salario: parseFloat(salario) }),
        // Additional fields (only update if provided)
        ...(fecha_nacimiento && { fecha_nacimiento: new Date(fecha_nacimiento) }),
        ...(fecha_ingreso && { fecha_ingreso: new Date(fecha_ingreso) }),
        ...(dias_laborables && { dias_laborables }),
        updated_at: new Date(),
      },
      select: {
        id: true,
        nombre: true,
        apellido: true,
        email: true,
        posicion: true,
        valor_hora: true,
        horas_semanales: true,
        rol: true,
        equipo_id: true,
        created_at: true,
        updated_at: true,
      }
    })

    return NextResponse.json({
      success: true,
      user: updatedUser
    })

  } catch (error) {
    console.error('Error updating user:', error)
    
    if (error instanceof Error && error.message.includes('unique constraint')) {
      return NextResponse.json({ 
        error: 'Este email ya está en uso por otro usuario' 
      }, { status: 409 })
    }
    
    return NextResponse.json({ 
      error: 'Error interno del servidor' 
    }, { status: 500 })
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Validate user session
    const user = await validateApiSession(request)
    if (!user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    // Get user ID from params
    const resolvedParams = await params
    const { id } = resolvedParams

    // Check permissions - users can view themselves, or admins can view anyone
    const isOwnProfile = user.id === id
    const canViewOthers = ['ADMIN', 'SUPER_ADMIN', 'LEADER'].includes(user.role)
    
    if (!isOwnProfile && !canViewOthers) {
      return NextResponse.json({ error: 'Sin permisos para ver este usuario' }, { status: 403 })
    }

    // Get user details
    const userData = await prisma.usuario.findFirst({
      where: { 
        id: id,
        organizacion_id: user.organizacion_id, // Ensure same organization
        activo: true
      },
      select: {
        id: true,
        nombre: true,
        apellido: true,
        email: true,
        posicion: true,
        valor_hora: true,
        horas_semanales: true,
        rol: true,
        equipo_id: true,
        created_at: true,
        updated_at: true,
        equipo: {
          select: {
            id: true,
            nombre: true,
          }
        }
      }
    })

    if (!userData) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      user: userData
    })

  } catch (error) {
    console.error('Error fetching user:', error)
    return NextResponse.json({ 
      error: 'Error interno del servidor' 
    }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Validate user session
    const user = await validateApiSession(request)
    if (!user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    // Only ADMIN and SUPER_ADMIN can delete users
    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json({ error: 'Sin permisos para eliminar usuarios' }, { status: 403 })
    }

    // Get user ID from params
    const resolvedParams = await params
    const { id } = resolvedParams

    // Prevent self-deletion
    if (user.id === id) {
      return NextResponse.json({ error: 'No puedes eliminar tu propia cuenta' }, { status: 400 })
    }

    // Check if user exists and is in same organization
    const targetUser = await prisma.usuario.findFirst({
      where: { 
        id: id,
        organizacion_id: user.organizacion_id,
        activo: true
      },
      select: {
        id: true,
        nombre: true,
        apellido: true,
        email: true,
        rol: true,
        equipo_id: true
      }
    })

    if (!targetUser) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })
    }

    // Prevent deletion of other SUPER_ADMIN users (unless current user is also SUPER_ADMIN)
    if (targetUser.rol === 'SUPER_ADMIN' && user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'No puedes eliminar un Super Administrador' }, { status: 403 })
    }

    // Soft delete user (set activo to false instead of hard delete)
    await prisma.usuario.update({
      where: { id: id },
      data: { 
        activo: false,
        equipo_id: null, // Remove from team
        updated_at: new Date()
      }
    })

    console.log(`✅ User soft deleted by ${user.email}:`, {
      deletedUserId: id,
      deletedUserEmail: targetUser.email,
      deletedUserName: `${targetUser.nombre} ${targetUser.apellido}`
    })

    return NextResponse.json({
      success: true,
      message: `Usuario ${targetUser.nombre} ${targetUser.apellido} eliminado exitosamente`
    })

  } catch (error) {
    console.error('Error deleting user:', error)
    return NextResponse.json({ 
      error: 'Error interno del servidor' 
    }, { status: 500 })
  }
}