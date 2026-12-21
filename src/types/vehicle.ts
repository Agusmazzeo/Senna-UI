// ── Catalog config sub-types (from config_snapshot / Senna-Catalog) ──────────

export interface PowertrainConfig {
  engineFuelType?: string
  engineHp?: number
  transmissionType?: string
  drivetrain?: string
}

export interface BodyConfig {
  bodyStyle?: string
  doorCount?: number
  seatCount?: number
  heightMm?: number
  widthMm?: number
}

export interface ChassisConfig {
  tireSize?: string
  rimSize?: number
  suspensionFront?: string
  suspensionRear?: string
  brakesFront?: string
  brakesRear?: string
}

export interface PerformanceConfig {
  topSpeedKmh?: number
  acceleration0100Sec?: number
  consumptionMixedL100km?: number
}

export interface ManufacturingConfig {
  manufacturingCountry?: string
  manufacturingYears?: string
  platform?: string
}

export interface ConfigSnapshot {
  id?: string
  source_code?: string
  source?: string
  country?: string
  make?: string
  model?: string
  trim?: string
  year?: number
  description?: string | null
  features?: string[]
  powertrain?: PowertrainConfig | null
  body?: BodyConfig | null
  chassis?: ChassisConfig | null
  performance?: PerformanceConfig | null
  manufacturing?: ManufacturingConfig | null
}

// ── Feature types ─────────────────────────────────────────────────────────────

export interface FeatureDetail {
  id: string
  name: string
  slug: string
  category?: string
}

export interface CatalogFeature {
  id: string
  name: string
  label: string
  category: string
}

// ── Image types ───────────────────────────────────────────────────────────────

export interface VehicleImage {
  id: string
  cdn_url: string
  image_type: string
  display_order: number
  is_primary: boolean
  alt_text?: string
  original_filename: string
}

// ── Vehicle ───────────────────────────────────────────────────────────────────

export interface Vehicle {
  id: string
  user_id: string | null
  dealership_id: string | null
  listing_type_id: number
  listing_type: string
  status_id: number
  status: string
  make?: string | null
  model?: string | null
  trim?: string | null
  year?: number | null
  vin?: string | null
  plate?: string | null
  price?: string | null       // numeric comes as string from Go pgtype.Numeric
  odometer?: number | null
  exterior_color?: string | null
  interior_color?: string | null
  vehicle_configuration_id?: string | null
  config_snapshot?: ConfigSnapshot | null
  features_detail?: FeatureDetail[]
  catalog_features?: CatalogFeature[]
  hero_image?: { id: string; cdn_url: string } | null
  images?: VehicleImage[]
  created_at: string
  updated_at: string
}

// ── Request types ─────────────────────────────────────────────────────────────

export interface CreateVehicleRequest {
  make: string
  model: string
  trim: string
  year: number
  vin?: string
  plate?: string
  price?: number
  odometer?: number
  exterior_color?: string
  interior_color?: string
  vehicle_configuration_id?: string
  catalog_config?: Record<string, unknown>
  status_id?: number
}

export interface UpdateVehicleRequest {
  price?: number
  status_id?: number
  exterior_color?: string
  interior_color?: string
  odometer?: number
  catalog_config?: Record<string, unknown>
}
