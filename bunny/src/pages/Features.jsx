import { useEffect, useRef, useState } from 'react'
import { Link } from '../router.jsx'
import slide1 from '../assets/slide1.png'
import slide2 from '../assets/slide2.png'
import slide3 from '../assets/slide3.png'
import slide4 from '../assets/slide4.png'

const SLIDES = [
  {
    img: slide1,
    kicker: 'Built per species',
    title: 'Species-aware engine',
    t1: 'SPECIES-AWARE',
    t2: 'HEALTH ENGINE',
    desc: 'Illness and pain logic is written separately for rabbits, guinea pigs, birds and hamsters — so every warning fits how that animal actually hides being unwell.',
    points: [
      'Separate health logic for rabbits, guinea pigs, birds & hamsters',
      'Red-flag lists tuned to each species',
      'Catches prey-animal pain cues most apps miss',
    ],
    to: '/signup',
    cta: 'Start tracking',
  },
  {
    img: slide2,
    kicker: 'Knows their normal',
    title: 'Early-warning tracker',
    t1: 'EARLY-WARNING',
    t2: 'TRACKER',
    desc: 'Log food, water and droppings in a tap. BunnyBridge learns each pet’s baseline and flags the moment their routine quietly slips — before it becomes an emergency.',
    points: [
      'One-tap food, water & dropping logs',
      'Learns each pet’s normal first-feed time',
      'Alerts on deviation, not fixed reminders',
    ],
    to: '/signup',
    cta: 'See how it works',
  },
  {
    img: slide3,
    kicker: 'When seconds count',
    title: 'Emergency mode',
    t1: 'EMERGENCY',
    t2: 'MODE',
    desc: 'One tap surfaces species triage steps, the nearest open exotic vet, and a ready-to-read “what to tell the vet” script for the call.',
    points: [
      'Species-specific triage steps',
      'Nearest open exotic vet, instantly',
      'Auto-generated “what to tell the vet” script',
    ],
    to: '/emergency',
    cta: 'Open emergency mode',
  },
  {
    img: slide4,
    kicker: 'See what they hide',
    title: 'AI symptom review',
    t1: 'AI SYMPTOM',
    t2: 'REVIEW',
    desc: 'Upload a photo or clip and mark visible signs. We highlight concerns like hunched posture, head tilt or laboured breathing and point you toward care.',
    points: [
      'Upload a photo or short clip',
      'Flags posture, breathing & head-tilt signs',
      'Points you toward the right care fast',
    ],
    to: '/symptom-review',
    cta: 'Try a symptom check',
  },
]

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI']

export default function Features() {
  const [i, setI] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const [white, setWhite] = useState(false)
  const [paused, setPaused] = useState(false)
  const n = SLIDES.length
  const timer = useRef(null)

  const rel = (idx) => {
    let r = idx - i
    if (r > n / 2) r -= n
    if (r < -n / 2) r += n
    return r
  }
  const go = (d) => setI((p) => (p + d + n) % n)

  useEffect(() => {
    if (paused || expanded || white) return
    timer.current = setInterval(() => setI((p) => (p + 1) % n), 6000)
    return () => clearInterval(timer.current)
  }, [paused, expanded, white, n])

  const s = SLIDES[i]

  return (
    <section
      className="features-hero"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <span className="fh-vert">EXPLORATION</span>
      <div className="fh-social">
        <span>f</span>
        <span>t</span>
        <span>in</span>
      </div>

      <div className="fc-head">
        <div className="eyebrow">The BunnyBridge toolkit</div>
        <h1>
          Explore what keeps them <span className="grad-text">safe</span>
        </h1>
      </div>

      {/* carousel */}
      <div className="fc-stage">
        {SLIDES.map((sl, idx) => {
          const r = rel(idx)
          const center = r === 0
          return (
            <div
              key={idx}
              className={`fc-card ${center ? 'center' : ''}`}
              onClick={() => (center ? setExpanded(true) : setI(idx))}
              style={{
                transform: `translate(-50%, -50%) translateX(${r * 42}vw) scale(${center ? 1 : 0.78})`,
                opacity: Math.abs(r) > 1.5 ? 0 : center ? 1 : 0.55,
                filter: center ? 'none' : 'brightness(0.6)',
                zIndex: 10 - Math.abs(r),
                pointerEvents: Math.abs(r) > 1.5 ? 'none' : 'auto',
              }}
            >
              <div className="fc-img" style={{ backgroundImage: `url(${sl.img})` }} />
              <div className="scrim" />
              {center && (
                <>
                  <div className="fc-hint">Click to expand ↑</div>
                  <div className="fc-cap">
                    <div className="k">{sl.kicker}</div>
                    <h3>{sl.title}</h3>
                  </div>
                </>
              )}
            </div>
          )
        })}
      </div>

      <button className="fh-arrow left" onClick={() => go(-1)} aria-label="Previous">
        ‹
      </button>
      <button className="fh-arrow right" onClick={() => go(1)} aria-label="Next">
        ›
      </button>

      <div className="fh-pager">
        <span className="now">{ROMAN[i]}</span>
        <span className="line" />
        <span className="total">{ROMAN[n - 1]}</span>
      </div>

      {/* circle that slides up the white text page */}
      <button className="fc-hold" onClick={() => setWhite(true)}>
        <span className="ring" />
        <span className="lab">
          <span>EXPLORE</span>
          <span className="up">↑</span>
        </span>
      </button>

      {/* expanded fullscreen detail — full-bleed image + animated text */}
      <div className={`fc-expanded ${expanded ? 'open' : ''}`}>
        {SLIDES.map((sl, idx) => (
          <div
            key={idx}
            className={`fc-exp-bg ${idx === i ? 'on' : ''}`}
            style={{ backgroundImage: `url(${sl.img})` }}
          />
        ))}
        <div className="fc-exp-overlay" />
        <span className="fc-exp-vert">FEATURES</span>
        <button className="fc-back" onClick={() => setExpanded(false)}>
          ‹ Back
        </button>

        <div className="container fc-exp-wrap">
          <div className="fc-exp-text" key={`${i}-${expanded ? 'o' : 'c'}`}>
            <div className="k">{s.kicker}</div>
            <h2>
              <span className="l1">{s.t1}</span>
              <span className="l2">{s.t2}</span>
            </h2>
            <p>{s.desc}</p>
            <Link to={s.to} className="btn lg">
              {s.cta} →
            </Link>
          </div>
        </div>

        <button className="fc-exp-arrow left" onClick={() => go(-1)} aria-label="Previous">
          ‹
        </button>
        <button className="fc-exp-arrow right" onClick={() => go(1)} aria-label="Next">
          ›
        </button>
        <div className="fc-exp-pager">
          <span className="now">{ROMAN[i]}</span>
          <span className="line" />
          <span className="total">{ROMAN[n - 1]}</span>
        </div>
      </div>

      {/* white textual page — slides up on EXPLORE */}
      <div className={`fc-white ${white ? 'open' : ''}`}>
        <button className="fc-white-close" onClick={() => setWhite(false)} aria-label="Close">
          ✕
        </button>
        <div className="fc-white-inner" key={`w-${i}-${white ? 'o' : 'c'}`}>
          <div className="kick">{s.kicker}</div>
          <h2>{s.title}</h2>
          <p className="lead">{s.desc}</p>
          <ul className="fc-pts">
            {s.points.map((pt) => (
              <li key={pt}>{pt}</li>
            ))}
          </ul>
          <Link to={s.to} className="btn lg">
            {s.cta} →
          </Link>
        </div>
      </div>
    </section>
  )
}
