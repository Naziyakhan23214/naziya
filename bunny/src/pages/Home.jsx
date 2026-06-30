import { Link } from '../router.jsx'
import HeroZoom from '../components/HeroZoom.jsx'
import Reveal from '../components/Reveal.jsx'

const STANDOUT = [
  {
    icon: 'SA',
    bg: 'var(--sage-soft)',
    title: 'Species-aware health engine',
    text: 'Illness and pain logic built separately per species — because a rabbit hides symptoms nothing like a hamster does.',
  },
  {
    icon: 'EW',
    bg: 'var(--coral-soft)',
    title: 'Smart early-warning tracker',
    text: 'Logs food, water and poop, learns each pet\'s normal baseline, and alerts on deviation — "Bun usually eats by 9am, nothing in 14h."',
  },
  {
    icon: 'EM',
    bg: 'var(--crit-soft)',
    title: 'Emergency mode',
    text: 'One tap for triage steps, the nearest open exotic vet, and a ready-to-read "what to tell the vet" script.',
  },
  {
    icon: 'AI',
    bg: 'var(--lav-soft)',
    title: 'AI photo / video symptom review',
    text: 'Upload a clip and flag visible concerns — hunched posture, head tilt, labored breathing — then get pointed toward a vet.',
  },
  {
    icon: 'ML',
    bg: 'var(--amber-soft)',
    title: 'Memorial & legacy space',
    text: 'A gentle place to remember a pet who has passed, optionally turned into a "lessons learned" card that helps other owners.',
  },
  {
    icon: 'SC',
    bg: 'var(--sage-soft)',
    title: 'Schedules & adherence',
    text: 'Medication and feeding reminders with adherence tracking and gentle streaks.',
  },
]

const SUPPORTING = [
  ['RV', 'Medical record vault', 'Vaccines, meds, vet notes and photos — exportable to hand to your vet.'],
  ['MP', 'Multi-pet households', 'Manage several pets of different species under one account.'],
  ['VD', 'Vetted exotic-vet directory', 'Filter by rabbit-savvy / exotic, with "open now" status.'],
  ['CF', 'Community forum', 'Peer support and Q&A with owners who get it.'],
]

export default function Home() {
  return (
    <>
      {/* SCROLL-ZOOM HERO */}
      <HeroZoom />

      {/* STANDOUT FEATURES */}
      <section className="section" id="features">
        <div className="container">
          <Reveal className="section-head">
            <div className="eyebrow">Core standout features</div>
            <h2>
              Care that understands <span className="grad-text">prey animals</span>
            </h2>
            <p>
              Most pet apps are built for cats and dogs. BunnyBridge is built
              around how small, prey-instinct animals actually get sick.
            </p>
          </Reveal>
          <div className="grid cols-3">
            {STANDOUT.map((f, i) => (
              <Reveal key={f.title} className="card feature" delay={(i % 3) * 90}>
                <div className="ficon" style={{ background: f.bg }}>
                  {f.icon}
                </div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS (dark, cohesive with hero) */}
      <section className="section dark" id="how">
        <div className="container">
          <Reveal className="section-head">
            <div className="eyebrow">How it works</div>
            <h2>Three small habits, one early-warning system</h2>
          </Reveal>
          <div className="grid cols-3">
            {[
              ['Add your pets', 'Tell us species, breed, age and weight. The health engine tailors itself to each one.'],
              ['Tap to log', 'A few taps a day for food, water and poop. We quietly learn what "normal" looks like.'],
              ['Get early warnings', "When something drifts from the baseline, you'll know — before it becomes an ER visit."],
            ].map(([t, d], i) => (
              <Reveal key={t} className="card" delay={i * 110}>
                <div className="step">
                  <div className="num">{i + 1}</div>
                  <div>
                    <h3>{t}</h3>
                    <p className="mb-0">{d}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* SUPPORTING */}
      <section className="section">
        <div className="container">
          <Reveal className="section-head">
            <div className="eyebrow">Everything else you need</div>
            <h2>The whole care toolkit</h2>
          </Reveal>
          <div className="grid cols-4">
            {SUPPORTING.map(([i, t, d], idx) => (
              <Reveal key={t} className="card feature" delay={(idx % 4) * 80}>
                <div className="ficon" style={{ background: 'var(--cream-2)' }}>
                  {i}
                </div>
                <h3 style={{ fontSize: '1.05rem' }}>{t}</h3>
                <p>{d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <Reveal className="cta-band">
            <h2>Your bun can&rsquo;t tell you something&rsquo;s wrong.</h2>
            <p style={{ fontSize: '1.1rem', maxWidth: '46ch', margin: '0 auto 22px' }}>
              Start a free profile in under a minute and give yourself a head start
              on the symptoms they&rsquo;re built to hide.
            </p>
            <Link to="/signup" className="btn coral lg">
              Create your free account
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  )
}
