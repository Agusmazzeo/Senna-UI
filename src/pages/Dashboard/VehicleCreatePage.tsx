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

const FIELDS: { name: keyof FormValues; label: string; type: string }[] = [
  { name: 'vin',            label: 'VIN',              type: 'text' },
  { name: 'plate',          label: 'Placa',             type: 'text' },
  { name: 'price',          label: 'Precio (MXN)',      type: 'number' },
  { name: 'odometer',       label: 'Kilometraje (km)',  type: 'number' },
  { name: 'exterior_color', label: 'Color exterior',    type: 'text' },
  { name: 'interior_color', label: 'Color interior',    type: 'text' },
]

const INPUT_CLASS = 'w-full border border-border rounded-xl px-3.5 py-2.5 text-sm bg-surface text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent transition-shadow'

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
      alert('Selecciona Año, Marca, Modelo y Versión del catálogo.')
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
    <div className="p-6 w-full max-w-2xl">
      <div className="flex items-center gap-4 mb-6">
        <Link to="/dashboard/vehicles" className="text-text-secondary hover:text-text-primary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-xl font-bold text-text-primary">Agregar vehículo</h1>
      </div>

      {error && (
        <div
          className="text-sm rounded-xl px-4 py-3 mb-5 border"
          style={{ backgroundColor: '#FFF1F2', borderColor: '#FECDD3', color: '#BE123C' }}
        >
          No se pudo crear el vehículo. Por favor intenta de nuevo.
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Catalog */}
        <div className="bg-surface rounded-2xl border border-border overflow-hidden">
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border" style={{ backgroundColor: '#FAFAFA' }}>
            <div className="w-0.5 h-4 rounded-full" style={{ backgroundColor: '#0EA5E9' }} />
            <span className="text-xs font-semibold uppercase tracking-widest text-text-secondary">Configuración del vehículo</span>
          </div>
          <div className="p-4">
            <CatalogSelector value={catalog} onChange={setCatalog} />
          </div>
        </div>

        {/* Details */}
        <div className="bg-surface rounded-2xl border border-border overflow-hidden">
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border" style={{ backgroundColor: '#FAFAFA' }}>
            <div className="w-0.5 h-4 rounded-full" style={{ backgroundColor: '#0EA5E9' }} />
            <span className="text-xs font-semibold uppercase tracking-widest text-text-secondary">Datos adicionales</span>
          </div>
          <div className="p-4 grid grid-cols-2 gap-4">
            {FIELDS.map(({ name, label, type }) => (
              <div key={name}>
                <label className="block text-sm font-medium text-text-primary mb-1.5">{label}</label>
                <input
                  type={type}
                  step={type === 'number' ? 'any' : undefined}
                  {...register(name)}
                  className={INPUT_CLASS}
                />
                {errors[name] && <p className="text-xs mt-1" style={{ color: '#BE123C' }}>{errors[name]?.message}</p>}
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full text-white rounded-xl py-2.5 text-sm font-bold tracking-wide transition-colors disabled:opacity-50"
          style={{ backgroundColor: isSubmitting ? '#0284C7' : '#0EA5E9' }}
        >
          {isSubmitting ? 'Creando…' : 'Crear vehículo'}
        </button>
      </form>
    </div>
  )
}
