import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";

interface AuthGuardProps {
  children: React.ReactNode;
}

export default async function AuthGuard({ children }: AuthGuardProps) {
  const session = await getServerSession();

  // If no session, redirect to login
  if (!session || !session.user) {
    redirect("/login");
  }

  // If session exists but missing required fields, redirect with error
  if (!session.user.id || !session.user.organizacion_id) {
    redirect("/login?error=invalid_session");
  }

  // If authenticated, render children
  return <>{children}</>;
}