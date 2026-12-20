import { useQuery } from '@tanstack/react-query'
import { fetchMyVehicle } from '@/api/vehicles'
import { fetchVehicleImages } from '@/api/images'
import { fetchDefaultShotlist } from '@/api/shotlist'

export const vehicleDetailKey = (id: string) => ['vehicle', id] as const
export const vehicleImagesKey = (id: string) => ['vehicle-images', id] as const
export const shotlistKey = ['shotlist-default'] as const

export function useVehicleDetail(id: string) {
  return useQuery({
    queryKey: vehicleDetailKey(id),
    queryFn: () => fetchMyVehicle(id),
  })
}

export function useVehicleImages(id: string) {
  return useQuery({
    queryKey: vehicleImagesKey(id),
    queryFn: () => fetchVehicleImages(id),
  })
}

export function useDefaultShotlist() {
  return useQuery({
    queryKey: shotlistKey,
    queryFn: fetchDefaultShotlist,
    staleTime: Infinity, // shotlist changes rarely
  })
}
