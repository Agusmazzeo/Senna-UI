import type { Vehicle } from '@/types/vehicle'

interface Props {
  vehicle: Vehicle
}

function SectionHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border" style={{ backgroundColor: '#FAFAFA' }}>
      <div className="w-0.5 h-4 rounded-full" style={{ backgroundColor: '#0EA5E9' }} />
      <span className="text-xs font-semibold uppercase tracking-widest text-text-secondary">{title}</span>
    </div>
  )
}

function Row({ label, value, odd, mono = false }: {
  label: string; value?: string | number | null; odd: boolean; mono?: boolean
}) {
  if (value == null || value === '') return null
  return (
    <div
      className="flex justify-between items-center py-2.5 px-4 border-b border-border last:border-0"
      style={{ backgroundColor: odd ? '#F8F9FA' : '#FFFFFF' }}
    >
      <span className="text-sm text-text-secondary">{label}</span>
      <span className={`text-sm font-medium text-text-primary text-right${mono ? ' font-mono' : ''}`}>
        {value}
      </span>
    </div>
  )
}

function Section({ title, rows }: {
  title: string
  rows: { label: string; value?: string | number | null; mono?: boolean }[]
}) {
  const visible = rows.filter((r) => r.value != null && r.value !== '')
  if (visible.length === 0) return null
  return (
    <div className="bg-surface rounded-2xl border border-border overflow-hidden">
      <SectionHeader title={title} />
      {visible.map((r, i) => (
        <Row key={r.label} label={r.label} value={r.value} odd={i % 2 === 0} mono={r.mono} />
      ))}
    </div>
  )
}

export function SpecsPanel({ vehicle }: Props) {
  const snap = vehicle.config_snapshot
  const pt = snap?.powertrain
  const body = snap?.body
  const chassis = snap?.chassis
  const perf = snap?.performance
  const mfg = snap?.manufacturing

  return (
    <div className="space-y-4">
      {/* Identification */}
      <Section
        title="Identificación"
        rows={[
          { label: 'Marca',           value: vehicle.make },
          { label: 'Modelo',          value: vehicle.model },
          { label: 'Versión',         value: vehicle.trim },
          { label: 'Año',             value: vehicle.year,  mono: true },
          { label: 'VIN',             value: vehicle.vin,   mono: true },
          { label: 'Placa',           value: vehicle.plate, mono: true },
          { label: 'Tipo de listado', value: vehicle.listing_type },
          { label: 'Estado',          value: vehicle.status },
        ]}
      />

      {/* Physical */}
      <Section
        title="Datos físicos"
        rows={[
          { label: 'Kilometraje',    value: vehicle.odometer != null ? `${vehicle.odometer.toLocaleString('es')} km` : null, mono: true },
          { label: 'Color exterior', value: vehicle.exterior_color },
          { label: 'Color interior', value: vehicle.interior_color },
        ]}
      />

      {/* Powertrain */}
      {pt && (
        <Section
          title="Motor y transmisión"
          rows={[
            { label: 'Combustible',   value: pt.engineFuelType },
            { label: 'Potencia',      value: pt.engineHp != null ? `${pt.engineHp} hp` : null, mono: true },
            { label: 'Transmisión',   value: pt.transmissionType },
            { label: 'Tracción',      value: pt.drivetrain },
          ]}
        />
      )}

      {/* Body */}
      {body && (
        <Section
          title="Carrocería"
          rows={[
            { label: 'Estilo',    value: body.bodyStyle },
            { label: 'Puertas',   value: body.doorCount,  mono: true },
            { label: 'Asientos',  value: body.seatCount,  mono: true },
            { label: 'Alto',      value: body.heightMm != null ? `${body.heightMm} mm` : null, mono: true },
            { label: 'Ancho',     value: body.widthMm != null  ? `${body.widthMm} mm`  : null, mono: true },
          ]}
        />
      )}

      {/* Chassis */}
      {chassis && (
        <Section
          title="Chasis y suspensión"
          rows={[
            { label: 'Neumáticos',         value: chassis.tireSize, mono: true },
            { label: 'Rines',              value: chassis.rimSize != null ? `${chassis.rimSize}"` : null, mono: true },
            { label: 'Suspensión delantera', value: chassis.suspensionFront },
            { label: 'Suspensión trasera',   value: chassis.suspensionRear },
            { label: 'Frenos delanteros',    value: chassis.brakesFront },
            { label: 'Frenos traseros',      value: chassis.brakesRear },
          ]}
        />
      )}

      {/* Performance */}
      {perf && (
        <Section
          title="Desempeño"
          rows={[
            { label: 'Vel. máxima',    value: perf.topSpeedKmh != null ? `${perf.topSpeedKmh} km/h` : null, mono: true },
            { label: '0–100 km/h',     value: perf.acceleration0100Sec != null ? `${perf.acceleration0100Sec} s` : null, mono: true },
            { label: 'Consumo mixto',  value: perf.consumptionMixedL100km != null ? `${perf.consumptionMixedL100km} L/100km` : null, mono: true },
          ]}
        />
      )}

      {/* Manufacturing */}
      {mfg && (
        <Section
          title="Fabricación"
          rows={[
            { label: 'País de origen', value: mfg.manufacturingCountry },
            { label: 'Años de producción', value: mfg.manufacturingYears, mono: true },
            { label: 'Plataforma',     value: mfg.platform },
          ]}
        />
      )}
    </div>
  )
}
