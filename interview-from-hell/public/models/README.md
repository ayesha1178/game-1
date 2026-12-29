# Custom 3D GLB Asset Drop-In Slots

Place exported rigged GLB models (from Tripo 3D, Meshy, Mixamo, or Blender) in this folder to automatically replace the articulated procedural stand-ins:

- `alex.glb` — Playable candidate (matching `characters/the_candidate/specs/character_manifest.json`)
- `interviewer-sharma.glb` — Mr. Sharma (Senior Executive)
- `interviewer-meera.glb` — Ms. Meera (HR Manager)
- `interviewer-daniel.glb` — Mr. Daniel (Technical Observer)

Keep humanoid bone naming compatible with Mixamo / UE5 Manny (`Hips/pelvis`, `Spine`, `Head`, `RightArm`, `RightForeArm`, `RightHand`, etc.) and Y-up meters scale.

Until those `.glb` binaries are added, the game runs cleanly using articulated procedural PBR characters with realistic corporate proportions, clothing, facial tracking, blinking, breathing, and IK arm movement.
