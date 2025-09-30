"use client";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";
import { useUser, type UserRole } from "@/contexts/user-context";
import { usePathname } from "next/navigation";

export function RoleSwitcher() {
  const { role, setRole } = useUser();
  const pathname = usePathname();

  // Ocultar en el dashboard
  if (pathname === "/dashboard") {
    return null;
  }

  const roles = [
    { value: "MEMBER", label: "Miembro del Equipo" },
    { value: "LEADER", label: "Líder de Equipo" },
    { value: "ADMIN", label: "Administrador" },
    { value: "SUPER_ADMIN", label: "Super Administrador" },
  ];

  const currentRoleLabel =
    roles.find((r) => r.value === role)?.label || "Seleccionar Rol";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="flex items-center gap-2 bg-gux-navy border-gux-blue/30 text-white"
        >
          {currentRoleLabel}
          <ChevronDown className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="bg-gux-darkblue border-gux-blue/20">
        {roles.map((roleOption) => (
          <DropdownMenuItem
            key={roleOption.value}
            onClick={() => setRole(roleOption.value as UserRole)}
            className={`text-gray-200 focus:bg-gux-blue/20 focus:text-white ${
              role === roleOption.value ? "bg-gux-blue/10" : ""
            }`}
          >
            {roleOption.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
