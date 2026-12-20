import { Navigate } from 'react-router'
import { useAuthStore } from '@/stores/authStore'

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const checkAuth = useAuthStore((s) => s.checkAuth)

  if (!isAuthenticated || !checkAuth()) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}
