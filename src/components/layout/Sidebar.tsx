import { NavLink } from 'react-router'
import { Car, LogOut, User } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { cn } from '@/lib/cn'

const NAV_ITEMS = [
  { to: '/dashboard/vehicles', icon: Car, label: 'Mis vehículos' },
  { to: '/dashboard/profile', icon: User, label: 'Perfil' },
]

export function Sidebar() {
  const logout = useAuthStore((s) => s.logout)
  const profile = useAuthStore((s) => s.profile)

  return (
    <aside className="w-60 min-h-screen flex flex-col" style={{ backgroundColor: '#1A2332' }}>
      {/* Wordmark */}
      <div className="px-5 py-6" style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <span
          className="text-white font-extrabold tracking-[0.18em] text-sm uppercase font-sans"
        >
          SENNA
        </span>
        {profile && (
          <p className="text-xs mt-1.5 truncate font-mono" style={{ color: 'rgba(255,255,255,0.4)' }}>
            {profile.email}
          </p>
        )}
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5" aria-label="Primary">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            aria-current={undefined}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                isActive
                  ? 'bg-accent/15 text-accent'
                  : 'hover:bg-white/5',
              )
            }
            style={({ isActive }) => ({
              color: isActive ? '#0EA5E9' : 'rgba(255,255,255,0.65)',
            })}
          >
            {({ isActive }) => (
              <>
                <Icon className="w-4 h-4 shrink-0" aria-hidden />
                {label}
                {isActive && (
                  <span
                    className="ml-auto w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: '#0EA5E9' }}
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="px-3 py-4" style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
        <button
          onClick={logout}
          className="flex items-center gap-3 px-3 py-2.5 w-full text-sm rounded-lg transition-colors hover:bg-white/5"
          style={{ color: 'rgba(255,255,255,0.45)' }}
        >
          <LogOut className="w-4 h-4" aria-hidden />
          Cerrar sesión
        </button>
      </div>
    </aside>
  )
}
