import { useRef, useState } from 'react'
import { useApp } from '../store/AppContext.jsx'
import { Link } from '../router.jsx'
import { SPECIES, SPECIES_LIST, visualSignsFor, reviewSymptoms } from '../lib/health.js'

const SIGNS = visualSignsFor()

export default function SymptomReview() {
  const { myPets } = useApp()
  const fileRef = useRef(null)
  const [species, setSpecies] = useState(myPets[0]?.species || 'rabbit')
  const [selected, setSelected] = useState([])
  const [preview, setPreview] = useState(null)
  const [fileName, setFileName] = useState('')
  const [result, setResult] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)

  const toggle = (k) =>
    setSelected((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]))

  const onFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    if (file.type.startsWith('image/')) {
      setPreview(URL.createObjectURL(file))
    } else {
      setPreview(null)
    }
  }

  const analyze = () => {
    setAnalyzing(true)
    setResult(null)
    setTimeout(() => {
      if (selected.length === 0) {
        // The photo is a visual reference only — we can't read it automatically,
        // so with nothing marked there's nothing to assess. Don't imply "all clear".
        setResult({
          level: 'none',
          findings: [],
          species,
          recommendation:
            "We can't read the photo automatically — it's shown for your reference. " +
            'Tick the signs you can see above and we’ll flag concerns and point you to a vet. ' +
            'If something feels off even without an obvious sign, trust your gut and call a vet.',
        })
      } else {
        setResult(reviewSymptoms(species, selected))
      }
      setAnalyzing(false)
    }, 600)
  }

  const levelPill = {
    critical: ['crit', 'Emergency signs'],
    high: ['warn', 'Concerning'],
    medium: ['amber', 'Worth a check'],
    low: ['ok', 'Looks okay'],
    none: ['info', 'Mark what you see'],
  }

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 820 }}>
        <div className="page-head">
          <h1>AI symptom review</h1>
          <p className="muted mb-0">
            Add a photo for your own reference, then mark what you see. We flag
            concerns from the signs you mark and point you toward a vet.
          </p>
        </div>

        <div className="alert info" style={{ marginBottom: 22 }}>
          <span>
            The photo is a visual reference for you — it isn't analyzed
            automatically. The review runs a species-aware rules engine on the
            signs you mark, so be sure to tick everything you notice. It's an
            early-warning aid, <b>not</b> a diagnosis — when in doubt, see a vet.
          </span>
        </div>

        <div className="card" style={{ marginBottom: 18 }}>
          <label>Species</label>
          <select value={species} onChange={(e) => setSpecies(e.target.value)} style={{ maxWidth: 320, marginBottom: 18 }}>
            {SPECIES_LIST.map((s) => (
              <option key={s} value={s}>
                {SPECIES[s].label}
              </option>
            ))}
          </select>

          <label>Photo or video</label>
          <div className="dropzone" onClick={() => fileRef.current?.click()}>
            {preview ? (
              <img src={preview} alt="upload preview" style={{ maxHeight: 220, margin: '0 auto', borderRadius: 12 }} />
            ) : fileName ? (
              <>
                <b>{fileName}</b>
                <p className="muted mb-0">Ready to review</p>
              </>
            ) : (
              <>
                <b>Click to upload a photo or video</b>
                <p className="muted mb-0">JPG, PNG or MP4 — stays on your device</p>
              </>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*,video/*"
              onChange={onFile}
              style={{ display: 'none' }}
            />
          </div>
        </div>

        <div className="card" style={{ marginBottom: 18 }}>
          <h3>What do you see?</h3>
          <p className="muted" style={{ fontSize: '0.9rem' }}>
            Mark any visible signs to help the review.
          </p>
          <div className="sign-grid">
            {Object.entries(SIGNS).map(([k, v]) => (
              <div
                key={k}
                className={`sign-chip ${selected.includes(k) ? 'on' : ''}`}
                onClick={() => toggle(k)}
              >
                <span className="box">{selected.includes(k) ? '✓' : ''}</span>
                {v.label}
              </div>
            ))}
          </div>
          <button
            className="btn lg block"
            style={{ marginTop: 18 }}
            onClick={analyze}
            disabled={analyzing}
          >
            {analyzing ? 'Reviewing…' : 'Review symptoms'}
          </button>
        </div>

        {result && (
          <div className="card">
            <div className="row spread">
              <h3 className="mb-0">Review result</h3>
              <span className={`pill ${levelPill[result.level][0]}`}>
                {levelPill[result.level][1]}
              </span>
            </div>
            <div
              className={`alert ${
                result.level === 'critical' ? 'critical' : result.level === 'high' ? 'warn' : result.level === 'low' ? 'ok' : 'info'
              }`}
              style={{ marginTop: 16 }}
            >
              <span>{result.recommendation}</span>
            </div>

            {result.findings.length > 0 && (
              <>
                <h4 style={{ margin: '14px 0 8px' }}>Flagged signs</h4>
                <div className="stack" style={{ gap: 8 }}>
                  {result.findings.map((f) => (
                    <div key={f.key} className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
                      <span className={`pill ${f.severity === 'critical' ? 'crit' : f.severity === 'high' ? 'warn' : 'amber'}`}>
                        {f.severity}
                      </span>
                      <div>
                        <b>{f.label}</b>
                        <p className="mb-0 muted" style={{ fontSize: '0.9rem' }}>
                          {f.concern}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="row wrap" style={{ marginTop: 20 }}>
              <Link to="/emergency" className="btn danger">
                Emergency mode
              </Link>
              <Link to="/vets" className="btn ghost">
                Find a vet
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
