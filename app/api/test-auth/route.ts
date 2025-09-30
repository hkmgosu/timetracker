import { NextResponse } from "next/server";
import { authenticateUser } from "@/lib/auth/prisma-auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();
    
    console.log(`🧪 Testing authentication for: ${email}`);
    console.log(`🔗 Database URL: ${process.env.DATABASE_URL?.substring(0, 50)}...`);
    console.log(`🔗 NODE_ENV: ${process.env.NODE_ENV}`);
    
    // Test direct Prisma connection first
    try {
      await prisma.$queryRaw`SELECT 1 as test`;
      console.log('✅ Prisma connection successful');
    } catch (prismaError) {
      console.error('❌ Prisma connection failed:', prismaError);
      return NextResponse.json({
        success: false,
        message: "Database connection failed",
        error: prismaError instanceof Error ? prismaError.message : "Prisma connection error"
      }, { status: 500 });
    }
    
    const user = await authenticateUser(email, password);
    
    if (user) {
      return NextResponse.json({
        success: true,
        message: "Authentication successful",
        user: {
          id: user.id,
          email: user.email,
          name: `${user.nombre} ${user.apellido}`,
          role: user.rol
        }
      });
    } else {
      return NextResponse.json({
        success: false,
        message: "Authentication failed - credentials invalid"
      }, { status: 401 });
    }
    
  } catch (error) {
    console.error("Auth test error:", error);
    return NextResponse.json({
      success: false,
      message: "Server error",
      error: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    message: "Auth test endpoint - use POST with email/password",
    databaseUrl: process.env.DATABASE_URL ? "Connected" : "Missing",
    nextAuthSecret: process.env.NEXTAUTH_SECRET ? "Set" : "Missing"
  });
}