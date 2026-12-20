export interface VehicleImage {
  id: string
  cdn_url: string
  image_type: string
  display_order: number
  is_primary: boolean
  alt_text?: string
  original_filename: string
}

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
  config_snapshot?: Record<string, unknown> | null
  features?: string[]
  hero_image?: { id: string; cdn_url: string } | null
  images?: VehicleImage[]
  created_at: string
  updated_at: string
}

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
