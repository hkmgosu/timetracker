"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Clock,
  Home,
  Layers,
  LogOut,
  Settings,
  Users,
  Building2,
  ChevronRight,
} from "lucide-react";
import { useState } from "react";
import { signOut, useSession } from "next-auth/react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const [isHovered, setIsHovered] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // Extract user data from session
  const user = session?.user;
  const userName = user?.name || 'Usuario';
  const userEmail = user?.email || '';
  const initials = userName
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleSignOut = async () => {
    try {
      setIsLoading(true);
      await signOut({ redirect: false });
      router.push("/login");
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const routes = [
    {
      title: "Dashboard",
      icon: Home,
      href: "/dashboard",
    },
    {
      title: "Tareas y Horas",
      icon: Clock,
      href: "/tasks",
    },
    {
      title: "Proyectos",
      icon: Layers,
      href: "/projects",
    },
    {
      title: "Clientes",
      icon: Building2,
      href: "/clients",
    },
    {
      title: "Equipo",
      icon: Users,
      href: "/team",
    },
    {
      title: "Reportes",
      icon: BarChart3,
      href: "/reports",
    },
  ];

  return (
    <div className="fixed left-0 top-0 h-full w-64 bg-gux-navy border-r border-gux-blue/20 flex flex-col z-30">
      {/* Header con logo */}
      <div className="flex h-20 items-center justify-center border-b border-gux-blue/20 px-4">
        <Link href="/dashboard" className="flex items-center justify-center">
          <Image
            src="/LogoGUX-White.png"
            alt="GUX Logo"
            width={120}
            height={48}
            style={{
              height: "48px",
              width: "120px",
              objectFit: "contain",
            }}
            unoptimized
          />
        </Link>
      </div>

      {/* Contenido del sidebar */}
      <div className="flex-1 overflow-y-auto">
        <nav className="px-2 py-4">
          {routes.map((route) => (
            <div key={route.href} className="my-1">
              <Link
                href={route.href}
                className={`flex items-center px-3 h-12 text-base rounded-lg transition-all duration-200 ${
                  pathname === route.href
                    ? "bg-gux-blue/20 text-white font-medium"
                    : "text-gray-300 hover:text-white hover:bg-gux-blue/10"
                }`}
              >
                <route.icon className="h-5 w-5 mr-3" />
                <span>{route.title}</span>
              </Link>
            </div>
          ))}
        </nav>
      </div>

      {/* Footer con usuario */}
      <div className="p-4 border-t border-gux-blue/20">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div
              className={`flex items-center p-3 rounded-lg cursor-pointer transition-all duration-200 ${
                isHovered ? "bg-gux-blue/20" : "hover:bg-gux-blue/10"
              }`}
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
            >
              <Avatar className="h-10 w-10 mr-3">
                <AvatarImage
                  src={user?.image || undefined}
                  alt={userName}
                />
                <AvatarFallback className="bg-gux-blue text-white">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <p className="text-sm font-medium text-white">
                  {userName}
                </p>
                <p className="text-xs text-gray-400">{userEmail}</p>
              </div>
              <ChevronRight
                className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${
                  isHovered ? "rotate-90" : ""
                }`}
              />
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-56 bg-gux-darkblue border-gux-blue/20"
            align="end"
          >
            <DropdownMenuLabel className="text-gray-300">
              Mi Cuenta
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-gux-blue/20" />
            <DropdownMenuGroup>
              <DropdownMenuItem
                className="text-gray-200 focus:bg-gux-blue/20 focus:text-white"
                asChild
              >
                <Link href="/settings">
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Configuración</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-gray-200 focus:bg-gux-blue/20 focus:text-white"
                onClick={handleSignOut}
                disabled={isLoading}
              >
                <LogOut className="mr-2 h-4 w-4" />
                <span>
                  {isLoading ? "Cerrando sesión..." : "Cerrar sesión"}
                </span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
