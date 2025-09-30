import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import Google from "next-auth/providers/google"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/prisma"
import { authenticateUser, updateLastLogin, handleGoogleSignIn } from "@/lib/auth/prisma-auth"
import bcrypt from "bcryptjs"

export const {
  handlers,
  auth,
  signIn,
  signOut
} = NextAuth({
  secret: process.env.NEXTAUTH_SECRET,
  // Adapter disabled for JWT strategy in v5
  // adapter: PrismaAdapter(prisma),
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    Credentials({
      id: "credentials",
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        try {
          if (!credentials?.email || !credentials?.password) {
            return null
          }

          const user = await authenticateUser(
            credentials.email as string, 
            credentials.password as string
          )
          
          if (!user) return null

          await updateLastLogin(user.id)

          return {
            id: user.id,
            email: user.email,
            name: `${user.nombre} ${user.apellido}`,
            role: user.rol,
            organizacion_id: user.organizacion_id,
          }
        } catch (error) {
          console.error("[AUTH] Error:", error)
          return null
        }
      },
    }),
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      // Handle Google sign-in
      if (account?.provider === "google") {
        try {
          const googleUser = await handleGoogleSignIn(user, profile)
          if (!googleUser) {
            console.log("[AUTH] Google user not authorized:", user.email)
            return false
          }
          // Update user data for token - use DB data, NOT Google data
          user.id = googleUser.id
          user.name = `${googleUser.nombre} ${googleUser.apellido}`
          user.role = googleUser.rol
          user.organizacion_id = googleUser.organizacion_id
          return true
        } catch (error) {
          console.error("[AUTH] Error in Google Sign-In:", error)
          return false
        }
      }
      // Keep existing behavior for credentials
      return true
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = user.role
        token.organizacion_id = user.organizacion_id
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as string
        session.user.rol = token.role as string // For API compatibility
        session.user.organizacion_id = token.organizacion_id as string
      }
      return session
    },
  },
})

// Extend the built-in session types
declare module "next-auth" {
  interface Session {
    user: {
      id: string
      email: string
      name?: string | null
      image?: string | null
      role?: string
      rol?: string
      organizacion_id?: string
    }
  }

  interface User {
    id: string
    email: string
    name?: string | null
    role?: string
    organizacion_id?: string
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string
    role?: string
    organizacion_id?: string
  }
}