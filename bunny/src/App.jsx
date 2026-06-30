import { AppProvider, useApp } from './store/AppContext.jsx'
import { useRoute, match, navigate } from './router.jsx'
import { Navbar, Footer } from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import Auth from './pages/Auth.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Features from './pages/Features.jsx'
import PetProfile from './pages/PetProfile.jsx'
import Emergency from './pages/Emergency.jsx'
import SymptomReview from './pages/SymptomReview.jsx'
import VetDirectory from './pages/VetDirectory.jsx'
import Forum from './pages/Forum.jsx'
import Memorial from './pages/Memorial.jsx'
import { useEffect } from 'react'

function RequireAuth({ children }) {
  const { isAuthed } = useApp()
  useEffect(() => {
    if (!isAuthed) navigate('/login')
  }, [isAuthed])
  if (!isAuthed) return null
  return children
}

function Routes() {
  const { path } = useRoute()
  const petMatch = match('/pet/:id', path)

  if (path === '/' || path === '') return <Home />
  if (path === '/login') return <Auth mode="login" />
  if (path === '/signup') return <Auth mode="signup" />
  if (path === '/reset') return <Auth mode="reset" />
  if (path === '/features') return <Features />
  if (path === '/vets') return <VetDirectory />
  if (path === '/forum') return <Forum />
  if (path === '/memorial') return <Memorial />

  if (path === '/app')
    return (
      <RequireAuth>
        <Dashboard />
      </RequireAuth>
    )
  if (petMatch)
    return (
      <RequireAuth>
        <PetProfile id={petMatch.id} />
      </RequireAuth>
    )
  if (path === '/emergency')
    return (
      <RequireAuth>
        <Emergency />
      </RequireAuth>
    )
  if (path === '/symptom-review')
    return (
      <RequireAuth>
        <SymptomReview />
      </RequireAuth>
    )

  // 404 fallback
  return (
    <div className="page">
      <div className="container center">
        <h1>Page not found</h1>
        <p className="muted">That burrow doesn't exist.</p>
        <a href="#/" className="btn">
          Back home
        </a>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Navbar />
      <main>
        <Routes />
      </main>
      <Footer />
    </AppProvider>
  )
}
