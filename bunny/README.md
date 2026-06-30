# 🐰 BunnyBridge

Species-aware health tracking and early warnings for the small companions who
hide when they hurt — rabbits, guinea pigs, birds and hamsters.

## Run it

```bash
npm install      # already done if node_modules exists
npm run dev      # start dev server (http://localhost:5173)
npm run build    # production build to /dist
npm run preview  # preview the production build
```

## What's inside

A single-page React app (Vite). No backend required — everything persists in the
browser via `localStorage`, so auth, pets, logs and records all work offline.

### Features

- **Species-aware health engine** — red flags, triage and baselines defined
  separately per species (`src/lib/health.js`).
- **Smart early-warning tracker** — logs food/water/poop, learns each pet's
  normal first-feed time, and alerts on deviation.
- **Emergency mode** — species triage steps, nearest *open* exotic vet, and an
  auto-generated "what to tell the vet" script.
- **AI photo/video symptom review** — upload a clip, mark visible signs, get a
  species-aware severity readout (demo rules engine).
- **Memorial & legacy space** — tributes plus optional "lessons learned" cards.
- **Schedules & adherence**, **medical record vault** (printable/PDF),
  **multi-pet households**, **vet directory** (filter + open-now), **forum**.

### Auth

Currently a **dummy/client-side auth** (signup, login, password reset, sessions)
stored in `localStorage` — see `src/store/AppContext.jsx` and `src/store/db.js`.
Ready to be swapped for a real backend later.

## Project structure

```
src/
  App.jsx              router + auth guards + layout
  router.jsx           tiny hash router (no deps)
  index.css            full design system
  store/
    db.js              localStorage "database" + seed data
    AppContext.jsx     app state + all CRUD actions
  lib/
    health.js          species health engine, tracker, symptom review
  components/
    Layout.jsx         navbar + footer
    UI.jsx             modal, toast, helpers
  pages/               Home, Auth, Dashboard, PetProfile, Emergency,
                       SymptomReview, VetDirectory, Forum, Memorial
```

> Not a substitute for professional veterinary advice. In an emergency, call
> your exotic vet.


cd backend
python -m venv venv
venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app:app --reload --port 8000

