// BunnyBridge data layer — a tiny localStorage-backed "database".
// Everything persists in the browser so the app is fully functional offline.

const DB_KEY = 'bunnybridge_db_v1'
const SESSION_KEY = 'bunnybridge_session_v1'

const uid = (p = 'id') =>
  `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`

// ---- seed data ---------------------------------------------------------------

function seedVets() {
  return [
    {
      id: 'vet_1',
      name: 'Burrow & Beak Exotic Care',
      tags: ['rabbit-savvy', 'exotic', 'avian', 'small-mammal'],
      city: 'Portland, OR',
      phone: '(503) 555-0142',
      emergency: true,
      hours: { open: 0, close: 24 }, // 24/7
      rating: 4.9,
      note: 'Dedicated exotic ER with rabbit GI-stasis protocols.',
    },
    {
      id: 'vet_2',
      name: 'Meadow Lane Animal Hospital',
      tags: ['rabbit-savvy', 'exotic', 'small-mammal'],
      city: 'Portland, OR',
      phone: '(503) 555-0188',
      emergency: false,
      hours: { open: 8, close: 18 },
      rating: 4.7,
      note: 'Rabbit & guinea pig wellness, dental, spay/neuter.',
    },
    {
      id: 'vet_3',
      name: 'Featherstone Avian & Exotic',
      tags: ['avian', 'exotic', 'reptile'],
      city: 'Beaverton, OR',
      phone: '(503) 555-0210',
      emergency: false,
      hours: { open: 9, close: 17 },
      rating: 4.8,
      note: 'Board-certified avian vet; bird emergencies by appointment.',
    },
    {
      id: 'vet_4',
      name: 'Tiny Paws Urgent Care',
      tags: ['small-mammal', 'exotic', 'rabbit-savvy'],
      city: 'Hillsboro, OR',
      phone: '(503) 555-0277',
      emergency: true,
      hours: { open: 16, close: 8 }, // overnight (wraps midnight)
      rating: 4.6,
      note: 'After-hours urgent care for rabbits, guinea pigs & hamsters.',
    },
    {
      id: 'vet_5',
      name: 'Greenfield Family Vet',
      tags: ['exotic', 'small-mammal'],
      city: 'Lake Oswego, OR',
      phone: '(503) 555-0301',
      emergency: false,
      hours: { open: 8, close: 20 },
      rating: 4.4,
      note: 'General practice that also sees small exotics.',
    },
  ]
}

function seedForum() {
  return [
    {
      id: 'post_1',
      author: 'HayQueen',
      title: 'How much hay is "enough" for a Holland Lop?',
      species: 'rabbit',
      body: "My vet said unlimited hay, but I want to know what unlimited actually looks like day-to-day. Bun seems to eat a body-sized pile but I never really measured it.",
      ts: Date.now() - 1000 * 60 * 60 * 26,
      replies: [
        {
          id: 'r1',
          author: 'BunDad',
          body: 'A pile at least as big as your rabbit, refreshed daily. If they pick through and waste a lot, try a hay rack to keep it clean.',
          ts: Date.now() - 1000 * 60 * 60 * 24,
        },
        {
          id: 'r2',
          author: 'VetTechSam',
          body: 'Hay should be ~80% of the diet. Pellets are a supplement, not the main meal. Watch poop size — smaller poops can mean not enough fiber.',
          ts: Date.now() - 1000 * 60 * 60 * 20,
        },
      ],
    },
    {
      id: 'post_2',
      author: 'CavySlave',
      title: 'Guinea pig vitamin C — drops in water or veggies?',
      species: 'guinea pig',
      body: 'I keep reading that vitamin C drops in water are useless because they degrade. What do you all actually do?',
      ts: Date.now() - 1000 * 60 * 60 * 50,
      replies: [
        {
          id: 'r3',
          author: 'PiggyMom',
          body: 'Veggies + a daily vitamin C tablet. Bell pepper is a great natural source. Water drops degrade fast and can make them drink less.',
          ts: Date.now() - 1000 * 60 * 60 * 48,
        },
      ],
    },
    {
      id: 'post_3',
      author: 'TweetHeart',
      title: 'Cockatiel fluffed up all morning — when do I worry?',
      species: 'bird',
      body: 'He is usually super active but today he is puffed up and quiet on a low perch. Eating a little. Should I rush in?',
      ts: Date.now() - 1000 * 60 * 60 * 5,
      replies: [],
    },
  ]
}

function defaultDB() {
  return {
    users: [],
    pets: [],
    logs: [], // {id, petId, type:'food'|'water'|'poop', amount, ts, note}
    meds: [], // {id, petId, name, dose, times:[], adherence:[{ts, taken}]}
    records: [], // {id, petId, kind, title, date, note}
    memorials: [], // {id, userId, name, species, born, passed, tribute, lesson, photo}
    vets: seedVets(),
    forum: seedForum(),
  }
}

// ---- persistence -------------------------------------------------------------

export function loadDB() {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (!raw) {
      const fresh = defaultDB()
      localStorage.setItem(DB_KEY, JSON.stringify(fresh))
      return fresh
    }
    const parsed = JSON.parse(raw)
    // make sure new collections exist if schema grew
    return { ...defaultDB(), ...parsed }
  } catch {
    const fresh = defaultDB()
    localStorage.setItem(DB_KEY, JSON.stringify(fresh))
    return fresh
  }
}

export function saveDB(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
    return true
  } catch (err) {
    // Most likely the browser's storage quota (~5MB) was exceeded — e.g. too
    // many / too-large memorial photos. Surface it instead of crashing.
    console.warn('Could not save to local storage:', err)
    return false
  }
}

// ---- session -----------------------------------------------------------------

export function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY)) || null
  } catch {
    return null
  }
}

export function saveSession(userId) {
  if (userId) localStorage.setItem(SESSION_KEY, JSON.stringify(userId))
  else localStorage.removeItem(SESSION_KEY)
}

// extremely lightweight hashing — NOT real security, just keeps plaintext out
export function hashPassword(pw) {
  let h = 0
  for (let i = 0; i < pw.length; i++) {
    h = (h << 5) - h + pw.charCodeAt(i)
    h |= 0
  }
  return `h${h}`
}

export { uid }
