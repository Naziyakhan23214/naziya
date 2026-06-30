import { useEffect, useRef, useState } from 'react'
import Reveal from '../components/Reveal.jsx'
import { isOpenNow } from '../lib/health.js'

/* ------------------------------------------------------------------ *
 * VetCard (legacy, seed-shaped) — still used by Emergency mode.
 * ------------------------------------------------------------------ */
export function VetCard({ vet }) {
  const open = isOpenNow(vet)
  const hoursLabel =
    vet.hours.open === 0 && vet.hours.close === 24
      ? 'Open 24/7'
      : `${vet.hours.open}:00 - ${vet.hours.close}:00`
  return (
    <div className="card vet-card">
      <div className="row spread">
        <h3 className="mb-0">{vet.name}</h3>
        {open ? (
          <span className="pill ok">Open now</span>
        ) : (
          <span className="pill gray">Closed</span>
        )}
      </div>
      <div className="row wrap" style={{ gap: 6 }}>
        {vet.emergency && <span className="pill crit">24h ER</span>}
        {vet.tags.map((t) => (
          <span key={t} className="pill gray">
            {t}
          </span>
        ))}
      </div>
      <p className="mb-0 muted" style={{ fontSize: '0.92rem' }}>
        {vet.note}
      </p>
      <div className="row spread wrap" style={{ fontSize: '0.9rem' }}>
        <span>{vet.city}</span>
        <span className="stars">{vet.rating} / 5</span>
      </div>
      <div className="row spread wrap">
        <span className="muted" style={{ fontSize: '0.85rem' }}>
          {hoursLabel}
        </span>
        <a href={`tel:${vet.phone.replace(/[^0-9]/g, '')}`} className="btn sm">
          {vet.phone}
        </a>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ *
 * LiveVet card — real result from the Python backend (Yelp / OSM).
 * ------------------------------------------------------------------ */
function LiveVet({ vet }) {
  const maps = `https://www.google.com/maps/search/?api=1&query=${vet.lat},${vet.lon}`
  return (
    <div className="card vet-card">
      <div className="row spread" style={{ alignItems: 'flex-start' }}>
        <h3 className="mb-0">{vet.name}</h3>
        {vet.open_now === true && <span className="pill ok">Open now</span>}
        {vet.open_now === false && <span className="pill gray">Closed</span>}
        {vet.open_now === null && <span className="pill gray">Hours n/a</span>}
      </div>
      <div className="row wrap" style={{ gap: 6 }}>
        {typeof vet.rating === 'number' && (
          <span className="pill amber">
            {vet.rating.toFixed(1)} / 5{vet.reviews ? ` (${vet.reviews})` : ''}
          </span>
        )}
        {vet.exotic && <span className="pill coral">May treat exotics</span>}
        {vet.emergency && <span className="pill crit">Emergency</span>}
        {vet.distance_km != null && (
          <span className="pill gray">{vet.distance_km} km away</span>
        )}
      </div>
      {vet.address && (
        <p className="mb-0 muted" style={{ fontSize: '0.9rem' }}>
          {vet.address}
        </p>
      )}
      {vet.hours && (
        <p className="mb-0 muted" style={{ fontSize: '0.82rem' }}>
          {vet.hours}
        </p>
      )}
      <div className="row wrap" style={{ gap: 8 }}>
        {vet.phone && (
          <a href={`tel:${vet.phone.replace(/[^0-9+]/g, '')}`} className="btn sm">
            Call
          </a>
        )}
        {vet.website && (
          <a href={vet.website} target="_blank" rel="noreferrer" className="btn ghost sm">
            Website
          </a>
        )}
        {vet.yelp_url && (
          <a href={vet.yelp_url} target="_blank" rel="noreferrer" className="btn ghost sm">
            View on Yelp
          </a>
        )}
        <a href={maps} target="_blank" rel="noreferrer" className="btn ghost sm">
          Directions
        </a>
      </div>
    </div>
  )
}

const FILTERS = [
  ['all', 'All'],
  ['exotic', 'Exotic-friendly'],
  ['open', 'Open now'],
  ['emergency', 'Emergency'],
]
const RADII = [
  [5000, '5 km'],
  [15000, '15 km'],
  [30000, '30 km'],
  [60000, '60 km'],
]

export default function VetDirectory() {
  const [q, setQ] = useState('')
  const [radius, setRadius] = useState(15000)
  const [place, setPlace] = useState('')
  const [vets, setVets] = useState([])
  const [provider, setProvider] = useState('')
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const didInit = useRef(false)

  const load = async (params, label) => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/vets?${params}`)
      if (!res.ok) throw new Error(`Server responded ${res.status}`)
      const data = await res.json()
      setVets(data.results || [])
      setProvider(data.provider || '')
      setPlace(label)
      if ((data.results || []).length === 0)
        setError('No veterinary clinics found here. Try a larger radius or another area.')
    } catch {
      setVets([])
      setError(
        'Could not reach the vet service. Make sure the Python backend is running (see backend/README.md), then try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not available in this browser - search by city instead.')
      return
    }
    setLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        load(
          `lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&radius=${radius}`,
          'your location',
        ),
      () => {
        setLoading(false)
        setError('Location permission denied - search by city or postcode instead.')
      },
      { enableHighAccuracy: false, timeout: 10000 },
    )
  }

  const search = (e) => {
    e?.preventDefault()
    if (!q.trim()) return
    load(`q=${encodeURIComponent(q)}&radius=${radius}`, q)
  }

  useEffect(() => {
    if (didInit.current) return
    didInit.current = true
    useMyLocation()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const shown = vets.filter((v) => {
    if (filter === 'exotic') return v.exotic
    if (filter === 'open') return v.open_now === true
    if (filter === 'emergency') return v.emergency
    return true
  })

  return (
    <div className="page">
      <div className="container">
        <div className="page-head">
          <h1>Find an exotic vet</h1>
          <p className="muted mb-0">
            Real veterinary clinics near you with distance, hours and contact details.
          </p>
        </div>

        <div className="card" style={{ marginBottom: 22 }}>
          <form onSubmit={search} className="row wrap" style={{ gap: 12 }}>
            <input
              className="grow"
              placeholder="City, postcode or address..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              style={{ minWidth: 220 }}
            />
            <select
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              style={{ width: 'auto' }}
            >
              {RADII.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
            <button type="submit" className="btn">
              Search
            </button>
            <button type="button" className="btn ghost" onClick={useMyLocation}>
              Use my location
            </button>
          </form>

          <div className="row wrap" style={{ marginTop: 14 }}>
            {FILTERS.map(([k, l]) => (
              <button
                key={k}
                className={`btn sm ${filter === k ? '' : 'ghost'}`}
                onClick={() => setFilter(k)}
              >
                {l}
              </button>
            ))}
          </div>
          {place && (
            <p className="muted mb-0" style={{ marginTop: 12, fontSize: '0.88rem' }}>
              Showing results near <b>{place}</b>
              {provider && (
                <>
                  {' '}
                  · source: {provider === 'yelp' ? 'Yelp' : 'OpenStreetMap'}
                </>
              )}
            </p>
          )}
        </div>

        {loading && (
          <div className="empty">
            <h3>Searching real clinics...</h3>
            <p className="muted mb-0">Looking up veterinarians near you.</p>
          </div>
        )}

        {!loading && error && (
          <div className="alert warn">
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && shown.length > 0 && (
          <>
            <p className="muted">
              {shown.length} clinic{shown.length === 1 ? '' : 's'} found.
            </p>
            <div className="grid cols-2">
              {shown.map((v, i) => (
                <Reveal key={v.id} delay={(i % 2) * 90}>
                  <LiveVet vet={v} />
                </Reveal>
              ))}
            </div>
            <p className="muted" style={{ marginTop: 18, fontSize: '0.82rem' }}>
              "Exotic-friendly" is a best-effort guess from the clinic listing - always
              call ahead to confirm they treat your species.
            </p>
          </>
        )}

        {!loading && !error && vets.length > 0 && shown.length === 0 && (
          <p className="muted">No clinics match that filter - try "All".</p>
        )}
      </div>
    </div>
  )
}
