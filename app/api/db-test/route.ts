import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    // Test database connection and check users
    const users = await prisma.usuario.findMany({
      where: { email: { in: ['admin@gux.tech', 'leader@gux.tech', 'member@gux.tech'] } },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        rol: true,
        activo: true,
        password_hash: true
      }
    });
    
    return NextResponse.json({
      status: "DB_TEST",
      connection: "OK",
      users: users.map(user => ({
        ...user,
        password_hash: user.password_hash ? "SET" : "MISSING"
      })),
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    return NextResponse.json({
      status: "DB_ERROR", 
      error: error instanceof Error ? error.message : "Unknown error",
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}