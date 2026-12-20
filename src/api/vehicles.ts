import { apiClient } from './client'
import type { Vehicle, CreateVehicleRequest, UpdateVehicleRequest } from '@/types/vehicle'

export const fetchMyVehicles = () =>
  apiClient<Vehicle[]>('/my/vehicles', { auth: true })

export const fetchMyVehicle = (id: string) =>
  apiClient<Vehicle>(`/my/vehicles/${id}`, { auth: true })

export const createVehicle = (data: CreateVehicleRequest) =>
  apiClient<Vehicle>('/my/vehicles', { method: 'POST', body: data, auth: true })

export const updateVehicle = (id: string, data: UpdateVehicleRequest) =>
  apiClient<Vehicle>(`/my/vehicles/${id}`, { method: 'PUT', body: data, auth: true })

export const deleteVehicle = (id: string) =>
  apiClient<void>(`/my/vehicles/${id}`, { method: 'DELETE', auth: true })
