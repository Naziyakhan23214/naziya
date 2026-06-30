import { useState } from 'react'
import { useApp } from '../store/AppContext.jsx'
import { navigate, Link } from '../router.jsx'
import { Modal, Empty } from '../components/UI.jsx'
import Reveal from '../components/Reveal.jsx'
import { SPECIES, SPECIES_LIST, analyzeTracker } from '../lib/health.js'

function AddPetModal({ onClose }) {
  const { addPet } = useApp()
  const [f, setF] = useState({
    name: '',
    species: 'rabbit',
    breed: '',
    age: '',
    weight: '',
  })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = async (e) => {
    e.preventDefault()
    if (!f.name.trim()) return
    const id = await addPet(f)
    onClose()
    navigate(`/pet/${id}`)
  }
  return (
    <Modal title="Add a pet" onClose={onClose}>
      <form onSubmit={save}>
        <div className="field">
          <label>Name</label>
          <input value={f.name} onChange={set('name')} placeholder="Bun" required autoFocus />
        </div>
        <div className="field">
          <label>Species</label>
          <select value={f.species} onChange={set('species')}>
            {SPECIES_LIST.map((s) => (
              <option key={s} value={s}>
                {SPECIES[s].label}
              </option>
            ))}
          </select>
        </div>
        <div className="row" style={{ gap: 12 }}>
          <div className="field grow">
            <label>Breed (optional)</label>
            <input value={f.breed} onChange={set('breed')} placeholder="Holland Lop" />
          </div>
        </div>
        <div className="row" style={{ gap: 12 }}>
          <div className="field grow">
            <label>Age</label>
            <input value={f.age} onChange={set('age')} placeholder="2 yrs" />
          </div>
          <div className="field grow">
            <label>Weight</label>
            <input value={f.weight} onChange={set('weight')} placeholder="1.8 kg" />
          </div>
        </div>
        <button className="btn block lg" type="submit">
          Add pet
        </button>
      </form>
    </Modal>
  )
}

function PetCard({ pet }) {
  const { logsFor } = useApp()
  const info = SPECIES[pet.species] || SPECIES.rabbit
  const { alerts, stats } = analyzeTracker(pet, logsFor(pet.id))
  const worst = alerts.find((a) => a.level === 'critical')
    ? 'critical'
    : alerts.find((a) => a.level === 'warn')
      ? 'warn'
      : 'ok'

  return (
    <div className="card pet-card" onClick={() => navigate(`/pet/${pet.id}`)}>
      <div className="top">
        <div className="pet-avatar">{info.abbr}</div>
        <div className="grow">
          <h3 style={{ marginBottom: 2 }}>{pet.name}</h3>
          <span className="muted" style={{ fontSize: '0.88rem' }}>
            {info.label}
            {pet.breed ? ` · ${pet.breed}` : ''}
          </span>
        </div>
        {worst === 'critical' && <span className="pill crit">Attention</span>}
        {worst === 'warn' && <span className="pill warn">Watch</span>}
        {worst === 'ok' && <span className="pill ok">Stable</span>}
      </div>
      <div className="body">
        <div className="statline">
          <div>
            <b>{stats.hoursSinceFood == null ? '—' : `${stats.hoursSinceFood}h`}</b>
            since food
          </div>
          <div>
            <b>{stats.hoursSinceWater == null ? '—' : `${stats.hoursSinceWater}h`}</b>
            since water
          </div>
          <div>
            <b>{stats.hoursSincePoop == null ? '—' : `${stats.hoursSincePoop}h`}</b>
            since poop
          </div>
        </div>
        {alerts[0] && (
          <div className={`alert ${alerts[0].level}`} style={{ marginTop: 14, marginBottom: 0 }}>
            <span>{alerts[0].text}</span>
          </div>
        )}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { myPets, user } = useApp()
  const [adding, setAdding] = useState(false)

  return (
    <div className="page">
      <div className="container">
        <div className="page-head row spread wrap">
          <div>
            <h1>Your companions</h1>
            <p className="muted mb-0">
              {myPets.length
                ? `Welcome back, ${user.name.split(' ')[0]}. Here's how everyone's doing.`
                : 'Add your first pet to start the early-warning engine.'}
            </p>
          </div>
          <button className="btn" onClick={() => setAdding(true)}>
            + Add pet
          </button>
        </div>

        {myPets.length === 0 ? (
          <Empty
            title="No pets yet"
            sub="Add a rabbit, guinea pig, bird or hamster to begin tracking."
            action={
              <button className="btn" onClick={() => setAdding(true)} style={{ marginTop: 12 }}>
                + Add your first pet
              </button>
            }
          />
        ) : (
          <div className="grid cols-3">
            {myPets.map((p, i) => (
              <Reveal key={p.id} delay={(i % 3) * 80}>
                <PetCard pet={p} />
              </Reveal>
            ))}
          </div>
        )}

        {myPets.length > 0 && (
          <div className="card" style={{ marginTop: 26, background: 'var(--crit-soft)', borderColor: 'var(--crit-soft)' }}>
            <div className="row spread wrap">
              <div>
                <h3 style={{ color: 'var(--crit)' }}>Something wrong right now?</h3>
                <p className="mb-0" style={{ color: 'var(--crit)' }}>
                  Emergency mode gives you triage steps, the nearest open exotic vet, and a vet script.
                </p>
              </div>
              <Link to="/emergency" className="btn danger">
                Open emergency mode
              </Link>
            </div>
          </div>
        )}

        {adding && <AddPetModal onClose={() => setAdding(false)} />}
      </div>
    </div>
  )
}
