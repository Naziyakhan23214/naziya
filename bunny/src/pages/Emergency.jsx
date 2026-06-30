import { useState } from 'react'
import { useApp } from '../store/AppContext.jsx'
import { Link } from '../router.jsx'
import { useToast } from '../components/UI.jsx'
import {
  SPECIES,
  speciesInfo,
  analyzeTracker,
  vetScript,
  isOpenNow,
} from '../lib/health.js'
import { VetCard } from './VetDirectory.jsx'

export default function Emergency() {
  const { myPets, logsFor, db } = useApp()
  const [toast, showToast] = useToast()
  const [petId, setPetId] = useState(myPets[0]?.id || '')
  const pet = myPets.find((p) => p.id === petId)
  const info = pet ? speciesInfo(pet.species) : null

  const stats = pet ? analyzeTracker(pet, logsFor(pet.id)).stats : null
  const script = pet ? vetScript(pet, stats) : ''

  // nearest open emergency vet matching species tags
  const openVets = db.vets
    .filter((v) => isOpenNow(v))
    .filter((v) => !info || v.tags.some((t) => info.vetTags.includes(t)))
    .sort((a, b) => (b.emergency === a.emergency ? b.rating - a.rating : b.emergency - a.emergency))

  const copyScript = () => {
    navigator.clipboard?.writeText(script).then(
      () => showToast('Vet script copied to clipboard'),
      () => showToast('Select the text to copy'),
    )
  }

  return (
    <div className="page">
      {toast}
      <div className="container">
        <div className="emergency-hero">
          <span className="pill" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}>
            Emergency mode
          </span>
          <h1 style={{ marginTop: 12 }}>Stay calm. Act fast.</h1>
          <p style={{ maxWidth: '52ch', margin: '0 auto' }}>
            For prey animals, "wait and see" can be fatal. Follow the triage steps,
            call an open exotic vet, and read them the script below.
          </p>
        </div>

        {myPets.length > 0 && (
          <div className="card" style={{ marginTop: 22 }}>
            <label>Which pet?</label>
            <select value={petId} onChange={(e) => setPetId(e.target.value)} style={{ maxWidth: 360 }}>
              {myPets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({SPECIES[p.species]?.label})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid cols-2" style={{ marginTop: 22, alignItems: 'start' }}>
          {/* TRIAGE */}
          <div className="card">
            <h3>1. Triage steps {info ? `for a ${info.label.toLowerCase()}` : ''}</h3>
            {info ? (
              info.triage.map((t, i) => (
                <div key={i} className="triage-step">
                  <div className="n">{i + 1}</div>
                  <div>{t}</div>
                </div>
              ))
            ) : (
              <p className="muted">Add a pet to get species-specific triage steps.</p>
            )}
          </div>

          {/* VET SCRIPT */}
          <div className="card">
            <div className="row spread">
              <h3 className="mb-0">2. What to tell the vet</h3>
              {pet && (
                <button className="btn sm ghost" onClick={copyScript}>
                  Copy
                </button>
              )}
            </div>
            {pet ? (
              <div className="script-box" style={{ marginTop: 14 }}>
                {script}
              </div>
            ) : (
              <p className="muted">Add a pet to auto-generate a vet script.</p>
            )}
          </div>
        </div>

        {/* OPEN VETS */}
        <h2 style={{ marginTop: 36 }}>3. Open exotic vets near you</h2>
        <p className="muted">Sorted by emergency capability and rating.</p>
        {openVets.length === 0 ? (
          <div className="card">
            <p className="mb-0">
              No matching vets are open right now in the directory.{' '}
              <Link to="/vets">Browse all vets →</Link>
            </p>
          </div>
        ) : (
          <div className="grid cols-2">
            {openVets.slice(0, 4).map((v) => (
              <VetCard key={v.id} vet={v} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
