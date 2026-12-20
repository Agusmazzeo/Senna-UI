import { CheckCircle2, Circle } from 'lucide-react'
import type { ShotlistItem } from '@/types/shotlist'
import type { VehicleImage } from '@/types/vehicle'
import { cn } from '@/lib/cn'

interface Props {
  shotlistItems: ShotlistItem[]
  vehicleImages: VehicleImage[]
}

export function ShotChecklist({ shotlistItems, vehicleImages }: Props) {
  const capturedSlugs = new Set(vehicleImages.map((img) => img.image_type))

  const required = shotlistItems.filter((item) => item.is_required)
  const optional = shotlistItems.filter((item) => !item.is_required)

  const completedRequired = required.filter((item) => capturedSlugs.has(item.slug)).length
  const pct = required.length > 0 ? Math.round((completedRequired / required.length) * 100) : 100

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex-1 bg-gray-200 rounded-full h-2 overflow-hidden">
          <div
            className={cn(
              'h-2 rounded-full transition-all duration-500',
              pct === 100 ? 'bg-green-500' : pct > 50 ? 'bg-yellow-500' : 'bg-red-400',
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="text-sm font-medium text-gray-700">{pct}% complete</span>
      </div>

      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Required Shots</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {required.map((item) => {
            const done = capturedSlugs.has(item.slug)
            return (
              <div
                key={item.id}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-lg text-sm',
                  done ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-500',
                )}
              >
                {done
                  ? <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  : <Circle className="w-4 h-4 text-gray-300 shrink-0" />}
                <span className="truncate">{item.name}</span>
              </div>
            )
          })}
        </div>
      </div>

      {optional.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Optional Shots</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {optional.map((item) => {
              const done = capturedSlugs.has(item.slug)
              return (
                <div
                  key={item.id}
                  className={cn(
                    'flex items-center gap-2 px-3 py-2 rounded-lg text-sm',
                    done ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-400',
                  )}
                >
                  {done
                    ? <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                    : <Circle className="w-4 h-4 text-gray-200 shrink-0" />}
                  <span className="truncate">{item.name}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
