import { compare } from 'bcryptjs';
import { query } from '../db';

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
    // Buscar usuario por email
    const result = await query(
      'SELECT id, email, nombre, apellido, password_hash, rol, organizacion_id, activo FROM usuarios WHERE email = $1',
      [email]
    );

    const user = result.rows[0];

    // Si no existe el usuario o está inactivo
    if (!user || !user.activo) {
      return null;
    }

    // Verificar contraseña
    const isValid = await compare(password, user.password_hash);
    if (!isValid) {
      return null;
    }

    return user;
  } catch (error) {
    console.error('Error authenticating user:', error);
    return null;
  }
}
