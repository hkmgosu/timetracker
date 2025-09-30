import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { authenticateUser, updateLastLogin, handleGoogleSignIn } from "./prisma-auth";
import { authConfig } from "../../auth.config";
import { testLogger as log } from "../test-logger";

export const authOptions = {
  ...authConfig,
  providers: [
    CredentialsProvider({
      id: "credentials",
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        try {
          if (!credentials?.email || !credentials?.password) {
            return null;
          }

          const user = await authenticateUser(credentials.email, credentials.password);
          if (!user) return null;

          await updateLastLogin(user.id);

          return {
            id: user.id,
            email: user.email,
            name: `${user.nombre} ${user.apellido}`,
            role: user.rol,
            organizacion_id: user.organizacion_id,
            organizationId: user.organizacion_id // Para compatibilidad con NextAuth types
          };
        } catch (error) {
          console.error("[AUTH] Error:", error);
          return null;
        }
      },
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account, profile }: any) {
      // Manejar login con Google
      if (account?.provider === "google") {
        try {
          const googleUser = await handleGoogleSignIn(user, profile);
          if (!googleUser) {
            log.debug("[AUTH] Usuario de Google no autorizado:", user.email);
            // Crear error personalizado para mostrar mensaje específico
            throw new Error("GOOGLE_USER_NOT_FOUND");
          }
          // Actualizar datos del usuario para el token - usar datos de BD, NO de Google
          user.id = googleUser.id;
          user.name = `${googleUser.nombre} ${googleUser.apellido}`;
          user.role = googleUser.rol;
          user.organizacion_id = googleUser.organizacion_id;
          user.organizationId = googleUser.organizacion_id;
          return true;
        } catch (error) {
          console.error("[AUTH] Error en Google Sign-In:", error);
          if (error instanceof Error && error.message === "GOOGLE_USER_NOT_FOUND") {
            // Redirect to login with specific error
            return `/login?error=google_user_not_found&email=${encodeURIComponent(user.email)}`;
          }
          return false;
        }
      }
      // Mantener comportamiento existente para credenciales
      return true;
    },
  },
};

const handler = NextAuth(authOptions);
export const { auth, signIn, signOut } = handler;
export { handler as GET, handler as POST };