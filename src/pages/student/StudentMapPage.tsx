import { useCallback, useEffect, useMemo, useState } from 'react'
import { MapPin, Search } from 'lucide-react'
import { CampusLeafletMap } from '@/components/map/CampusLeafletMap'
import { Badge, Card, EmptyState, LoadingState, SectionHeader } from '@/components/ui'
import { MAP_DEFAULTS } from '@/integrations/leaflet'
import { campusMapService } from '@/services'
import type { CampusLocation } from '@/types'

const [BASE_LAT, BASE_LNG] = MAP_DEFAULTS.center

const SAMPLE_LOCATIONS: CampusLocation[] = [
  {
    id: 'sample-lib',
    name: 'Central Knowledge Library',
    code: 'LIB-01',
    category: 'library',
    latitude: BASE_LAT + 0.0009,
    longitude: BASE_LNG - 0.0012,
    description: '24/7 reading commons, archival stacks, and silent research pods.',
    accessibilityNotes: 'Step-free ramp and elevator to all 4 floors.',
    openHours: '07:00 – 23:00',
  },
  {
    id: 'sample-eng',
    name: 'Innovation & AI Labs',
    code: 'ENG-04',
    category: 'academic',
    latitude: BASE_LAT + 0.0014,
    longitude: BASE_LNG + 0.0015,
    description: 'Robotics bay, high-performance compute cluster, and fabrication studio.',
    accessibilityNotes: 'Tactile corridor and ground-level entry.',
    openHours: '08:00 – 21:00',
  },
  {
    id: 'sample-adm',
    name: 'Registrar & Student Helpdesk',
    code: 'ADM-01',
    category: 'administration',
    latitude: BASE_LAT,
    longitude: BASE_LNG,
    description: 'Academic records, ID issuance, and student affairs administration.',
    accessibilityNotes: 'Priority assistance desk on ground floor.',
    openHours: '09:00 – 17:30',
  },
  {
    id: 'sample-hst',
    name: 'North Residential Quad',
    code: 'HST-02',
    category: 'hostel',
    latitude: BASE_LAT - 0.0013,
    longitude: BASE_LNG - 0.001,
    description: 'Student residence blocks A–D with study lounges and bike racks.',
    accessibilityNotes: 'Campus shuttle stop outside Block A.',
    openHours: '24/7 Resident Access',
  },
  {
    id: 'sample-med',
    name: 'Campus Wellness & Medical Bay',
    code: 'MED-01',
    category: 'medical',
    latitude: BASE_LAT - 0.001,
    longitude: BASE_LNG + 0.0016,
    description: '24/7 primary care clinic, first-aid triage, and counseling center.',
    accessibilityNotes: 'Ambulance bay and wheelchair access.',
    openHours: '24/7 Emergency',
  },
]

export default function StudentMapPage() {
  const [dbLocations, setDbLocations] = useState<CampusLocation[]>([])
  const [selected, setSelected] = useState<CampusLocation | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const rows = await campusMapService.listLocations()
        if (!cancelled) {
          setDbLocations(rows)
          setSelected(rows[0] ?? SAMPLE_LOCATIONS[0])
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to fetch campus locations.')
          setSelected(SAMPLE_LOCATIONS[0])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const usingSampleData = dbLocations.length === 0
  const activeLocations = usingSampleData ? SAMPLE_LOCATIONS : dbLocations

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return activeLocations
    return activeLocations.filter(
      (loc) =>
        loc.name.toLowerCase().includes(q) ||
        loc.code.toLowerCase().includes(q) ||
        loc.category.toLowerCase().includes(q),
    )
  }, [activeLocations, searchQuery])

  const handleSelectLocation = useCallback((loc: CampusLocation) => {
    setSelected(loc)
  }, [])

  return (
    <div className="space-y-8">
      <SectionHeader
        kicker="05 // CAMPUS NAVIGATION"
        title="Interactive Campus Map"
        description="Search campus landmarks, inspect operating hours, and explore spatial coordinates via Leaflet."
        action={
          <Badge variant={usingSampleData ? 'outline' : 'lime'}>
            {usingSampleData ? 'ILLUSTRATIVE SAMPLE LOCATIONS' : 'LIVE DATABASE PINS'}
          </Badge>
        }
      />

      {error ? (
        <div role="alert" className="border border-charcoal bg-lime/40 p-4 text-sm text-charcoal">
          {error}
        </div>
      ) : null}

      <div className="relative max-w-md">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-charcoal/60"
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search buildings, codes (LIB-01), or categories..."
          aria-label="Search campus locations"
          className="w-full border border-charcoal bg-white py-2.5 pr-3 pl-9 text-sm text-charcoal"
        />
      </div>

      {loading ? (
        <LoadingState label="Loading campus location directory..." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <CampusLeafletMap
              locations={filteredLocations}
              selectedLocationId={selected?.id}
              onSelectLocation={handleSelectLocation}
            />

            {selected ? (
              <Card tone="ivory" className="border-charcoal">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal pb-2">
                  <span className="font-mono text-xs font-bold text-forest">{selected.code}</span>
                  <Badge variant="forest">{selected.category}</Badge>
                </div>
                <h2 className="mt-3 font-heading text-lg font-bold text-charcoal">
                  {selected.name}
                </h2>
                <p className="mt-1 text-sm text-charcoal/80">{selected.description}</p>
                <div className="mt-3 flex flex-wrap gap-4 font-mono text-xs text-charcoal/75">
                  {selected.openHours ? <span>HOURS: {selected.openHours}</span> : null}
                  {selected.accessibilityNotes ? (
                    <span>ACCESS: {selected.accessibilityNotes}</span>
                  ) : null}
                </div>
              </Card>
            ) : null}
          </div>

          <div className="space-y-3 lg:col-span-4">
            {filteredLocations.length === 0 ? (
              <EmptyState
                icon={MapPin}
                code="NO_MATCH"
                title="No matching locations"
                description="Try clearing your search query to view all campus markers."
              />
            ) : (
              filteredLocations.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => handleSelectLocation(loc)}
                  className="w-full cursor-pointer text-left"
                >
                  <Card
                    tone={selected?.id === loc.id ? 'forest' : 'white'}
                    className="transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold">{loc.code}</span>
                      <Badge variant={selected?.id === loc.id ? 'lime' : 'neutral'}>
                        {loc.category}
                      </Badge>
                    </div>
                    <h2 className="mt-2 font-heading text-base font-bold">{loc.name}</h2>
                    <p className="mt-1 text-xs opacity-80">{loc.description}</p>
                  </Card>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
