import { useState } from 'react'
import { useApp } from '../store/AppContext.jsx'
import { Link } from '../router.jsx'
import { Modal, timeAgo } from '../components/UI.jsx'
import { SPECIES, SPECIES_LIST } from '../lib/health.js'

function NewPostModal({ onClose }) {
  const { addPost } = useApp()
  const [f, setF] = useState({ title: '', species: 'rabbit', body: '' })
  const save = (e) => {
    e.preventDefault()
    if (!f.title.trim() || !f.body.trim()) return
    addPost(f)
    onClose()
  }
  return (
    <Modal title="Ask the community" onClose={onClose}>
      <form onSubmit={save}>
        <div className="field">
          <label>Title</label>
          <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="My rabbit won't eat hay…" autoFocus />
        </div>
        <div className="field">
          <label>Species</label>
          <select value={f.species} onChange={(e) => setF({ ...f, species: e.target.value })}>
            {SPECIES_LIST.map((s) => (
              <option key={s} value={s}>
                {SPECIES[s].label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Details</label>
          <textarea value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} placeholder="Share what's happening…" />
        </div>
        <button className="btn block" type="submit">
          Post
        </button>
      </form>
    </Modal>
  )
}

function PostDetail({ post, onClose }) {
  const { addReply, db } = useApp()
  const [reply, setReply] = useState('')
  // re-read the live post from db so new replies show immediately
  const live = db.forum.find((p) => p.id === post.id) || post
  const send = (e) => {
    e.preventDefault()
    if (!reply.trim()) return
    addReply(post.id, reply)
    setReply('')
  }
  return (
    <Modal title={live.title} onClose={onClose}>
      <div className="row" style={{ gap: 8, marginBottom: 8 }}>
        <span className="pill">{live.species}</span>
        <span className="muted" style={{ fontSize: '0.85rem' }}>
          by {live.author} · {timeAgo(live.ts)}
        </span>
      </div>
      <p>{live.body}</p>
      <h4 style={{ margin: '10px 0' }}>{live.replies.length} replies</h4>
      {live.replies.map((r) => (
        <div key={r.id} className="reply">
          <div className="meta">
            {r.author} · {timeAgo(r.ts)}
          </div>
          {r.body}
        </div>
      ))}
      <form onSubmit={send} style={{ marginTop: 16 }}>
        <textarea value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Add a supportive reply…" style={{ minHeight: 70 }} />
        <button className="btn sm" type="submit" style={{ marginTop: 10 }}>
          Reply
        </button>
      </form>
    </Modal>
  )
}

export default function Forum() {
  const { db, isAuthed } = useApp()
  const [creating, setCreating] = useState(false)
  const [open, setOpen] = useState(null)
  const [filter, setFilter] = useState('all')

  const posts = db.forum.filter((p) => filter === 'all' || p.species === filter)

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 820 }}>
        <div className="page-head row spread wrap">
          <div>
            <h1>Community</h1>
            <p className="muted mb-0">Peer support from owners who get it.</p>
          </div>
          {isAuthed ? (
            <button className="btn" onClick={() => setCreating(true)}>
              + New post
            </button>
          ) : (
            <Link to="/login" className="btn">
              Log in to post
            </Link>
          )}
        </div>

        <div className="row wrap" style={{ marginBottom: 18 }}>
          <button className={`btn sm ${filter === 'all' ? '' : 'ghost'}`} onClick={() => setFilter('all')}>
            All
          </button>
          {SPECIES_LIST.map((s) => (
            <button key={s} className={`btn sm ${filter === s ? '' : 'ghost'}`} onClick={() => setFilter(s)}>
              {SPECIES[s].emoji} {SPECIES[s].label}
            </button>
          ))}
        </div>

        <div className="stack">
          {posts.map((p) => (
            <div key={p.id} className="card post" onClick={() => setOpen(p)}>
              <div className="row spread">
                <h3 className="mb-0">{p.title}</h3>
                <span className="pill gray">{p.replies.length} replies</span>
              </div>
              <p className="mb-0" style={{ marginTop: 6 }}>
                {p.body.slice(0, 140)}
                {p.body.length > 140 ? '…' : ''}
              </p>
              <div className="row" style={{ gap: 8, marginTop: 12 }}>
                <span className="pill">{p.species}</span>
                <span className="muted" style={{ fontSize: '0.82rem' }}>
                  by {p.author} · {timeAgo(p.ts)}
                </span>
              </div>
            </div>
          ))}
        </div>

        {creating && <NewPostModal onClose={() => setCreating(false)} />}
        {open && <PostDetail post={open} onClose={() => setOpen(null)} />}
      </div>
    </div>
  )
}
