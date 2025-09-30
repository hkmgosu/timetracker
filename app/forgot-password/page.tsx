"use client";

import type React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ArrowLeft, Mail } from "lucide-react";
import logoGux from "../../public/LogoGUX-White.png";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Error al enviar el correo");
      }

      setIsSubmitted(true);
    } catch (error) {
      console.error("Error:", error);
      setError(
        error instanceof Error 
          ? error.message 
          : "Error al enviar el correo. Por favor, intenta nuevamente."
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gux-navy p-4">
        <Card className="w-full max-w-md bg-gux-darkblue border-gux-blue/20">
          <CardHeader className="space-y-6 text-center">
            <div className="flex justify-center">
              <Image
                src={logoGux}
                alt="GUX Logo"
                priority
                width={160}
                height={60}
                className="h-16 w-auto object-contain"
              />
            </div>
            <div className="flex justify-center">
              <div className="w-16 h-16 bg-gux-blue/20 rounded-full flex items-center justify-center">
                <Mail className="w-8 h-8 text-gux-blue" />
              </div>
            </div>
            <div>
              <CardTitle className="text-2xl font-bold text-white">
                Correo Enviado
              </CardTitle>
              <CardDescription className="text-gray-400 mt-2">
                Hemos enviado un enlace para restablecer tu contraseña a{" "}
                <span className="text-gux-blue font-medium">{email}</span>
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-gray-400 text-center space-y-2">
              <p>Revisa tu bandeja de entrada y sigue las instrucciones.</p>
              <p>El enlace expirará en 1 hora por seguridad.</p>
            </div>
            <Button
              onClick={() => router.push("/login")}
              className="w-full bg-gux-blue hover:bg-gux-blue/80 text-white"
            >
              Volver al Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gux-navy p-4">
      <Card className="w-full max-w-md bg-gux-darkblue border-gux-blue/20">
        <CardHeader className="space-y-6 text-center">
          <div className="flex justify-center">
            <Image
              src={logoGux}
              alt="GUX Logo"
              priority
              width={160}
              height={60}
              className="h-16 w-auto object-contain"
            />
          </div>
          <div>
            <CardTitle className="text-2xl font-bold text-white">
              Recuperar Contraseña
            </CardTitle>
            <CardDescription className="text-gray-400">
              Ingresa tu correo electrónico y te enviaremos un enlace para
              restablecer tu contraseña
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded bg-red-500/10 border border-red-500/20 text-red-500 text-sm">
                {error}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-gray-300">
                Correo Electrónico
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="tu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-gux-navy border-gux-blue/30 text-gray-200 placeholder:text-gray-500"
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-gux-blue hover:bg-gux-blue/80 text-white"
              disabled={isLoading}
            >
              {isLoading ? "Enviando..." : "Enviar Enlace de Recuperación"}
            </Button>
          </form>
          <div className="mt-6 text-center">
            <Link
              href="/login"
              className="inline-flex items-center text-sm text-gux-blue hover:underline"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Volver al Login
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}