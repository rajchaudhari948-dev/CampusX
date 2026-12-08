import { env } from '@/integrations/env'

export const MAP_DEFAULTS = {
  center: env.campusCenter,
  zoom: 16,
  minZoom: 14,
  maxZoom: 19,
  tileUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; OpenStreetMap contributors',
} as const

let leafletPromise: Promise<typeof import('leaflet')> | null = null

/**
 * Dynamically imports Leaflet JS and CSS only when the map route is mounted.
 */
export async function loadLeaflet(): Promise<typeof import('leaflet')> {
  if (!leafletPromise) {
    leafletPromise = Promise.all([
      import('leaflet'),
      import('leaflet/dist/leaflet.css'),
    ]).then(([leafletModule]) => leafletModule)
  }
  return leafletPromise
}
