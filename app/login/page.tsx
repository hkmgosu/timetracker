"use client";

import type React from "react";

import { useState, useEffect, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import logoGux from "../../public/LogoGUX-White.png";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Eye, EyeOff } from "lucide-react";
import { GoogleSignInButton } from "@/components/auth/google-signin-button";

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();

  const getErrorMessage = (error: string, email?: string) => {
    switch (error) {
      case "CredentialsSignin":
        return "El correo electrónico o la contraseña son incorrectos";
      case "EmailSignin":
        return "Hubo un problema al enviar el correo electrónico de inicio de sesión";
      case "AccessDenied":
        return "No tienes permiso para acceder a esta aplicación";
      case "google_user_not_found":
        return `La cuenta ${email || 'de Google'} no existe en el sistema. Comunícate con tu administrador para obtener acceso.`;
      case "invalid_session":
        return "Tu sesión ha expirado. Por favor, inicia sesión nuevamente.";
      case "Default":
        return "Ocurrió un error durante el inicio de sesión";
      default:
        return "Ocurrió un error inesperado. Por favor, intenta nuevamente";
    }
  };

  // Verificar errores de URL parameters al cargar
  useEffect(() => {
    try {
      const urlError = searchParams?.get('error');
      const urlEmail = searchParams?.get('email');
      
      if (urlError) {
        setError(getErrorMessage(urlError, urlEmail));
      }
    } catch (error) {
      // Ignorar errores de searchParams en build
      console.warn('SearchParams not available during build');
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      // Use NextAuth signIn method
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError(getErrorMessage(result.error));
        setIsLoading(false);
        return;
      }

      if (result?.ok) {
        // Success - redirect to dashboard
        router.push("/dashboard");
        return;
      }

      // Unexpected result
      throw new Error("Unexpected authentication result");
    } catch (error) {
      console.error("Error durante la autenticación:", error);
      setError(
        "Ocurrió un error al conectar con el servidor. Por favor, intenta nuevamente."
      );
      setIsLoading(false);
    }
  };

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
              Iniciar Sesión
            </CardTitle>
            <CardDescription className="text-gray-400">
              Ingresa tus credenciales para acceder al sistema
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {/* Botón de Google */}
          <div className="mb-6">
            <GoogleSignInButton />
          </div>
          
          {/* Separador */}
          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gux-blue/20" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-gux-darkblue text-gray-400">o</span>
            </div>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded bg-red-500/10 border border-red-500/20 text-red-500 text-sm">
                {error}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-gray-300">
                Email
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
            <div className="space-y-2">
              <Label htmlFor="password" className="text-gray-300">
                Contraseña
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="bg-gux-navy border-gux-blue/30 text-gray-200 placeholder:text-gray-500 pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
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
            <Button
              type="submit"
              className="w-full bg-gux-blue hover:bg-gux-blue/80 text-white"
              disabled={isLoading}
            >
              {isLoading ? "Iniciando sesión..." : "Iniciar Sesión"}
            </Button>
          </form>
          <div className="mt-6 text-center">
            <Link href="/forgot-password" className="text-sm text-gux-blue hover:underline">
              ¿Olvidaste tu contraseña?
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
        <CardContent className="pt-6">
          <div className="text-center text-gray-400">Cargando...</div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <LoginForm />
    </Suspense>
  );
}
