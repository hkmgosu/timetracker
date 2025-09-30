// Temporarily duplicate the auth configuration here to fix the handlers issue
// TODO: Refactor to share configuration properly
import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import Google from "next-auth/providers/google"
import { authenticateUser, updateLastLogin, handleGoogleSignIn } from "@/lib/auth/prisma-auth"

const handler = NextAuth({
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
            organizationId: user.organizacion_id,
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
    async signIn({ user, account, profile }: any) {
      if (account?.provider === "google") {
        try {
          const googleUser = await handleGoogleSignIn(user, profile)
          if (!googleUser) {
            return false
          }
          user.id = googleUser.id
          user.name = `${googleUser.nombre} ${googleUser.apellido}`
          user.role = googleUser.rol
          user.organizationId = googleUser.organizacion_id
          return true
        } catch (error) {
          console.error("[AUTH] Error in Google Sign-In:", error)
          return false
        }
      }
      return true
    },
    async jwt({ token, user }: any) {
      if (user) {
        token.id = user.id
        token.role = user.role
        token.organizacion_id = user.organizationId
      }
      return token
    },
    async session({ session, token }: any) {
      if (token && session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as string
        session.user.rol = token.role as string
        session.user.organizacion_id = token.organizacion_id as string
      }
      return session
    },
  },
})

export { handler as GET, handler as POST }

// Use Node.js runtime for NextAuth compatibility
export const runtime = "nodejs"
export const dynamic = "force-dynamic"