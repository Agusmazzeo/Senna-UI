import { useState } from 'react'
import { useNavigate, Link } from 'react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { registerUser } from '@/api/auth'
import { useAuthStore } from '@/stores/authStore'
import { ApiError } from '@/api/client'

const schema = z.object({
  email: z.string().email('Correo inválido'),
  username: z.string().min(3, 'El usuario debe tener al menos 3 caracteres'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
  first_name: z.string().optional(),
  last_name: z.string().optional(),
})
type FormValues = z.infer<typeof schema>

const FIELD_META: { key: keyof FormValues; label: string; type: string; autoComplete: string }[] = [
  { key: 'first_name', label: 'Nombre',           type: 'text',     autoComplete: 'given-name' },
  { key: 'last_name',  label: 'Apellido',          type: 'text',     autoComplete: 'family-name' },
  { key: 'email',      label: 'Correo electrónico',type: 'email',    autoComplete: 'email' },
  { key: 'username',   label: 'Nombre de usuario', type: 'text',     autoComplete: 'username' },
  { key: 'password',   label: 'Contraseña',        type: 'password', autoComplete: 'new-password' },
]

export function RegisterPage() {
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)
  const [serverError, setServerError] = useState('')

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (values: FormValues) => {
    setServerError('')
    try {
      const { token } = await registerUser(values)
      login(token)
      navigate('/dashboard')
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setServerError('Algo salió mal. Por favor intenta de nuevo.')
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
            Comienza tu registro<br />de vehículo hoy.
          </p>
          <p className="text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.45)' }}>
            Documentación fotográfica de nivel profesional para vendedores individuales.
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

          <h1 className="text-2xl font-bold text-text-primary mb-1">Crear cuenta</h1>
          <p className="text-sm text-text-secondary mb-8">Únete a Senna para gestionar tus vehículos.</p>

          {serverError && (
            <div
              className="text-sm rounded-lg px-4 py-3 mb-6 border"
              style={{ backgroundColor: '#FFF1F2', borderColor: '#FECDD3', color: '#BE123C' }}
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {FIELD_META.slice(0, 2).map(({ key, label, type, autoComplete }) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-text-primary mb-1.5">{label}</label>
                  <input
                    type={type}
                    autoComplete={autoComplete}
                    {...register(key)}
                    className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm bg-surface text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent transition-shadow"
                  />
                  {errors[key] && <p className="text-xs mt-1" style={{ color: '#BE123C' }}>{errors[key]?.message}</p>}
                </div>
              ))}
            </div>

            {FIELD_META.slice(2).map(({ key, label, type, autoComplete }) => (
              <div key={key}>
                <label className="block text-sm font-medium text-text-primary mb-1.5">{label}</label>
                <input
                  type={type}
                  autoComplete={autoComplete}
                  {...register(key)}
                  className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm bg-surface text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent transition-shadow"
                />
                {errors[key] && <p className="text-xs mt-1" style={{ color: '#BE123C' }}>{errors[key]?.message}</p>}
              </div>
            ))}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full text-white rounded-xl py-2.5 text-sm font-bold tracking-wide transition-colors disabled:opacity-50 mt-2"
              style={{ backgroundColor: isSubmitting ? '#0284C7' : '#0EA5E9' }}
            >
              {isSubmitting ? 'Creando cuenta…' : 'Crear cuenta'}
            </button>
          </form>

          <p className="text-sm text-text-secondary text-center mt-6">
            ¿Ya tienes cuenta?{' '}
            <Link to="/login" className="font-medium" style={{ color: '#0EA5E9' }}>
              Iniciar sesión
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
