import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchMyVehicles, deleteVehicle } from '@/api/vehicles'

export const VEHICLES_KEY = ['my-vehicles'] as const

export function useMyVehicles() {
  return useQuery({
    queryKey: VEHICLES_KEY,
    queryFn: fetchMyVehicles,
  })
}

export function useDeleteVehicle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: deleteVehicle,
    onSuccess: () => qc.invalidateQueries({ queryKey: VEHICLES_KEY }),
  })
}
