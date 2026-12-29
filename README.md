# THE INTERVIEW FROM HELL — Full Package

Includes:
- `interview-from-hell/` — Complete playable 3D browser game (React, Vite, Three.js, React Three Fiber, Drei, Zustand, procedural Web Audio SFX, 9 sequential interview stages, hybrid FP/TP camera, biomechanical human animation overhaul, and built `dist/` bundle).
- `characters/the_candidate/` — Locked-identity photorealistic Alex Morgan studio reference suite (`references/`), labeled contact sheets (`sheets/`), and modular 3D/UE5/ARKit-52 production specs (`specs/`).

## Quick Start
1. Extract this ZIP archive.
2. Open a terminal inside `interview-from-hell/`:
   ```bash
   npm install
   npm run dev
   ```
3. Open **http://localhost:5173/** in a modern desktop browser.

## Upgrading Characters to Rigged GLB Models
Drop exported rigged `.glb` files into `interview-from-hell/public/models/`:
- `alex.glb`
- `interviewer-sharma.glb`
- `interviewer-meera.glb`
- `interviewer-daniel.glb`

The game automatically detects and loads them with `SmartCharacter.jsx` without code changes.
