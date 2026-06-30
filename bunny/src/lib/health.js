// Species-aware health engine.
// Prey animals (rabbits, guinea pigs, birds, hamsters) hide illness, so each
// species gets its own baselines, red-flag symptoms, and triage logic.

export const SPECIES = {
  rabbit: {
    label: 'Rabbit',
    abbr: 'Rb',
    // expected daily intake / output baselines used by the tracker
    baseline: {
      feedsPerDay: 3,
      maxHoursNoFood: 12, // not eating > ~12h is an emergency in rabbits
      maxHoursNoPoop: 12,
      typicalPoopPerDay: 200, // rabbits poop a LOT
    },
    redFlags: [
      'Not eating for 12+ hours (possible GI stasis — EMERGENCY)',
      'No fecal pellets for 12+ hours',
      'Hunched posture, grinding teeth loudly (pain)',
      'Head tilt (E. cuniculi or inner-ear)',
      'Loud or labored breathing — rabbits are nose-breathers',
      'Sudden lethargy or refusing favorite food',
    ],
    triage: [
      'If not eating + not pooping, treat as GI stasis — this is time-critical.',
      'Offer fresh hay, water, and a leafy green they love. Do NOT force-feed water into the mouth (aspiration risk).',
      'Gently keep them warm (a covered warm pack, never directly on skin).',
      'Encourage movement — gentle floor time can stimulate the gut.',
      'Call an exotic/rabbit-savvy vet NOW. Do not "wait and see" overnight.',
    ],
    vetTags: ['rabbit-savvy', 'exotic', 'small-mammal'],
  },
  'guinea pig': {
    label: 'Guinea Pig',
    abbr: 'Gp',
    baseline: {
      feedsPerDay: 3,
      maxHoursNoFood: 12,
      maxHoursNoPoop: 12,
      typicalPoopPerDay: 100,
    },
    redFlags: [
      'Not eating for 12+ hours (GI stasis risk — urgent)',
      'No droppings for 12+ hours',
      'Crusty eyes, weight loss, rough coat (possible scurvy / vitamin C deficiency)',
      'Labored breathing or wheezing (respiratory infections move fast)',
      'Dragging hind legs or reluctance to move',
      'Drooling / wet chin (dental problems)',
    ],
    triage: [
      'Not eating is an emergency — guinea pig guts must keep moving.',
      'Offer vitamin-C-rich veggies (bell pepper) and fresh hay immediately.',
      'Keep them warm and quiet; reduce stress and noise.',
      'Syringe-feeding critical-care formula may be needed — vet to advise.',
      'Respiratory signs need same-day care; pneumonia is common and fast.',
    ],
    vetTags: ['exotic', 'small-mammal', 'rabbit-savvy'],
  },
  bird: {
    label: 'Bird',
    abbr: 'Bd',
    baseline: {
      feedsPerDay: 4,
      maxHoursNoFood: 6, // tiny birds crash fast
      maxHoursNoPoop: 6,
      typicalPoopPerDay: 30,
    },
    redFlags: [
      'Fluffed up + sitting on cage floor (very sick)',
      'Tail bobbing / open-mouth breathing (respiratory distress — EMERGENCY)',
      'Not eating for 6+ hours (birds have high metabolism)',
      'Change in droppings color/consistency (esp. all-liquid or no solids)',
      'Discharge from nares (nostrils) or eyes',
      'Sleeping more than usual during the day, both feet on perch',
    ],
    triage: [
      'Keep the bird warm (85–90°F) — chilling is deadly when sick.',
      'Move to a quiet, dim, low-stress space; cover part of the cage.',
      'Open-mouth breathing or tail bobbing = get to an avian ER immediately.',
      'Do not give human medications. Bring a fresh dropping sample if you can.',
      'Birds hide illness until late — assume it is more serious than it looks.',
    ],
    vetTags: ['avian', 'exotic'],
  },
  hamster: {
    label: 'Hamster',
    abbr: 'Hm',
    baseline: {
      feedsPerDay: 2,
      maxHoursNoFood: 12,
      maxHoursNoPoop: 18,
      typicalPoopPerDay: 50,
    },
    redFlags: [
      'Watery diarrhea / wet tail area ("wet tail" — EMERGENCY, esp. young hamsters)',
      'Not eating or hoarding food for 12+ hours',
      'Cold, stiff, barely responsive (could be torpor from a cold room, or serious)',
      'Lumps, abscesses, or overgrown teeth',
      'Wheezing, clicking, or labored breathing',
      'Hunched, ruffled coat, sunken eyes (dehydration)',
    ],
    triage: [
      'Wet tail is life-threatening — get to a vet the same day; keep hydrated.',
      'If cold/stiff, warm the room slowly to ~25°C; never microwave or use direct heat.',
      'Isolate from cage-mates if there is diarrhea (it is contagious).',
      'Keep the cage scrupulously clean and reduce stress.',
      'Small body size means dehydration is fast — do not delay.',
    ],
    vetTags: ['small-mammal', 'exotic'],
  },
}

export const SPECIES_LIST = Object.keys(SPECIES)

export function speciesInfo(species) {
  return SPECIES[species] || SPECIES.rabbit
}

// ---- early-warning tracker ---------------------------------------------------

const HOUR = 1000 * 60 * 60

// Learn a pet's "normal" first-feed hour from its food logs.
export function learnBaseline(logs) {
  const food = logs.filter((l) => l.type === 'food')
  if (food.length === 0) return { typicalFirstFeedHour: null, samples: 0 }
  // bucket by calendar day, take the earliest feed of each day
  const byDay = {}
  for (const l of food) {
    const d = new Date(l.ts)
    const key = d.toDateString()
    const hour = d.getHours() + d.getMinutes() / 60
    if (byDay[key] === undefined || hour < byDay[key]) byDay[key] = hour
  }
  const hours = Object.values(byDay)
  const avg = hours.reduce((a, b) => a + b, 0) / hours.length
  return { typicalFirstFeedHour: avg, samples: hours.length }
}

function fmtHour(h) {
  if (h == null) return '—'
  const hh = Math.floor(h)
  const mm = Math.round((h - hh) * 60)
  const ampm = hh >= 12 ? 'pm' : 'am'
  const disp = hh % 12 === 0 ? 12 : hh % 12
  return `${disp}:${String(mm).padStart(2, '0')}${ampm}`
}

// Analyze recent logs and produce smart alerts that compare to the baseline.
export function analyzeTracker(pet, logs, now = Date.now()) {
  const info = speciesInfo(pet.species)
  const b = info.baseline
  const petLogs = logs
    .filter((l) => l.petId === pet.id)
    .sort((a, b2) => b2.ts - a.ts)

  const lastFood = petLogs.find((l) => l.type === 'food')
  const lastWater = petLogs.find((l) => l.type === 'water')
  const lastPoop = petLogs.find((l) => l.type === 'poop')

  const alerts = []
  const stats = {}

  const hoursSince = (l) => (l ? Math.floor((now - l.ts) / HOUR) : null)

  stats.hoursSinceFood = hoursSince(lastFood)
  stats.hoursSinceWater = hoursSince(lastWater)
  stats.hoursSincePoop = hoursSince(lastPoop)

  // food
  if (lastFood == null) {
    alerts.push({ level: 'info', text: 'No food logged yet — start tracking to learn the baseline.' })
  } else if (stats.hoursSinceFood >= b.maxHoursNoFood) {
    alerts.push({
      level: 'critical',
      text: `${pet.name} hasn't eaten in ${stats.hoursSinceFood}h. For a ${info.label.toLowerCase()}, not eating is a medical emergency.`,
    })
  } else if (stats.hoursSinceFood >= Math.round(b.maxHoursNoFood * 0.66)) {
    alerts.push({
      level: 'warn',
      text: `${stats.hoursSinceFood}h since ${pet.name} last ate — keep an eye out and offer a favorite food.`,
    })
  }

  // poop
  if (lastPoop && stats.hoursSincePoop >= b.maxHoursNoPoop) {
    alerts.push({
      level: 'critical',
      text: `No droppings logged for ${stats.hoursSincePoop}h. Gut slowdown is a red flag in ${info.label.toLowerCase()}s.`,
    })
  }

  // water
  if (lastWater && stats.hoursSinceWater >= 24) {
    alerts.push({
      level: 'warn',
      text: `No water intake logged in ${stats.hoursSinceWater}h. Check the bottle/bowl.`,
    })
  }

  // baseline deviation ("Bun usually eats by 9am, nothing in 14h")
  const baseline = learnBaseline(petLogs)
  if (baseline.typicalFirstFeedHour != null && baseline.samples >= 3) {
    const today = new Date(now)
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
    const ateToday = petLogs.some((l) => l.type === 'food' && l.ts >= startOfToday)
    const nowHour = today.getHours() + today.getMinutes() / 60
    if (!ateToday && nowHour > baseline.typicalFirstFeedHour + 2) {
      alerts.push({
        level: 'warn',
        text: `${pet.name} usually eats by ${fmtHour(baseline.typicalFirstFeedHour)}, but nothing has been logged today (it's ${fmtHour(nowHour)}).`,
      })
    }
  }

  stats.baselineFirstFeed = baseline.typicalFirstFeedHour
  stats.baselineFirstFeedLabel = fmtHour(baseline.typicalFirstFeedHour)
  stats.baselineSamples = baseline.samples

  return { alerts, stats }
}

// ---- mock AI symptom review --------------------------------------------------
// Heuristic stand-in for a real vision model. The user marks visible signs and
// we map them to species-aware concerns. Clearly labeled as a demo in the UI.

const VISUAL_SIGNS = {
  hunched: {
    label: 'Hunched / scrunched posture',
    concern: 'Often a sign of abdominal pain or GI stasis.',
    severity: 'high',
  },
  head_tilt: {
    label: 'Head tilt',
    concern: 'Can indicate inner-ear infection or (in rabbits) E. cuniculi.',
    severity: 'high',
  },
  labored_breathing: {
    label: 'Labored / open-mouth breathing',
    concern: 'Respiratory distress — treat as an emergency.',
    severity: 'critical',
  },
  fluffed: {
    label: 'Fluffed up / puffed feathers',
    concern: 'In birds, a classic "I feel sick" posture.',
    severity: 'high',
  },
  tail_bob: {
    label: 'Tail bobbing (bird)',
    concern: 'Effortful breathing — get to an avian vet now.',
    severity: 'critical',
  },
  drooling: {
    label: 'Wet chin / drooling',
    concern: 'Frequently dental disease.',
    severity: 'medium',
  },
  eye_discharge: {
    label: 'Eye or nose discharge',
    concern: 'Possible respiratory or dental infection.',
    severity: 'medium',
  },
  lethargy: {
    label: 'Lethargic / not moving much',
    concern: 'Prey animals hide illness — lethargy is significant.',
    severity: 'high',
  },
  diarrhea: {
    label: 'Diarrhea / dirty rear',
    concern: 'Dehydration risk; in hamsters can mean wet tail.',
    severity: 'high',
  },
}

export function visualSignsFor() {
  return VISUAL_SIGNS
}

export function reviewSymptoms(species, signKeys) {
  const info = speciesInfo(species)
  const findings = signKeys.map((k) => ({ key: k, ...VISUAL_SIGNS[k] }))
  const order = { critical: 0, high: 1, medium: 2 }
  findings.sort((a, b) => order[a.severity] - order[b.severity])
  let level = 'low'
  if (findings.some((f) => f.severity === 'critical')) level = 'critical'
  else if (findings.some((f) => f.severity === 'high')) level = 'high'
  else if (findings.length) level = 'medium'

  let recommendation
  if (level === 'critical')
    recommendation = `These signs suggest an emergency for a ${info.label.toLowerCase()}. Contact an exotic/${info.vetTags[0]} vet immediately.`
  else if (level === 'high')
    recommendation = `Several concerning signs for a ${info.label.toLowerCase()}. Book a same-day exotic vet visit.`
  else if (level === 'medium')
    recommendation = `Some signs worth a vet check soon. Monitor closely and log changes.`
  else recommendation = `No major visible red flags selected — keep monitoring and trust your gut.`

  return { level, findings, recommendation, species }
}

// "What to tell the vet" script generator
export function vetScript(pet, trackerStats) {
  const info = speciesInfo(pet.species)
  const lines = [
    `Species: ${info.label}${pet.breed ? ` (${pet.breed})` : ''}`,
    `Name / age / weight: ${pet.name}, ${pet.age || '?'}, ${pet.weight || '?'}`,
  ]
  if (trackerStats?.hoursSinceFood != null)
    lines.push(`Last ate: ~${trackerStats.hoursSinceFood}h ago`)
  if (trackerStats?.hoursSincePoop != null)
    lines.push(`Last droppings: ~${trackerStats.hoursSincePoop}h ago`)
  if (trackerStats?.hoursSinceWater != null)
    lines.push(`Last drank: ~${trackerStats.hoursSinceWater}h ago`)
  lines.push('Behavior I can see: (hunched / lethargic / breathing changes / other)')
  lines.push('Recent diet or environment changes: ')
  lines.push('Current meds / supplements: ')
  return lines.join('\n')
}

// is a vet "open now" given their hours (supports overnight wrap)
export function isOpenNow(vet, now = new Date()) {
  const h = now.getHours() + now.getMinutes() / 60
  const { open, close } = vet.hours
  if (open === 0 && close === 24) return true
  if (open <= close) return h >= open && h < close
  // wraps midnight
  return h >= open || h < close
}
