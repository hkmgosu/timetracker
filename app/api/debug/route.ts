import { NextResponse } from "next/server";

export async function GET() {
  try {
    const envCheck = {
      NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET ? "SET" : "MISSING",
      NEXTAUTH_URL: process.env.NEXTAUTH_URL || "MISSING",
      DATABASE_URL: process.env.DATABASE_URL ? "SET" : "MISSING",
      NODE_ENV: process.env.NODE_ENV,
      timestamp: new Date().toISOString()
    };
    
    return NextResponse.json({
      status: "DEBUG OK",
      env: envCheck,
      message: "Debug endpoint working without middleware"
    });
  } catch (error) {
    return NextResponse.json({
      status: "ERROR",
      error: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 });
  }
}