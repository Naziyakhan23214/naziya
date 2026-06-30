import { useState } from 'react'
import { useApp } from '../store/AppContext.jsx'
import { navigate, Link } from '../router.jsx'
import { Modal, Empty, fmtTime, timeAgo, useToast } from '../components/UI.jsx'
import { SPECIES, analyzeTracker } from '../lib/health.js'

const LOG_TYPES = {
  food: { label: 'Food' },
  water: { label: 'Water' },
  poop: { label: 'Poop' },
}

function Overview({ pet }) {
  const { logsFor } = useApp()
  const info = SPECIES[pet.species] || SPECIES.rabbit
  const { alerts } = analyzeTracker(pet, logsFor(pet.id))
  const calm = alerts.every((a) => a.level === 'info')

  return (
    <div className="grid cols-2" style={{ alignItems: 'start' }}>
      <div className="stack">
        <div className="card">
          <h3>Early-warning status</h3>
          {calm && (
            <div className="alert ok">
              <span>No deviations detected. Keep logging to sharpen the baseline.</span>
            </div>
          )}
          {alerts.map((a, i) => (
            <div key={i} className={`alert ${a.level}`}>
              <span>{a.text}</span>
            </div>
          ))}
          <Link to="/emergency" className="btn danger sm" style={{ marginTop: 8 }}>
            Emergency mode
          </Link>
        </div>
      </div>

      <div className="card">
        <div className="row spread">
          <h3 className="mb-0">{info.label}-specific red flags</h3>
          <span className="pill">species-aware</span>
        </div>
        <p className="muted" style={{ fontSize: '0.88rem', marginTop: 6 }}>
          {info.label}s hide illness. Watch for these and act early.
        </p>
        <ul style={{ paddingLeft: 18, margin: 0, lineHeight: 1.9 }}>
          {info.redFlags.map((r) => (
            <li key={r} style={{ color: 'var(--ink-soft)' }}>
              {r}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function Tracker({ pet }) {
  const { addLog, logsFor } = useApp()
  const [toast, showToast] = useToast()
  const logs = logsFor(pet.id)
  const { stats } = analyzeTracker(pet, logs)

  const quickLog = (type) => {
    addLog(pet.id, type)
    showToast(`Logged ${LOG_TYPES[type].label.toLowerCase()} for ${pet.name}`)
  }

  return (
    <>
      {toast}
      <div className="grid cols-2" style={{ alignItems: 'start' }}>
        <div className="stack">
          <div className="card">
            <h3>Quick log</h3>
            <p className="muted" style={{ fontSize: '0.88rem' }}>
              Tap to record. The tracker learns the baseline automatically.
            </p>
            <div className="log-actions">
              {Object.entries(LOG_TYPES).map(([k, v]) => (
                <button key={k} className="log-btn" onClick={() => quickLog(k)}>
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <h3>Learned baseline</h3>
            <div className="stack" style={{ gap: 10 }}>
              <div className="row spread">
                <span className="muted">Typical first feed</span>
                <b>{stats.baselineFirstFeedLabel}</b>
              </div>
              <div className="row spread">
                <span className="muted">Days of data</span>
                <b>{stats.baselineSamples}</b>
              </div>
              <div className="row spread">
                <span className="muted">Last ate</span>
                <b>{stats.hoursSinceFood == null ? '—' : `${stats.hoursSinceFood}h ago`}</b>
              </div>
              <div className="row spread">
                <span className="muted">Last droppings</span>
                <b>{stats.hoursSincePoop == null ? '—' : `${stats.hoursSincePoop}h ago`}</b>
              </div>
            </div>
            {stats.baselineSamples < 3 && (
              <div className="alert info" style={{ marginTop: 14, marginBottom: 0 }}>
                <span>Log for a few days and BunnyBridge will start flagging deviations from normal.</span>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <h3>Recent activity</h3>
          {logs.length === 0 ? (
            <p className="muted">Nothing logged yet. Use quick log to begin.</p>
          ) : (
            <div className="timeline" style={{ marginTop: 14 }}>
              {logs.slice(0, 25).map((l) => (
                <div key={l.id} className={`tl-item ${l.type}`}>
                  <div className="row spread">
                    <b>
                      {LOG_TYPES[l.type].label}
                      {l.amount ? ` · ${l.amount}` : ''}
                    </b>
                    <span className="tl-time">{timeAgo(l.ts)}</span>
                  </div>
                  <div className="tl-time">{fmtTime(l.ts)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

function Schedules({ pet }) {
  const { medsFor, addMed, toggleMedDose, removeMed } = useApp()
  const [adding, setAdding] = useState(false)
  const [f, setF] = useState({ name: '', dose: '', times: '08:00' })
  const meds = medsFor(pet.id)
  const dayKey = new Date().toDateString()

  const save = (e) => {
    e.preventDefault()
    if (!f.name.trim()) return
    addMed(pet.id, {
      name: f.name,
      dose: f.dose,
      times: f.times.split(',').map((t) => t.trim()).filter(Boolean),
    })
    setF({ name: '', dose: '', times: '08:00' })
    setAdding(false)
  }

  // adherence streak across all meds for last 7 days
  const streak = (() => {
    let days = 0
    for (let i = 0; i < 7; i++) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = d.toDateString()
      const expected = meds.flatMap((m) => m.times.map((t) => ({ id: m.id, t })))
      if (!expected.length) break
      const allDone = expected.every((e) =>
        meds
          .find((m) => m.id === e.id)
          .adherence.some((a) => a.dayKey === key && a.time === e.t),
      )
      if (allDone) days++
      else if (i > 0) break
    }
    return days
  })()

  return (
    <div className="stack">
      <div className="card row spread wrap">
        <div>
          <h3 className="mb-0">Medication &amp; feeding schedule</h3>
          <p className="muted mb-0">Check off doses to build adherence streaks.</p>
        </div>
        <div className="row">
          {meds.length > 0 && (
            <span className="pill amber">{streak}-day streak</span>
          )}
          <button className="btn sm" onClick={() => setAdding((a) => !a)}>
            + Add
          </button>
        </div>
      </div>

      {adding && (
        <div className="card">
          <form onSubmit={save}>
            <div className="row wrap" style={{ gap: 12 }}>
              <div className="field grow" style={{ marginBottom: 0 }}>
                <label>Name</label>
                <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Metacam / Hay top-up" />
              </div>
              <div className="field grow" style={{ marginBottom: 0 }}>
                <label>Dose</label>
                <input value={f.dose} onChange={(e) => setF({ ...f, dose: e.target.value })} placeholder="0.3ml" />
              </div>
              <div className="field grow" style={{ marginBottom: 0 }}>
                <label>Times (comma sep)</label>
                <input value={f.times} onChange={(e) => setF({ ...f, times: e.target.value })} placeholder="08:00, 20:00" />
              </div>
            </div>
            <button className="btn sm" type="submit" style={{ marginTop: 14 }}>
              Save schedule
            </button>
          </form>
        </div>
      )}

      {meds.length === 0 && !adding ? (
        <Empty title="No schedules yet" sub="Add a medication or feeding reminder to track adherence." />
      ) : (
        meds.map((m) => (
          <div key={m.id} className="card">
            <div className="row spread">
              <div>
                <h3 className="mb-0">
                  {m.name} {m.dose && <span className="muted">· {m.dose}</span>}
                </h3>
              </div>
              <button className="btn ghost sm" onClick={() => removeMed(m.id)}>
                Remove
              </button>
            </div>
            <div className="row wrap" style={{ marginTop: 14, gap: 10 }}>
              {m.times.map((t) => {
                const done = m.adherence.some(
                  (a) => a.dayKey === dayKey && a.time === t,
                )
                return (
                  <button
                    key={t}
                    className={`btn sm ${done ? '' : 'ghost'}`}
                    onClick={() => toggleMedDose(m.id, dayKey, t)}
                  >
                    {done ? '✓' : '○'} {t}
                  </button>
                )
              })}
              <span className="muted" style={{ fontSize: '0.85rem' }}>
                today
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  )
}

function Records({ pet }) {
  const { recordsFor, addRecord, removeRecord } = useApp()
  const [adding, setAdding] = useState(false)
  const [f, setF] = useState({
    kind: 'Vaccine',
    title: '',
    date: new Date().toISOString().slice(0, 10),
    note: '',
  })
  const records = recordsFor(pet.id)

  const save = (e) => {
    e.preventDefault()
    if (!f.title.trim()) return
    addRecord(pet.id, f)
    setF({ kind: 'Vaccine', title: '', date: new Date().toISOString().slice(0, 10), note: '' })
    setAdding(false)
  }

  const kindColor = {
    Vaccine: 'ok',
    Medication: 'lav',
    'Vet visit': 'coral',
    'Lab / test': 'amber',
    Note: 'gray',
  }

  return (
    <div className="stack">
      <div className="card row spread wrap">
        <div>
          <h3 className="mb-0">Medical record vault</h3>
          <p className="muted mb-0">Vaccines, meds, vet notes — exportable for your vet.</p>
        </div>
        <div className="row">
          <button className="btn ghost sm" onClick={() => window.print()}>
            Export / PDF
          </button>
          <button className="btn sm" onClick={() => setAdding((a) => !a)}>
            + Add record
          </button>
        </div>
      </div>

      {adding && (
        <div className="card">
          <form onSubmit={save}>
            <div className="row wrap" style={{ gap: 12 }}>
              <div className="field" style={{ marginBottom: 0, minWidth: 160 }}>
                <label>Type</label>
                <select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
                  {Object.keys(kindColor).map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </div>
              <div className="field grow" style={{ marginBottom: 0 }}>
                <label>Title</label>
                <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="RHDV2 vaccine" />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Date</label>
                <input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
              </div>
            </div>
            <div className="field" style={{ marginTop: 12, marginBottom: 0 }}>
              <label>Notes</label>
              <textarea value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Vet, batch number, observations…" />
            </div>
            <button className="btn sm" type="submit" style={{ marginTop: 14 }}>
              Save record
            </button>
          </form>
        </div>
      )}

      {records.length === 0 && !adding ? (
        <Empty title="No records yet" sub="Add vaccines, meds and vet visits to build the vault." />
      ) : (
        records.map((r) => (
          <div key={r.id} className="card">
            <div className="row spread">
              <div className="row" style={{ gap: 10 }}>
                <span className={`pill ${kindColor[r.kind] || 'gray'}`}>{r.kind}</span>
                <b>{r.title}</b>
              </div>
              <div className="row">
                <span className="muted" style={{ fontSize: '0.85rem' }}>
                  {new Date(r.date).toLocaleDateString()}
                </span>
                <button className="modal-x" style={{ float: 'none', fontSize: '1.2rem' }} onClick={() => removeRecord(r.id)}>
                  ×
                </button>
              </div>
            </div>
            {r.note && <p className="mb-0" style={{ marginTop: 8 }}>{r.note}</p>}
          </div>
        ))
      )}
    </div>
  )
}

const TABS = [
  ['overview', 'Overview'],
  ['tracker', 'Tracker'],
  ['schedules', 'Schedules'],
  ['records', 'Records'],
]

export default function PetProfile({ id }) {
  const { getPet } = useApp()
  const [tab, setTab] = useState('overview')
  const pet = getPet(id)

  if (!pet)
    return (
      <div className="page">
        <div className="container">
          <Empty title="Pet not found" sub="It may have been removed." action={<Link to="/app" className="btn" style={{ marginTop: 12 }}>Back to my pets</Link>} />
        </div>
      </div>
    )

  const info = SPECIES[pet.species] || SPECIES.rabbit

  return (
    <div className="page">
      <div className="container">
        <Link to="/app" className="muted" style={{ fontWeight: 700 }}>
          ← My pets
        </Link>
        <div className="page-head row spread wrap" style={{ marginTop: 12 }}>
          <div className="row" style={{ gap: 16 }}>
            <div className="pet-avatar" style={{ width: 72, height: 72, fontSize: '1.5rem', fontWeight: 900 }}>
              {info.abbr}
            </div>
            <div>
              <h1 style={{ marginBottom: 2 }}>{pet.name}</h1>
              <span className="muted">
                {info.label}
                {pet.breed ? ` · ${pet.breed}` : ''} · {pet.age || 'age ?'} · {pet.weight || 'weight ?'}
              </span>
            </div>
          </div>
          <Link to="/symptom-review" className="btn ghost">
            AI symptom check
          </Link>
        </div>

        <div className="tabs">
          {TABS.map(([k, l]) => (
            <button key={k} className={`tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>
              {l}
            </button>
          ))}
        </div>

        {tab === 'overview' && <Overview pet={pet} />}
        {tab === 'tracker' && <Tracker pet={pet} />}
        {tab === 'schedules' && <Schedules pet={pet} />}
        {tab === 'records' && <Records pet={pet} />}
      </div>
    </div>
  )
}
