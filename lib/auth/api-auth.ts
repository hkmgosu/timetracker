import { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: string;
  organizacion_id: string;
}

export class AuthError extends Error {
  constructor(message: string, public status: number = 401) {
    super(message);
    this.name = "AuthError";
  }
}

/**
 * Validates session for API routes and returns authenticated user
 * Throws AuthError if session is invalid
 */
export async function validateApiSession(request?: NextRequest): Promise<AuthenticatedUser> {
  const token = await getToken({ 
    req: request || undefined,
    secret: process.env.NEXTAUTH_SECRET 
  });

  if (!token) {
    throw new AuthError("No session found", 401);
  }

  if (!token.id || !token.organizacion_id) {
    throw new AuthError("Invalid session - missing required fields", 401);
  }

  // Handle both possible role field names and provide fallback
  const userRole = token.role || token.rol || 'MEMBER'; // Default to MEMBER if no role found

  return {
    id: token.id as string,
    email: token.email as string,
    role: userRole as string,
    organizacion_id: token.organizacion_id as string,
  };
}

/**
 * Validates session and checks if user has required role
 */
export async function validateApiRole(allowedRoles: string[]): Promise<AuthenticatedUser> {
  const user = await validateApiSession();

  if (!allowedRoles.includes(user.role)) {
    throw new AuthError(`Access denied. Required roles: ${allowedRoles.join(", ")}`, 403);
  }

  return user;
}

/**
 * Higher-order function to wrap API routes with authentication
 */
export function withAuth(handler: (request: NextRequest, user: AuthenticatedUser) => Promise<Response>) {
  return async (request: NextRequest) => {
    try {
      const user = await validateApiSession(request);
      return await handler(request, user);
    } catch (error) {
      if (error instanceof AuthError) {
        return new Response(
          JSON.stringify({ error: error.message }),
          { status: error.status, headers: { "Content-Type": "application/json" } }
        );
      }
      
      console.error("API Auth Error:", error);
      return new Response(
        JSON.stringify({ error: "Internal server error" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  };
}

/**
 * Higher-order function to wrap API routes with role-based authentication
 */
export function withRole(allowedRoles: string[], handler: (request: NextRequest, user: AuthenticatedUser) => Promise<Response>) {
  return async (request: NextRequest) => {
    try {
      const user = await validateApiRole(allowedRoles);
      return await handler(request, user);
    } catch (error) {
      if (error instanceof AuthError) {
        return new Response(
          JSON.stringify({ error: error.message }),
          { status: error.status, headers: { "Content-Type": "application/json" } }
        );
      }
      
      console.error("API Auth Error:", error);
      return new Response(
        JSON.stringify({ error: "Internal server error" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  };
}