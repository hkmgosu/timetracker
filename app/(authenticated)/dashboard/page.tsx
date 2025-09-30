"use client";

import { useUser } from "@/contexts/user-context";
import { MemberDashboard } from "@/components/dashboard/member-dashboard";
import { LeaderDashboard } from "@/components/dashboard/leader-dashboard";
import { AdminDashboard } from "@/components/dashboard/admin-dashboard";

export default function DashboardPage() {
  const { role } = useUser();

  // Renderizar el dashboard correspondiente según el rol
  console.log("Current role:", role);

  if (role === "ADMIN" || role === "SUPER_ADMIN") {
    console.log("Rendering AdminDashboard");
    return <AdminDashboard />;
  } else if (role === "LEADER") {
    console.log("Rendering LeaderDashboard");
    return <LeaderDashboard />;
  } else if (role === "MEMBER") {
    console.log("Rendering MemberDashboard");
    return <MemberDashboard />;
  } else {
    console.log("No matching role, defaulting to MemberDashboard");
    return <MemberDashboard />;
  }
}
