import { apiClient } from './client'
import type { Shotlist } from '@/types/shotlist'

export const fetchDefaultShotlist = () =>
  apiClient<Shotlist>('/shotlists/default', { auth: true })
