import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail } from "@/lib/email";
import crypto from "crypto";
import { z } from "zod";

const ForgotPasswordSchema = z.object({
  email: z.string().email("Email inválido"),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validar entrada
    const validation = ForgotPasswordSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { message: "Email inválido" },
        { status: 400 }
      );
    }

    const { email } = validation.data;

    // Verificar si el usuario existe
    const user = await prisma.usuario.findUnique({
      where: { email },
    });

    // Por seguridad, siempre devolvemos el mismo mensaje
    // incluso si el usuario no existe
    const successMessage = "Si el correo existe en nuestro sistema, recibirás un enlace de restablecimiento.";

    if (!user) {
      return NextResponse.json(
        { message: successMessage },
        { status: 200 }
      );
    }

    // Generar token único
    const resetToken = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 3600000); // 1 hora

    // Invalidar tokens anteriores para este email
    await prisma.passwordResetToken.updateMany({
      where: { email },
      data: { used: true },
    });

    // Crear nuevo token
    await prisma.passwordResetToken.create({
      data: {
        token: resetToken,
        email,
        expires: expiresAt,
        used: false,
      },
    });

    // Construir URL de reset
    const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
    const resetUrl = `${baseUrl}/reset-password?token=${resetToken}`;

    // Enviar email
    await sendPasswordResetEmail({
      to: email,
      userName: user.nombre,
      resetUrl,
    });

    return NextResponse.json(
      { message: successMessage },
      { status: 200 }
    );

  } catch (error) {
    console.error("Error in forgot-password API:", error);
    console.error("Error stack:", error instanceof Error ? error.stack : 'No stack');
    console.error("Error message:", error instanceof Error ? error.message : JSON.stringify(error));
    
    // Mostrar debug en QA temporalmente
    const isQA = process.env.NEXTAUTH_URL?.includes('qa.dr8045d5qt8ur');
    
    return NextResponse.json(
      { 
        message: "Error interno del servidor",
        debug: isQA ? (error instanceof Error ? error.message : JSON.stringify(error)) : undefined
      },
      { status: 500 }
    );
  }
}