import * as THREE from 'three';

/**
 * Smooth exponential damping helper (frame-rate independent).
 */
export function damp(current, target, lambda, dt) {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}

/**
 * Smooth angle damping taking shortest circular path.
 */
export function dampAngle(current, target, lambda, dt) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

/**
 * Multi-phase biomechanical Sit / Stand solver.
 * Produces natural forward lean preparation, weight shift, hip drop, knee bend,
 * and relaxed seated settle without robotic linear interpolation.
 *
 * @param {number} s - 0 (standing) to 1 (seated)
 */
export function evaluateSitStand(s) {
  const c = THREE.MathUtils.clamp(s, 0, 1);
  // Smooth S-curves for each biomechanical phase
  const smooth = (a, b, x) => {
    const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // Forward torso lean peaks around s = 0.45 (counterbalancing hips moving backward!)
  const leanPeak = Math.sin(c * Math.PI);
  const torsoLeanX = leanPeak * 0.44 + smooth(0.85, 1.0, c) * 0.04;

  // Pelvis lowers slightly later than knee initiation so weight sinks naturally
  const pelvisDrop = smooth(0.08, 0.92, c) * 0.355;
  const pelvisShiftZ = -smooth(0.12, 0.88, c) * 0.065;

  // Knees & hips flex smoothly into 90-deg seated pose
  const hipFlex = -smooth(0.05, 0.95, c) * 1.48;
  const kneeFlex = smooth(0.02, 0.95, c) * 1.48;
  const anklePitch = smooth(0.15, 0.92, c) * 0.08;

  // Arms come forward naturally to balance and rest on thighs
  const armRest = smooth(0.35, 1.0, c);
  const shoulderForward = -leanPeak * 0.25 - armRest * 0.52;
  const elbowFlex = -0.18 - armRest * 0.78;

  return {
    torsoLeanX,
    pelvisDrop,
    pelvisShiftZ,
    hipFlex,
    kneeFlex,
    anklePitch,
    shoulderForward,
    elbowFlex,
  };
}

/**
 * Biomechanical Gait Solver (stride-coupled to prevent foot sliding).
 * Supports walking, brisk walking, and subtle turn-in-place foot pivot steps.
 *
 * @param {number} phase - radians (advances proportional to actual ground distance)
 * @param {number} speedRatio - 0 (stopped) .. 1 (normal walk) .. 1.5 (brisk/run)
 * @param {number} turnStepAmt - 0..1 intensity of in-place stepping when turning
 */
export function evaluateGait(phase, speedRatio, turnStepAmt = 0) {
  const w = THREE.MathUtils.clamp(speedRatio, 0, 1.5);
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  const active = Math.min(1, w + turnStepAmt * 0.55);

  // Asymmetric hip flexion scaled to stride speed
  const hipAmp = (0.38 * Math.min(1.25, w)) + turnStepAmt * 0.14;
  const hipL = s * hipAmp;
  const hipR = -s * hipAmp;

  // Knee flexion: small absorption bend at stance heel-strike, deep lift during swing
  const kneeSwing = (p) => {
    const swing = Math.max(0, Math.sin(p + 0.55));
    const impact = Math.max(0, Math.sin(p - 0.1)) * 0.18;
    return (swing * 0.78 + impact) * (Math.min(1.2, w) * 0.9 + turnStepAmt * 0.55);
  };
  const kneeL = kneeSwing(phase + Math.PI);
  const kneeR = kneeSwing(phase);

  // True ankle pitch: heel strike dorsiflexion (-), flat stance (0), toe push-off (+)
  const ankleStep = (p) => {
    const push = Math.max(0, -Math.cos(p - 0.4)) * 0.34;
    const strike = Math.max(0, Math.cos(p + 0.15)) * 0.16;
    return (push - strike) * Math.min(1.1, w);
  };
  const footL = ankleStep(phase + Math.PI);
  const footR = ankleStep(phase);

  // Pelvis double-frequency vertical bob (lowest at double-support, highest mid-stance)
  const pelvisBobY = -Math.abs(s) * 0.032 * active + (Math.cos(phase * 2) * 0.012 * active);

  // Lateral weight shift over stance leg (crucial for human weight feel!)
  const pelvisSwayX = c * 0.026 * active;
  const pelvisRollZ = c * 0.032 * active;
  const pelvisYawY = -s * 0.088 * active;

  // Counter-rotating thorax/shoulders stabilize head
  const spineYawY = s * 0.11 * active;
  const spineRollZ = -c * 0.028 * active;
  const spineLeanX = w * 0.065;

  // Out-of-phase natural arm swing with soft elbow drag
  const armL = -s * (0.34 * Math.min(1.2, w));
  const armR = s * (0.34 * Math.min(1.2, w));
  const elbowL = -0.18 - Math.max(0, -armL) * 0.65 - w * 0.08;
  const elbowR = -0.18 - Math.max(0, -armR) * 0.65 - w * 0.08;

  // Head subtly stabilizes horizon & lags pelvis
  const headCounterY = -spineYawY * 0.45;
  const headBobX = Math.cos(phase * 2) * 0.014 * active;

  return {
    hipL, hipR,
    kneeL, kneeR,
    footL, footR,
    pelvisBobY, pelvisSwayX, pelvisRollZ, pelvisYawY,
    spineYawY, spineRollZ, spineLeanX,
    armL, armR, elbowL, elbowR,
    headCounterY, headBobX,
  };
}

/**
 * Full 13-expression blend target library covering all required emotional states:
 * neutral, nervous, embarrassed, confused, surprised, frustrated, relieved, confident,
 * plus interviewer panel states (happy, impressed, skeptical, disappointed, awkward, writing, shocked).
 */
export const EXPRESSION_PRESETS = {
  neutral:      { browLY: 0.036, browRY: 0.036, browLR: 0.0,   browRR: 0.0,   mouthSX: 1.0,  mouthSY: 1.0,  mouthRZ: 0.0,   mouthY: -0.052, blush: 0.0,  headPitch: 0.0,   shoulderShrug: 0.0 },
  nervous:      { browLY: 0.045, browRY: 0.045, browLR: -0.22, browRR: 0.22,  mouthSX: 0.90, mouthSY: 0.68, mouthRZ: -0.04, mouthY: -0.054, blush: 0.14, headPitch: 0.04,  shoulderShrug: 0.016 },
  embarrassed:  { browLY: 0.044, browRY: 0.044, browLR: -0.26, browRR: 0.26,  mouthSX: 1.10, mouthSY: 0.65, mouthRZ: -0.09, mouthY: -0.053, blush: 0.46, headPitch: 0.15,  shoulderShrug: 0.022 },
  confused:     { browLY: 0.048, browRY: 0.031, browLR: -0.14, browRR: 0.18,  mouthSX: 0.86, mouthSY: 0.82, mouthRZ: 0.12,  mouthY: -0.054, blush: 0.02, headPitch: -0.04, shoulderShrug: 0.008 },
  surprised:    { browLY: 0.055, browRY: 0.055, browLR: 0.0,   browRR: 0.0,   mouthSX: 0.64, mouthSY: 2.55, mouthRZ: 0.0,   mouthY: -0.058, blush: 0.05, headPitch: -0.06, shoulderShrug: 0.018 },
  shocked:      { browLY: 0.056, browRY: 0.056, browLR: 0.02,  browRR: -0.02, mouthSX: 0.62, mouthSY: 2.75, mouthRZ: 0.0,   mouthY: -0.059, blush: 0.04, headPitch: -0.07, shoulderShrug: 0.022 },
  frustrated:   { browLY: 0.029, browRY: 0.029, browLR: 0.28,  browRR: -0.28, mouthSX: 0.94, mouthSY: 0.64, mouthRZ: -0.05, mouthY: -0.057, blush: 0.18, headPitch: 0.03,  shoulderShrug: 0.014 },
  relieved:     { browLY: 0.039, browRY: 0.039, browLR: -0.05, browRR: 0.05,  mouthSX: 1.18, mouthSY: 1.25, mouthRZ: 0.0,   mouthY: -0.049, blush: 0.04, headPitch: 0.02,  shoulderShrug: -0.012 },
  confident:    { browLY: 0.039, browRY: 0.039, browLR: 0.03,  browRR: -0.03, mouthSX: 1.16, mouthSY: 1.15, mouthRZ: 0.04,  mouthY: -0.049, blush: 0.0,  headPitch: -0.04, shoulderShrug: -0.008 },
  happy:        { browLY: 0.042, browRY: 0.042, browLR: -0.04, browRR: 0.04,  mouthSX: 1.32, mouthSY: 1.65, mouthRZ: 0.0,   mouthY: -0.047, blush: 0.08, headPitch: -0.02, shoulderShrug: 0.0 },
  impressed:    { browLY: 0.042, browRY: 0.042, browLR: 0.0,   browRR: 0.0,   mouthSX: 1.22, mouthSY: 1.35, mouthRZ: 0.02,  mouthY: -0.048, blush: 0.0,  headPitch: -0.02, shoulderShrug: 0.0 },
  skeptical:    { browLY: 0.050, browRY: 0.030, browLR: -0.08, browRR: -0.14, mouthSX: 0.92, mouthSY: 0.72, mouthRZ: 0.08,  mouthY: -0.055, blush: 0.0,  headPitch: -0.03, shoulderShrug: 0.0 },
  disappointed: { browLY: 0.030, browRY: 0.030, browLR: 0.22,  browRR: -0.22, mouthSX: 0.94, mouthSY: 0.74, mouthRZ: 0.0,   mouthY: -0.057, blush: 0.0,  headPitch: 0.08,  shoulderShrug: 0.0 },
  awkward:      { browLY: 0.042, browRY: 0.042, browLR: -0.16, browRR: 0.16,  mouthSX: 1.16, mouthSY: 0.68, mouthRZ: 0.11,  mouthY: -0.052, blush: 0.24, headPitch: 0.06,  shoulderShrug: 0.015 },
  writing:      { browLY: 0.034, browRY: 0.034, browLR: 0.06,  browRR: -0.06, mouthSX: 0.95, mouthSY: 0.85, mouthRZ: 0.0,   mouthY: -0.053, blush: 0.0,  headPitch: 0.28,  shoulderShrug: 0.0 },
};
