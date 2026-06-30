import { useEffect, useState } from 'react'
import { Link, navigate, useRoute } from '../router.jsx'
import { useApp } from '../store/AppContext.jsx'

const Logo = () => (
  <Link to="/" className="brand">
    <span className="logo">B</span>
    <span>
      Bunny<b>Bridge</b>
    </span>
  </Link>
)

export function Navbar() {
  const { isAuthed, logout, user } = useApp()
  const { path } = useRoute()
  const [open, setOpen] = useState(false)
  const [overHero, setOverHero] = useState(true)
  const close = () => setOpen(false)

  useEffect(() => {
    // stay transparent while scrolling through the dark zoom hero, then go solid
    const onScroll = () => setOverHero(window.scrollY < window.innerHeight * 1.6)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  // transparent overlay only over the dark home hero
  const over = path === '/' && overHero && !open

  const isActive = (p) =>
    p === '/' ? path === '/' : path.startsWith(p) ? 'active' : ''

  // scroll to a section on the home page (works from any route)
  const goSection = (e, id) => {
    e.preventDefault()
    close()
    const scrollTo = () => {
      const el = document.getElementById(id)
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    }
    if (path !== '/') {
      navigate('/')
      setTimeout(scrollTo, 360)
    } else {
      scrollTo()
    }
  }

  const links = isAuthed
    ? [
        ['/app', 'My Pets'],
        ['/vets', 'Find a Vet'],
        ['/symptom-review', 'Symptom Check'],
        ['/forum', 'Community'],
        ['/memorial', 'Memorial'],
      ]
    : [
        ['/features', 'Features'],
        ['#how', 'How it works'],
        ['/vets', 'Find a Vet'],
        ['/forum', 'Community'],
      ]

  return (
    <nav className={`nav ${over ? 'over' : ''}`}>
      <div className="container nav-inner">
        <Logo />
        <div className={`nav-links ${open ? 'open' : ''}`}>
          {links.map(([to, label]) =>
            to.startsWith('#') ? (
              <a key={to} href="#/" onClick={(e) => goSection(e, to.slice(1))}>
                {label}
              </a>
            ) : (
              <a key={to} href={`#${to}`} className={isActive(to)} onClick={close}>
                {label}
              </a>
            ),
          )}
          {isAuthed && (
            <a
              href="#/emergency"
              onClick={close}
              style={{ color: 'var(--crit)', fontWeight: 800 }}
            >
              Emergency
            </a>
          )}
        </div>
        <div className="nav-cta">
          {isAuthed ? (
            <>
              <span className="desk muted" style={{ fontWeight: 700 }}>
                Hi, {user.name.split(' ')[0]}
              </span>
              <button
                className="btn ghost sm desk"
                onClick={() => {
                  logout()
                  navigate('/')
                }}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn ghost sm desk">
                Log in
              </Link>
              <Link to="/signup" className="btn sm">
                Get started
              </Link>
            </>
          )}
          <button
            className="menu-btn"
            onClick={() => setOpen((o) => !o)}
            aria-label="Menu"
          >
            {open ? '✕' : '☰'}
          </button>
        </div>
      </div>
    </nav>
  )
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="cols">
          <div>
            <Link to="/" className="brand" style={{ color: '#fff' }}>
              <span className="logo">B</span>
              <span style={{ color: '#fff' }}>
                Bunny<b>Bridge</b>
              </span>
            </Link>
            <p style={{ color: '#cfc9d6', marginTop: 12, maxWidth: '34ch' }}>
              Species-aware health tracking for rabbits, guinea pigs, birds and
              the small companions who hide when they hurt.
            </p>
          </div>
          <div>
            <h4>Product</h4>
            <div className="stack">
              <a href="#/app">My Pets</a>
              <a href="#/symptom-review">Symptom Check</a>
              <a href="#/emergency">Emergency Mode</a>
              <a href="#/vets">Vet Directory</a>
            </div>
          </div>
          <div>
            <h4>Community</h4>
            <div className="stack">
              <a href="#/forum">Forum</a>
              <a href="#/memorial">Memorial Space</a>
              <a href="#/features">Features</a>
            </div>
          </div>
          <div>
            <h4>Care</h4>
            <div className="stack">
              <a href="#/signup">Create account</a>
              <a href="#/login">Log in</a>
            </div>
          </div>
        </div>
        <div className="bottom row spread wrap">
          <span>© {new Date().getFullYear()} BunnyBridge. Made with care.</span>
          <span>
            Not a substitute for professional veterinary advice. In an emergency,
            call your exotic vet.
          </span>
        </div>
      </div>
    </footer>
  )
}
