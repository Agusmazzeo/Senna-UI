import { useState } from 'react'
import { useNavigate, Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createVehicle } from '@/api/vehicles'
import { VEHICLES_KEY } from '@/hooks/useMyVehicles'
import { CatalogSelector } from '@/components/vehicle/CatalogSelector'

const schema = z.object({
  vin: z.string().optional(),
  plate: z.string().optional(),
  price: z.string().optional(),
  odometer: z.string().optional(),
  exterior_color: z.string().optional(),
  interior_color: z.string().optional(),
})
type FormValues = z.infer<typeof schema>

export function VehicleCreatePage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [catalog, setCatalog] = useState({
    year: null as number | null,
    make: null as string | null,
    model: null as string | null,
    trim: null as string | null,
    configurationId: null as string | null,
  })

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  const { mutateAsync, error } = useMutation({
    mutationFn: createVehicle,
    onSuccess: () => qc.invalidateQueries({ queryKey: VEHICLES_KEY }),
  })

  const onSubmit = async (values: FormValues) => {
    if (!catalog.year || !catalog.make || !catalog.model || !catalog.trim) {
      alert('Please select Year, Make, Model, and Trim from the Catalog.')
      return
    }

    const price = values.price ? parseFloat(values.price) : undefined
    const odometer = values.odometer ? parseInt(values.odometer, 10) : undefined

    const vehicle = await mutateAsync({
      vin: values.vin,
      plate: values.plate,
      exterior_color: values.exterior_color,
      interior_color: values.interior_color,
      ...(price != null && !isNaN(price) ? { price } : {}),
      ...(odometer != null && !isNaN(odometer) ? { odometer } : {}),
      year: catalog.year,
      make: catalog.make,
      model: catalog.model,
      trim: catalog.trim,
      ...(catalog.configurationId ? { vehicle_configuration_id: catalog.configurationId } : {}),
    })
    navigate(`/dashboard/vehicles/${vehicle.id}`)
  }

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center gap-4 mb-6">
        <Link to="/dashboard/vehicles" className="text-gray-500 hover:text-gray-900">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-xl font-bold text-gray-900">Add Vehicle</h1>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">
          Failed to create vehicle. Please try again.
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Vehicle Configuration</h2>
          <CatalogSelector value={catalog} onChange={setCatalog} />
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Details</h2>
          <div className="grid grid-cols-2 gap-4">
            {[
              { name: 'vin' as const, label: 'VIN', type: 'text' },
              { name: 'plate' as const, label: 'Plate', type: 'text' },
              { name: 'price' as const, label: 'Price (USD)', type: 'number' },
              { name: 'odometer' as const, label: 'Odometer (km)', type: 'number' },
              { name: 'exterior_color' as const, label: 'Exterior Color', type: 'text' },
              { name: 'interior_color' as const, label: 'Interior Color', type: 'text' },
            ].map(({ name, label, type }) => (
              <div key={name}>
                <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                <input
                  type={type}
                  step={type === 'number' ? 'any' : undefined}
                  {...register(name)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                {errors[name] && <p className="text-red-600 text-xs mt-1">{errors[name]?.message}</p>}
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-indigo-600 text-white rounded-lg py-2.5 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Creating…' : 'Create Vehicle'}
        </button>
      </form>
    </div>
  )
}
