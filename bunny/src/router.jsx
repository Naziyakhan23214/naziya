import { useEffect, useState } from 'react'

// Minimal hash router — no dependency, works from file:// or any host.

export function useRoute() {
  const [hash, setHash] = useState(
    () => window.location.hash.slice(1) || '/',
  )
  useEffect(() => {
    const onChange = () => setHash(window.location.hash.slice(1) || '/')
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const [path, query = ''] = hash.split('?')
  const params = Object.fromEntries(new URLSearchParams(query))
  return { path, params, hash }
}

export function navigate(path) {
  window.location.hash = path
  // scroll to top on navigation
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// match "/pet/:id" against "/pet/abc" -> { id: 'abc' } or null
export function match(pattern, path) {
  const pp = pattern.split('/').filter(Boolean)
  const cp = path.split('/').filter(Boolean)
  if (pp.length !== cp.length) return null
  const out = {}
  for (let i = 0; i < pp.length; i++) {
    if (pp[i].startsWith(':')) out[pp[i].slice(1)] = decodeURIComponent(cp[i])
    else if (pp[i] !== cp[i]) return null
  }
  return out
}

// <Link> helper that renders an anchor using the hash
export function Link({ to, children, className, onClick, ...rest }) {
  return (
    <a
      href={`#${to}`}
      className={className}
      onClick={(e) => {
        onClick?.(e)
      }}
      {...rest}
    >
      {children}
    </a>
  )
}
