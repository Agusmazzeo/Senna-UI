import { Link } from 'react-router'
import { Pencil, Trash2, ExternalLink } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { Vehicle } from '@/types/vehicle'

const STATUS_STYLES: Record<string, string> = {
  active:   'bg-green-100 text-green-700',
  draft:    'bg-gray-100 text-gray-600',
  sold:     'bg-blue-100 text-blue-700',
  inactive: 'bg-red-100 text-red-600',
}

interface Props {
  vehicle: Vehicle
  onDelete: (id: string) => void
}

function formatPrice(price?: string | null) {
  if (!price) return null
  const n = parseFloat(price)
  if (isNaN(n)) return null
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
}

export function VehicleCard({ vehicle, onDelete }: Props) {
  const title = [vehicle.year, vehicle.make, vehicle.model, vehicle.trim].filter(Boolean).join(' ') || 'Unnamed Vehicle'
  const status = vehicle.status?.toLowerCase() ?? 'draft'
  const price = formatPrice(vehicle.price)

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
      <div className="aspect-video bg-gray-100 relative">
        {vehicle.hero_image ? (
          <img
            src={vehicle.hero_image.cdn_url}
            alt={title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
            No image
          </div>
        )}
        <span className={cn(
          'absolute top-2 right-2 text-xs font-medium px-2 py-0.5 rounded-full capitalize',
          STATUS_STYLES[status] ?? STATUS_STYLES.draft,
        )}>
          {status}
        </span>
      </div>

      <div className="p-4">
        <h3 className="font-semibold text-gray-900 text-sm truncate">{title}</h3>
        {price && <p className="text-indigo-600 font-bold text-sm mt-0.5">{price}</p>}
        {vehicle.odometer != null && (
          <p className="text-gray-500 text-xs mt-0.5">{vehicle.odometer.toLocaleString()} km</p>
        )}

        <div className="flex items-center gap-2 mt-3">
          <Link
            to={`/dashboard/vehicles/${vehicle.id}`}
            className="flex-1 text-center text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 py-1.5 rounded-lg transition-colors"
          >
            <ExternalLink className="w-3 h-3 inline mr-1" />
            View
          </Link>
          <Link
            to={`/dashboard/vehicles/${vehicle.id}/edit`}
            className="flex-1 text-center text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 py-1.5 rounded-lg transition-colors"
          >
            <Pencil className="w-3 h-3 inline mr-1" />
            Edit
          </Link>
          <button
            onClick={() => {
              if (window.confirm(`Delete "${title}"?`)) onDelete(vehicle.id)
            }}
            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
