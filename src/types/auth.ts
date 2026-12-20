export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  username: string
  password: string
  first_name?: string
  last_name?: string
}

export interface AuthResponse {
  token: string
}

export interface JwtPayload {
  user_id: string
  user_type: 'individual' | 'dealership' | 'admin'
  dealership_id?: string
  exp: number
}

export interface UserProfile {
  id: string
  email: string
  username: string
  first_name?: string
  last_name?: string
  phone?: string
  avatar_url?: string
}
