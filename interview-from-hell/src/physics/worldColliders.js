/**
 * Single Source of Truth for ALL solid world colliders and interactive objects
 * in THE INTERVIEW FROM HELL.
 *
 * Pure JS (zero Three.js / DOM dependencies) so both the 3D game loop AND
 * automated Vitest physics/collision tests run the exact same math.
 */

export const PLAYER_CAPSULE_RADIUS = 0.28;
export const PLAYER_HEIGHT = 1.78;

export const COLLISION_LAYERS = {
  WALL: 'wall',
  DOOR: 'door',
  GLASS: 'glass',
  FURNITURE: 'furniture',
  PROP: 'prop',
  CHARACTER: 'character',
};

/**
 * Static axis-aligned bounding box (XZ plane) colliders matching OfficeWorld.jsx exactly.
 * Each box is { id, layer, minX, maxX, minZ, maxZ, label, height }.
 */
export const STATIC_BOX_COLLIDERS = [
  // Outer walls (thick outward backs so players can NEVER eject outside the building!)
  { id: 'wall_north_window', layer: COLLISION_LAYERS.GLASS, minX: -6.5, maxX: 6.5, minZ: -6.2, maxZ: -4.9, height: 3.6, label: 'Window Wall' },
  { id: 'wall_west_interview', layer: COLLISION_LAYERS.WALL, minX: -6.5, maxX: -5.35, minZ: -6.2, maxZ: 20.6, height: 3.6, label: 'West Wall' },
  { id: 'wall_east', layer: COLLISION_LAYERS.WALL, minX: 5.35, maxX: 6.5, minZ: -6.2, maxZ: 20.6, height: 3.6, label: 'East Wall' },
  { id: 'wall_south_rear', layer: COLLISION_LAYERS.WALL, minX: -6.5, maxX: 6.5, minZ: 19.6, maxZ: 20.8, height: 3.6, label: 'Rear Entrance Wall' },

  // Interview Room front glass partition (z = 3.5), leaving doorway gap x in [-0.72, 0.72]
  { id: 'glass_room403_left', layer: COLLISION_LAYERS.GLASS, minX: -5.5, maxX: -0.72, minZ: 3.42, maxZ: 3.58, height: 3.6, label: 'Room 403 Glass Wall (Left)' },
  { id: 'glass_room403_right', layer: COLLISION_LAYERS.GLASS, minX: 0.72, maxX: 5.5, minZ: 3.42, maxZ: 3.58, height: 3.6, label: 'Room 403 Glass Wall (Right)' },

  // Reception Logo feature wall (z = 11.7, x in [-5.5, -0.3])
  { id: 'wall_logo_feature', layer: COLLISION_LAYERS.WALL, minX: -5.5, maxX: -0.3, minZ: 11.58, maxZ: 11.82, height: 3.6, label: 'Logo Feature Wall' },

  // Entrance glass wall (z = 16.0), leaving right doorway gap x in [0.04, 1.26]
  { id: 'glass_entrance_left_wall', layer: COLLISION_LAYERS.GLASS, minX: -5.5, maxX: -1.26, minZ: 15.92, maxZ: 16.08, height: 3.6, label: 'Entrance Glass Wall (Left)' },
  { id: 'door_entrance_fixed_left', layer: COLLISION_LAYERS.GLASS, minX: -1.26, maxX: 0.04, minZ: 15.92, maxZ: 16.08, height: 2.5, label: 'Fixed Left Glass Door' },
  { id: 'glass_entrance_right_wall', layer: COLLISION_LAYERS.GLASS, minX: 1.26, maxX: 5.5, minZ: 15.92, maxZ: 16.08, height: 3.6, label: 'Entrance Glass Wall (Right)' },

  // Clear Glass Trap Partition right beside Elevator Lobby (world x in [2.65, 5.25], z = 5.6)
  { id: 'glass_elevator_trap', layer: COLLISION_LAYERS.GLASS, minX: 2.65, maxX: 5.25, minZ: 5.52, maxZ: 5.68, height: 3.0, label: 'Clear Glass Partition' },

  // Executive Walnut Conference Table (center [0, -0.15], size 3.7 x 1.38)
  { id: 'table_conference', layer: COLLISION_LAYERS.FURNITURE, minX: -1.85, maxX: 1.85, minZ: -0.84, maxZ: 0.54, height: 0.78, label: 'Conference Table' },

  // Reception Marble & Walnut Counter (center [0, 12.6], size 3.02 x 0.92)
  { id: 'counter_reception', layer: COLLISION_LAYERS.FURNITURE, minX: -1.51, maxX: 1.51, minZ: 12.14, maxZ: 13.06, height: 1.1, label: 'Reception Counter' },

  // Reception Waiting Sofa (center [-3.4, 14.5], rotated 90deg -> widthZ=2.1, depthX=0.82)
  { id: 'sofa_reception', layer: COLLISION_LAYERS.FURNITURE, minX: -3.82, maxX: -2.98, minZ: 13.45, maxZ: 15.55, height: 0.9, label: 'Waiting Sofa' },

  // Executive Chairs behind conference table (Shama, Meera, Daniel)
  { id: 'chair_sharma', layer: COLLISION_LAYERS.FURNITURE, minX: -1.36, maxX: -0.80, minZ: -1.62, maxZ: -1.02, height: 1.16, label: 'Mr. Sharma Chair' },
  { id: 'chair_meera', layer: COLLISION_LAYERS.FURNITURE, minX: -0.28, maxX: 0.28, minZ: -1.62, maxZ: -1.02, height: 1.16, label: 'Ms. Meera Chair' },
  { id: 'chair_daniel', layer: COLLISION_LAYERS.FURNITURE, minX: 0.80, maxX: 1.36, minZ: -1.62, maxZ: -1.02, height: 1.16, label: 'Mr. Daniel Chair' },
];

/**
 * Static circular colliders (plants, interviewers, receptionist).
 */
export const STATIC_CIRCLE_COLLIDERS = [
  { id: 'plant_interview_w', layer: COLLISION_LAYERS.PROP, x: -4.6, z: -4.1, r: 0.34, label: 'Plant' },
  { id: 'plant_interview_e', layer: COLLISION_LAYERS.PROP, x: 4.5, z: -4.1, r: 0.34, label: 'Plant' },
  { id: 'plant_reception_e', layer: COLLISION_LAYERS.PROP, x: 3.8, z: 13.8, r: 0.36, label: 'Plant' },
  { id: 'plant_reception_w', layer: COLLISION_LAYERS.PROP, x: -4.2, z: 17.5, r: 0.34, label: 'Plant' },
  { id: 'npc_sharma', layer: COLLISION_LAYERS.CHARACTER, x: -1.08, z: -1.26, r: 0.32, label: 'Mr. Sharma' },
  { id: 'npc_meera', layer: COLLISION_LAYERS.CHARACTER, x: 0.0, z: -1.26, r: 0.30, label: 'Ms. Meera' },
  { id: 'npc_daniel', layer: COLLISION_LAYERS.CHARACTER, x: 1.08, z: -1.26, r: 0.32, label: 'Mr. Daniel' },
  { id: 'npc_receptionist', layer: COLLISION_LAYERS.CHARACTER, x: -0.65, z: 11.8, r: 0.32, label: 'Receptionist' },
];

/**
 * Interactive world objects with canonical positions, reach zones, and rules.
 */
export const INTERACTIVE_OBJECTS = {
  entrance_door_right: {
    id: 'entrance_door_right',
    label: 'Glass Entrance Door (PUSH)',
    position: [0.65, 1.08, 16.0],
    reachRadius: 2.0,
    minClearance: 0.2,
  },
  entrance_door_left: {
    id: 'entrance_door_left',
    label: 'Fixed Glass Door',
    position: [-0.65, 1.08, 16.0],
    reachRadius: 2.0,
  },
  reception_tablet: {
    id: 'reception_tablet',
    label: 'Visitor Sign-In Tablet',
    position: [0.45, 1.18, 12.85],
    reachRadius: 1.85,
  },
  visitor_badge: {
    id: 'visitor_badge',
    label: 'Visitor Badge',
    position: [-0.45, 1.12, 12.88],
    reachRadius: 1.95,
  },
  door_401: {
    id: 'door_401',
    label: 'Room 401 — CEO Suite',
    position: [-5.35, 1.15, 6.2],
    reachRadius: 1.85,
  },
  door_402: {
    id: 'door_402',
    label: 'Room 402 — HR Operations',
    position: [-5.35, 1.15, 9.2],
    reachRadius: 1.85,
  },
  door_403: {
    id: 'door_403',
    label: 'Room 403 — Interview Room',
    position: [0.0, 1.15, 3.5],
    reachRadius: 2.0,
  },
  candidate_chair: {
    id: 'candidate_chair',
    label: 'Candidate Chair',
    position: [0.0, 0.48, 1.38],
    reachRadius: 1.1,
  },
  elevator_call: {
    id: 'elevator_call',
    label: 'Elevator CALL Button',
    position: [5.25, 1.22, 6.0],
    reachRadius: 2.1,
  },
};

/**
 * Returns active dynamic colliders based on current door, chair, and employee state.
 */
export function buildDynamicBoxColliders({ entranceOpen = 0, room403Open = 0, includeCandidateChairBack = true } = {}) {
  const boxes = [...STATIC_BOX_COLLIDERS];

  // Right entrance door blocks doorway while closed (< 0.5 open)
  if (entranceOpen < 0.5) {
    boxes.push({
      id: 'door_entrance_right_closed',
      layer: COLLISION_LAYERS.DOOR,
      minX: 0.04,
      maxX: 1.26,
      minZ: 15.92,
      maxZ: 16.08,
      height: 2.5,
      label: 'Closed Entrance Door (Right)',
    });
  }

  // Room 403 glass door blocks doorway while closed (< 0.5 open)
  if (room403Open < 0.5) {
    boxes.push({
      id: 'door_403_closed',
      layer: COLLISION_LAYERS.DOOR,
      minX: -0.72,
      maxX: 0.72,
      minZ: 3.42,
      maxZ: 3.58,
      height: 2.3,
      label: 'Closed Door 403',
    });
  }

  // Candidate chair backrest edge prevents walking through the chair when standing
  if (includeCandidateChairBack) {
    boxes.push({
      id: 'chair_candidate_back',
      layer: COLLISION_LAYERS.FURNITURE,
      minX: -0.26,
      maxX: 0.26,
      minZ: 1.56,
      maxZ: 1.66,
      height: 1.02,
      label: 'Candidate Chair Backrest',
    });
  }

  return boxes;
}

/**
 * Push a circle (x, z, r) cleanly out of an axis-aligned box collider.
 * Returns { x, z, hit, nx, nz } for realistic wall sliding and glass-bonk detection.
 */
export function resolveCircleVsBox(x, z, r, box) {
  const cx = Math.max(box.minX, Math.min(x, box.maxX));
  const cz = Math.max(box.minZ, Math.min(z, box.maxZ));
  const dx = x - cx;
  const dz = z - cz;
  const distSq = dx * dx + dz * dz;

  if (distSq >= r * r) {
    return { x, z, hit: false, nx: 0, nz: 0 };
  }

  // Center is outside box -> push along shortest radial normal
  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const nz = dz / dist;
    const push = r - dist;
    return { x: x + nx * push, z: z + nz * push, hit: true, nx, nz };
  }

  // Center is inside box -> eject toward nearest face
  const dLeft = Math.abs(x - box.minX);
  const dRight = Math.abs(box.maxX - x);
  const dMinZ = Math.abs(z - box.minZ);
  const dMaxZ = Math.abs(box.maxZ - z);
  const m = Math.min(dLeft, dRight, dMinZ, dMaxZ);
  if (m === dLeft) return { x: box.minX - r, z, hit: true, nx: -1, nz: 0 };
  if (m === dRight) return { x: box.maxX + r, z, hit: true, nx: 1, nz: 0 };
  if (m === dMinZ) return { x, z: box.minZ - r, hit: true, nx: 0, nz: -1 };
  return { x, z: box.maxZ + r, hit: true, nx: 0, nz: 1 };
}

/**
 * Push a circle (x, z, r) cleanly out of another solid circle collider.
 */
export function resolveCircleVsCircle(x, z, r, other) {
  const dx = x - other.x;
  const dz = z - other.z;
  const minDist = r + other.r;
  const distSq = dx * dx + dz * dz;
  if (distSq >= minDist * minDist) {
    return { x, z, hit: false, nx: 0, nz: 0 };
  }
  if (distSq < 1e-8) {
    return { x: x + minDist, z, hit: true, nx: 1, nz: 0 };
  }
  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const nz = dz / dist;
  const push = minDist - dist;
  return { x: x + nx * push, z: z + nz * push, hit: true, nx, nz };
}

/**
 * Full iterative capsule collision resolution (3 passes handles corners & tight gaps cleanly
 * without snagging, jittering, or pushing the player through an adjacent wall).
 */
export function resolvePlayerCollisions(x, z, options = {}) {
  const radius = options.radius ?? PLAYER_CAPSULE_RADIUS;
  const boxes = buildDynamicBoxColliders(options);
  const circles = [...STATIC_CIRCLE_COLLIDERS];
  if (options.employeePos) {
    circles.push({
      id: 'npc_corridor_employee',
      layer: COLLISION_LAYERS.CHARACTER,
      x: options.employeePos.x,
      z: options.employeePos.z,
      r: 0.30,
      label: 'Office Employee',
    });
  }

  let rx = x;
  let rz = z;
  const hits = [];

  for (let pass = 0; pass < 3; pass++) {
    for (const box of boxes) {
      const res = resolveCircleVsBox(rx, rz, radius, box);
      if (res.hit) {
        rx = res.x;
        rz = res.z;
        if (pass === 0) hits.push({ id: box.id, layer: box.layer, label: box.label, nx: res.nx, nz: res.nz });
      }
    }
    for (const c of circles) {
      const res = resolveCircleVsCircle(rx, rz, radius, c);
      if (res.hit) {
        rx = res.x;
        rz = res.z;
        if (pass === 0) hits.push({ id: c.id, layer: c.layer, label: c.label, nx: res.nx, nz: res.nz });
      }
    }
  }

  // Final interior envelope guarantee — mathematically impossible to escape outer walls
  const minRoomX = -5.35 + radius;
  const maxRoomX = 5.35 - radius;
  const minRoomZ = -4.9 + radius;
  const maxRoomZ = 19.6 - radius;
  if (rx < minRoomX) rx = minRoomX;
  if (rx > maxRoomX) rx = maxRoomX;
  if (rz < minRoomZ) rz = minRoomZ;
  if (rz > maxRoomZ) rz = maxRoomZ;

  return { x: rx, z: rz, hits };
}

/**
 * Spatial reachability check for interactive objects: distance + line-of-sight wall check.
 */
export function checkInteractionReach(playerX, playerZ, objectKey, options = {}) {
  const obj = INTERACTIVE_OBJECTS[objectKey];
  if (!obj) return { reachable: false, distance: Infinity, reason: 'Object not found' };

  const dx = obj.position[0] - playerX;
  const dz = obj.position[2] - playerZ;
  const dist = Math.hypot(dx, dz);

  if (dist > obj.reachRadius) {
    return {
      reachable: false,
      distance: dist,
      reason: `Move closer (${dist.toFixed(1)}m away)`,
      object: obj,
    };
  }

  // Check if a solid WALL blocks line of sight between player and object
  const wallBoxes = buildDynamicBoxColliders({
    entranceOpen: options.entranceOpen ?? 0,
    room403Open: options.room403Open ?? 0,
    includeCandidateChairBack: false,
  }).filter((b) => b.layer === COLLISION_LAYERS.WALL);

  for (const w of wallBoxes) {
    // Sample 5 points along segment to reject reaching through walls
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      const sx = playerX + dx * t;
      const sz = playerZ + dz * t;
      if (sx > w.minX && sx < w.maxX && sz > w.minZ && sz < w.maxZ) {
        return {
          reachable: false,
          distance: dist,
          reason: `Blocked by ${w.label}`,
          object: obj,
        };
      }
    }
  }

  return { reachable: true, distance: dist, reason: null, object: obj };
}
