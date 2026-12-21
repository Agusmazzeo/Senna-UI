import { useProfile } from '@/hooks/useProfile'

export function ProfilePage() {
  const { data: profile, isLoading } = useProfile()

  if (isLoading) return <div className="p-6 animate-pulse text-text-muted font-mono text-sm">Cargando…</div>
  if (!profile) return <div className="p-6" style={{ color: '#BE123C' }}>No se pudo cargar el perfil.</div>

  const fields = [
    { label: 'Correo',   value: profile.email },
    { label: 'Usuario',  value: profile.username },
    { label: 'Nombre',   value: profile.first_name },
    { label: 'Apellido', value: profile.last_name },
    { label: 'Teléfono', value: profile.phone },
  ]

  return (
    <div className="p-6 w-full max-w-lg">
      <h1 className="text-xl font-bold text-text-primary mb-6">Perfil</h1>
      <div className="bg-surface rounded-2xl border border-border overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border" style={{ backgroundColor: '#FAFAFA' }}>
          <div className="w-0.5 h-4 rounded-full" style={{ backgroundColor: '#0EA5E9' }} />
          <span className="text-xs font-semibold uppercase tracking-widest text-text-secondary">Datos de la cuenta</span>
        </div>
        {fields.filter((f) => f.value).map(({ label, value }, i) => (
          <div
            key={label}
            className="flex justify-between py-2.5 px-4 border-b border-border last:border-0"
            style={{ backgroundColor: i % 2 === 0 ? '#FFFFFF' : '#F8F9FA' }}
          >
            <span className="text-sm text-text-secondary">{label}</span>
            <span className="text-sm font-medium text-text-primary">{value}</span>
          </div>
        ))}
      </div>
      <p className="text-xs font-mono text-text-muted mt-4">
        Para editar tu perfil, usa la app móvil de Senna.
      </p>
    </div>
  )
}
