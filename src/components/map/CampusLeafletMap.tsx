import { memo, useEffect, useRef, useState } from 'react'
import type { CircleMarker, LayerGroup, Map as LeafletMapInstance } from 'leaflet'
import { MAP_DEFAULTS, loadLeaflet } from '@/integrations/leaflet'
import { LoadingState } from '@/components/ui'
import type { CampusLocation } from '@/types'

export interface CampusLeafletMapProps {
  locations: CampusLocation[]
  selectedLocationId?: string | null
  onSelectLocation?: (location: CampusLocation) => void
}

function createSafePopupElement(loc: CampusLocation): HTMLElement {
  const wrapper = document.createElement('div')
  wrapper.className = 'space-y-1 text-xs'

  const header = document.createElement('div')
  const codeEl = document.createElement('strong')
  codeEl.textContent = loc.code
  header.appendChild(codeEl)
  header.appendChild(document.createTextNode(` · ${loc.name}`))

  const descEl = document.createElement('p')
  descEl.textContent = loc.description

  wrapper.appendChild(header)
  wrapper.appendChild(descEl)
  return wrapper
}

export const CampusLeafletMap = memo(function CampusLeafletMap({
  locations,
  selectedLocationId,
  onSelectLocation,
}: CampusLeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<LeafletMapInstance | null>(null)
  const leafletRef = useRef<typeof import('leaflet') | null>(null)
  const layerGroupRef = useRef<LayerGroup | null>(null)
  const markersByIdRef = useRef<Map<string, CircleMarker>>(new Map())
  const onSelectRef = useRef(onSelectLocation)
  const selectedIdRef = useRef(selectedLocationId)

  const [mapReady, setMapReady] = useState(false)
  const [mapError, setMapError] = useState<string | null>(null)

  useEffect(() => {
    onSelectRef.current = onSelectLocation
  }, [onSelectLocation])

  useEffect(() => {
    selectedIdRef.current = selectedLocationId
  }, [selectedLocationId])

  // 1. Initialize Leaflet map exactly once per container; clean up only on unmount
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let disposed = false

    void loadLeaflet()
      .then((L) => {
        if (disposed || !containerRef.current) return

        const map = L.map(containerRef.current, {
          center: [...MAP_DEFAULTS.center],
          zoom: MAP_DEFAULTS.zoom,
          minZoom: MAP_DEFAULTS.minZoom,
          maxZoom: MAP_DEFAULTS.maxZoom,
        })

        L.tileLayer(MAP_DEFAULTS.tileUrl, {
          attribution: MAP_DEFAULTS.attribution,
        }).addTo(map)

        const layerGroup = L.layerGroup().addTo(map)

        leafletRef.current = L
        mapRef.current = map
        layerGroupRef.current = layerGroup
        setMapReady(true)
      })
      .catch((err) => {
        if (!disposed) {
          setMapError(err instanceof Error ? err.message : 'Failed to initialize Leaflet map.')
        }
      })

    const markersMap = markersByIdRef.current
    return () => {
      disposed = true
      markersMap.clear()
      layerGroupRef.current = null
      mapRef.current?.remove()
      mapRef.current = null
      leafletRef.current = null
    }
  }, [])

  // 2. Sync markers inside LayerGroup when locations change (no map/tile recreation)
  useEffect(() => {
    const L = leafletRef.current
    const layerGroup = layerGroupRef.current
    if (!mapReady || !L || !layerGroup) return

    layerGroup.clearLayers()
    const nextMap = new Map<string, CircleMarker>()

    for (const loc of locations) {
      const isSelected = loc.id === selectedIdRef.current
      const marker = L.circleMarker([loc.latitude, loc.longitude], {
        radius: isSelected ? 10 : 8,
        color: '#171916',
        weight: 2,
        fillColor: isSelected ? '#D7FF64' : '#173B32',
        fillOpacity: 1,
      })

      marker.bindPopup(createSafePopupElement(loc))
      marker.on('click', () => {
        onSelectRef.current?.(loc)
      })
      marker.addTo(layerGroup)
      nextMap.set(loc.id, marker)
    }

    markersByIdRef.current = nextMap
  }, [locations, mapReady])

  // 3. Update marker styles and pan smoothly when selectedLocationId changes
  useEffect(() => {
    const map = mapRef.current
    if (!mapReady || !map) return

    for (const [id, marker] of markersByIdRef.current.entries()) {
      const isSelected = id === selectedLocationId
      marker.setStyle({
        radius: isSelected ? 10 : 8,
        fillColor: isSelected ? '#D7FF64' : '#173B32',
      })
      if (isSelected) {
        map.panTo(marker.getLatLng(), { animate: true })
      }
    }
  }, [selectedLocationId, mapReady])

  if (mapError) {
    return (
      <div
        role="alert"
        className="border border-charcoal bg-white/80 p-6 font-mono text-xs text-charcoal"
      >
        MAP_ERROR: {mapError}
      </div>
    )
  }

  return (
    <div className="relative h-[420px] w-full border border-charcoal bg-soft-grey/40">
      {!mapReady ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-ivory/90">
          <LoadingState label="Initializing Leaflet engine..." className="border-0 bg-transparent" />
        </div>
      ) : null}
      <div ref={containerRef} className="h-full w-full" aria-label="Interactive campus map" />
    </div>
  )
})
