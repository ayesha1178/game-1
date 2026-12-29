import { create } from 'zustand';
import { DEFAULT_CUSTOMIZATION, sanitizeCustomization } from '../data/customization';
import { CHAPTERS } from '../data/stages';

const loadJSON = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
};

const saveJSON = (key, val) => {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage errors
  }
};

const DEFAULT_SETTINGS = {
  mouseSensitivity: 1.0,
  invertY: false,
  audioEnabled: true,
  masterVolume: 0.65,
  graphicsQuality: 'high', // high | balanced | performance
  cameraDefault: 'third', // third | first
  showHints: true,
};

export const useGameStore = create((set, get) => ({
  screen: 'menu', // menu | customize | chapters | briefing | loading | playing | paused | chapterClear | results | settings
  prevScreen: 'menu',
  settingsTab: 'GAME',
  confirmAction: null, // null | { type: 'restart' | 'quit', title, body }
  chapterIndex: 0,
  selectedBriefingIndex: 0,
  chapterResults: {},
  totalMistakes: 0,
  timeLeft: 600,
  chapterStartTime: 600,
  stress: 22,
  confidence: 66,
  memory: {}, // Persistent cross-chapter simulation memory flags
  cameraMode: 'third',
  activePrompt: '',
  interactionMeter: null,
  dialogueLine: null,
  chapterClearInfo: null,
  playerState: 'idle',
  playerPos: [0, 0, 17.6],
  playerYaw: 0,
  doorState: { entranceOpen: 0, room403Open: 0 },
  badgeCollected: false,
  badgeReturned: false,
  spillState: { resumeWet: false, laptopWet: false, puddleRadius: 0 },
  interviewerMood: { sharma: 'neutral', meera: 'neutral', daniel: 'writing' },
  customization: sanitizeCustomization(loadJSON('tifh_customization_v2', DEFAULT_CUSTOMIZATION)),
  settings: loadJSON('tifh_settings_v2', DEFAULT_SETTINGS),
  resetToken: 0,

  setScreen: (screen) =>
    set((s) => ({
      prevScreen: s.screen === 'settings' || s.screen === 'loading' ? s.prevScreen : s.screen,
      screen,
      confirmAction: null,
    })),

  setSettingsTab: (settingsTab) => set({ settingsTab }),
  setConfirmAction: (confirmAction) => set({ confirmAction }),

  goBack: () => {
    const s = get();
    if (s.confirmAction) { set({ confirmAction: null }); return; }
    if (s.screen === 'customize') set({ screen: 'menu' });
    else if (s.screen === 'chapters') set({ screen: 'menu' });
    else if (s.screen === 'briefing') set({ screen: 'chapters' });
    else if (s.screen === 'settings') set({ screen: s.prevScreen === 'paused' ? 'paused' : 'menu' });
    else if (s.screen === 'paused') set({ screen: 'playing' });
    else if (s.screen === 'chapterClear') set({ screen: 'chapters' });
    else if (s.screen === 'results') set({ screen: 'menu' });
  },

  updateCustomization: (patch) => {
    const next = sanitizeCustomization({ ...get().customization, ...patch });
    saveJSON('tifh_customization_v2', next);
    set({ customization: next });
  },

  resetCustomization: () => {
    saveJSON('tifh_customization_v2', DEFAULT_CUSTOMIZATION);
    set({ customization: { ...DEFAULT_CUSTOMIZATION } });
  },

  updateSettings: (patch) => {
    const next = { ...get().settings, ...patch };
    saveJSON('tifh_settings_v2', next);
    set({ settings: next });
  },

  recordMemory: (patch) => set((s) => ({ memory: { ...s.memory, ...patch } })),

  openBriefing: (index) => {
    const clamped = Math.max(0, Math.min(CHAPTERS.length - 1, index));
    set({ selectedBriefingIndex: clamped, screen: 'briefing', confirmAction: null });
  },

  startNewCampaign: () => {
    set({ chapterResults: {}, totalMistakes: 0, memory: {}, timeLeft: 600, stress: 22, confidence: 66 });
    get().launchChapter(0);
  },

  launchChapter: (index) => {
    const clamped = Math.max(0, Math.min(CHAPTERS.length - 1, index));
    const ch = CHAPTERS[clamped];
    const currentLeft = get().timeLeft > 15 ? get().timeLeft : 600;
    const isSeated = ch.id === 3 || ch.id === 4 || ch.id === 5;
    set({
      screen: 'loading',
      chapterIndex: clamped,
      selectedBriefingIndex: clamped,
      chapterStartTime: currentLeft,
      cameraMode: get().settings.cameraDefault || ch.cameraDefault,
      playerPos: [...ch.spawn],
      playerYaw: ch.spawnYaw,
      playerState: isSeated ? 'sitting' : 'idle',
      activePrompt: '',
      interactionMeter: null,
      dialogueLine: null,
      chapterClearInfo: null,
      confirmAction: null,
      badgeCollected: ch.id > 1,
      badgeReturned: false,
      doorState: { entranceOpen: ch.id > 1 ? 1 : 0, room403Open: ch.id >= 3 ? 1 : 0 },
      spillState: { resumeWet: false, laptopWet: false, puddleRadius: 0 },
      interviewerMood: { sharma: 'neutral', meera: 'neutral', daniel: 'writing' },
      resetToken: get().resetToken + 1,
    });
    // Crisp simulated asset-ready transition
    setTimeout(() => {
      if (get().screen === 'loading' && get().chapterIndex === clamped) {
        set({ screen: 'playing' });
      }
    }, 520);
  },

  restartCurrentChapter: () => get().launchChapter(get().chapterIndex),

  nextChapter: () => {
    const nextIdx = get().chapterIndex + 1;
    if (nextIdx >= CHAPTERS.length) set({ screen: 'results' });
    else get().launchChapter(nextIdx);
  },

  tickTimer: (dt) => {
    const { screen, timeLeft } = get();
    if (screen !== 'playing') return;
    set({ timeLeft: Math.max(0, timeLeft - dt) });
  },

  toggleCameraMode: () => set((s) => ({ cameraMode: s.cameraMode === 'third' ? 'first' : 'third' })),
  setActivePrompt: (activePrompt) => set({ activePrompt }),
  setInteractionMeter: (interactionMeter) => set({ interactionMeter }),
  setDialogueLine: (dialogueLine) => set({ dialogueLine }),
  setPlayerState: (playerState) => set({ playerState }),
  setDoorState: (patch) => set((s) => ({ doorState: { ...s.doorState, ...patch } })),
  setBadgeCollected: (badgeCollected) => set({ badgeCollected }),
  setBadgeReturned: (badgeReturned) => set({ badgeReturned }),
  setInterviewerMood: (patch) => set((s) => ({ interviewerMood: { ...s.interviewerMood, ...patch } })),

  adjustStats: ({ stressDelta = 0, confidenceDelta = 0, mistakeDelta = 0 }) =>
    set((s) => ({
      stress: Math.max(0, Math.min(100, s.stress + stressDelta)),
      confidence: Math.max(0, Math.min(100, s.confidence + confidenceDelta)),
      totalMistakes: s.totalMistakes + mistakeDelta,
    })),

  completeChapter: (score = 84, note = 'Composed performance.', meta = {}) => {
    const s = get();
    const clampedScore = Math.max(25, Math.min(100, Math.round(score)));
    const grade =
      clampedScore >= 92 ? 'A+' :
      clampedScore >= 82 ? 'A' :
      clampedScore >= 72 ? 'B' :
      clampedScore >= 60 ? 'C' : 'D';
    const timeSpent = Math.max(1, Math.round(s.chapterStartTime - s.timeLeft));
    const nextResults = {
      ...s.chapterResults,
      [s.chapterIndex]: { score: clampedScore, grade, note, timeSpent, ...meta },
    };
    const isFinal = s.chapterIndex >= CHAPTERS.length - 1;
    set({
      chapterResults: nextResults,
      interactionMeter: null,
      screen: isFinal ? 'results' : 'chapterClear',
      chapterClearInfo: { score: clampedScore, grade, note, timeSpent, ...meta },
    });
  },
}));
