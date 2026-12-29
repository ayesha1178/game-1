import { create } from 'zustand';
import { DEFAULT_CUSTOMIZATION, sanitizeCustomization } from '../data/customization';
import { STAGES } from '../data/stages';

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
};

export const useGameStore = create((set, get) => ({
  screen: 'menu', // menu | customize | levels | playing | paused | failed | stageClear | results
  prevScreen: 'menu',
  stageIndex: 0,
  badgeReady: false,
  badgeScore: 90,
  stageResults: {},
  totalFailures: 0,
  timeLeft: 600,
  stress: 18,
  confidence: 65,
  embarrassmentPulse: 0,
  cameraMode: 'third',
  armMode: 'none', // none | left | right
  activePrompt: '',
  interactionMeter: null, // { label, value (0..1), sweetMin, sweetMax, dangerMax }
  dialogueLine: null, // { speaker, text }
  failureInfo: null, // { title, detail, stageIndex }
  stageClearInfo: null, // { score, grade, note, timeSpent }
  stageStartTime: 600,
  playerState: 'idle', // idle | walking | sitting | falling | bonked | shaking | drinking
  playerPos: [0, 0, 17.5],
  playerYaw: 0,
  spillState: { resumeWet: false, laptopWet: false, puddleRadius: 0 },
  doorState: { entranceOpen: 0, room403Open: 0, wrongDoorFlash: null },
  interviewerMood: {
    sharma: 'neutral',
    meera: 'neutral',
    daniel: 'writing',
  },
  customization: sanitizeCustomization(loadJSON('tifh_customization_v1', DEFAULT_CUSTOMIZATION)),
  settings: loadJSON('tifh_settings_v1', DEFAULT_SETTINGS),
  resetToken: 0,

  setScreen: (screen) => set((s) => ({ prevScreen: s.screen === 'settings' ? s.prevScreen : s.screen, screen })),

  setBadgeReady: (badgeReady, badgeScore) =>
    set((s) => ({ badgeReady, badgeScore: badgeScore ?? s.badgeScore })),

  updateCustomization: (patch) => {
    const next = sanitizeCustomization({ ...get().customization, ...patch });
    saveJSON('tifh_customization_v1', next);
    set({ customization: next });
  },

  resetCustomization: () => {
    saveJSON('tifh_customization_v1', DEFAULT_CUSTOMIZATION);
    set({ customization: { ...DEFAULT_CUSTOMIZATION } });
  },

  updateSettings: (patch) => {
    const next = { ...get().settings, ...patch };
    saveJSON('tifh_settings_v1', next);
    set({ settings: next });
  },

  startNewGame: () => {
    const st = STAGES[0];
    set({
      screen: 'playing',
      stageIndex: 0,
      stageResults: {},
      totalFailures: 0,
      timeLeft: 600,
      stageStartTime: 600,
      stress: 18,
      confidence: 65,
      cameraMode: st.cameraDefault,
      playerPos: [...st.spawn],
      playerYaw: st.spawnYaw,
      playerState: 'idle',
      armMode: 'none',
      activePrompt: '',
      interactionMeter: null,
      dialogueLine: null,
      failureInfo: null,
      stageClearInfo: null,
      badgeReady: false,
      badgeScore: 90,
      spillState: { resumeWet: false, laptopWet: false, puddleRadius: 0 },
      doorState: { entranceOpen: 0, room403Open: 0, wrongDoorFlash: null },
      interviewerMood: { sharma: 'neutral', meera: 'neutral', daniel: 'writing' },
      resetToken: get().resetToken + 1,
    });
  },

  startStage: (index) => {
    const clamped = Math.max(0, Math.min(STAGES.length - 1, index));
    const st = STAGES[clamped];
    const currentLeft = get().timeLeft > 10 ? get().timeLeft : 600;
    set({
      screen: 'playing',
      stageIndex: clamped,
      stageStartTime: currentLeft,
      cameraMode: st.cameraDefault,
      playerPos: [...st.spawn],
      playerYaw: st.spawnYaw,
      playerState: st.id >= 6 && st.id <= 8 ? 'sitting' : 'idle',
      armMode: 'none',
      activePrompt: '',
      interactionMeter: null,
      dialogueLine: null,
      failureInfo: null,
      stageClearInfo: null,
      badgeReady: false,
      badgeScore: 90,
      interviewerMood: { sharma: 'neutral', meera: 'neutral', daniel: 'writing' },
      resetToken: get().resetToken + 1,
    });
  },

  restartCurrentStage: () => {
    get().startStage(get().stageIndex);
  },

  nextStage: () => {
    const nextIdx = get().stageIndex + 1;
    if (nextIdx >= STAGES.length) {
      set({ screen: 'results' });
    } else {
      get().startStage(nextIdx);
    }
  },

  tickTimer: (dt) => {
    const { screen, timeLeft } = get();
    if (screen !== 'playing') return;
    const next = Math.max(0, timeLeft - dt);
    if (next === 0) {
      get().triggerFailure('Time Expired', 'Mr. Sharma checked his watch one final time and ended the interview.');
    } else {
      set({ timeLeft: next });
    }
  },

  toggleCameraMode: () =>
    set((s) => ({ cameraMode: s.cameraMode === 'third' ? 'first' : 'third' })),

  setCameraMode: (mode) => set({ cameraMode: mode }),
  setArmMode: (armMode) => set({ armMode }),
  setActivePrompt: (activePrompt) => set({ activePrompt }),
  setInteractionMeter: (interactionMeter) => set({ interactionMeter }),
  setDialogueLine: (dialogueLine) => set({ dialogueLine }),
  setPlayerPose: (playerPos, playerYaw, playerState) =>
    set((s) => ({
      playerPos,
      playerYaw,
      playerState: playerState ?? s.playerState,
    })),
  setPlayerState: (playerState) => set({ playerState }),

  adjustStats: ({ stressDelta = 0, confidenceDelta = 0 }) =>
    set((s) => ({
      stress: Math.max(0, Math.min(100, s.stress + stressDelta)),
      confidence: Math.max(0, Math.min(100, s.confidence + confidenceDelta)),
      embarrassmentPulse: stressDelta > 8 ? Date.now() : s.embarrassmentPulse,
    })),

  setInterviewerMood: (patch) =>
    set((s) => ({ interviewerMood: { ...s.interviewerMood, ...patch } })),

  setDoorState: (patch) =>
    set((s) => ({ doorState: { ...s.doorState, ...patch } })),

  setSpillState: (patch) =>
    set((s) => ({ spillState: { ...s.spillState, ...patch } })),

  triggerFailure: (title, detail, playerState = 'bonked') => {
    const s = get();
    if (s.screen !== 'playing') return;
    set({
      screen: 'failed',
      playerState,
      totalFailures: s.totalFailures + 1,
      stress: Math.min(100, s.stress + 16),
      confidence: Math.max(0, s.confidence - 14),
      embarrassmentPulse: Date.now(),
      interactionMeter: null,
      interviewerMood: {
        sharma: 'disappointed',
        meera: 'awkward',
        daniel: 'shocked',
      },
      failureInfo: {
        title,
        detail,
        stageIndex: s.stageIndex,
        stageName: STAGES[s.stageIndex].title,
      },
    });
  },

  completeStage: (score = 88, note = 'Passable human behavior.') => {
    const s = get();
    if (s.screen !== 'playing') return;
    const clampedScore = Math.max(20, Math.min(100, Math.round(score)));
    const grade =
      clampedScore >= 92 ? 'A+' :
      clampedScore >= 82 ? 'A' :
      clampedScore >= 72 ? 'B' :
      clampedScore >= 60 ? 'C' : 'D';
    const timeSpent = Math.max(1, Math.round(s.stageStartTime - s.timeLeft));
    const nextResults = {
      ...s.stageResults,
      [s.stageIndex]: { score: clampedScore, grade, note, timeSpent },
    };
    const isFinal = s.stageIndex === STAGES.length - 1;
    set({
      stageResults: nextResults,
      stress: Math.max(5, s.stress - 8),
      confidence: Math.min(100, s.confidence + 6),
      interactionMeter: null,
      screen: isFinal ? 'results' : 'stageClear',
      stageClearInfo: { score: clampedScore, grade, note, timeSpent },
    });
  },
}));
