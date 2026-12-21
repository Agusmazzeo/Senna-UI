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
  { value: 1, label: 'Borrador' },
  { value: 2, label: 'Activo' },
  { value: 3, label: 'Vendido' },
  { value: 4, label: 'Inactivo' },
]

const schema = z.object({
  price: z.string().optional(),
  odometer: z.string().optional(),
  exterior_color: z.string().optional(),
  interior_color: z.string().optional(),
  status_id: z.string().optional(),
})
type FormValues = z.infer<typeof schema>

const INPUT_CLASS = 'w-full border border-border rounded-xl px-3.5 py-2.5 text-sm bg-surface text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent transition-shadow'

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

  if (isLoading) return <div className="p-6 animate-pulse text-text-muted font-mono text-sm">Cargando…</div>
  if (!vehicle) return <div className="p-6" style={{ color: '#BE123C' }}>Vehículo no encontrado.</div>

  const title = [vehicle.year, vehicle.make, vehicle.model, vehicle.trim].filter(Boolean).join(' ')

  return (
    <div className="p-6 w-full max-w-2xl">
      <div className="flex items-center gap-4 mb-6">
        <Link to={`/dashboard/vehicles/${id}`} className="text-text-secondary hover:text-text-primary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-text-primary">Editar vehículo</h1>
          <p className="text-sm text-text-secondary">{title}</p>
        </div>
      </div>

      {error && (
        <div
          className="text-sm rounded-xl px-4 py-3 mb-5 border"
          style={{ backgroundColor: '#FFF1F2', borderColor: '#FECDD3', color: '#BE123C' }}
        >
          No se pudieron guardar los cambios.
        </div>
      )}

      <form onSubmit={handleSubmit((v) => mutateAsync(v))} className="space-y-5">
        <div className="bg-surface rounded-2xl border border-border overflow-hidden">
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border" style={{ backgroundColor: '#FAFAFA' }}>
            <div className="w-0.5 h-4 rounded-full" style={{ backgroundColor: '#0EA5E9' }} />
            <span className="text-xs font-semibold uppercase tracking-widest text-text-secondary">Datos del listado</span>
          </div>
          <div className="p-4 grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1.5">Precio (MXN)</label>
              <input type="number" step="any" {...register('price')} className={INPUT_CLASS} />
              {errors.price && <p className="text-xs mt-1" style={{ color: '#BE123C' }}>{errors.price.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1.5">Kilometraje (km)</label>
              <input type="number" {...register('odometer')} className={INPUT_CLASS} />
              {errors.odometer && <p className="text-xs mt-1" style={{ color: '#BE123C' }}>{errors.odometer.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1.5">Color exterior</label>
              <input type="text" {...register('exterior_color')} className={INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1.5">Color interior</label>
              <input type="text" {...register('interior_color')} className={INPUT_CLASS} />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-text-primary mb-1.5">Estado</label>
              <select
                {...register('status_id')}
                className={INPUT_CLASS}
              >
                {STATUS_OPTIONS.map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full text-white rounded-xl py-2.5 text-sm font-bold tracking-wide transition-colors disabled:opacity-50"
          style={{ backgroundColor: isSubmitting ? '#0284C7' : '#0EA5E9' }}
        >
          {isSubmitting ? 'Guardando…' : 'Guardar cambios'}
        </button>
      </form>
    </div>
  )
}
