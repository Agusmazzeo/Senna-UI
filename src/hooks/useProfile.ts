import { useQuery } from '@tanstack/react-query'
import { fetchProfile } from '@/api/auth'
import { useAuthStore } from '@/stores/authStore'

export function useProfile() {
  const setProfile = useAuthStore((s) => s.setProfile)
  return useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const profile = await fetchProfile()
      setProfile(profile)
      return profile
    },
  })
}
