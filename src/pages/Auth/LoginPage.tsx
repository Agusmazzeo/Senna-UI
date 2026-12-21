import { useState } from 'react'
import { useNavigate, Link } from 'react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { loginUser } from '@/api/auth'
import { useAuthStore } from '@/stores/authStore'
import { ApiError } from '@/api/client'

const schema = z.object({
  email: z.string().email('Correo inválido'),
  password: z.string().min(1, 'La contraseña es obligatoria'),
})
type FormValues = z.infer<typeof schema>

export function LoginPage() {
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)
  const [serverError, setServerError] = useState('')

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (values: FormValues) => {
    setServerError('')
    try {
      const { token } = await loginUser(values)
      login(token)
      navigate('/dashboard')
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setServerError('Correo o contraseña incorrectos')
      } else {
        setServerError('Algo salió mal. Por favor intenta de nuevo.')
      }
    }
  }

  return (
    <div className="min-h-screen flex font-sans">
      {/* Left — brand panel */}
      <div
        className="hidden lg:flex flex-col justify-between w-[420px] shrink-0 p-10"
        style={{ backgroundColor: '#1A2332' }}
      >
        <span className="text-white font-extrabold tracking-[0.18em] text-sm uppercase">
          SENNA
        </span>
        <div>
          <p className="text-2xl font-bold leading-snug mb-3" style={{ color: 'rgba(255,255,255,0.90)' }}>
            Tu vehículo,<br />documentado como se debe.
          </p>
          <p className="text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.45)' }}>
            Captura, gestiona y comparte el expediente fotográfico de tu vehículo desde cualquier lugar.
          </p>
        </div>
        <p className="text-xs font-mono" style={{ color: 'rgba(255,255,255,0.20)' }}>
          © {new Date().getFullYear()} Senna
        </p>
      </div>

      {/* Right — form */}
      <div className="flex-1 flex items-center justify-center bg-canvas px-4 py-12">
        <div className="w-full max-w-sm">
          <span className="lg:hidden block text-navy font-extrabold tracking-[0.18em] text-sm uppercase mb-8">
            SENNA
          </span>

          <h1 className="text-2xl font-bold text-text-primary mb-1">Iniciar sesión</h1>
          <p className="text-sm text-text-secondary mb-8">Bienvenido de nuevo — ingresa tus datos.</p>

          {serverError && (
            <div
              className="text-sm rounded-lg px-4 py-3 mb-6 border"
              style={{ backgroundColor: '#FFF1F2', borderColor: '#FECDD3', color: '#BE123C' }}
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1.5">Correo electrónico</label>
              <input
                type="email"
                autoComplete="email"
                {...register('email')}
                className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm bg-surface text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent transition-shadow"
                placeholder="tu@ejemplo.com"
              />
              {errors.email && <p className="text-xs mt-1.5" style={{ color: '#BE123C' }}>{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-text-primary mb-1.5">Contraseña</label>
              <input
                type="password"
                autoComplete="current-password"
                {...register('password')}
                className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm bg-surface text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent transition-shadow"
                placeholder="••••••••"
              />
              {errors.password && <p className="text-xs mt-1.5" style={{ color: '#BE123C' }}>{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full text-white rounded-xl py-2.5 text-sm font-bold tracking-wide transition-colors disabled:opacity-50"
              style={{ backgroundColor: isSubmitting ? '#0284C7' : '#0EA5E9' }}
            >
              {isSubmitting ? 'Iniciando sesión…' : 'Iniciar sesión'}
            </button>
          </form>

          <p className="text-sm text-text-secondary text-center mt-6">
            ¿No tienes cuenta?{' '}
            <Link to="/register" className="font-medium" style={{ color: '#0EA5E9' }}>
              Regístrate
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
