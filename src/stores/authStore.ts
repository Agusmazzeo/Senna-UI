import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { decodeJwt, isTokenExpired } from '@/lib/jwt'
import type { JwtPayload, UserProfile } from '@/types/auth'

interface AuthState {
  token: string | null
  userType: JwtPayload['user_type'] | null
  userId: string | null
  profile: UserProfile | null
  isAuthenticated: boolean

  login: (token: string) => void
  logout: () => void
  setProfile: (profile: UserProfile) => void
  checkAuth: () => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      userType: null,
      userId: null,
      profile: null,
      isAuthenticated: false,

      login(token) {
        const payload = decodeJwt(token)
        if (!payload || isTokenExpired(payload)) return
        localStorage.setItem('senna_token', token)
        set({
          token,
          userType: payload.user_type,
          userId: payload.user_id,
          isAuthenticated: true,
        })
      },

      logout() {
        localStorage.removeItem('senna_token')
        set({ token: null, userType: null, userId: null, profile: null, isAuthenticated: false })
      },

      setProfile(profile) {
        set({ profile })
      },

      checkAuth() {
        const { token } = get()
        if (!token) return false
        const payload = decodeJwt(token)
        if (!payload || isTokenExpired(payload)) {
          get().logout()
          return false
        }
        return true
      },
    }),
    { name: 'senna-auth' },
  ),
)
