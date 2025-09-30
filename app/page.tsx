import { redirect } from "next/navigation"

export default function Home() {
  // En una aplicación real, verificaríamos la autenticación aquí
  // Por ahora, simplemente redirigimos al login
  redirect("/login")
}
