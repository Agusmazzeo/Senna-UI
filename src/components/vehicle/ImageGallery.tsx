import { useState } from 'react'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { VehicleImage } from '@/types/vehicle'

interface Props {
  images: VehicleImage[]
  vehicleId: string
  onDeleteImage?: (imageId: string) => void
  canEdit?: boolean
}

export function ImageGallery({ images, onDeleteImage, canEdit }: Props) {
  const [lightbox, setLightbox] = useState<number | null>(null)
  const sorted = [...images].sort((a, b) => a.display_order - b.display_order)

  const prev = () => setLightbox((n) => (n != null ? Math.max(0, n - 1) : null))
  const next = () => setLightbox((n) => (n != null ? Math.min(sorted.length - 1, n + 1) : null))

  if (images.length === 0) {
    return (
      <div className="border-2 border-dashed border-border rounded-2xl h-40 flex items-center justify-center text-xs font-mono uppercase tracking-widest text-text-muted">
        Aún no hay imágenes
      </div>
    )
  }

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {sorted.map((img, idx) => (
          <div key={img.id} className="relative group aspect-video bg-gray-100 rounded-lg overflow-hidden">
            <img
              src={img.cdn_url}
              alt={img.alt_text || img.image_type}
              className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
              onClick={() => setLightbox(idx)}
            />
            {img.is_primary && (
              <span
                className="absolute top-1.5 left-1.5 text-white text-xs px-2 py-0.5 rounded-full font-medium"
                style={{ backgroundColor: '#0EA5E9' }}
              >
                Principal
              </span>
            )}
            {canEdit && onDeleteImage && (
              <button
                onClick={(e) => { e.stopPropagation(); onDeleteImage(img.id) }}
                className="absolute top-1 right-1 bg-black/50 text-white rounded p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-3 h-3" />
              </button>
            )}
            <span className="absolute bottom-1 left-1 bg-black/50 text-white text-xs px-1 rounded capitalize">
              {img.image_type.replace(/-/g, ' ')}
            </span>
          </div>
        ))}
      </div>

      {/* Lightbox */}
      {lightbox != null && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center"
          onClick={() => setLightbox(null)}
        >
          <button
            className="absolute left-4 text-white p-2 hover:bg-white/10 rounded-full"
            onClick={(e) => { e.stopPropagation(); prev() }}
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <img
            src={sorted[lightbox].cdn_url}
            alt={sorted[lightbox].image_type}
            className="max-h-[85vh] max-w-[90vw] object-contain"
            onClick={(e) => e.stopPropagation()}
          />

          <button
            className="absolute right-4 text-white p-2 hover:bg-white/10 rounded-full"
            onClick={(e) => { e.stopPropagation(); next() }}
          >
            <ChevronRight className="w-6 h-6" />
          </button>

          <button
            className="absolute top-4 right-4 text-white p-2 hover:bg-white/10 rounded-full"
            onClick={() => setLightbox(null)}
          >
            <X className="w-6 h-6" />
          </button>

          <div className="absolute bottom-4 text-white text-sm">
            {lightbox + 1} / {sorted.length}
          </div>
        </div>
      )}
    </>
  )
}
