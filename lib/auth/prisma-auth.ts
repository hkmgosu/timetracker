import { compare } from 'bcryptjs';
import { prisma } from '../prisma';
import { testLogger as log } from '../test-logger';

export interface AuthUser {
  id: string;
  email: string;
  nombre: string;
  apellido: string;
  password_hash: string;
  rol: string;
  organizacion_id: string;
  activo: boolean;
}

export async function authenticateUser(email: string, password: string): Promise<AuthUser | null> {
  try {
    log.debug(`🔍 Buscando usuario con email: ${email}`);
    
    // Buscar usuario por email usando Prisma
    const user = await prisma.usuario.findUnique({
      where: {
        email: email
      },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        password_hash: true,
        rol: true,
        organizacion_id: true,
        activo: true
      }
    });

    // Log del resultado de la búsqueda
    if (!user) {
      log.debug('❌ Usuario no encontrado');
      return null;
    }

    // Verificar si el usuario está activo
    if (!user.activo) {
      log.debug('❌ Usuario encontrado pero está inactivo');
      return null;
    }

    log.debug('✅ Usuario encontrado, verificando contraseña...');

    // Verificar contraseña
    const isValid = await compare(password, user.password_hash);
    if (!isValid) {
      log.debug('❌ Contraseña incorrecta');
      log.debug('Hash almacenado:', user.password_hash);
      return null;
    }

    log.debug('✅ Autenticación exitosa para:', user.nombre, user.apellido);
    return user;
  } catch (error) {
    console.error('❌ Error en la autenticación:', error);
    if (error instanceof Error) {
      console.error('Detalles del error:', error.message);
      console.error('Stack:', error.stack);
    }
    return null;
  }
}

// Función para obtener usuario por ID usando Prisma
export async function getUserById(id: string): Promise<AuthUser | null> {
  try {
    const user = await prisma.usuario.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        password_hash: true,
        rol: true,
        organizacion_id: true,
        activo: true
      }
    });

    return user;
  } catch (error) {
    console.error('Error getting user by ID:', error);
    return null;
  }
}

// Función para actualizar último login
export async function updateLastLogin(userId: string): Promise<void> {
  try {
    await prisma.usuario.update({
      where: { id: userId },
      data: { ultimo_login: new Date() }
    });
  } catch (error) {
    console.error('Error updating last login:', error);
  }
}

// Función para manejar login con Google
export async function handleGoogleSignIn(user: any, profile: any): Promise<any> {
  try {
    log.debug("[AUTH] Iniciando Google Sign-In para:", user.email);
    
    // Buscar usuario existente por email
    const existingUser = await prisma.usuario.findUnique({
      where: { 
        email: user.email,
        activo: true
      },
      include: {
        organizacion: true
      }
    });

    if (existingUser) {
      log.debug("[AUTH] Usuario encontrado, actualizando datos de Google");
      
      // Usuario existe: actualizar información de Google
      const updatedUser = await prisma.usuario.update({
        where: { id: existingUser.id },
        data: {
          // google_id: user.id, // Comentado hasta que agregue el campo a Prisma
          // profile_image: user.image, // Comentado hasta que agregue el campo a Prisma  
          ultimo_login: new Date(),
          updated_at: new Date(),
        },
        include: {
          organizacion: true
        }
      });
      
      return updatedUser;
    } else {
      // Usuario no existe: verificar si el dominio está permitido
      const emailDomain = user.email.split("@")[1];
      const allowedDomains = ["gux.tech", "gux.cl"];
      
      if (!allowedDomains.includes(emailDomain)) {
        log.debug(`[AUTH] Dominio no permitido: ${emailDomain}`);
        return null;
      }

      log.debug("[AUTH] Usuario no encontrado en la base de datos");
      // Por seguridad, no crear usuarios automáticamente
      // Retornar null para rechazar el login
      return null;
    }
  } catch (error) {
    console.error("[AUTH] Error en handleGoogleSignIn:", error);
    throw error;
  }
}
