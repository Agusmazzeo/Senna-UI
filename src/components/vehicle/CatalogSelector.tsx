import { useAvailableYears, useAvailableMakes, useAvailableModels, useAvailableTrims, useVehicleConfigurationId } from '@/hooks/useCatalogSelects'

interface Selected {
  year: number | null
  make: string | null
  model: string | null
  trim: string | null
  configurationId: string | null
}

interface Props {
  value: Selected
  onChange: (selected: Selected) => void
}

function Select({
  label,
  value,
  options,
  onChange,
  loading,
  disabled,
}: {
  label: string
  value: string | number | null
  options: (string | number)[]
  onChange: (v: string) => void
  loading?: boolean
  disabled?: boolean
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled || loading}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-50 disabled:text-gray-400"
      >
        <option value="">{loading ? 'Loading…' : `Select ${label}`}</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    </div>
  )
}

export function CatalogSelector({ value, onChange }: Props) {
  const { year, make, model, trim } = value

  const { data: yearsData, loading: yearsLoading } = useAvailableYears()
  const { data: makesData, loading: makesLoading } = useAvailableMakes(year)
  const { data: modelsData, loading: modelsLoading } = useAvailableModels(year, make)
  const { data: trimsData, loading: trimsLoading } = useAvailableTrims(year, make, model)
  const { data: configData } = useVehicleConfigurationId(year, make, model, trim)

  const configId = configData?.listVehicleConfigurations?.items?.[0]?.id ?? null

  const setYear = (v: string) => onChange({ year: v ? parseInt(v) : null, make: null, model: null, trim: null, configurationId: null })
  const setMake = (v: string) => onChange({ ...value, make: v || null, model: null, trim: null, configurationId: null })
  const setModel = (v: string) => onChange({ ...value, model: v || null, trim: null, configurationId: null })
  const setTrim = (v: string) => {
    onChange({ ...value, trim: v || null, configurationId: configId })
  }

  // Update configId when query resolves
  if (trim && configId && configId !== value.configurationId) {
    onChange({ ...value, configurationId: configId })
  }

  return (
    <div className="grid grid-cols-2 gap-4">
      <Select
        label="Year"
        value={year}
        options={(yearsData?.availableYears ?? []).slice().sort((a, b) => b - a)}
        onChange={setYear}
        loading={yearsLoading}
      />
      <Select
        label="Make"
        value={make}
        options={makesData?.availableMakes ?? []}
        onChange={setMake}
        loading={makesLoading}
        disabled={year == null}
      />
      <Select
        label="Model"
        value={model}
        options={modelsData?.availableModels ?? []}
        onChange={setModel}
        loading={modelsLoading}
        disabled={make == null}
      />
      <Select
        label="Trim"
        value={trim}
        options={trimsData?.availableTrims ?? []}
        onChange={setTrim}
        loading={trimsLoading}
        disabled={model == null}
      />
      {configId && (
        <div className="col-span-2 text-xs text-indigo-600 bg-indigo-50 rounded px-2 py-1">
          Catalog configuration found (ID: {configId.slice(0, 8)}…)
        </div>
      )}
    </div>
  )
}
