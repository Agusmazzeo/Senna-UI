import { useQuery } from '@apollo/client'
import {
  AVAILABLE_YEARS,
  AVAILABLE_MAKES,
  AVAILABLE_MODELS,
  AVAILABLE_TRIMS,
  LIST_VEHICLE_CONFIGURATIONS,
} from '@/catalog/queries'

export function useAvailableYears() {
  return useQuery<{ availableYears: number[] }>(AVAILABLE_YEARS)
}

export function useAvailableMakes(year: number | null) {
  return useQuery<{ availableMakes: string[] }>(AVAILABLE_MAKES, {
    variables: { year },
    skip: year == null,
  })
}

export function useAvailableModels(year: number | null, make: string | null) {
  return useQuery<{ availableModels: string[] }>(AVAILABLE_MODELS, {
    variables: { year, make },
    skip: year == null || make == null,
  })
}

export function useAvailableTrims(year: number | null, make: string | null, model: string | null) {
  return useQuery<{ availableTrims: string[] }>(AVAILABLE_TRIMS, {
    variables: { year, make, model },
    skip: year == null || make == null || model == null,
  })
}

export function useVehicleConfigurationId(
  year: number | null,
  make: string | null,
  model: string | null,
  trim: string | null,
) {
  return useQuery<{
    listVehicleConfigurations: { items: Array<{ id: string; make: string; model: string; trim: string; year: number }> }
  }>(LIST_VEHICLE_CONFIGURATIONS, {
    variables: { input: { year, make, model, trim, limit: 1 } },
    skip: year == null || make == null || model == null || trim == null,
  })
}
