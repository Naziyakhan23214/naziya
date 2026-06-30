import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'

const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)

export function AppProvider({ children }) {
  const [user, setUser] = useState(null)       // profile row from public.profiles
  const [session, setSession] = useState(null)  // supabase auth session
  const [loading, setLoading] = useState(true)

  // ---- data state ----
  const [pets, setPets] = useState([])
  const [logs, setLogs] = useState([])
  const [meds, setMeds] = useState([])
  const [records, setRecords] = useState([])
  const [memorials, setMemorials] = useState([])
  const [forumPosts, setForumPosts] = useState([])

  // ---- auth listener ----
  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s)
      if (s?.user) loadProfile(s.user.id)
      else setLoading(false)
    })

    // Listen for auth changes (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, s) => {
        setSession(s)
        if (s?.user) {
          loadProfile(s.user.id)
        } else {
          setUser(null)
          clearData()
          setLoading(false)
        }
      },
    )
    return () => subscription.unsubscribe()
  }, [])

  // ---- load profile (with retry for signup trigger timing) ----
  async function loadProfile(uid) {
    let data = null
    // Retry a few times — the profile trigger may not have run yet
    for (let attempt = 0; attempt < 4; attempt++) {
      const res = await supabase
        .from('profiles')
        .select('*')
        .eq('id', uid)
        .single()
      if (res.data) {
        data = res.data
        break
      }
      // Wait before retrying
      if (attempt < 3) await new Promise((r) => setTimeout(r, 600))
    }

    // If the trigger still hasn't created it, create the profile manually
    if (!data) {
      const { data: authData } = await supabase.auth.getUser()
      const meta = authData?.user?.user_metadata || {}
      const email = authData?.user?.email || ''
      const name = meta.name || email.split('@')[0] || 'User'

      const { data: inserted } = await supabase
        .from('profiles')
        .upsert({ id: uid, name, email })
        .select()
        .single()
      data = inserted
    }

    setUser(data)
    setLoading(false)
  }

  // ---- load user data when user changes ----
  useEffect(() => {
    if (!user) return
    fetchPets()
    fetchMemorials()
    fetchForum()
  }, [user])

  function clearData() {
    setPets([])
    setLogs([])
    setMeds([])
    setRecords([])
    setMemorials([])
    setForumPosts([])
  }

  // ============================================================
  // AUTH
  // ============================================================
  const signup = async ({ name, email, password }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    })
    if (error) return { error: error.message }

    // If email confirmation is enabled, data.session will be null
    if (!data.session) {
      return { error: 'Please check your email to confirm your account, or disable "Confirm email" in Supabase Auth settings.' }
    }

    // Create the profile row directly (more reliable than the trigger)
    const uid = data.session.user.id
    const profileName = name || email.split('@')[0]
    await supabase.from('profiles').upsert({
      id: uid,
      name: profileName,
      email,
    })

    // Set session and user directly
    setSession(data.session)
    setUser({ id: uid, name: profileName, email, created_at: new Date().toISOString() })
    setLoading(false)
    return { ok: true }
  }

  const login = async ({ email, password }) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { error: error.message }
    return { ok: true }
  }

  const logout = async () => {
    await supabase.auth.signOut()
    setUser(null)
    clearData()
  }

  const resetPassword = async ({ email, password }) => {
    // For a local reset (user is logged in or knows their email),
    // we update their password directly.  Supabase also supports
    // email-based reset flows via resetPasswordForEmail().
    const { error } = await supabase.auth.updateUser({ password })
    if (error) return { error: error.message }
    return { ok: true }
  }

  // ============================================================
  // PETS
  // ============================================================
  async function fetchPets() {
    const { data } = await supabase
      .from('pets')
      .select('*')
      .eq('user_id', user.id)
      .eq('archived', false)
      .order('created_at', { ascending: false })
    setPets(data || [])
  }

  const myPets = pets

  const addPet = async (pet) => {
    const id = crypto.randomUUID()
    const row = {
      id,
      user_id: user.id,
      name: pet.name,
      species: pet.species || 'rabbit',
      breed: pet.breed || '',
      age: pet.age || '',
      weight: pet.weight || '',
    }
    // Optimistic update
    setPets((prev) => [{ ...row, created_at: new Date().toISOString() }, ...prev])
    await supabase.from('pets').insert(row)
    return id
  }

  const updatePet = async (id, patch) => {
    setPets((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)))
    await supabase.from('pets').update(patch).eq('id', id)
  }

  const getPet = (id) => pets.find((p) => p.id === id) || null

  // ============================================================
  // LOGS (food / water / poop)
  // ============================================================
  const fetchLogs = useCallback(async (petId) => {
    const { data } = await supabase
      .from('logs')
      .select('*')
      .eq('pet_id', petId)
      .order('logged_at', { ascending: false })
    if (data) {
      // Merge into logs state, replacing any existing logs for this pet
      setLogs((prev) => [
        ...prev.filter((l) => l.pet_id !== petId),
        ...data,
      ])
    }
  }, [])

  // Pre-fetch logs for all pets when pets change
  useEffect(() => {
    pets.forEach((p) => fetchLogs(p.id))
  }, [pets, fetchLogs])

  const addLog = async (petId, type, { amount = '', note = '', ts = Date.now() } = {}) => {
    const row = {
      id: crypto.randomUUID(),
      pet_id: petId,
      type,
      amount,
      note,
      logged_at: new Date(ts).toISOString(),
    }
    setLogs((prev) => [row, ...prev])
    await supabase.from('logs').insert(row)
  }

  const logsFor = (petId) =>
    logs
      .filter((l) => l.pet_id === petId)
      .sort((a, b) => new Date(b.logged_at) - new Date(a.logged_at))
      // Map to the shape components expect (ts instead of logged_at)
      .map((l) => ({ ...l, petId: l.pet_id, ts: new Date(l.logged_at).getTime() }))

  // ============================================================
  // MEDS & ADHERENCE
  // ============================================================
  const fetchMeds = useCallback(async (petId) => {
    const { data } = await supabase
      .from('meds')
      .select('*, med_adherence(*)')
      .eq('pet_id', petId)
    if (data) {
      // Shape to match what components expect: adherence array on each med
      const shaped = data.map((m) => ({
        ...m,
        petId: m.pet_id,
        times: m.times || [],
        adherence: (m.med_adherence || []).map((a) => ({
          dayKey: a.day_key,
          time: a.time,
          ts: new Date(a.taken_at).getTime(),
        })),
      }))
      setMeds((prev) => [
        ...prev.filter((m) => m.pet_id !== petId),
        ...shaped,
      ])
    }
  }, [])

  useEffect(() => {
    pets.forEach((p) => fetchMeds(p.id))
  }, [pets, fetchMeds])

  const addMed = async (petId, med) => {
    const row = {
      id: crypto.randomUUID(),
      pet_id: petId,
      name: med.name,
      dose: med.dose || '',
      times: med.times || [],
    }
    setMeds((prev) => [...prev, { ...row, petId, adherence: [] }])
    await supabase.from('meds').insert(row)
  }

  const toggleMedDose = async (medId, dayKey, time) => {
    const med = meds.find((m) => m.id === medId)
    if (!med) return
    const existing = med.adherence.find((a) => a.dayKey === dayKey && a.time === time)

    if (existing) {
      // Remove adherence
      setMeds((prev) =>
        prev.map((m) =>
          m.id === medId
            ? { ...m, adherence: m.adherence.filter((a) => !(a.dayKey === dayKey && a.time === time)) }
            : m,
        ),
      )
      await supabase
        .from('med_adherence')
        .delete()
        .eq('med_id', medId)
        .eq('day_key', dayKey)
        .eq('time', time)
    } else {
      // Add adherence
      const newA = { dayKey, time, ts: Date.now() }
      setMeds((prev) =>
        prev.map((m) =>
          m.id === medId
            ? { ...m, adherence: [...m.adherence, newA] }
            : m,
        ),
      )
      await supabase.from('med_adherence').insert({
        med_id: medId,
        day_key: dayKey,
        time,
      })
    }
  }

  const medsFor = (petId) => meds.filter((m) => m.pet_id === petId)

  const removeMed = async (medId) => {
    setMeds((prev) => prev.filter((m) => m.id !== medId))
    await supabase.from('meds').delete().eq('id', medId)
  }

  // ============================================================
  // RECORDS (medical vault)
  // ============================================================
  const fetchRecords = useCallback(async (petId) => {
    const { data } = await supabase
      .from('records')
      .select('*')
      .eq('pet_id', petId)
      .order('date', { ascending: false })
    if (data) {
      setRecords((prev) => [
        ...prev.filter((r) => r.pet_id !== petId),
        ...data.map((r) => ({ ...r, petId: r.pet_id })),
      ])
    }
  }, [])

  useEffect(() => {
    pets.forEach((p) => fetchRecords(p.id))
  }, [pets, fetchRecords])

  const addRecord = async (petId, rec) => {
    const row = {
      id: crypto.randomUUID(),
      pet_id: petId,
      kind: rec.kind || 'Note',
      title: rec.title,
      date: rec.date,
      note: rec.note || '',
    }
    setRecords((prev) => [{ ...row, petId }, ...prev])
    await supabase.from('records').insert(row)
  }

  const recordsFor = (petId) =>
    records
      .filter((r) => r.pet_id === petId)
      .sort((a, b) => new Date(b.date) - new Date(a.date))

  const removeRecord = async (id) => {
    setRecords((prev) => prev.filter((r) => r.id !== id))
    await supabase.from('records').delete().eq('id', id)
  }

  // ============================================================
  // MEMORIALS
  // ============================================================
  async function fetchMemorials() {
    const { data } = await supabase
      .from('memorials')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    setMemorials(data || [])
  }

  const myMemorials = memorials

  const addMemorial = async (mem) => {
    let photoUrl = ''

    // Upload photo to Supabase Storage if provided
    if (mem.photo && mem.photo.startsWith('data:')) {
      // Convert data URL to Blob
      const res = await fetch(mem.photo)
      const blob = await res.blob()
      const ext = blob.type.split('/')[1] || 'jpg'
      const path = `${user.id}/${crypto.randomUUID()}.${ext}`

      const { error: uploadErr } = await supabase.storage
        .from('memorial-photos')
        .upload(path, blob, { contentType: blob.type })

      if (!uploadErr) {
        const { data: urlData } = supabase.storage
          .from('memorial-photos')
          .getPublicUrl(path)
        photoUrl = urlData.publicUrl
      }
    }

    const row = {
      id: crypto.randomUUID(),
      user_id: user.id,
      name: mem.name,
      species: mem.species || 'rabbit',
      born: mem.born || '',
      passed: mem.passed || '',
      tribute: mem.tribute || '',
      lesson: mem.lesson || '',
      photo_url: photoUrl,
    }

    setMemorials((prev) => [{ ...row, created_at: new Date().toISOString() }, ...prev])
    await supabase.from('memorials').insert(row)
  }

  const removeMemorial = async (id) => {
    setMemorials((prev) => prev.filter((m) => m.id !== id))
    await supabase.from('memorials').delete().eq('id', id)
  }

  // ============================================================
  // FORUM
  // ============================================================
  async function fetchForum() {
    const { data } = await supabase
      .from('forum_posts')
      .select('*, forum_replies(*)')
      .order('created_at', { ascending: false })

    if (data) {
      // Shape to match what components expect
      const shaped = data.map((p) => ({
        ...p,
        ts: new Date(p.created_at).getTime(),
        replies: (p.forum_replies || [])
          .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
          .map((r) => ({
            ...r,
            ts: new Date(r.created_at).getTime(),
          })),
      }))
      setForumPosts(shaped)
    }
  }

  const addPost = async (post) => {
    const row = {
      id: crypto.randomUUID(),
      user_id: user.id,
      author: user.name || 'Anonymous',
      title: post.title,
      species: post.species || '',
      body: post.body,
    }
    // Optimistic update
    setForumPosts((prev) => [
      { ...row, ts: Date.now(), replies: [], created_at: new Date().toISOString() },
      ...prev,
    ])
    await supabase.from('forum_posts').insert(row)
  }

  const addReply = async (postId, body) => {
    const row = {
      id: crypto.randomUUID(),
      post_id: postId,
      user_id: user.id,
      author: user.name || 'Anonymous',
      body,
    }
    // Optimistic update
    setForumPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              replies: [
                ...p.replies,
                { ...row, ts: Date.now(), created_at: new Date().toISOString() },
              ],
            }
          : p,
      ),
    )
    await supabase.from('forum_replies').insert(row)
  }

  // ============================================================
  // Build a compatibility shim for `db.forum` used in Forum.jsx
  // ============================================================
  const db = useMemo(
    () => ({
      forum: forumPosts,
    }),
    [forumPosts],
  )

  // ============================================================
  // CONTEXT VALUE
  // ============================================================
  const value = {
    // auth
    user,
    session,
    loading,
    isAuthed: !!user,
    signup,
    login,
    logout,
    resetPassword,
    // pets
    myPets,
    addPet,
    updatePet,
    getPet,
    // logs
    addLog,
    logsFor,
    // meds
    addMed,
    toggleMedDose,
    medsFor,
    removeMed,
    // records
    addRecord,
    recordsFor,
    removeRecord,
    // memorials
    myMemorials,
    addMemorial,
    removeMemorial,
    // forum
    db,
    addPost,
    addReply,
  }

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        color: 'var(--ink-soft)',
        fontSize: '1.1rem',
      }}>
        Loading…
      </div>
    )
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
