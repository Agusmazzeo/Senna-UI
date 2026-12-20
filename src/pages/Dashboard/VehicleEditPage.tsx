import { useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateVehicle } from '@/api/vehicles'
import { useVehicleDetail, vehicleDetailKey } from '@/hooks/useVehicleDetail'
import { VEHICLES_KEY } from '@/hooks/useMyVehicles'

const STATUS_OPTIONS = [
  { value: 1, label: 'Draft' },
  { value: 2, label: 'Active' },
  { value: 3, label: 'Sold' },
  { value: 4, label: 'Inactive' },
]

const schema = z.object({
  price: z.string().optional(),
  odometer: z.string().optional(),
  exterior_color: z.string().optional(),
  interior_color: z.string().optional(),
  status_id: z.string().optional(),
})
type FormValues = z.infer<typeof schema>

export function VehicleEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { data: vehicle, isLoading } = useVehicleDetail(id!)

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  useEffect(() => {
    if (!vehicle) return
    reset({
      price: vehicle.price ? String(parseFloat(vehicle.price)) : '',
      odometer: vehicle.odometer != null ? String(vehicle.odometer) : '',
      exterior_color: vehicle.exterior_color ?? '',
      interior_color: vehicle.interior_color ?? '',
      status_id: vehicle.status_id != null ? String(vehicle.status_id) : '1',
    })
  }, [vehicle, reset])

  const { mutateAsync, error } = useMutation({
    mutationFn: (data: FormValues) => {
      const price = data.price ? parseFloat(data.price) : undefined
      const odometer = data.odometer ? parseInt(data.odometer, 10) : undefined
      const status_id = data.status_id ? parseInt(data.status_id, 10) : undefined
      return updateVehicle(id!, {
        ...(price != null && !isNaN(price) ? { price } : {}),
        ...(odometer != null && !isNaN(odometer) ? { odometer } : {}),
        ...(status_id != null && !isNaN(status_id) ? { status_id } : {}),
        exterior_color: data.exterior_color || undefined,
        interior_color: data.interior_color || undefined,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: VEHICLES_KEY })
      qc.invalidateQueries({ queryKey: vehicleDetailKey(id!) })
      navigate(`/dashboard/vehicles/${id}`)
    },
  })

  if (isLoading) return <div className="p-6 animate-pulse">Loading…</div>
  if (!vehicle) return <div className="p-6 text-red-600">Vehicle not found.</div>

  const title = [vehicle.year, vehicle.make, vehicle.model, vehicle.trim].filter(Boolean).join(' ')

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center gap-4 mb-6">
        <Link to={`/dashboard/vehicles/${id}`} className="text-gray-500 hover:text-gray-900">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Edit Vehicle</h1>
          <p className="text-sm text-gray-500">{title}</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">
          Failed to save changes.
        </div>
      )}

      <form onSubmit={handleSubmit((v) => mutateAsync(v))} className="space-y-6">
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Listing Details</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Price (USD)</label>
              <input type="number" step="any" {...register('price')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              {errors.price && <p className="text-red-600 text-xs mt-1">{errors.price.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Odometer (km)</label>
              <input type="number" {...register('odometer')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              {errors.odometer && <p className="text-red-600 text-xs mt-1">{errors.odometer.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Exterior Color</label>
              <input type="text" {...register('exterior_color')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Interior Color</label>
              <input type="text" {...register('interior_color')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select {...register('status_id')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                {STATUS_OPTIONS.map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <button type="submit" disabled={isSubmitting}
          className="w-full bg-indigo-600 text-white rounded-lg py-2.5 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">
          {isSubmitting ? 'Saving…' : 'Save Changes'}
        </button>
      </form>
    </div>
  )
}
