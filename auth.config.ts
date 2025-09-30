import type { NextAuthConfig } from "next-auth";

// Edge Runtime compatible auth configuration (no providers, just for middleware)
export const authConfig: NextAuthConfig = {
  secret: process.env.NEXTAUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  cookies: {
    sessionToken: {
      name: `next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NEXTAUTH_URL?.startsWith('https://') ?? false,
      }
    }
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [], // Empty for middleware compatibility
  callbacks: {
    async jwt({ token, user }: any) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.organizacion_id = user.organizacion_id;
      }
      return token;
    },
    async session({ session, token }: any) {
      if (token) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.rol = token.role;
        session.user.organizacion_id = token.organizacion_id;
      }
      return session;
    },
  },
};