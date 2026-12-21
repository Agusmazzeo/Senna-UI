import { Link } from 'react-router'
import { Plus } from 'lucide-react'
import { VehicleCard } from '@/components/vehicle/VehicleCard'
import { useMyVehicles, useDeleteVehicle } from '@/hooks/useMyVehicles'

export function VehicleListPage() {
  const { data: vehicles, isLoading, error } = useMyVehicles()
  const { mutate: deleteVehicle } = useDeleteVehicle()

  return (
    <div className="p-6 w-full">
      {/* Header — full width, button always at right edge */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Mis vehículos</h1>
          {vehicles && vehicles.length > 0 && (
            <p className="text-sm text-text-secondary mt-0.5 font-mono">
              {vehicles.length} vehículo{vehicles.length !== 1 ? 's' : ''}
            </p>
          )}
        </div>
        <Link
          to="/dashboard/vehicles/new"
          className="flex items-center gap-2 text-white text-sm font-bold px-4 py-2 rounded-xl transition-colors"
          style={{ backgroundColor: '#0EA5E9' }}
        >
          <Plus className="w-4 h-4" />
          Agregar vehículo
        </Link>
      </div>

      {/* Error */}
      {error && (
        <div
          className="text-sm rounded-xl px-4 py-3 mb-5 border"
          style={{ backgroundColor: '#FFF1F2', borderColor: '#FECDD3', color: '#BE123C' }}
        >
          No se pudieron cargar los vehículos. Por favor recarga la página.
        </div>
      )}

      {/* Loading skeletons */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-border h-56 animate-pulse"
              style={{ backgroundColor: '#F0F3F5' }}
            />
          ))}
        </div>
      ) : vehicles?.length === 0 ? (
        /* Empty state */
        <div className="text-center py-20 border-2 border-dashed border-border rounded-2xl">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 border"
            style={{ backgroundColor: '#E0F2FE', borderColor: 'rgba(14,165,233,0.25)' }}
          >
            <Plus className="w-5 h-5" style={{ color: '#0EA5E9' }} />
          </div>
          <p className="font-semibold text-text-primary mb-1">Sin vehículos aún</p>
          <p className="text-sm text-text-secondary mb-5">Agrega tu primer vehículo para comenzar.</p>
          <Link
            to="/dashboard/vehicles/new"
            className="inline-flex items-center gap-2 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition-colors"
            style={{ backgroundColor: '#0EA5E9' }}
          >
            <Plus className="w-4 h-4" />
            Agregar vehículo
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {vehicles?.map((v) => (
            <VehicleCard key={v.id} vehicle={v} onDelete={deleteVehicle} />
          ))}
        </div>
      )}
    </div>
  )
}
