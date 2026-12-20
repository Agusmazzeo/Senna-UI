import { useRef, useState } from 'react'
import { Upload, X } from 'lucide-react'
import { useUploadImage } from '@/hooks/useImageManagement'
import { useDefaultShotlist } from '@/hooks/useVehicleDetail'

interface Props {
  vehicleId: string
}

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
    <div className="border border-dashed border-indigo-200 bg-indigo-50/50 rounded-xl p-4 space-y-3">
      <h3 className="text-sm font-semibold text-gray-700">Upload Image</h3>

      {error && (
        <div className="text-red-600 text-xs bg-red-50 rounded px-2 py-1">Upload failed. Check file type/size (max 10MB).</div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Shot Type</label>
          <select
            value={imageType}
            onChange={(e) => setImageType(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
          >
            <option value="">Select type…</option>
            {slugOptions.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
            <option value="other">Other</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">File</label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="w-full text-sm text-gray-600 file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:bg-indigo-600 file:text-white hover:file:bg-indigo-700"
          />
        </div>
      </div>

      {preview && (
        <div className="relative inline-block">
          <img src={preview} alt="preview" className="h-24 w-auto rounded-lg object-cover border border-gray-200" />
          <button
            onClick={() => { setPreview(null); setFile(null) }}
            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-400">
          Video upload requires the <strong>Senna mobile app</strong>.
        </p>
        <button
          onClick={handleUpload}
          disabled={!file || !imageType || isPending}
          className="flex items-center gap-1.5 bg-indigo-600 text-white text-xs px-3 py-1.5 rounded-lg hover:bg-indigo-700 disabled:opacity-40"
        >
          <Upload className="w-3 h-3" />
          {isPending ? 'Uploading…' : 'Upload'}
        </button>
      </div>
    </div>
  )
}
