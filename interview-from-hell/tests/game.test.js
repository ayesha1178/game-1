import { describe, it, expect, beforeEach } from 'vitest';
import {
  PLAYER_CAPSULE_RADIUS,
  STATIC_BOX_COLLIDERS,
  STATIC_CIRCLE_COLLIDERS,
  INTERACTIVE_OBJECTS,
  resolvePlayerCollisions,
  checkInteractionReach,
} from '../src/physics/worldColliders';
import { STAGES } from '../src/data/stages';
import {
  DEFAULT_CUSTOMIZATION,
  EYE_COLORS,
  FACIAL_HAIR,
  HAIR_COLORS,
  HAIR_STYLES,
  SHIRT_COLORS,
  SHOE_COLORS,
  SKIN_TONES,
  TROUSER_COLORS,
  getColorById,
  sanitizeCustomization,
} from '../src/data/customization';
import { EXPRESSION_PRESETS, damp, dampAngle, evaluateGait, evaluateSitStand } from '../src/characters/humanMotion';
import { useGameStore } from '../src/systems/useGameStore';

describe('Phase 2 — World Colliders & Solid Object Blocking', () => {
  it('blocks player from walking straight into the walnut conference table', () => {
    const res = resolvePlayerCollisions(0, 0.2, { entranceOpen: 1, room403Open: 1 });
    expect(res.hits.some((h) => h.id === 'table_conference')).toBe(true);
    expect(res.z).toBeGreaterThanOrEqual(0.54 + PLAYER_CAPSULE_RADIUS - 0.001);
  });

  it('blocks player from walking through the reception counter', () => {
    const res = resolvePlayerCollisions(0, 12.8, { entranceOpen: 1, room403Open: 1 });
    expect(res.hits.some((h) => h.id === 'counter_reception')).toBe(true);
    expect(res.z).toBeGreaterThanOrEqual(13.06 + PLAYER_CAPSULE_RADIUS - 0.001);
  });

  it('blocks player from walking through the waiting sofa and plants', () => {
    const sofa = resolvePlayerCollisions(-3.4, 14.5);
    expect(sofa.hits.some((h) => h.id === 'sofa_reception')).toBe(true);
    const plant = resolvePlayerCollisions(3.8, 13.8);
    expect(plant.hits.some((h) => h.id === 'plant_reception_e')).toBe(true);
  });

  it('blocks player from walking through interviewers and the receptionist', () => {
    expect(resolvePlayerCollisions(-1.08, -1.26).hits.some((h) => h.id === 'npc_sharma')).toBe(true);
    expect(resolvePlayerCollisions(0.0, -1.26).hits.some((h) => h.id === 'npc_meera')).toBe(true);
    expect(resolvePlayerCollisions(1.08, -1.26).hits.some((h) => h.id === 'npc_daniel')).toBe(true);
    expect(resolvePlayerCollisions(-0.65, 11.8).hits.some((h) => h.id === 'npc_receptionist')).toBe(true);
  });

  it('blocks patrolling corridor employee dynamically', () => {
    const emp = resolvePlayerCollisions(1.5, 8.2, { employeePos: { x: 1.5, z: 8.2 } });
    expect(emp.hits.some((h) => h.id === 'npc_corridor_employee')).toBe(true);
  });

  it('blocks closed right entrance door but allows walking through when opened', () => {
    const closed = resolvePlayerCollisions(0.65, 16.0, { entranceOpen: 0 });
    expect(closed.hits.some((h) => h.id === 'door_entrance_right_closed')).toBe(true);

    const open = resolvePlayerCollisions(0.65, 16.0, { entranceOpen: 1 });
    expect(open.hits.length).toBe(0);
    expect(open.z).toBeCloseTo(16.0, 3);
  });

  it('keeps fixed left entrance door SOLID even when right door is open', () => {
    const res = resolvePlayerCollisions(-0.65, 16.0, { entranceOpen: 1 });
    expect(res.hits.some((h) => h.id === 'door_entrance_fixed_left')).toBe(true);
  });

  it('blocks closed Door 403 but allows passage when opened', () => {
    const closed = resolvePlayerCollisions(0, 3.5, { room403Open: 0 });
    expect(closed.hits.some((h) => h.id === 'door_403_closed')).toBe(true);

    const open = resolvePlayerCollisions(0, 3.5, { room403Open: 1 });
    expect(open.hits.length).toBe(0);
  });

  it('blocks clear glass elevator partition from both sides', () => {
    const north = resolvePlayerCollisions(4.0, 5.45);
    expect(north.hits.some((h) => h.id === 'glass_elevator_trap')).toBe(true);
    const south = resolvePlayerCollisions(4.0, 5.75);
    expect(south.hits.some((h) => h.id === 'glass_elevator_trap')).toBe(true);
  });

  it('keeps player inside corners smoothly without NaN or wall tunneling', () => {
    const corner = resolvePlayerCollisions(-5.5, 19.7);
    expect(Number.isFinite(corner.x)).toBe(true);
    expect(Number.isFinite(corner.z)).toBe(true);
    expect(corner.x).toBeGreaterThanOrEqual(-5.35 + PLAYER_CAPSULE_RADIUS - 0.001);
    expect(corner.z).toBeLessThanOrEqual(19.6 - PLAYER_CAPSULE_RADIUS + 0.001);
  });

  it('verifies ALL 9 stage spawn points are collision-free', () => {
    for (const st of STAGES) {
      const [sx, , sz] = st.spawn;
      const res = resolvePlayerCollisions(sx, sz, {
        entranceOpen: st.id >= 2 ? 1 : 0,
        room403Open: st.id >= 4 ? 1 : 0,
        includeCandidateChairBack: st.id !== 5 && st.id !== 6 && st.id !== 7 && st.id !== 8 && st.id !== 9,
      });
      expect(res.hits, `Stage ${st.id} (${st.slug}) spawn [${sx},${sz}] collided with ${JSON.stringify(res.hits)}`).toHaveLength(0);
    }
  });

  it('confirms Stage 9 clear corridor route reaches elevator CALL button without hitting glass', () => {
    const waypoints = [
      [0, 1.18],
      [0, 3.5],
      [0, 6.8],
      [4.4, 6.8],
    ];
    for (const [x, z] of waypoints) {
      const col = resolvePlayerCollisions(x, z, { entranceOpen: 1, room403Open: 1 });
      expect(col.hits, `Waypoint [${x},${z}] hit ${JSON.stringify(col.hits)}`).toHaveLength(0);
    }
    const call = checkInteractionReach(4.4, 6.8, 'elevator_call', { entranceOpen: 1, room403Open: 1 });
    expect(call.reachable).toBe(true);
  });

  it('has unique IDs across all colliders and interactive objects', () => {
    const ids = [
      ...STATIC_BOX_COLLIDERS.map((b) => b.id),
      ...STATIC_CIRCLE_COLLIDERS.map((c) => c.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(INTERACTIVE_OBJECTS).length).toBeGreaterThanOrEqual(8);
  });
});

describe('Phase 3 — Spatial Reachability & Interaction Rules', () => {
  it('rejects grabbing doors, tablets, badges, and elevator buttons from across the room', () => {
    expect(checkInteractionReach(0, 19.0, 'entrance_door_right').reachable).toBe(false);
    expect(checkInteractionReach(0, 19.0, 'entrance_door_right').reason).toMatch(/Move closer/i);
    expect(checkInteractionReach(0, 16.5, 'reception_tablet').reachable).toBe(false);
    expect(checkInteractionReach(0, 16.5, 'visitor_badge').reachable).toBe(false);
    expect(checkInteractionReach(0, 10.0, 'door_403').reachable).toBe(false);
    expect(checkInteractionReach(0, 6.8, 'elevator_call').reachable).toBe(false);
  });

  it('allows valid close-range interactions cleanly', () => {
    expect(checkInteractionReach(0.65, 17.2, 'entrance_door_right').reachable).toBe(true);
    expect(checkInteractionReach(0, 13.75, 'reception_tablet').reachable).toBe(true);
    expect(checkInteractionReach(-0.35, 13.75, 'visitor_badge').reachable).toBe(true);
    expect(checkInteractionReach(0, 4.6, 'door_403').reachable).toBe(true);
    expect(checkInteractionReach(4.4, 6.8, 'elevator_call').reachable).toBe(true);
  });

  it('blocks interacting through solid walls', () => {
    const blocked = checkInteractionReach(-2.8, 12.2, 'visitor_badge');
    expect(blocked.reachable).toBe(false);
  });
});

describe('Phase 4 — Biomechanical Kinematics & Expressions', () => {
  it('computes finite gait values and zero motion when stopped', () => {
    const idle = evaluateGait(0, 0, 0);
    expect(idle.hipL).toBe(0);
    expect(idle.kneeL).toBe(0);
    expect(idle.pelvisBobY).toBe(0);

    const walk = evaluateGait(1.2, 1.0, 0);
    Object.values(walk).forEach((v) => expect(Number.isFinite(v)).toBe(true));
    expect(Math.abs(walk.hipL)).toBeGreaterThan(0.1);
  });

  it('produces multi-phase sit/stand curve with forward lean preparation', () => {
    const stand = evaluateSitStand(0);
    const mid = evaluateSitStand(0.5);
    const sit = evaluateSitStand(1);
    expect(mid.torsoLeanX).toBeGreaterThan(stand.torsoLeanX);
    expect(mid.torsoLeanX).toBeGreaterThan(sit.torsoLeanX);
    expect(sit.pelvisDrop).toBeGreaterThan(0.3);
    expect(sit.kneeFlex).toBeGreaterThan(1.4);
  });

  it('wraps dampAngle along shortest circular path', () => {
    const a = dampAngle(Math.PI - 0.1, -Math.PI + 0.1, 10, 0.05);
    expect(Math.abs(a)).toBeGreaterThan(2.9);
    expect(damp(0, 10, 5, 0.1)).toBeGreaterThan(0);
  });

  it('includes all required facial expression presets', () => {
    ['neutral', 'nervous', 'embarrassed', 'confused', 'surprised', 'frustrated', 'relieved', 'confident'].forEach((m) => {
      expect(EXPRESSION_PRESETS[m]).toBeDefined();
    });
  });
});

describe('Phase 5 — Candidate Customization Validation & Persistence', () => {
  beforeEach(() => {
    useGameStore.getState().resetCustomization();
  });

  it('sanitizes corrupt or unknown customization IDs safely', () => {
    const cleaned = sanitizeCustomization({
      skinTone: 'neon_purple',
      hairStyle: 'mohawk_missing',
      eyeColor: 'laser_red',
      shirtColor: null,
      glasses: 1,
    });
    expect(cleaned.skinTone).toBe(DEFAULT_CUSTOMIZATION.skinTone);
    expect(cleaned.hairStyle).toBe(DEFAULT_CUSTOMIZATION.hairStyle);
    expect(cleaned.eyeColor).toBe(DEFAULT_CUSTOMIZATION.eyeColor);
    expect(cleaned.shirtColor).toBe(DEFAULT_CUSTOMIZATION.shirtColor);
    expect(cleaned.glasses).toBe(true);
  });

  it('resolves every swatch list cleanly without fallbacks', () => {
    expect(getColorById(SKIN_TONES, 'deep')).toMatch(/^#/);
    expect(getColorById(EYE_COLORS, 'blue')).toMatch(/^#/);
    expect(getColorById(HAIR_COLORS, 'auburn')).toMatch(/^#/);
    expect(getColorById(SHIRT_COLORS, 'sage')).toMatch(/^#/);
    expect(getColorById(TROUSER_COLORS, 'navy')).toMatch(/^#/);
    expect(getColorById(SHOE_COLORS, 'cognac')).toMatch(/^#/);
    expect(HAIR_STYLES.length).toBeGreaterThanOrEqual(4);
    expect(FACIAL_HAIR.length).toBeGreaterThanOrEqual(3);
  });

  it('persists customization cleanly across startNewGame and stage restarts', () => {
    const store = useGameStore.getState();
    store.updateCustomization({ skinTone: 'brown', eyeColor: 'green', shirtColor: 'sage', glasses: true });
    store.startNewGame();
    store.startStage(4);
    store.restartCurrentStage();
    const after = useGameStore.getState().customization;
    expect(after.skinTone).toBe('brown');
    expect(after.eyeColor).toBe('green');
    expect(after.shirtColor).toBe('sage');
    expect(after.glasses).toBe(true);
  });
});

describe('Phase 6 & 7 — Full 9-Stage Progression & Regression Tests', () => {
  beforeEach(() => {
    useGameStore.getState().startNewGame();
  });

  it('plays cleanly through all 9 interview stages to final results', () => {
    const s = useGameStore.getState();
    for (let i = 0; i < STAGES.length; i++) {
      expect(useGameStore.getState().stageIndex).toBe(i);
      expect(useGameStore.getState().screen).toBe('playing');
      s.completeStage(88, `Cleared stage ${i + 1}`);
      if (i < STAGES.length - 1) {
        expect(useGameStore.getState().screen).toBe('stageClear');
        s.nextStage();
      } else {
        expect(useGameStore.getState().screen).toBe('results');
      }
    }
    expect(Object.keys(useGameStore.getState().stageResults)).toHaveLength(9);
  });

  it('preserves Stage 2 badgeReady across Pause -> Resume (regression test)', () => {
    const s = useGameStore.getState();
    s.startStage(1);
    s.setBadgeReady(true, 95);
    s.setScreen('paused');
    s.setScreen('playing');
    expect(useGameStore.getState().badgeReady).toBe(true);
    expect(useGameStore.getState().badgeScore).toBe(95);
  });

  it('tracks prevScreen so Settings opened from Pause returns to Pause (regression test)', () => {
    const s = useGameStore.getState();
    s.setScreen('paused');
    s.setScreen('settings');
    expect(useGameStore.getState().prevScreen).toBe('paused');
  });

  it('clamps stress and confidence strictly within [0, 100] across repeated failures', () => {
    const s = useGameStore.getState();
    for (let i = 0; i < 10; i++) {
      s.triggerFailure('Test Fail', 'Oops');
      expect(useGameStore.getState().stress).toBeLessThanOrEqual(100);
      expect(useGameStore.getState().confidence).toBeGreaterThanOrEqual(0);
      s.restartCurrentStage();
      expect(useGameStore.getState().screen).toBe('playing');
      expect(useGameStore.getState().badgeReady).toBe(false);
    }
  });
});
