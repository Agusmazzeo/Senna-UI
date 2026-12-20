import { useMutation, useQueryClient } from '@tanstack/react-query'
import { uploadVehicleImage, deleteVehicleImage } from '@/api/images'
import { vehicleImagesKey } from './useVehicleDetail'

export function useUploadImage(vehicleId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (formData: FormData) => uploadVehicleImage(vehicleId, formData),
    onSuccess: () => qc.invalidateQueries({ queryKey: vehicleImagesKey(vehicleId) }),
  })
}

export function useDeleteImage(vehicleId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ vehicleId: vId, imageId }: { vehicleId: string; imageId: string }) =>
      deleteVehicleImage(vId, imageId),
    onSuccess: () => qc.invalidateQueries({ queryKey: vehicleImagesKey(vehicleId) }),
  })
}
