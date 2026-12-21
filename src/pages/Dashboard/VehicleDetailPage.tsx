import { useState, useMemo } from 'react'
import { useParams, Link } from 'react-router'
import { ArrowLeft, Pencil, Share2, Copy, Images } from 'lucide-react'
import { useVehicleDetail, useVehicleImages, useDefaultShotlist } from '@/hooks/useVehicleDetail'
import { ImageUploader } from '@/components/vehicle/ImageUploader'
import { SpecsPanel } from '@/components/vehicle/SpecsPanel'
import { FeaturesPanel } from '@/components/vehicle/FeaturesPanel'
import { ShotChecklist } from '@/components/vehicle/ShotChecklist'
import { useDeleteImage } from '@/hooks/useImageManagement'
import { cn } from '@/lib/cn'
import type { VehicleImage } from '@/types/vehicle'

type Tab = 'specs' | 'features' | 'gallery' | 'checklist'

const STATUS_PILL: Record<string, { dot: string; text: string; bg: string; border: string; label: string }> = {
  active:   { dot: '#10B981', text: '#15803D', bg: 'rgba(16,185,129,0.12)',  border: 'rgba(16,185,129,0.28)', label: 'Activo' },
  draft:    { dot: '#C0C0C0', text: '#707070', bg: 'rgba(112,112,112,0.10)', border: 'rgba(112,112,112,0.22)', label: 'Borrador' },
  sold:     { dot: '#0EA5E9', text: '#0284C7', bg: 'rgba(14,165,233,0.12)',  border: 'rgba(14,165,233,0.28)', label: 'Vendido' },
  inactive: { dot: '#F43F5E', text: '#BE123C', bg: 'rgba(244,63,94,0.10)',   border: 'rgba(244,63,94,0.22)',  label: 'Inactivo' },
}

const TABS: { key: Tab; label: string }[] = [
  { key: 'specs',     label: 'Especificaciones' },
  { key: 'features',  label: 'Equipamiento' },
  { key: 'gallery',   label: 'Galería' },
  { key: 'checklist', label: 'Lista de tomas' },
]

function formatPrice(price?: string | null) {
  if (!price) return null
  const n = parseFloat(price)
  if (isNaN(n)) return null
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(n)
}

// Image type → readable label
const TYPE_LABELS: Record<string, string> = {
  exterior:        'Exterior',
  interior:        'Interior',
  'front-left':    'Frontal',
  'rear-right':    'Trasero',
  engine:          'Motor',
  trunk:           'Cajuela',
  dashboard:       'Tablero',
  odometer:        'Odómetro',
  other:           'Otras',
}
function typeLabel(t: string) {
  return TYPE_LABELS[t] ?? t.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

export function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [activeType, setActiveType] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('specs')
  const [copied, setCopied] = useState(false)

  const { data: vehicle, isLoading } = useVehicleDetail(id!)
  const { data: rawImages = [] } = useVehicleImages(id!)
  const { data: shotlist } = useDefaultShotlist()
  const { mutate: deleteImage } = useDeleteImage(id!)

  // Sort by display_order, primary first
  const allImages: VehicleImage[] = useMemo(
    () => [...rawImages].sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0) || a.display_order - b.display_order),
    [rawImages],
  )

  // Derive unique image types for filter tabs
  const imageTypes = useMemo(() => {
    const seen = new Set<string>()
    allImages.forEach((img) => seen.add(img.image_type))
    return Array.from(seen)
  }, [allImages])

  // Filtered images for the viewer + thumbnails
  const viewImages = useMemo(
    () => (activeType ? allImages.filter((img) => img.image_type === activeType) : allImages),
    [allImages, activeType],
  )

  // Keep selectedIdx in bounds when filter changes
  const safeIdx = Math.min(selectedIdx, Math.max(0, viewImages.length - 1))
  const heroUrl = viewImages[safeIdx]?.cdn_url ?? vehicle?.hero_image?.cdn_url ?? null

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="h-5 w-48 rounded-lg animate-pulse mb-6" style={{ backgroundColor: '#EBEBEB' }} />
        <div className="flex gap-6">
          <div className="flex-1 aspect-video rounded-2xl animate-pulse" style={{ backgroundColor: '#EBEBEB' }} />
          <div className="w-80 h-80 rounded-2xl animate-pulse" style={{ backgroundColor: '#EBEBEB' }} />
        </div>
      </div>
    )
  }
  if (!vehicle) {
    return <div className="p-6" style={{ color: '#BE123C' }}>Vehículo no encontrado.</div>
  }

  const status = vehicle.status?.toLowerCase() ?? 'draft'
  const pill = STATUS_PILL[status] ?? STATUS_PILL.draft
  const price = formatPrice(vehicle.price)

  const copyShareLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/vehicles/${id}`).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const THUMB_VISIBLE = 4

  return (
    <div className="bg-canvas min-h-screen">

      {/* ── Breadcrumb ──────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface">
        <nav className="flex items-center gap-2 text-sm text-text-secondary">
          <Link to="/dashboard/vehicles" className="flex items-center gap-1.5 hover:text-text-primary transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Vehículos
          </Link>
          {vehicle.make && (
            <>
              <span style={{ color: '#C0C0C0' }}>/</span>
              <span className="text-text-secondary">{vehicle.make}</span>
            </>
          )}
          {vehicle.model && (
            <>
              <span style={{ color: '#C0C0C0' }}>/</span>
              <span className="text-text-primary font-medium">{vehicle.model}</span>
            </>
          )}
        </nav>
        <button
          onClick={copyShareLink}
          className="flex items-center gap-1.5 text-sm text-text-secondary hover:text-text-primary transition-colors"
        >
          {copied ? <Copy className="w-4 h-4" style={{ color: '#10B981' }} /> : <Share2 className="w-4 h-4" />}
          {copied ? '¡Copiado!' : 'Compartir'}
        </button>
      </div>

      {/* ── Main 2-column body ──────────────────────────────────── */}
      <div className="flex gap-6 p-6 items-start">

        {/* LEFT — image viewer + tabs */}
        <div className="flex-1 min-w-0">

          {/* Hero viewer */}
          <div
            className="relative rounded-2xl overflow-hidden border border-border"
            style={{ backgroundColor: '#1A2332', aspectRatio: '16/9' }}
          >
            {heroUrl ? (
              <img
                src={heroUrl}
                alt={[vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(' ')}
                className="w-full h-full object-cover"
              />
            ) : (
              <div
                className="w-full h-full flex flex-col items-center justify-center gap-2"
                style={{ color: 'rgba(255,255,255,0.25)' }}
              >
                <Images className="w-10 h-10 opacity-30" />
                <span className="text-xs font-mono uppercase tracking-widest">Sin imágenes</span>
              </div>
            )}

            {/* Image type filter tabs — bottom of hero */}
            {imageTypes.length > 1 && (
              <div className="absolute bottom-3 left-3 flex gap-1.5 flex-wrap">
                <button
                  onClick={() => { setActiveType(null); setSelectedIdx(0) }}
                  className={cn(
                    'px-3 py-1 rounded-full text-xs font-medium transition-colors border',
                    activeType === null
                      ? 'bg-white text-text-primary border-transparent shadow-sm'
                      : 'border-white/30 text-white/80 hover:bg-white/10',
                  )}
                  style={activeType !== null ? { backgroundColor: 'rgba(0,0,0,0.45)' } : {}}
                >
                  Todas
                </button>
                {imageTypes.map((t) => (
                  <button
                    key={t}
                    onClick={() => { setActiveType(t); setSelectedIdx(0) }}
                    className={cn(
                      'px-3 py-1 rounded-full text-xs font-medium transition-colors border',
                      activeType === t
                        ? 'bg-white text-text-primary border-transparent shadow-sm'
                        : 'border-white/30 text-white/80 hover:bg-white/10',
                    )}
                    style={activeType !== t ? { backgroundColor: 'rgba(0,0,0,0.45)' } : {}}
                  >
                    {typeLabel(t)}
                  </button>
                ))}
              </div>
            )}

            {/* Primary badge */}
            {viewImages[safeIdx]?.is_primary && (
              <span
                className="absolute top-3 left-3 text-white text-xs px-2.5 py-1 rounded-full font-medium"
                style={{ backgroundColor: '#0EA5E9' }}
              >
                Principal
              </span>
            )}
          </div>

          {/* Thumbnail strip */}
          {allImages.length > 0 && (
            <div className="flex gap-2 mt-3">
              {viewImages.slice(0, THUMB_VISIBLE).map((img, idx) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedIdx(idx)}
                  className={cn(
                    'flex-1 aspect-video rounded-xl overflow-hidden border-2 transition-all shrink-0',
                    safeIdx === idx ? 'border-accent' : 'border-transparent hover:border-border',
                  )}
                  style={{ maxWidth: 160 }}
                >
                  <img src={img.cdn_url} alt={img.image_type} className="w-full h-full object-cover" />
                </button>
              ))}
              {viewImages.length > THUMB_VISIBLE && (
                <button
                  onClick={() => setTab('gallery')}
                  className="flex-1 aspect-video rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-1 hover:border-accent transition-colors shrink-0"
                  style={{ maxWidth: 160, backgroundColor: '#F8F9FA' }}
                >
                  <Images className="w-4 h-4 text-text-muted" />
                  <span className="text-xs font-mono text-text-muted">
                    +{viewImages.length - THUMB_VISIBLE} fotos
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Section tabs */}
          <div className="flex border-b border-border mt-6">
            {TABS.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={cn(
                  'px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-px',
                  tab === key
                    ? 'border-accent text-accent'
                    : 'border-transparent text-text-secondary hover:text-text-primary',
                )}
              >
                {key === 'gallery' ? `${label} (${allImages.length})` : label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="pt-6">
            {tab === 'specs' && <SpecsPanel vehicle={vehicle} />}

            {tab === 'features' && (
              <FeaturesPanel
                catalogFeatures={vehicle.catalog_features}
                featuresDetail={vehicle.features_detail}
              />
            )}

            {tab === 'gallery' && (
              <div className="space-y-5">
                {/* Full gallery grid */}
                {allImages.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {allImages.map((img, idx) => (
                      <div
                        key={img.id}
                        className="group relative aspect-video rounded-xl overflow-hidden border border-border cursor-pointer"
                        onClick={() => { setSelectedIdx(idx); setActiveType(null); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                      >
                        <img src={img.cdn_url} alt={img.image_type} className="w-full h-full object-cover group-hover:opacity-90 transition-opacity" />
                        {img.is_primary && (
                          <span className="absolute top-1.5 left-1.5 text-white text-xs px-2 py-0.5 rounded-full font-medium" style={{ backgroundColor: '#0EA5E9' }}>
                            Principal
                          </span>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); deleteImage({ vehicleId: id!, imageId: img.id }) }}
                          className="absolute top-1.5 right-1.5 bg-black/50 text-white rounded-lg p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <span className="text-xs">✕</span>
                        </button>
                        <span className="absolute bottom-1.5 left-1.5 text-white text-xs px-1.5 py-0.5 rounded capitalize" style={{ backgroundColor: 'rgba(0,0,0,0.55)' }}>
                          {typeLabel(img.image_type)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-border rounded-2xl h-40 flex items-center justify-center text-xs font-mono uppercase tracking-widest text-text-muted">
                    Aún no hay imágenes
                  </div>
                )}
                <ImageUploader vehicleId={id!} />
                {(vehicle as unknown as { media_urls?: string[] }).media_urls?.length ? (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-0.5 h-4 rounded-full" style={{ backgroundColor: '#0EA5E9' }} />
                      <h3 className="text-xs font-semibold uppercase tracking-widest text-text-secondary">Videos</h3>
                    </div>
                    {(vehicle as unknown as { media_urls: string[] }).media_urls.map((url: string) => (
                      <video key={url} src={url} controls className="w-full rounded-xl max-h-72 bg-black mb-3" />
                    ))}
                    <p className="text-xs font-mono text-text-muted">La carga de videos requiere la app móvil de Senna.</p>
                  </div>
                ) : null}
              </div>
            )}

            {tab === 'checklist' && shotlist && (
              <ShotChecklist shotlistItems={shotlist.items} vehicleImages={rawImages} />
            )}
          </div>
        </div>

        {/* RIGHT — sticky info card */}
        <div className="hidden lg:block w-80 xl:w-96 shrink-0 sticky top-6 self-start">
          <div className="bg-surface rounded-2xl border border-border overflow-hidden shadow-sm">
            <div className="p-6">
              {/* Status pill */}
              <span
                className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border mb-4"
                style={{ backgroundColor: pill.bg, borderColor: pill.border, color: pill.text }}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: pill.dot }} />
                {pill.label}
              </span>

              {/* Year — large mono */}
              {vehicle.year && (
                <p
                  className="font-mono font-medium leading-none mb-1"
                  style={{ fontSize: 36, color: '#0EA5E9', letterSpacing: '-0.02em' }}
                >
                  {vehicle.year}
                </p>
              )}

              {/* Make + Model — large bold */}
              <h1 className="font-bold text-text-primary leading-tight mb-0.5" style={{ fontSize: 24 }}>
                {[vehicle.make, vehicle.model].filter(Boolean).join(' ') || 'Vehículo'}
              </h1>

              {/* Trim · odometer */}
              <p className="text-sm text-text-secondary mb-4">
                {[
                  vehicle.trim,
                  vehicle.odometer != null ? `${vehicle.odometer.toLocaleString('es')} km` : null,
                ].filter(Boolean).join(' · ') || ''}
              </p>

              {/* Price */}
              {price && (
                <p className="font-bold text-text-primary mb-4" style={{ fontSize: 28 }}>
                  {price}
                </p>
              )}

              {/* Quick info rows */}
              {[
                { label: 'Color exterior', value: vehicle.exterior_color, dot: true },
                { label: 'Color interior', value: vehicle.interior_color },
                { label: 'Placa',          value: vehicle.plate, mono: true },
                { label: 'VIN',            value: vehicle.vin,   mono: true },
                { label: 'Tipo',           value: vehicle.listing_type },
              ].map(({ label, value, mono, dot }) =>
                value ? (
                  <div key={label} className="flex justify-between items-center py-2 border-t border-border text-sm">
                    <span className="text-text-secondary">{label}</span>
                    <span className={`text-text-primary font-medium flex items-center gap-1.5${mono ? ' font-mono text-xs' : ''}`}>
                      {dot && (
                        <span
                          className="w-3 h-3 rounded-full border border-border inline-block shrink-0"
                          style={{ backgroundColor: value }}
                        />
                      )}
                      {value}
                    </span>
                  </div>
                ) : null,
              )}
            </div>

            {/* CTAs */}
            <div className="px-6 pb-6 pt-2 flex flex-col gap-2">
              <Link
                to={`/dashboard/vehicles/${id}/edit`}
                className="flex items-center justify-center gap-2 text-sm font-bold text-white py-3 rounded-xl transition-colors"
                style={{ backgroundColor: '#0EA5E9' }}
              >
                <Pencil className="w-4 h-4" />
                Editar vehículo
              </Link>
              <button
                onClick={copyShareLink}
                className="flex items-center justify-center gap-2 text-sm text-text-secondary border border-border py-2.5 rounded-xl transition-colors hover:bg-canvas"
              >
                {copied ? <Copy className="w-4 h-4" style={{ color: '#10B981' }} /> : <Share2 className="w-4 h-4" />}
                {copied ? '¡Copiado!' : 'Compartir'}
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}
