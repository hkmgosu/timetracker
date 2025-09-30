import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-4">404 - Página no encontrada</h2>
        <p className="mb-4">No pudimos encontrar la página que buscas.</p>
        <Link
          href="/"
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 inline-block"
        >
          Volver al inicio
        </Link>
      </div>
    </div>
  )
}