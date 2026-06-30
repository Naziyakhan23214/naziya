import { useState } from 'react'
import { useApp } from '../store/AppContext.jsx'
import { navigate, Link } from '../router.jsx'

export default function Auth({ mode = 'login' }) {
  const { login, signup, resetPassword } = useApp()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [err, setErr] = useState('')
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    setDone('')
    setBusy(true)

    let res
    if (mode === 'signup') res = await signup(form)
    else if (mode === 'reset') res = await resetPassword(form)
    else res = await login(form)

    setBusy(false)

    if (res.error) return setErr(res.error)
    if (mode === 'reset') {
      setDone('Password updated! You can log in now.')
      return
    }
    navigate('/app')
  }

  const titles = {
    login: ['Welcome back', 'Log in to check on your companions.'],
    signup: ['Create your account', 'Free forever for personal use.'],
    reset: ['Reset password', 'Set a new password for your account.'],
  }
  const [title, sub] = titles[mode]

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 440 }}>
        <div className="card pad-lg">
          <h1 style={{ fontSize: '1.8rem' }}>{title}</h1>
          <p className="muted">{sub}</p>

          {err && <div className="error-msg">{err}</div>}
          {done && (
            <div
              className="error-msg"
              style={{ background: 'var(--ok-soft)', color: 'var(--ok)' }}
            >
              {done}
            </div>
          )}

          <form onSubmit={submit}>
            {mode === 'signup' && (
              <div className="field">
                <label>Your name</label>
                <input
                  value={form.name}
                  onChange={set('name')}
                  placeholder="Alex Carrot"
                  required
                />
              </div>
            )}
            <div className="field">
              <label>Email</label>
              <input
                type="email"
                value={form.email}
                onChange={set('email')}
                placeholder="you@example.com"
                required
              />
            </div>
            {mode !== 'reset' || true ? (
              <div className="field">
                <label>{mode === 'reset' ? 'New password' : 'Password'}</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={set('password')}
                  placeholder="••••••••"
                  required
                  minLength={6}
                />
              </div>
            ) : null}

            <button className="btn block lg" type="submit" disabled={busy}>
              {busy
                ? 'Please wait…'
                : mode === 'signup'
                  ? 'Create account'
                  : mode === 'reset'
                    ? 'Update password'
                    : 'Log in'}
            </button>
          </form>

          <div
            className="row spread"
            style={{ marginTop: 18, fontSize: '0.9rem' }}
          >
            {mode === 'login' && (
              <>
                <Link to="/reset">Forgot password?</Link>
                <Link to="/signup">Create account</Link>
              </>
            )}
            {mode === 'signup' && (
              <span className="muted">
                Already have an account? <Link to="/login">Log in</Link>
              </span>
            )}
            {mode === 'reset' && (
              <Link to="/login">← Back to log in</Link>
            )}
          </div>

          <p
            className="muted center"
            style={{ marginTop: 20, marginBottom: 0, fontSize: '0.8rem' }}
          >
            Secured by Supabase — your data is encrypted and stored safely.
          </p>
        </div>
      </div>
    </div>
  )
}
