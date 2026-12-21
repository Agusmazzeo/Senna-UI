import { useRef, useState } from 'react'
import { Upload, X } from 'lucide-react'
import { useUploadImage } from '@/hooks/useImageManagement'
import { useDefaultShotlist } from '@/hooks/useVehicleDetail'

interface Props {
  vehicleId: string
}

const INPUT_CLASS = 'w-full border border-border rounded-xl px-3.5 py-2.5 text-sm bg-surface text-text-primary focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent transition-shadow'

export function ImageUploader({ vehicleId }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [imageType, setImageType] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)

  const { mutate: upload, isPending, error, reset: resetMutation } = useUploadImage(vehicleId)
  const { data: shotlist } = useDefaultShotlist()

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
    resetMutation()
  }

  const handleUpload = () => {
    if (!file || !imageType) return
    const fd = new FormData()
    fd.append('file', file)
    fd.append('image_type', imageType)
    upload(fd, {
      onSuccess: () => {
        setFile(null)
        setPreview(null)
        setImageType('')
        if (fileInputRef.current) fileInputRef.current.value = ''
      },
    })
  }

  const slugOptions = shotlist?.items.map((item) => ({ value: item.slug, label: item.name })) ?? []

  return (
    <div className="rounded-2xl border border-border bg-canvas p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2.5">
        <div className="w-0.5 h-4 rounded-full" style={{ backgroundColor: '#0EA5E9' }} />
        <span className="text-xs font-semibold uppercase tracking-widest text-text-secondary">Subir imagen</span>
      </div>

      {error && (
        <div
          className="text-xs rounded-lg px-3 py-2 border"
          style={{ backgroundColor: '#FFF1F2', borderColor: '#FECDD3', color: '#BE123C' }}
        >
          Error al subir. Verifica el tipo y tamaño del archivo (máx. 10 MB).
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-text-primary mb-1.5">Tipo de toma</label>
          <select
            value={imageType}
            onChange={(e) => setImageType(e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">Seleccionar tipo…</option>
            {slugOptions.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
            <option value="other">Otra</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-text-primary mb-1.5">Archivo</label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="w-full text-sm text-text-secondary file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:text-white cursor-pointer"
            style={{ '--file-bg': '#0EA5E9' } as React.CSSProperties}
          />
        </div>
      </div>

      {preview && (
        <div className="relative inline-block">
          <img src={preview} alt="Vista previa" className="h-24 w-auto rounded-xl object-cover border border-border" />
          <button
            onClick={() => { setPreview(null); setFile(null) }}
            className="absolute -top-2 -right-2 text-white rounded-full p-1"
            style={{ backgroundColor: '#F43F5E' }}
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-xs text-text-muted">
          Video requiere la <span className="font-medium">app móvil de Senna</span>.
        </p>
        <button
          onClick={handleUpload}
          disabled={!file || !imageType || isPending}
          className="flex items-center gap-1.5 text-white text-xs font-bold px-4 py-2 rounded-xl transition-colors disabled:opacity-40"
          style={{ backgroundColor: '#0EA5E9' }}
        >
          <Upload className="w-3.5 h-3.5" />
          {isPending ? 'Subiendo…' : 'Subir'}
        </button>
      </div>
    </div>
  )
}
