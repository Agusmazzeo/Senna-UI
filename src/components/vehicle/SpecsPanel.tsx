import type { Vehicle } from '@/types/vehicle'

interface Props {
  vehicle: Vehicle
}

function Row({ label, value }: { label: string; value?: string | number | null }) {
  if (value == null || value === '') return null
  return (
    <div className="flex justify-between py-2 border-b border-gray-100 last:border-0">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900">{value}</span>
    </div>
  )
}

export function SpecsPanel({ vehicle }: Props) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-1">
      <Row label="Make" value={vehicle.make} />
      <Row label="Model" value={vehicle.model} />
      <Row label="Trim" value={vehicle.trim} />
      <Row label="Year" value={vehicle.year} />
      <Row label="VIN" value={vehicle.vin} />
      <Row label="Plate" value={vehicle.plate} />
      <Row label="Odometer" value={vehicle.odometer != null ? `${vehicle.odometer.toLocaleString()} km` : null} />
      <Row label="Exterior Color" value={vehicle.exterior_color} />
      <Row label="Interior Color" value={vehicle.interior_color} />
      <Row label="Listing Type" value={vehicle.listing_type} />
      <Row label="Status" value={vehicle.status} />
    </div>
  )
}
