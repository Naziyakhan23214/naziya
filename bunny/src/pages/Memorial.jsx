import { useRef, useState } from 'react'
import { useApp } from '../store/AppContext.jsx'
import { Modal, Empty } from '../components/UI.jsx'
import { SPECIES, SPECIES_LIST } from '../lib/health.js'

// Read an image file and shrink it to a small JPEG data URL so it survives a
// page reload (object URLs don't) without blowing the ~5MB localStorage quota.
function fileToDownscaledDataUrl(file, max = 600, quality = 0.75) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose an image file (JPG, PNG or WebP).'))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('That file could not be read.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('That image could not be opened.'))
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height))
        const w = Math.round(img.width * scale)
        const h = Math.round(img.height * scale)
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        canvas.getContext('2d').drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

function AddMemorialModal({ onClose }) {
  const { addMemorial } = useApp()
  const fileRef = useRef(null)
  const [f, setF] = useState({
    name: '',
    species: 'rabbit',
    born: '',
    passed: '',
    tribute: '',
    lesson: '',
    photo: '',
  })
  const [photoErr, setPhotoErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const onPhoto = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setPhotoErr('')
    try {
      const dataUrl = await fileToDownscaledDataUrl(file)
      setF((prev) => ({ ...prev, photo: dataUrl }))
    } catch (err) {
      setPhotoErr(err.message || 'That photo could not be added.')
    }
  }

  const save = (e) => {
    e.preventDefault()
    if (!f.name.trim()) return
    addMemorial(f)
    onClose()
  }
  return (
    <Modal title="Create a memorial" onClose={onClose}>
      <form onSubmit={save}>
        <div className="field">
          <label>Their name</label>
          <input value={f.name} onChange={set('name')} placeholder="Clover" autoFocus />
        </div>
        <div className="field">
          <label>Photo (optional)</label>
          <div className="row" style={{ gap: 14, alignItems: 'center' }}>
            {f.photo ? (
              <img src={f.photo} alt={`${f.name || 'Pet'} preview`} className="memorial-photo-preview" />
            ) : null}
            <div className="stack" style={{ gap: 8 }}>
              <button type="button" className="btn ghost sm" onClick={() => fileRef.current?.click()}>
                {f.photo ? 'Change photo' : 'Add a photo'}
              </button>
              {f.photo && (
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => {
                    setF((prev) => ({ ...prev, photo: '' }))
                    if (fileRef.current) fileRef.current.value = ''
                  }}
                >
                  Remove photo
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={onPhoto}
                style={{ display: 'none' }}
              />
            </div>
          </div>
          {photoErr && (
            <p className="mb-0" style={{ color: 'var(--danger, #c0392b)', fontSize: '0.85rem', marginTop: 6 }}>
              {photoErr}
            </p>
          )}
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
            <label>Came home</label>
            <input value={f.born} onChange={set('born')} placeholder="2019" />
          </div>
          <div className="field grow">
            <label>Crossed over</label>
            <input value={f.passed} onChange={set('passed')} placeholder="2025" />
          </div>
        </div>
        <div className="field">
          <label>Tribute</label>
          <textarea value={f.tribute} onChange={set('tribute')} placeholder="A few words to remember them…" />
        </div>
        <div className="field">
          <label>Lessons learned (optional) — helps other owners</label>
          <textarea value={f.lesson} onChange={set('lesson')} placeholder="What you wish you'd known sooner…" />
        </div>
        <button className="btn block" type="submit">
          Create memorial
        </button>
      </form>
    </Modal>
  )
}

export default function Memorial() {
  const { myMemorials, removeMemorial, isAuthed } = useApp()
  const [adding, setAdding] = useState(false)

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 920 }}>
        <div className="page-head center" style={{ maxWidth: 600, margin: '0 auto 30px' }}>
          <h1>Memorial &amp; legacy space</h1>
          <p className="muted mb-0">
            A gentle place to remember the small companions who gave us so much —
            and to pass on the lessons they taught us.
          </p>
          {isAuthed && (
            <button className="btn" style={{ marginTop: 18 }} onClick={() => setAdding(true)}>
              + Create a memorial
            </button>
          )}
        </div>

        {!isAuthed ? (
          <Empty title="Log in to create a memorial" sub="Your tributes are kept private to your account." />
        ) : myMemorials.length === 0 ? (
          <Empty title="No memorials yet" sub="When you're ready, create a space to honor a pet you've lost." />
        ) : (
          <div className="grid cols-2">
            {myMemorials.map((m) => (
              <div key={m.id} className="memorial-card">
                {m.photo_url ? (
                  <img src={m.photo_url} alt={m.name} className="memorial-photo" />
                ) : (
                  <div className="em">{SPECIES[m.species]?.abbr || '--'}</div>
                )}
                <h2 style={{ marginBottom: 2 }}>{m.name}</h2>
                <p className="muted mb-0">
                  {SPECIES[m.species]?.label}
                  {(m.born || m.passed) && ` · ${m.born || '?'} – ${m.passed || '?'}`}
                </p>
                {m.tribute && (
                  <p style={{ marginTop: 14, fontStyle: 'italic' }}>"{m.tribute}"</p>
                )}
                {m.lesson && (
                  <div className="lesson-card">
                    <b>Lessons learned</b>
                    <p className="mb-0" style={{ marginTop: 4 }}>{m.lesson}</p>
                  </div>
                )}
                <button
                  className="btn ghost sm"
                  style={{ marginTop: 16 }}
                  onClick={() => {
                    if (confirm(`Remove ${m.name}'s memorial?`)) removeMemorial(m.id)
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
