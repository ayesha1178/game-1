# THE INTERVIEW FROM HELL — AI Handoff & Refinement Guide

Use this document together with `the-interview-from-hell.zip` when handing this project to another coding AI (Claude, ChatGPT, Cursor, Codex, Replit, etc.) to refine, upgrade visuals, replace characters with rigged `.glb` models, or add features.

---

## Copy-Paste Prompt for Another AI

```text
You are refining an existing 3D browser game called "THE INTERVIEW FROM HELL" (a serious, luxury-corporate-looking 3D office interview simulator with difficult, hilarious rage-bait gameplay).

Do NOT rebuild the game from scratch. Inspect the existing project inside `interview-from-hell/` and read `AI_HANDOFF_GUIDE.md` first.

Tech stack: React 18, Vite 5, Three.js 0.169, @react-three/fiber 8, @react-three/drei 9, @react-three/rapier 1.5, Zustand 4.5, Lucide icons, procedural Web Audio API.

Priority improvements I want you to focus on:
1. [Replace this with your top goal, e.g. upgrade lighting/PBR realism, integrate rigged GLB models into public/models/, add Rapier rigid-body physics for table props, or tighten Stage 4/5/6/7 feel.]
2. Test every stage in a live browser (`npm install && npm run dev` inside `interview-from-hell/`), check for console errors, clipping, floating props, awkward camera framing, or unfair failure triggers.
3. Preserve all 9 playable stages, the customization studio, the hybrid FP/TP camera (`C`/`V`), the stress/composure system, and the existing modular GLB loader (`SmartCharacter.jsx`).
```

---

## Quick Setup
```bash
cd interview-from-hell
npm install
npm run dev
# Opens on http://localhost:5173/
# Run automated physics, collision, customization & 9-stage QA tests:
npm test
# Production build:
npm run build
```

---

## Complete Project Map

```text
game/
├── README.md                          # Quick-start guide
├── AI_HANDOFF_GUIDE.md                # This file
├── characters/the_candidate/          # Photorealistic reference package for Alex Morgan
│   ├── references/                    # 10 of 12 locked-identity studio renders (01–10)
│   ├── sheets/                        # 3 labeled contact sheets (turnaround, angles, expressions)
│   ├── specs/
│   │   ├── character_manifest.json    # Modular slot schema, GLB export targets, view status
│   │   ├── mesh_naming_and_materials.json # UDIM UV layout, PBR/SSS/Hair/Cloth shader specs
│   │   └── skeleton_and_blendshapes.json  # UE5 humanoid rig + ARKit-52 emotion weight recipes
│   └── build_sheets.ps1               # PowerShell .NET script to rebuild contact sheets
└── interview-from-hell/               # Playable 3D web game
    ├── index.html                     # Fonts: Instrument Serif, Inter, JetBrains Mono
    ├── package.json / vite.config.js
    ├── public/models/README.md        # Drop-in GLB filenames (alex.glb, interviewer-*.glb)
    ├── dist/                          # Ready-built production bundle
    └── src/
        ├── main.jsx                   # React root
        ├── App.jsx                    # Canvas, ErrorBoundary, screen router, Stage 2 & 8 overlays
        ├── styles.css                 # Luxury corporate UI (obsidian, off-white, muted blue, gold)
        ├── data/
        │   ├── stages.js              # All 9 stage definitions, spawns, hints, failure titles
        │   ├── customization.js       # Skin, hair, facial hair, shirt, trousers, shoes presets
        │   └── questions.js           # Stage 8 corporate interview panel questions & reactions
        ├── systems/
        │   ├── useGameStore.js        # Zustand store (persists customization/settings in localStorage)
        │   ├── AudioManager.js        # Procedural Web Audio synthesizer (zero external MP3s)
        │   └── ProceduralTextures.js  # Cached Canvas PBR textures (marble, walnut, skyline, resume, signs)
        ├── environments/
        │   └── OfficeWorld.jsx        # Connected Reception + Corridor + Interview Room + Elevator Lobby
        ├── physics/
        │   └── worldColliders.js      # Single-source AABB/circle colliders, dynamic doors & spatial reach checks
        ├── characters/
        │   ├── humanMotion.js         # Biomechanical gait, sit/stand curves, damping, 15 expressions
        │   ├── ArticulatedHuman.jsx   # Modular procedural PBR human rig + autonomous interviewer acts
        │   └── SmartCharacter.jsx     # Quiet HEAD-checks /models/<name>.glb; falls back to ArticulatedHuman
        └── components/
            ├── FirstPersonHands.jsx   # 60fps ref-driven FP forearms, wristwatch, 5-finger hands
            ├── GameScene.jsx          # Main R3F scene, inertial movement, camera slerp, 9-stage logic
            ├── StageOverlays.jsx      # Stage 2 drawable SVG/canvas signature pad & Stage 8 Q&A + gaze
            └── UI.jsx                 # MainMenu, CustomizePanel, LevelSelect, Settings, HUD, Fail/Clear/Results
```

---

## Controls & All 9 Stages
- **Global Controls:** `WASD` Move · `Shift` Careful walk · `RMB` Drag camera look · `C`/`V` Toggle FP/TP camera · `Q`/`E` Rotate / arm mode · `LMB` Interact/grab · `Space` Sit/stand · `1–4` Answer panel questions · `R` Retry stage · `ESC` Pause.
1. **The Door (`entrance`)** — Push right glass door handle (`LMB`); pulling fixed left door 3× or walking into glass fails.
2. **Sign In (`reception`)** — Two-step: draw clean signature on tablet (rejects ECG zig-zags/tiny dots), then click glowing gold visitor badge.
3. **The Corridor (`corridor`)** — Open Room `403`; avoid `401 CEO Suite` and `402 HR Ops`.
4. **Handshake (`handshake`)** — Aim FP right hand at Mr. Sharma's gold target ring; hold `LMB` and release in the `1.2s–3.0s` gold window. Swinging too far left/high slaps him.
5. **The Chair (`chair`)** — Align over candidate chair gold ring, face forward (`Q`/`E`), hold `Space` to lower without falling.
6. **The Resume (`resume`)** — Grab resume (`LMB`), move to Ms. Meera's gold tray, rotate straight (`Q`/`E`), avoid water jug and glass.
7. **Drink Water (`water`)** — Hold `LMB` to lift glass, tilt gently (`Mouse` or `W`/`S`) inside the gold zone without soaking Mr. Daniel's laptop, release to set down.
8. **The Panel (`questions`)** — Answer 3 panel questions (`1–4` or click) while keeping mouse eye-contact away from the speaker's forehead and the floor.
9. **The Exit (`exit`)** — Stand (`Space`), exit `403`, dodge the clear glass partition trap, ring the glowing gold Elevator `CALL` button.

---

## GLB Drop-In Contract
`SmartCharacter.jsx` automatically probes `/models/<name>.glb` using a quiet `HEAD` request and loads it via `useGLTF` + `useAnimations` (matching `/walk/i`, `/sit/i`, `/idle/i` clip names). Drop exported rigged models into `interview-from-hell/public/models/`:
- `alex.glb`
- `interviewer-sharma.glb`
- `interviewer-meera.glb`
- `interviewer-daniel.glb`

---

## Known Gaps & Best Next Refinement Targets
1. **Real Rigged 3D Human Assets:** Characters currently use articulated procedural PBR stand-ins (`ArticulatedHuman.jsx`). Replacing them with rigged `.glb` meshes + real facial morph targets (ARKit-52) is the single biggest visual jump.
2. **Remaining 2 Reference Images:** In `characters/the_candidate/references/`, views `11_expression_embarrassed.jpg` and `12_expression_surprised.jpg` are pending (image generation quota hit HTTP 429 during creation). Also note `02_apose_back.jpg` has palms angled slightly backward, and `06_facial_profile_left.jpg` is ~78° near-profile.
3. **True Rapier Rigid-Body Props:** `@react-three/rapier` is installed in `package.json` but table props (water glass, jug, resume, chair) currently use deterministic analytical collisions inside `GameScene.jsx` for reliability. Adding `<Physics>` rigid bodies for thrown/tipped chairs, rolling glasses, and fluttering paper will elevate the rage physics.
4. **Live Browser Visual QA:** Automated Chrome verification was unavailable in the creating environment (`DevToolsActivePort` not enabled). Run the app in a real browser and tune camera framing, prop heights, handshake target alignment, door pivot angles, lighting contrast, and collision bounds by eye.
5. **Expanded Polish:** Add custom spatial audio recordings/voice lines, subtle post-processing (ACES Filmic tone mapping, tasteful SSAO/vignette), full body-mesh hiding inside clothing for GLB Alex, and slow-motion replay framing on failures.
