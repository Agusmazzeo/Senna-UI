import { useState } from 'react'
import { useParams, Link } from 'react-router'
import { ArrowLeft, Pencil, Share2, Copy } from 'lucide-react'
import { useVehicleDetail, useVehicleImages, useDefaultShotlist } from '@/hooks/useVehicleDetail'
import { ImageGallery } from '@/components/vehicle/ImageGallery'
import { ImageUploader } from '@/components/vehicle/ImageUploader'
import { SpecsPanel } from '@/components/vehicle/SpecsPanel'
import { ShotChecklist } from '@/components/vehicle/ShotChecklist'
import { useDeleteImage } from '@/hooks/useImageManagement'
import { cn } from '@/lib/cn'

type Tab = 'gallery' | 'specs' | 'shotlist'

export function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [tab, setTab] = useState<Tab>('gallery')
  const [copied, setCopied] = useState(false)

  const { data: vehicle, isLoading } = useVehicleDetail(id!)
  const { data: images = [] } = useVehicleImages(id!)
  const { data: shotlist } = useDefaultShotlist()
  const { mutate: deleteImage } = useDeleteImage(id!)

  if (isLoading) {
    return <div className="p-6 animate-pulse">Loading…</div>
  }
  if (!vehicle) {
    return <div className="p-6 text-red-600">Vehicle not found.</div>
  }

  const title = [vehicle.year, vehicle.make, vehicle.model, vehicle.trim].filter(Boolean).join(' ') || 'Vehicle'

  const copyShareLink = () => {
    const url = `${window.location.origin}/vehicles/${id}`
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const TABS: { key: Tab; label: string }[] = [
    { key: 'gallery', label: `Gallery (${images.length})` },
    { key: 'specs', label: 'Specs' },
    { key: 'shotlist', label: 'Shot Checklist' },
  ]

  return (
    <div className="p-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link to="/dashboard/vehicles" className="text-gray-500 hover:text-gray-900">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-xl font-bold text-gray-900 flex-1">{title}</h1>
        <button
          onClick={copyShareLink}
          className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-indigo-600 border border-gray-200 px-3 py-1.5 rounded-lg transition-colors"
          title="Copy shareable link"
        >
          {copied ? <Copy className="w-4 h-4 text-green-600" /> : <Share2 className="w-4 h-4" />}
          {copied ? 'Copied!' : 'Share'}
        </button>
        <Link
          to={`/dashboard/vehicles/${id}/edit`}
          className="flex items-center gap-1.5 text-sm bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Pencil className="w-4 h-4" />
          Edit
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200 mb-6">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              'px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px',
              tab === key
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-900',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'gallery' && (
        <div className="space-y-4">
          <ImageGallery
            images={images}
            vehicleId={id!}
            onDeleteImage={(imgId) => deleteImage({ vehicleId: id!, imageId: imgId })}
            canEdit
          />
          <ImageUploader vehicleId={id!} />
          {/* Web note: video upload requires phone camera — view only if media_urls exist */}
          {(vehicle as unknown as { media_urls?: string[] }).media_urls?.length ? (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Videos</h3>
              <div className="grid gap-3">
                {(vehicle as unknown as { media_urls: string[] }).media_urls.map((url: string) => (
                  <video key={url} src={url} controls className="w-full rounded-lg max-h-72 bg-black" />
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-2">
                Video upload requires the Senna mobile app.
              </p>
            </div>
          ) : null}
        </div>
      )}

      {tab === 'specs' && <SpecsPanel vehicle={vehicle} />}

      {tab === 'shotlist' && shotlist && (
        <ShotChecklist shotlistItems={shotlist.items} vehicleImages={images} />
      )}
    </div>
  )
}
