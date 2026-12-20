import { Link } from 'react-router'
import { PlusCircle } from 'lucide-react'
import { VehicleCard } from '@/components/vehicle/VehicleCard'
import { useMyVehicles, useDeleteVehicle } from '@/hooks/useMyVehicles'

export function VehicleListPage() {
  const { data: vehicles, isLoading, error } = useMyVehicles()
  const { mutate: deleteVehicle } = useDeleteVehicle()

  return (
    <div className="p-6 max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-900">My Vehicles</h1>
        <Link
          to="/dashboard/vehicles/new"
          className="flex items-center gap-2 bg-indigo-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <PlusCircle className="w-4 h-4" />
          Add Vehicle
        </Link>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 text-sm rounded-lg px-4 py-3 mb-4">
          Failed to load vehicles. Please refresh.
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-100 h-56 animate-pulse" />
          ))}
        </div>
      ) : vehicles?.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-lg mb-2">No vehicles yet</p>
          <p className="text-sm">Add your first vehicle to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {vehicles?.map((v) => (
            <VehicleCard key={v.id} vehicle={v} onDelete={deleteVehicle} />
          ))}
        </div>
      )}
    </div>
  )
}
