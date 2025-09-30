import CredentialsProvider from "next-auth/providers/credentials";
import { authenticateUser, updateLastLogin } from "./prisma-auth";
import { testLogger as log } from "../test-logger";

export default CredentialsProvider({
  id: "credentials",
  name: "credentials", 
  credentials: {
    email: { label: "Email", type: "email" },
    password: { label: "Password", type: "password" }
  },
  async authorize(credentials) {
    try {
      if (!credentials?.email || !credentials?.password) {
        log.debug('[AUTH] Missing credentials');
        return null;
      }

      log.debug('[AUTH] Authenticating:', credentials.email);

      const user = await authenticateUser(
        credentials.email,
        credentials.password
      );

      if (!user) {
        log.debug('[AUTH] Authentication failed');
        return null;
      }

      await updateLastLogin(user.id);

      const sessionUser = {
        id: user.id,
        email: user.email,
        name: `${user.nombre} ${user.apellido}`,
        role: user.rol,
        organizationId: user.organizacion_id
      };

      log.debug('[AUTH] Session created for:', sessionUser.name);
      return sessionUser;
    } catch (error) {
      console.error("[AUTH] Authorization error:", error);
      return null;
    }
  },
});
