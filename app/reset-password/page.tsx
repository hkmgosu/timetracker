"use client";

import type React from "react";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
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
import { Eye, EyeOff, ArrowLeft, CheckCircle } from "lucide-react";
import logoGux from "../../public/LogoGUX-White.png";

function ResetPasswordContent() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState("");
  const [validatingToken, setValidatingToken] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  useEffect(() => {
    if (!token) {
      setError("Token de restablecimiento no válido");
      setValidatingToken(false);
      return;
    }

    validateToken();
  }, [token]);

  const validateToken = async () => {
    try {
      const response = await fetch(`/api/auth/validate-reset-token?token=${token}`);
      
      if (response.ok) {
        setTokenValid(true);
      } else {
        const data = await response.json();
        setError(data.message || "Token no válido o expirado");
      }
    } catch (error) {
      setError("Error al validar el token");
    } finally {
      setValidatingToken(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres");
      return;
    }

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token,
          password,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Error al restablecer la contraseña");
      }

      setIsSuccess(true);
    } catch (error) {
      console.error("Error:", error);
      setError(
        error instanceof Error
          ? error.message
          : "Error al restablecer la contraseña. Por favor, intenta nuevamente."
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (validatingToken) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gux-navy p-4">
        <Card className="w-full max-w-md bg-gux-darkblue border-gux-blue/20">
          <CardContent className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gux-blue mx-auto"></div>
              <p className="text-gray-400 mt-4">Validando token...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!tokenValid) {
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
              <CardTitle className="text-2xl font-bold text-red-400">
                Token No Válido
              </CardTitle>
              <CardDescription className="text-gray-400 mt-2">
                {error || "El enlace de restablecimiento no es válido o ha expirado"}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-gray-400 text-center">
              <p>Por favor, solicita un nuevo enlace de restablecimiento.</p>
            </div>
            <Button
              onClick={() => router.push("/forgot-password")}
              className="w-full bg-gux-blue hover:bg-gux-blue/80 text-white"
            >
              Solicitar Nuevo Enlace
            </Button>
            <div className="text-center">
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

  if (isSuccess) {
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
              <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center">
                <CheckCircle className="w-8 h-8 text-green-500" />
              </div>
            </div>
            <div>
              <CardTitle className="text-2xl font-bold text-white">
                ¡Contraseña Actualizada!
              </CardTitle>
              <CardDescription className="text-gray-400 mt-2">
                Tu contraseña ha sido restablecida exitosamente.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <Button
              onClick={() => router.push("/login")}
              className="w-full bg-gux-blue hover:bg-gux-blue/80 text-white"
            >
              Iniciar Sesión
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
              Nueva Contraseña
            </CardTitle>
            <CardDescription className="text-gray-400">
              Ingresa tu nueva contraseña para restablecer el acceso a tu cuenta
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
              <Label htmlFor="password" className="text-gray-300">
                Nueva Contraseña
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Ingresa tu nueva contraseña"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  className="bg-gux-navy border-gux-blue/30 text-gray-200 placeholder:text-gray-500 pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400" />
                  )}
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-gray-300">
                Confirmar Contraseña
              </Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirma tu nueva contraseña"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                  className="bg-gux-navy border-gux-blue/30 text-gray-200 placeholder:text-gray-500 pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400" />
                  )}
                </Button>
              </div>
            </div>
            <div className="text-xs text-gray-400 space-y-1">
              <p>• La contraseña debe tener al menos 8 caracteres</p>
              <p>• Se recomienda usar una combinación de letras, números y símbolos</p>
            </div>
            <Button
              type="submit"
              className="w-full bg-gux-blue hover:bg-gux-blue/80 text-white"
              disabled={isLoading}
            >
              {isLoading ? "Actualizando..." : "Actualizar Contraseña"}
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

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gux-navy p-4">
      <Card className="w-full max-w-md bg-gux-darkblue border-gux-blue/20">
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gux-blue mx-auto"></div>
            <p className="text-gray-400 mt-4">Cargando...</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <ResetPasswordContent />
    </Suspense>
  );
}