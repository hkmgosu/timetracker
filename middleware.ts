import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getToken } from "next-auth/jwt"

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Check for NextAuth JWT token
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET
  })
  const isAuthenticated = !!token

  // Public routes that don't require authentication
  const publicRoutes = ["/login", "/forgot-password", "/reset-password", "/api/auth"]
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route)) ||
                       pathname === "/" ||
                       pathname.includes("_next") ||
                       pathname.includes("favicon") ||
                       pathname.match(/\.(png|jpg|jpeg|gif|svg|ico|webp)$/)

  // If accessing public route, allow
  if (isPublicRoute) {
    // If user is authenticated and trying to access login, redirect to dashboard
    if (isAuthenticated && pathname === "/login") {
      return NextResponse.redirect(new URL("/dashboard", request.url))
    }
    return NextResponse.next()
  }

  // If not authenticated and trying to access protected route, redirect to login
  if (!isAuthenticated) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  // If authenticated, allow access
  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (public folder)
     * - api/auth (auth endpoints)
     * - login, forgot-password, reset-password pages
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$|api/auth|login|forgot-password|reset-password).*)',
  ],
}