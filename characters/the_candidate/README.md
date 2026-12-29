# THE CANDIDATE — Modular Character Production Package

Production specification and locked-identity studio reference suite for **The Candidate** (23-year-old male young adult corporate interview simulation protagonist).

## Directory Layout

```
characters/the_candidate/
├── references/
│   ├── 01_apose_front.jpg
│   ├── 02_apose_back.jpg
│   ├── 03_apose_left.jpg
│   ├── 04_apose_right.jpg
│   ├── 05_facial_closeup_front.jpg
│   ├── 06_facial_profile_left.jpg
│   ├── 07_facial_profile_right.jpg
│   ├── 08_expression_neutral.jpg
│   ├── 09_expression_nervous.jpg
│   ├── 10_expression_happy.jpg
│   ├── 11_expression_embarrassed.jpg
│   └── 12_expression_surprised.jpg
├── sheets/
│   └── (composite labeled reference sheets, generated once all views complete)
└── specs/
    ├── character_manifest.json          # Modular slots, identity lock, GLB export settings
    ├── mesh_naming_and_materials.json   # Naming, UDIM UV layout, PBR & SSS shader specs
    └── skeleton_and_blendshapes.json    # UE5 humanoid rig, ARKit 52 blendshapes & emotion recipes
```

## Customization Architecture

Every visual component is decoupled from the shared skeleton (`UE5_Manny_Humanoid_Compatible`):

- **Body (`SK_Candidate_Body`)**: Fixed vertex-order base mesh with hidden body-zone masking (torso, legs, feet) to prevent garment clipping.
- **Face Presets**: Swap via additive blendshape deltas / DNA morph weights without replacing the skeleton.
- **Hair / Brows / Lashes**: Bound to `socket_head_scalp` / head deformation cage; Alembic Groom for UE5 cinematics (LOD0) + hair cards for real-time GLB/web (LOD1–3).
- **Skin Material**: Swappable PBR + Subsurface Profile with runtime `BlushIntensity` and `SweatSheen` parameters tied directly to the *Embarrassed* and *Nervous* interview states.
- **Clothing & Accessories**: Shirt, trousers, belt, shoes, and wristwatch (`socket_hand_l_wrist`) share the exact bind pose and skin weights (Data Transfer / Copy Skin Weights from base body).

## Converting Reference Views to Rigged 3D GLB/GLTF

1. **Fast Image-to-3D Prototype (Tripo 3D plugin)**: Feed `01_apose_front`, `02_apose_back`, `03_apose_left`, and `04_apose_right` into multi-view 3D generation with segmentation + auto-rigging enabled, then refine topology and face blendshapes in Blender.
2. **AAA Studio Production (UE5 MetaHuman Creator + Blender)**:
   - Match the facial identity from `05_facial_closeup_front`, `06_facial_profile_left`, and `07_facial_profile_right` inside MetaHuman Creator / Mesh-to-MetaHuman.
   - Tailor the sky-blue cotton dress shirt, charcoal wool-blend trousers, brown leather belt, espresso derby shoes, and silver/leather wristwatch in Marvelous Designer / Blender.
   - Retarget or author the 52 ARKit blendshapes listed in `specs/skeleton_and_blendshapes.json` and test the five emotion presets (`neutral`, `nervous`, `happy`, `embarrassed`, `surprised`).
   - Export as **glTF 2.0 Binary (`.glb`)** with Y-up coordinates, skins, and morph targets enabled (see `specs/character_manifest.json` -> `export_settings`).
