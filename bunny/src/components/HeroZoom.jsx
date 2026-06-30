import { useEffect, useRef, useState } from 'react'
import { Link } from '../router.jsx'
import heroImg from '../assets/image.png'

// Scroll-zoom hero: the centered image zooms from small to exactly fill the
// screen (no over-expansion) while the headline splits apart. When the image
// is full, real headline content fades in over it. Driven by scroll (0 -> 1).
export default function HeroZoom() {
  const trackRef = useRef(null)
  const [p, setP] = useState(0)

  useEffect(() => {
    let raf = 0
    const update = () => {
      const el = trackRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const total = rect.height - window.innerHeight
      const scrolled = Math.min(Math.max(-rect.top, 0), Math.max(total, 1))
      setP(total > 0 ? scrolled / total : 0)
    }
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])

  const smooth = (t) => t * t * (3 - 2 * t) // smoothstep
  const clamp01 = (t) => Math.min(1, Math.max(0, t))
  const ep = smooth(p)

  // image wrap is full-viewport sized; scale 0.24 -> ~1.0 means it lands
  // exactly filling the screen (1.03 = tiny safe overscan, not "over-expanding")
  const imgScale = 0.24 + ep * 0.79
  const imgRadius = Math.max(0, 26 - p * 60)
  const imgOpacity = clamp01(p / 0.05)
  const veilOpacity = Math.max(0, 0.5 - ep * 0.55)

  const split = p * 58 // vw the two words travel apart
  const textScale = 1 + ep * 1.35
  const textFade = Math.max(0, 1 - Math.max(0, p - 0.42) / 0.26)

  const overlay = clamp01((p - 0.6) / 0.3) // final content fades in
  const startCue = Math.max(0, 1 - p / 0.08)

  return (
    <section className="zoom-hero" ref={trackRef}>
      <div className="zoom-stage">
        <div
          className="zoom-img-wrap"
          style={{
            transform: `translate(-50%, -50%) scale(${imgScale})`,
            opacity: imgOpacity,
            borderRadius: imgRadius,
          }}
        >
          <img src={heroImg} alt="Mountain lake with rabbits at sunset" draggable="false" />
          <div className="zoom-img-veil" style={{ opacity: veilOpacity }} />
        </div>

        {/* splitting wordmark */}
        <h1 className="zoom-title" aria-label="BunnyBridge" style={{ transform: `scale(${textScale})`, opacity: textFade }}>
          <span className="zt" aria-hidden="true" style={{ transform: `translateX(${-split}vw)` }}>
            BUNNY
          </span>
          <span className="zt" aria-hidden="true" style={{ transform: `translateX(${split}vw)` }}>
            BRIDGE
          </span>
        </h1>

        {/* scrim + final content over the fullscreen image */}
        <div className="zoom-scrim" style={{ opacity: overlay }} />
        <div
          className="zoom-final"
          style={{ opacity: overlay, transform: `translateY(${(1 - overlay) * 26}px)`, pointerEvents: overlay > 0.5 ? 'auto' : 'none' }}
        >
          <div className="container">
            <div className="zoom-final-inner">
              <span className="hero-pill">Species-aware pet care</span>
              <h2>
                Notice what they <span className="grad-text">hide</span>.
              </h2>
              <p>
                Rabbits, guinea pigs, birds and hamsters mask illness on instinct.
                BunnyBridge learns each pet&rsquo;s normal and warns you before a quiet
                symptom becomes an emergency.
              </p>
              <div className="row wrap">
                <Link to="/signup" className="btn lg">
                  Start tracking — free →
                </Link>
                <Link to="/vets" className="btn ghost lg light">
                  Find an exotic vet
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* initial scroll cue */}
        <div className="zoom-cue" style={{ opacity: startCue }}>
          <span>Scroll</span>
          <span className="arrow">↓</span>
        </div>
      </div>
    </section>
  )
}
