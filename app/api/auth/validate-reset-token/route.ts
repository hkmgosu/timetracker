import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json(
        { message: "Token requerido" },
        { status: 400 }
      );
    }

    // Buscar el token en la base de datos
    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token },
    });

    if (!resetToken) {
      return NextResponse.json(
        { message: "Token no válido" },
        { status: 400 }
      );
    }

    // Verificar si el token ha sido usado
    if (resetToken.used) {
      return NextResponse.json(
        { message: "Este enlace ya ha sido utilizado" },
        { status: 400 }
      );
    }

    // Verificar si el token ha expirado
    if (new Date() > resetToken.expires) {
      return NextResponse.json(
        { message: "El enlace ha expirado" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { message: "Token válido" },
      { status: 200 }
    );

  } catch (error) {
    console.error("Error validating reset token:", error);
    return NextResponse.json(
      { message: "Error interno del servidor" },
      { status: 500 }
    );
  }
}