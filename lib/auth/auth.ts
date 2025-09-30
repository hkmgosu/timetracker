import NextAuth from "next-auth";
import { authConfig } from "./auth.config";
import CredentialsProvider from "./credentials-provider";
import { testLogger as log } from "../test-logger";

const handler = NextAuth({
  ...authConfig,
  providers: [CredentialsProvider],
  secret: process.env.NEXTAUTH_SECRET,
  debug: true,
  logger: {
    error(code: any, ...message: any[]) {
      log.error(`NextAuth Error [${code}]:`, message);
    },
    warn(code: any, ...message: any[]) {
      log.warn(`NextAuth Warning [${code}]:`, message);
    },
    debug(code: any, ...message: any[]) {
      log.debug(`NextAuth Debug [${code}]:`, message);
    },
  },
});

export const { auth, signIn, signOut } = handler;
export const GET = handler;
export const POST = handler;
