export type CampusZoneCategory =
  | 'academic'
  | 'library'
  | 'hostel'
  | 'dining'
  | 'medical'
  | 'sports'
  | 'administration'

export interface CampusLocation {
  id: string
  name: string
  code: string
  category: CampusZoneCategory
  latitude: number
  longitude: number
  description: string
  accessibilityNotes?: string
  openHours?: string
}
