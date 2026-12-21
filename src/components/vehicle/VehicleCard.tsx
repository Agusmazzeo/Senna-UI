import { Link } from 'react-router'
import { Pencil, Trash2, ExternalLink } from 'lucide-react'
import type { Vehicle } from '@/types/vehicle'

type PillVariant = 'active' | 'draft' | 'sold' | 'inactive'

const PILL_CONFIG: Record<string, { dot: string; text: string; bg: string; border: string; label: string }> = {
  active:   { dot: '#10B981', text: '#15803D', bg: 'rgba(16,185,129,0.12)',  border: 'rgba(16,185,129,0.28)', label: 'Activo' },
  draft:    { dot: '#C0C0C0', text: '#707070', bg: 'rgba(112,112,112,0.10)', border: 'rgba(112,112,112,0.22)', label: 'Borrador' },
  sold:     { dot: '#0EA5E9', text: '#0284C7', bg: 'rgba(14,165,233,0.12)',  border: 'rgba(14,165,233,0.28)', label: 'Vendido' },
  inactive: { dot: '#F43F5E', text: '#BE123C', bg: 'rgba(244,63,94,0.10)',   border: 'rgba(244,63,94,0.22)',  label: 'Inactivo' },
}

interface Props {
  vehicle: Vehicle
  onDelete: (id: string) => void
}

function formatPrice(price?: string | null) {
  if (!price) return null
  const n = parseFloat(price)
  if (isNaN(n)) return null
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(n)
}

export function VehicleCard({ vehicle, onDelete }: Props) {
  const title = [vehicle.year, vehicle.make, vehicle.model, vehicle.trim].filter(Boolean).join(' ') || 'Vehículo sin nombre'
  const status = (vehicle.status?.toLowerCase() ?? 'draft') as PillVariant
  const price = formatPrice(vehicle.price)
  const pill = PILL_CONFIG[status] ?? PILL_CONFIG.draft

  return (
    <div className="bg-surface rounded-2xl overflow-hidden border border-border hover:shadow-md transition-shadow">
      {/* Image */}
      <div className="aspect-video relative overflow-hidden" style={{ backgroundColor: '#1A2332' }}>
        {vehicle.hero_image ? (
          <img
            src={vehicle.hero_image.cdn_url}
            alt={title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div
            className="w-full h-full flex flex-col items-center justify-center gap-1"
            style={{ color: 'rgba(255,255,255,0.25)' }}
          >
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center border"
              style={{ backgroundColor: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.10)' }}
            >
              <span className="text-sm opacity-50">⬜</span>
            </div>
            <span className="font-mono tracking-wide uppercase" style={{ fontSize: 9, color: 'rgba(255,255,255,0.20)' }}>
              Sin imagen
            </span>
          </div>
        )}
        {/* Status pill */}
        <span
          className="absolute top-2.5 right-2.5 flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border"
          style={{ backgroundColor: pill.bg, borderColor: pill.border, color: pill.text }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: pill.dot }} />
          {pill.label}
        </span>
      </div>

      {/* Body */}
      <div className="p-4">
        <div className="flex items-start gap-2.5 mb-2">
          <div className="w-0.5 h-5 rounded-full shrink-0 mt-0.5" style={{ backgroundColor: '#0EA5E9' }} />
          <div className="min-w-0">
            <h3 className="font-semibold text-text-primary text-sm truncate leading-tight">{title}</h3>
            {price && (
              <p className="font-bold text-sm mt-0.5" style={{ color: '#0EA5E9' }}>{price}</p>
            )}
            {vehicle.odometer != null && (
              <p className="text-xs font-mono mt-0.5 text-text-muted">{vehicle.odometer.toLocaleString('es')} km</p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 mt-3">
          <Link
            to={`/dashboard/vehicles/${vehicle.id}`}
            className="flex-1 text-center text-xs font-medium py-1.5 rounded-lg transition-colors bg-canvas hover:bg-border text-text-secondary"
          >
            <ExternalLink className="w-3 h-3 inline mr-1 opacity-70" />
            Ver
          </Link>
          <Link
            to={`/dashboard/vehicles/${vehicle.id}/edit`}
            className="flex-1 text-center text-xs font-medium py-1.5 rounded-lg transition-colors"
            style={{ backgroundColor: '#E0F2FE', color: '#0284C7' }}
          >
            <Pencil className="w-3 h-3 inline mr-1 opacity-80" />
            Editar
          </Link>
          <button
            onClick={() => {
              if (window.confirm(`¿Eliminar "${title}"?`)) onDelete(vehicle.id)
            }}
            className="p-1.5 rounded-lg transition-colors text-text-muted hover:text-danger-text hover:bg-danger-light"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
