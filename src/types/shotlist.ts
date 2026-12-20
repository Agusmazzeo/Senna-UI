export interface ShotlistItem {
  id: string
  shotlist_id: string
  slug: string
  name: string
  description?: string
  avatar_cdn_url?: string
  display_order: number
  is_required: boolean
}

export interface Shotlist {
  id: string
  name: string
  slug: string
  items: ShotlistItem[]
}
