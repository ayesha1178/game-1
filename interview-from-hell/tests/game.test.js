import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  PLAYER_CAPSULE_RADIUS,
  resolvePlayerCollisions,
  checkInteractionReach,
} from '../src/physics/worldColliders';
import { CHAPTERS } from '../src/data/stages';
import { CHAPTER_3_INTERVIEW, CHAPTER_4_PRESSURE, WAITING_CHOICES } from '../src/data/questions';
import {
  DEFAULT_CUSTOMIZATION,
  EYE_COLORS,
  FACE_PRESETS,
  HAIR_COLORS,
  SHIRT_COLORS,
  SHOE_COLORS,
  SKIN_TONES,
  TROUSER_COLORS,
  getColorById,
  sanitizeCustomization,
} from '../src/data/customization';
import { useGameStore } from '../src/systems/useGameStore';

describe('World Colliders & Solid Object Blocking', () => {
  it('blocks table, reception counter, sofa, plants, and all NPCs', () => {
    expect(resolvePlayerCollisions(0, 0.2).hits.some((h) => h.id === 'table_conference')).toBe(true);
    expect(resolvePlayerCollisions(0, 12.8).hits.some((h) => h.id === 'counter_reception')).toBe(true);
    expect(resolvePlayerCollisions(-3.4, 14.5).hits.some((h) => h.id === 'sofa_reception')).toBe(true);
    expect(resolvePlayerCollisions(-1.08, -1.26).hits.some((h) => h.id === 'npc_sharma')).toBe(true);
    expect(resolvePlayerCollisions(0.0, -1.26).hits.some((h) => h.id === 'npc_meera')).toBe(true);
    expect(resolvePlayerCollisions(1.08, -1.26).hits.some((h) => h.id === 'npc_daniel')).toBe(true);
  });

  it('prevents escaping outer walls at extreme corners', () => {
    const corner = resolvePlayerCollisions(-5.5, 19.7);
    expect(corner.x).toBeGreaterThanOrEqual(-5.35 + PLAYER_CAPSULE_RADIUS - 0.001);
    expect(corner.z).toBeLessThanOrEqual(19.6 - PLAYER_CAPSULE_RADIUS + 0.001);
  });

  it('respects closed vs open entrance and Room 403 doors', () => {
    expect(resolvePlayerCollisions(0.65, 16.0, { entranceOpen: 0 }).hits.length).toBeGreaterThan(0);
    expect(resolvePlayerCollisions(0.65, 16.0, { entranceOpen: 1 }).hits.length).toBe(0);
    expect(resolvePlayerCollisions(0, 3.5, { room403Open: 0 }).hits.length).toBeGreaterThan(0);
    expect(resolvePlayerCollisions(0, 3.5, { room403Open: 1 }).hits.length).toBe(0);
  });

  it('keeps all 5 chapter spawns collision-free', () => {
    for (const ch of CHAPTERS) {
      const [sx, , sz] = ch.spawn;
      const col = resolvePlayerCollisions(sx, sz, {
        entranceOpen: ch.id > 1 ? 1 : 0,
        room403Open: ch.id >= 3 ? 1 : 0,
        includeCandidateChairBack: ch.id < 3,
      });
      expect(col.hits, `Chapter ${ch.id} spawn collided`).toHaveLength(0);
    }
  });

  it('enforces spatial reachability and wall occlusion', () => {
    expect(checkInteractionReach(0, 19.0, 'entrance_door_right').reachable).toBe(false);
    expect(checkInteractionReach(0.65, 17.2, 'entrance_door_right').reachable).toBe(true);
    expect(checkInteractionReach(-2.8, 12.2, 'visitor_badge').reachable).toBe(false);
    expect(checkInteractionReach(0, 13.75, 'reception_tablet').reachable).toBe(true);
  });
});

describe('Indian Candidate Customization & Face Presets', () => {
  beforeEach(() => useGameStore.getState().resetCustomization());

  it('defaults to realistic 22-25yo Indian male candidate appearance', () => {
    const c = DEFAULT_CUSTOMIZATION;
    expect(c.skinTone).toBe('mediumIndian');
    expect(c.hairColor).toBe('black');
    expect(c.shirtColor).toBe('sky');
    expect(c.trouserColor).toBe('charcoal');
    expect(c.facePreset).toBe('oval');
    expect(FACE_PRESETS.length).toBeGreaterThanOrEqual(4);
  });

  it('sanitizes invalid IDs cleanly and resolves all swatch palettes', () => {
    const safe = sanitizeCustomization({ facePreset: 'unknown', skinTone: 'purple', eyeColor: 'red', glasses: 1 });
    expect(safe.facePreset).toBe('oval');
    expect(safe.skinTone).toBe('mediumIndian');
    expect(safe.eyeColor).toBe('darkBrown');
    expect(safe.glasses).toBe(true);
    expect(getColorById(SKIN_TONES, 'warmWheat')).toMatch(/^#/);
    expect(getColorById(EYE_COLORS, 'hazel')).toMatch(/^#/);
    expect(getColorById(HAIR_COLORS, 'espresso')).toMatch(/^#/);
    expect(getColorById(SHIRT_COLORS, 'white')).toMatch(/^#/);
    expect(getColorById(TROUSER_COLORS, 'navy')).toMatch(/^#/);
    expect(getColorById(SHOE_COLORS, 'black')).toMatch(/^#/);
  });
});

describe('5-Chapter Simulation, Memory Dialogue & Full Back Navigation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useGameStore.getState().startNewCampaign();
    vi.advanceTimersByTime(600);
  });

  it('navigates cleanly back across every secondary screen', () => {
    const s = useGameStore.getState();
    s.setScreen('menu');
    s.setScreen('customize');
    expect(useGameStore.getState().screen).toBe('customize');
    s.goBack();
    expect(useGameStore.getState().screen).toBe('menu');

    s.setScreen('chapters');
    s.openBriefing(2);
    expect(useGameStore.getState().screen).toBe('briefing');
    expect(useGameStore.getState().selectedBriefingIndex).toBe(2);
    s.goBack();
    expect(useGameStore.getState().screen).toBe('chapters');
    s.goBack();
    expect(useGameStore.getState().screen).toBe('menu');

    s.setScreen('paused');
    s.setScreen('settings');
    expect(useGameStore.getState().prevScreen).toBe('paused');
    s.goBack();
    expect(useGameStore.getState().screen).toBe('paused');
    s.goBack();
    expect(useGameStore.getState().screen).toBe('playing');
  });

  it('plays through all 5 chapters and records cross-chapter memory flags', () => {
    const s = useGameStore.getState();
    expect(WAITING_CHOICES.length).toBe(3);
    expect(CHAPTER_3_INTERVIEW.length).toBe(6);
    expect(CHAPTER_4_PRESSURE.length).toBe(4);

    // Dynamic prompt reacts to memory flag!
    const resumeQ = CHAPTER_3_INTERVIEW.find((q) => q.id === 'resume');
    expect(resumeQ.prompt({ introStyle: 'buzzwords' })).toMatch(/synergy/i);
    expect(resumeQ.prompt({ introStyle: 'focused' })).toMatch(/38%/);

    const probeQ = CHAPTER_4_PRESSURE.find((q) => q.id === 'forgotten_project');
    expect(probeQ.prompt({ reviewedNotes: true })).toMatch(/lounge/i);

    for (let i = 0; i < CHAPTERS.length; i++) {
      expect(useGameStore.getState().chapterIndex).toBe(i);
      s.completeChapter(90, `Cleared Ch ${i + 1}`);
      if (i < CHAPTERS.length - 1) {
        expect(useGameStore.getState().screen).toBe('chapterClear');
        s.nextChapter();
        vi.advanceTimersByTime(600);
      } else {
        expect(useGameStore.getState().screen).toBe('results');
      }
    }
    expect(Object.keys(useGameStore.getState().chapterResults)).toHaveLength(5);
  });

  it('supports confirm dialog dismissal cleanly via Back', () => {
    const s = useGameStore.getState();
    s.setScreen('paused');
    s.setConfirmAction({ type: 'quit', title: 'Quit?', body: 'Are you sure?' });
    s.goBack();
    expect(useGameStore.getState().confirmAction).toBeNull();
    expect(useGameStore.getState().screen).toBe('paused');
  });
});
