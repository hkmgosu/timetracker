"use client"

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckCircle, AlertCircle, Loader2, Eye, EyeOff } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'

interface InvitationData {
  id: string
  firstName: string
  lastName: string
  email: string
  teamName: string
  role: string
  inviterName: string
  isValid: boolean
  isExpired: boolean
}

function AcceptInvitationContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()
  
  const [invitationData, setInvitationData] = useState<InvitationData | null>(null)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isAccepting, setIsAccepting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const token = searchParams.get('token')

  useEffect(() => {
    if (!token) {
      setError('Token de invitación no encontrado')
      setIsLoading(false)
      return
    }

    const validateInvitation = async () => {
      try {
        const response = await fetch(`/api/accept-invitation/validate?token=${token}`)
        const data = await response.json()
        
        if (response.ok) {
          setInvitationData(data.invitation)
        } else {
          setError(data.error || 'Token de invitación inválido')
        }
      } catch (error) {
        console.error('Error validating invitation:', error)
        setError('Error al validar la invitación')
      } finally {
        setIsLoading(false)
      }
    }

    validateInvitation()
  }, [token])

  const handleAcceptInvitation = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!invitationData || !token) return
    
    if (password !== confirmPassword) {
      toast({
        title: "Error",
        description: "Las contraseñas no coinciden",
        variant: "destructive"
      })
      return
    }

    if (password.length < 8) {
      toast({
        title: "Error", 
        description: "La contraseña debe tener al menos 8 caracteres",
        variant: "destructive"
      })
      return
    }

    setIsAccepting(true)
    
    try {
      const response = await fetch('/api/accept-invitation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          password
        })
      })

      const data = await response.json()
      
      if (response.ok) {
        toast({
          title: "¡Bienvenido al equipo!",
          description: "Tu cuenta ha sido activada. Ahora puedes iniciar sesión.",
          className: "bg-gux-darkblue border-gux-blue/30 text-white",
        })
        
        // Redirect to login page after 2 seconds
        setTimeout(() => {
          router.push('/login?message=invitation-accepted')
        }, 2000)
      } else {
        toast({
          title: "Error",
          description: data.error || "Error al aceptar la invitación",
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error('Error accepting invitation:', error)
      toast({
        title: "Error",
        description: "Error al procesar la invitación",
        variant: "destructive"
      })
    } finally {
      setIsAccepting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gux-navy flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-gux-blue mx-auto mb-4" />
          <p className="text-white">Validando invitación...</p>
        </div>
      </div>
    )
  }

  if (error || !invitationData) {
    return (
      <div className="min-h-screen bg-gux-navy flex items-center justify-center">
        <Card className="w-full max-w-md bg-gux-darkblue border-gux-blue/20">
          <CardHeader className="text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <CardTitle className="text-white">Invitación Inválida</CardTitle>
            <CardDescription className="text-gray-400">
              {error || 'Esta invitación no es válida o ha expirado'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={() => router.push('/login')}
              className="w-full bg-gux-blue hover:bg-gux-blue/90 text-white"
            >
              Ir al Login
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!invitationData.isValid || invitationData.isExpired) {
    return (
      <div className="min-h-screen bg-gux-navy flex items-center justify-center">
        <Card className="w-full max-w-md bg-gux-darkblue border-gux-blue/20">
          <CardHeader className="text-center">
            <AlertCircle className="h-12 w-12 text-amber-500 mx-auto mb-4" />
            <CardTitle className="text-white">Invitación Expirada</CardTitle>
            <CardDescription className="text-gray-400">
              Esta invitación ha expirado. Contacta al administrador para solicitar una nueva invitación.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={() => router.push('/login')}
              className="w-full bg-gux-blue hover:bg-gux-blue/90 text-white"
            >
              Ir al Login
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gux-navy flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-gux-darkblue border-gux-blue/20">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 p-3 bg-gux-blue/20 rounded-full">
            <CheckCircle className="h-8 w-8 text-gux-teal" />
          </div>
          <CardTitle className="text-white text-xl">¡Únete al Equipo!</CardTitle>
          <CardDescription className="text-gray-400">
            Has sido invitado a unirte al equipo <strong className="text-gux-teal">{invitationData.teamName}</strong> como{" "}
            <strong className="text-gux-blue">{invitationData.role === 'LEADER' ? 'Líder' : 'Miembro'}</strong>
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="space-y-4">
            <div className="bg-gux-blue/10 border border-gux-blue/20 rounded-md p-4">
              <h4 className="text-white font-medium mb-2">Detalles de la Invitación</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Nombre:</span>
                  <span className="text-white">{invitationData.firstName} {invitationData.lastName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Email:</span>
                  <span className="text-white">{invitationData.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Invitado por:</span>
                  <span className="text-white">{invitationData.inviterName}</span>
                </div>
              </div>
            </div>

            <form onSubmit={handleAcceptInvitation} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password" className="text-gray-300">
                  Crear Contraseña *
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    required
                    minLength={8}
                    className="bg-gux-navy border-gux-blue/30 text-white pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 text-gray-400 hover:text-white"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-gray-300">
                  Confirmar Contraseña *
                </Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirma tu contraseña"
                    required
                    minLength={8}
                    className="bg-gux-navy border-gux-blue/30 text-white pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 text-gray-400 hover:text-white"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              <Button 
                type="submit"
                disabled={isAccepting || !password || !confirmPassword}
                className="w-full bg-gux-blue hover:bg-gux-blue/90 text-white"
              >
                {isAccepting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Activando cuenta...
                  </>
                ) : (
                  '🎉 Aceptar Invitación'
                )}
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function AcceptInvitationPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gux-navy flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-gux-blue mx-auto mb-4" />
          <p className="text-white">Cargando...</p>
        </div>
      </div>
    }>
      <AcceptInvitationContent />
    </Suspense>
  )
}