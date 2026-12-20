import { apiClient } from './client'
import type { VehicleImage } from '@/types/vehicle'

export const fetchVehicleImages = (vehicleId: string) =>
  apiClient<VehicleImage[]>(`/vehicles/${vehicleId}/images`)

export const uploadVehicleImage = (vehicleId: string, formData: FormData) =>
  apiClient<VehicleImage>(`/my/vehicles/${vehicleId}/images`, {
    method: 'POST',
    body: formData,
    auth: true,
  })

export const deleteVehicleImage = (vehicleId: string, imageId: string) =>
  apiClient<void>(`/my/vehicles/${vehicleId}/images/${imageId}`, {
    method: 'DELETE',
    auth: true,
  })
