import { NextResponse } from "next/server";

export async function GET() {
  // Force environment variable loading
  const envVars = {
    NODE_ENV: process.env.NODE_ENV,
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET ? "SET" : "MISSING",
    NEXTAUTH_URL: process.env.NEXTAUTH_URL,
    DATABASE_URL: process.env.DATABASE_URL ? "SET" : "MISSING",
    BREVO_API_KEY: process.env.BREVO_API_KEY ? "SET" : "MISSING",
    FROM_EMAIL: process.env.FROM_EMAIL,
    FROM_NAME: process.env.FROM_NAME,
    NEXT_PUBLIC_ENV: process.env.NEXT_PUBLIC_ENV,
    // Show all env vars starting with NEXT
    nextEnvVars: Object.keys(process.env)
      .filter(key => key.startsWith('NEXT'))
      .reduce((acc, key) => ({
        ...acc,
        [key]: process.env[key]
      }), {}),
    allEnvKeys: Object.keys(process.env).sort(),
    timestamp: new Date().toISOString()
  };
  
  return NextResponse.json({
    status: "ENV TEST",
    data: envVars
  });
}