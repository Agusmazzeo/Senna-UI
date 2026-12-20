import { apiClient } from './client'
import type { AuthResponse, LoginRequest, RegisterRequest, UserProfile } from '@/types/auth'

export const loginUser = (data: LoginRequest) =>
  apiClient<AuthResponse>('/auth/login', { method: 'POST', body: data })

export const registerUser = (data: RegisterRequest) =>
  apiClient<AuthResponse>('/auth/register', { method: 'POST', body: data })

export const fetchProfile = () =>
  apiClient<UserProfile>('/my/profile', { auth: true })
