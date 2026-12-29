import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  EXPRESSION_PRESETS,
  damp,
  dampAngle,
  evaluateGait,
  evaluateSitStand,
} from './humanMotion';

/**
 * Shared sculpted anatomical LatheGeometry profiles (allocated once globally).
 * Replaces blocky box/sphere primitives with smooth, believable 1:7.6 human proportions.
 */
let _sharedGeos = null;
function getSharedGeos() {
  if (_sharedGeos) return _sharedGeos;

  // Tapered chest/waist/ribcage profile (male athletic-average)
  const torsoPts = [
    new THREE.Vector2(0.01, -0.02),
    new THREE.Vector2(0.118, 0.0),
    new THREE.Vector2(0.125, 0.08),
    new THREE.Vector2(0.132, 0.19),
    new THREE.Vector2(0.155, 0.32),
    new THREE.Vector2(0.164, 0.41),
    new THREE.Vector2(0.148, 0.46),
    new THREE.Vector2(0.082, 0.49),
    new THREE.Vector2(0.01, 0.5),
  ];
  const torso = new THREE.LatheGeometry(torsoPts, 24);
  torso.scale(1.18, 1.0, 0.72); // Broad across shoulders, natural chest depth

  // Contoured pelvis / hip transition
  const pelvisPts = [
    new THREE.Vector2(0.01, -0.09),
    new THREE.Vector2(0.115, -0.07),
    new THREE.Vector2(0.138, 0.0),
    new THREE.Vector2(0.132, 0.075),
    new THREE.Vector2(0.118, 0.095),
    new THREE.Vector2(0.01, 0.1),
  ];
  const pelvis = new THREE.LatheGeometry(pelvisPts, 22);
  pelvis.scale(1.16, 1.0, 0.76);

  // Tapered neck + subtle trapezius base
  const neckPts = [
    new THREE.Vector2(0.078, -0.02),
    new THREE.Vector2(0.062, 0.02),
    new THREE.Vector2(0.052, 0.07),
    new THREE.Vector2(0.05, 0.12),
  ];
  const neck = new THREE.LatheGeometry(neckPts, 18);

  // Sculpted thigh contour (fuller upper, tapered toward knee)
  const thighPts = [
    new THREE.Vector2(0.052, -0.41),
    new THREE.Vector2(0.062, -0.28),
    new THREE.Vector2(0.074, -0.14),
    new THREE.Vector2(0.082, -0.02),
    new THREE.Vector2(0.076, 0.04),
  ];
  const thigh = new THREE.LatheGeometry(thighPts, 18);

  // Sculpted calf contour (subtle gastrocnemius fullness, slim ankle)
  const calfPts = [
    new THREE.Vector2(0.036, -0.39),
    new THREE.Vector2(0.042, -0.28),
    new THREE.Vector2(0.056, -0.14),
    new THREE.Vector2(0.054, -0.04),
    new THREE.Vector2(0.048, 0.02),
  ];
  const calf = new THREE.LatheGeometry(calfPts, 18);

  // Tapered upper arm (deltoid down to elbow)
  const upperArmPts = [
    new THREE.Vector2(0.038, -0.28),
    new THREE.Vector2(0.043, -0.18),
    new THREE.Vector2(0.051, -0.06),
    new THREE.Vector2(0.054, 0.0),
    new THREE.Vector2(0.036, 0.038),
  ];
  const upperArm = new THREE.LatheGeometry(upperArmPts, 16);

  // Tapered forearm (elbow down to slim wrist)
  const forearmPts = [
    new THREE.Vector2(0.029, -0.265),
    new THREE.Vector2(0.034, -0.17),
    new THREE.Vector2(0.041, -0.05),
    new THREE.Vector2(0.038, 0.015),
  ];
  const forearm = new THREE.LatheGeometry(forearmPts, 16);

  // Realistic human skull + cheekbone + jawline proportion
  const headPts = [
    new THREE.Vector2(0.008, -0.105), // chin
    new THREE.Vector2(0.042, -0.095),
    new THREE.Vector2(0.072, -0.065), // jaw
    new THREE.Vector2(0.088, -0.025), // cheek
    new THREE.Vector2(0.094, 0.02),   // brow/temples
    new THREE.Vector2(0.092, 0.068),  // forehead
    new THREE.Vector2(0.076, 0.102),
    new THREE.Vector2(0.042, 0.118),
    new THREE.Vector2(0.005, 0.122),
  ];
  const head = new THREE.LatheGeometry(headPts, 28);
  head.scale(0.92, 1.0, 1.06);

  // Natural nose bridge + tip profile
  const nose = new THREE.CylinderGeometry(0.007, 0.013, 0.046, 10);
  nose.scale(0.95, 1.0, 1.15);

  _sharedGeos = { torso, pelvis, neck, thigh, calf, upperArm, forearm, head, nose };
  return _sharedGeos;
}

/**
 * Anatomically sculpted articulated human character (1:7.6 realistic proportions).
 * Supports face presets, skin/eye/hair/clothing customization, live GPU-safe material
 * updates + disposal, irregular double-blinks, saccades, nervous swallow, stride-coupled
 * gait, multi-phase sit/stand, and autonomous interviewer behavior loops.
 */
export default function ArticulatedHuman({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  motionRef = null,
  facePreset = { jawScale: 0.86, cheekScale: 0.94, browHeight: 0.036, noseScale: 1.0 },
  skinColor = '#B07B56',
  hairColor = '#141315',
  hairStyle = 'textured', // textured | slicked | curly | cropped | bob
  templeGrey = false,
  facialHair = 'stubble', // clean | stubble | trimmed
  eyeColor = '#261710',
  shirtColor = '#A5C1DC',
  jacketColor = null,
  tieColor = null,
  trouserColor = '#34373D',
  shoeColor = '#3A2319',
  glasses = false,
  watch = true,
  female = false,
  scale = 1,
  mood = 'neutral',
  stress = 0,
  pose = 'idle',
  rightArmTarget = null,
  leftArmTarget = null,
  headLook = [0, 0],
  handGripR = 0,
  handGripL = 0,
  walkSpeed = 0,
  sitAmount = 0,
  checkingWatch = false,
  behavior = 'none',
}) {
  const geos = useMemo(() => getSharedGeos(), []);
  const rootRef = useRef();
  const pelvisRef = useRef();
  const torsoRef = useRef();
  const shoulderLRef = useRef();
  const shoulderRRef = useRef();
  const throatRef = useRef();
  const headRef = useRef();
  const irisLRef = useRef();
  const irisRRef = useRef();
  const lidLRef = useRef();
  const lidRRef = useRef();
  const browLRef = useRef();
  const browRRef = useRef();
  const mouthRef = useRef();
  const armRRef = useRef();
  const foreRRef = useRef();
  const handRRef = useRef();
  const armLRef = useRef();
  const foreLRef = useRef();
  const handLRef = useRef();
  const thighLRef = useRef();
  const calfLRef = useRef();
  const footLRef = useRef();
  const thighRRef = useRef();
  const calfRRef = useRef();
  const footRRef = useRef();
  const fingersRRef = useRef([]);
  const fingersLRef = useRef([]);

  const animRef = useRef({
    blinkTimer: 1.4 + Math.random() * 2.8,
    blinkAmt: 0,
    doubleBlinkQueued: false,
    saccadeTimer: 0.9 + Math.random() * 1.8,
    saccadeTargetX: 0,
    saccadeTargetY: 0,
    saccadeX: 0,
    saccadeY: 0,
    swallowTimer: 4.5 + Math.random() * 4.0,
    swallowAmt: 0,
    phase: Math.random() * Math.PI * 2,
    walkPhase: 0,
    actTimer: 2.5 + Math.random() * 4.0,
    actMode: 'idle',
    sitSmooth: sitAmount,
    speedSmooth: 0,
    headY: 0,
    headX: 0,
    expr: { ...EXPRESSION_PRESETS.neutral },
  });

  const hasJacket = Boolean(jacketColor);
  const hasTie = Boolean(tieColor);

  // Subtle procedural skin micro-grain + fabric roughness via MeshPhysicalMaterial
  const mats = useMemo(() => ({
    skin: new THREE.MeshPhysicalMaterial({ color: skinColor, roughness: 0.48, metalness: 0.0, sheen: 0.16, sheenColor: new THREE.Color('#D9A78C'), sheenRoughness: 0.8 }),
    blush: new THREE.MeshStandardMaterial({ color: '#B44E46', transparent: true, opacity: 0, roughness: 0.65, depthWrite: false }),
    hair: new THREE.MeshPhysicalMaterial({ color: hairColor, roughness: 0.58, metalness: 0.06, sheen: 0.35, sheenRoughness: 0.5 }),
    grey: new THREE.MeshStandardMaterial({ color: '#8E949C', roughness: 0.65, metalness: 0.04 }),
    shirt: new THREE.MeshPhysicalMaterial({ color: shirtColor, roughness: 0.78, metalness: 0.0, sheen: 0.32, sheenRoughness: 0.75 }),
    jacket: new THREE.MeshPhysicalMaterial({ color: jacketColor || '#24272D', roughness: 0.72, metalness: 0.02, sheen: 0.28, sheenRoughness: 0.7 }),
    tie: new THREE.MeshStandardMaterial({ color: tieColor || '#4C1D24', roughness: 0.42, metalness: 0.14 }),
    trousers: new THREE.MeshPhysicalMaterial({ color: trouserColor, roughness: 0.82, metalness: 0.02, sheen: 0.22, sheenRoughness: 0.8 }),
    shoes: new THREE.MeshPhysicalMaterial({ color: shoeColor, roughness: 0.28, metalness: 0.06, clearcoat: 0.25, clearcoatRoughness: 0.3 }),
    sole: new THREE.MeshStandardMaterial({ color: '#171514', roughness: 0.75 }),
    belt: new THREE.MeshStandardMaterial({ color: '#241812', roughness: 0.38, metalness: 0.06 }),
    metal: new THREE.MeshStandardMaterial({ color: '#C8CED6', roughness: 0.2, metalness: 0.92 }),
    sclera: new THREE.MeshStandardMaterial({ color: '#ECE8E2', roughness: 0.16 }),
    iris: new THREE.MeshStandardMaterial({ color: eyeColor, roughness: 0.1, metalness: 0.04 }),
    pupil: new THREE.MeshStandardMaterial({ color: '#09090B', roughness: 0.05 }),
    lash: new THREE.MeshStandardMaterial({ color: '#141110', roughness: 0.7 }),
    lip: new THREE.MeshStandardMaterial({ color: new THREE.Color(skinColor).lerp(new THREE.Color('#8E4A46'), 0.42), roughness: 0.42 }),
    beard: new THREE.MeshStandardMaterial({
      color: new THREE.Color(hairColor).lerp(new THREE.Color(skinColor), facialHair === 'stubble' ? 0.62 : 0.16),
      roughness: 0.86,
      transparent: facialHair === 'stubble',
      opacity: facialHair === 'stubble' ? 0.42 : 0.95,
    }),
    glassesFrame: new THREE.MeshStandardMaterial({ color: '#16181C', roughness: 0.28, metalness: 0.55 }),
    glassLens: new THREE.MeshPhysicalMaterial({ color: '#DCEBFF', transparent: true, opacity: 0.15, roughness: 0.04 }),
    dial: new THREE.MeshStandardMaterial({ color: '#F3F4F6', roughness: 0.2 }),
  }), []);

  useEffect(() => {
    mats.skin.color.set(skinColor);
    mats.hair.color.set(hairColor);
    mats.shirt.color.set(shirtColor);
    if (jacketColor) mats.jacket.color.set(jacketColor);
    if (tieColor) mats.tie.color.set(tieColor);
    mats.trousers.color.set(trouserColor);
    mats.shoes.color.set(shoeColor);
    mats.iris.color.set(eyeColor);
    mats.lip.color.copy(new THREE.Color(skinColor).lerp(new THREE.Color('#8E4A46'), 0.42));
    mats.beard.color.copy(new THREE.Color(hairColor).lerp(new THREE.Color(skinColor), facialHair === 'stubble' ? 0.62 : 0.16));
    mats.beard.transparent = facialHair === 'stubble';
    mats.beard.opacity = facialHair === 'stubble' ? 0.42 : 0.95;
    mats.beard.needsUpdate = true;
  }, [mats, skinColor, hairColor, facialHair, eyeColor, shirtColor, jacketColor, tieColor, trouserColor, shoeColor]);

  useEffect(() => () => { Object.values(mats).forEach((m) => m?.dispose?.()); }, [mats]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const a = animRef.current;

    const m = motionRef?.current;
    const liveWalkSpeed = m ? m.walkSpeed : walkSpeed;
    const liveTurnRate = m ? (m.turnRate ?? 0) : 0;
    const liveSit = m ? m.sitAmount : sitAmount;
    const livePose = m ? m.pose : pose;
    const liveMood = m ? (m.mood ?? mood) : mood;
    const liveStress = m ? (m.stress ?? stress) : stress;
    const liveArmR = m ? m.armR : rightArmTarget;
    const liveArmL = m ? m.armL : leftArmTarget;
    const liveGripR = m ? (m.gripR ?? 0.14) : handGripR;
    const liveGripL = m ? (m.gripL ?? 0.14) : handGripL;
    const liveHeadLook = m?.headLook ?? headLook;

    if (rootRef.current && m) {
      rootRef.current.position.x = m.x;
      rootRef.current.position.z = m.z;
      rootRef.current.rotation.y = m.yaw + Math.PI;
    }

    const stressNorm = THREE.MathUtils.clamp(liveStress / 100, 0, 1);
    a.phase += dt * (1.5 + stressNorm * 1.85);
    a.speedSmooth = damp(a.speedSmooth, liveWalkSpeed, 8, dt);
    a.sitSmooth = damp(a.sitSmooth, liveSit, 7, dt);

    const strideLen = 0.72 + Math.min(0.4, a.speedSmooth * 0.15);
    if (a.speedSmooth > 0.04 && a.sitSmooth < 0.35) {
      a.walkPhase += (a.speedSmooth / strideLen) * Math.PI * dt;
    }
    const turnAbs = Math.abs(liveTurnRate);
    const turnStepAmt = a.sitSmooth < 0.35 && a.speedSmooth < 0.25 ? THREE.MathUtils.clamp((turnAbs - 0.18) / 1.4, 0, 1) : 0;
    if (turnStepAmt > 0.05) a.walkPhase += dt * (4.2 + turnStepAmt * 3.0);

    const gait = evaluateGait(a.walkPhase, a.speedSmooth / 2.2, turnStepAmt);
    const sit = evaluateSitStand(a.sitSmooth);
    const walkWeight = 1 - THREE.MathUtils.clamp(a.sitSmooth * 2.2, 0, 1);

    // Autonomous interviewer behavior state machine
    let autoAct = checkingWatch ? 'checkWatch' : 'idle';
    if (behavior !== 'none' && !liveArmR) {
      a.actTimer -= dt;
      if (a.actTimer <= 0) {
        const r = Math.random();
        if (behavior === 'sharma') {
          a.actMode = r < 0.24 ? 'checkWatch' : r < 0.54 ? 'crossArms' : r < 0.74 ? 'nod' : 'idle';
          a.actTimer = a.actMode === 'checkWatch' ? 2.4 : a.actMode === 'nod' ? 1.4 : 4.2 + Math.random() * 3.4;
        } else if (behavior === 'meera') {
          a.actMode = r < 0.38 ? 'writing' : r < 0.68 ? 'nod' : r < 0.85 ? 'shift' : 'idle';
          a.actTimer = a.actMode === 'writing' ? 3.8 : 2.8 + Math.random() * 3.2;
        } else if (behavior === 'daniel') {
          a.actMode = r < 0.54 ? 'typing' : r < 0.78 ? 'idle' : 'shift';
          a.actTimer = a.actMode === 'typing' ? 4.4 : 2.6 + Math.random() * 2.8;
        } else if (behavior === 'receptionist') {
          a.actMode = r < 0.55 ? 'typing' : 'idle';
          a.actTimer = 3.5 + Math.random() * 3.5;
        }
      }
      autoAct = checkingWatch ? 'checkWatch' : a.actMode;
    }

    // Irregular natural blinking (with occasional double-blinks)
    a.blinkTimer -= dt;
    if (a.blinkTimer <= 0) {
      a.blinkAmt = 1;
      if (a.doubleBlinkQueued) {
        a.doubleBlinkQueued = false;
        a.blinkTimer = 2.0 + Math.random() * 3.2 - stressNorm * 1.1;
      } else if (Math.random() < 0.18 + stressNorm * 0.18) {
        a.doubleBlinkQueued = true;
        a.blinkTimer = 0.22;
      } else {
        a.blinkTimer = Math.max(0.9, 3.8 - stressNorm * 1.8 + Math.random() * 2.4);
      }
    }
    if (a.blinkAmt > 0) a.blinkAmt = Math.max(0, a.blinkAmt - dt * 10.5);
    const lidY = Math.max(0.18, a.blinkAmt > 0.5 ? 1 - (1 - a.blinkAmt) * 2 : a.blinkAmt * 2);
    if (lidLRef.current && lidRRef.current) {
      lidLRef.current.scale.y = lidY;
      lidRRef.current.scale.y = lidY;
    }

    // Eye saccades
    a.saccadeTimer -= dt;
    if (a.saccadeTimer <= 0) {
      const lookAway = liveMood === 'embarrassed' ? 0.004 : 0.0018;
      a.saccadeTargetX = (Math.random() - 0.5) * lookAway * 2;
      a.saccadeTargetY = (Math.random() - 0.5) * 0.0012 + (liveMood === 'embarrassed' ? -0.002 : 0);
      a.saccadeTimer = 0.8 + Math.random() * 1.9;
    }
    a.saccadeX = damp(a.saccadeX, a.saccadeTargetX, 16, dt);
    a.saccadeY = damp(a.saccadeY, a.saccadeTargetY, 16, dt);
    if (irisLRef.current && irisRRef.current) {
      irisLRef.current.position.x = a.saccadeX;
      irisLRef.current.position.y = a.saccadeY;
      irisRRef.current.position.x = a.saccadeX;
      irisRRef.current.position.y = a.saccadeY;
    }

    // Smooth expression blend weights
    const targetExpr = EXPRESSION_PRESETS[liveMood] ?? EXPRESSION_PRESETS.neutral;
    const e = a.expr;
    Object.keys(targetExpr).forEach((k) => { e[k] = damp(e[k], targetExpr[k], 6.5, dt); });
    mats.blush.opacity = damp(mats.blush.opacity, Math.max(e.blush * 0.65, stressNorm * 0.14), 4.0, dt);

    const browOffset = (facePreset?.browHeight ?? 0.036) - 0.036;
    if (browLRef.current && browRRef.current) {
      browLRef.current.position.y = (e.browLY - 0.004) + browOffset;
      browRRef.current.position.y = (e.browRY - 0.004) + browOffset;
      browLRef.current.rotation.z = e.browLR;
      browRRef.current.rotation.z = e.browRR;
    }
    if (mouthRef.current) {
      mouthRef.current.scale.set(e.mouthSX, e.mouthSY, 1);
      mouthRef.current.rotation.z = e.mouthRZ;
      mouthRef.current.position.y = e.mouthY - 0.002;
    }

    // Subtle throat swallow
    a.swallowTimer -= dt;
    if (a.swallowTimer <= 0 && stressNorm > 0.25) {
      a.swallowAmt = 1;
      a.swallowTimer = 4.4 + Math.random() * 4.8 - stressNorm * 1.4;
    }
    if (a.swallowAmt > 0) a.swallowAmt = Math.max(0, a.swallowAmt - dt * 2.4);
    if (throatRef.current) {
      throatRef.current.position.y = 0.045 - Math.sin(a.swallowAmt * Math.PI) * 0.01;
    }

    const tremor = stressNorm * stressNorm * 0.01;
    const tx = Math.sin(a.phase * 21.3) * tremor;
    const ty = Math.cos(a.phase * 24.7) * tremor;

    if (pelvisRef.current) {
      let fallRotX = 0, fallY = 0;
      if (livePose === 'falling') { fallRotX = -1.2; fallY = 0.15; }
      else if (livePose === 'bonked') { fallRotX = -0.22; fallY = -0.03; }
      const idleShiftX = Math.sin(a.phase * 0.32) * (0.01 + stressNorm * 0.006) * walkWeight;
      const seatedShift = autoAct === 'shift' ? Math.sin(a.phase * 1.0) * 0.015 : 0;

      pelvisRef.current.position.x = damp(pelvisRef.current.position.x, gait.pelvisSwayX * walkWeight + idleShiftX + seatedShift, 9, dt);
      pelvisRef.current.position.y = damp(pelvisRef.current.position.y, 0.9 - sit.pelvisDrop + gait.pelvisBobY * walkWeight + fallY, 9, dt);
      pelvisRef.current.position.z = damp(pelvisRef.current.position.z, sit.pelvisShiftZ, 9, dt);
      pelvisRef.current.rotation.x = damp(pelvisRef.current.rotation.x, fallRotX, 7, dt);
      pelvisRef.current.rotation.y = damp(pelvisRef.current.rotation.y, gait.pelvisYawY * walkWeight, 9, dt);
      pelvisRef.current.rotation.z = damp(pelvisRef.current.rotation.z, gait.pelvisRollZ * walkWeight, 9, dt);
    }

    if (torsoRef.current) {
      const breath = Math.sin(a.phase) * (0.013 + stressNorm * 0.012);
      torsoRef.current.scale.set(1 + breath * 0.38, 1, 1 + breath);
      const actLeanX = autoAct === 'writing' ? 0.12 : autoAct === 'typing' ? 0.09 : autoAct === 'crossArms' ? -0.04 : 0;
      torsoRef.current.rotation.x = damp(torsoRef.current.rotation.x, sit.torsoLeanX + gait.spineLeanX * walkWeight + actLeanX, 7, dt);
      torsoRef.current.rotation.y = damp(torsoRef.current.rotation.y, gait.spineYawY * walkWeight, 9, dt);
      torsoRef.current.rotation.z = damp(torsoRef.current.rotation.z, gait.spineRollZ * walkWeight + Math.sin(a.phase * 0.34) * 0.006, 8, dt);
    }

    const shoulderLift = Math.sin(a.phase) * (0.003 + stressNorm * 0.004) + e.shoulderShrug * (stressNorm * 0.7 + 0.15);
    if (shoulderLRef.current) shoulderLRef.current.position.y = damp(shoulderLRef.current.position.y, 0.41 + shoulderLift, 8, dt);
    if (shoulderRRef.current) shoulderRRef.current.position.y = damp(shoulderRRef.current.position.y, 0.41 + shoulderLift, 8, dt);

    if (headRef.current) {
      const shakeHead = liveMood === 'disappointed' ? Math.sin(a.phase * 2.8) * 0.08 : 0;
      const nodHead = autoAct === 'nod' ? Math.sin(a.phase * 3.4) * 0.075 : 0;
      const actPitch = autoAct === 'writing' ? 0.28 : autoAct === 'typing' ? 0.18 : autoAct === 'checkWatch' ? 0.26 : 0;
      const actYaw = autoAct === 'checkWatch' ? -0.25 : 0;
      a.headY = dampAngle(a.headY, THREE.MathUtils.clamp((liveHeadLook[0] ?? 0) + gait.headCounterY * walkWeight + shakeHead + actYaw, -0.72, 0.72), 6.5, dt);
      a.headX = damp(a.headX, THREE.MathUtils.clamp((liveHeadLook[1] ?? 0) + e.headPitch + actPitch + nodHead + gait.headBobX * walkWeight, -0.38, 0.42), 6.5, dt);
      headRef.current.rotation.y = a.headY;
      headRef.current.rotation.x = a.headX;
    }

    if (thighLRef.current && calfLRef.current && footLRef.current && thighRRef.current && calfRRef.current && footRRef.current) {
      const nervousTap = stressNorm > 0.45 && a.sitSmooth > 0.6 ? Math.max(0, Math.sin(a.phase * 4.8)) * 0.08 * stressNorm : 0;
      thighLRef.current.rotation.x = damp(thighLRef.current.rotation.x, sit.hipFlex + gait.hipL * walkWeight, 11, dt);
      thighRRef.current.rotation.x = damp(thighRRef.current.rotation.x, sit.hipFlex + gait.hipR * walkWeight, 11, dt);
      calfLRef.current.rotation.x = damp(calfLRef.current.rotation.x, sit.kneeFlex + gait.kneeL * walkWeight, 11, dt);
      calfRRef.current.rotation.x = damp(calfRRef.current.rotation.x, sit.kneeFlex + gait.kneeR * walkWeight, 11, dt);
      footLRef.current.rotation.x = damp(footLRef.current.rotation.x, sit.anklePitch + gait.footL * walkWeight, 12, dt);
      footRRef.current.rotation.x = damp(footRRef.current.rotation.x, sit.anklePitch + gait.footR * walkWeight - nervousTap, 12, dt);
    }

    if (armRRef.current && foreRRef.current && handRRef.current) {
      let rx = sit.shoulderForward + gait.armR * walkWeight;
      let ry = 0, rz = -0.1, ex = sit.elbowFlex + gait.elbowR * walkWeight, wx = 0, wz = 0;
      if (liveArmR) {
        rx = liveArmR.rx ?? rx; ry = liveArmR.ry ?? ry; rz = liveArmR.rz ?? rz;
        ex = liveArmR.elbow ?? ex; wx = liveArmR.wristX ?? wx; wz = liveArmR.wristZ ?? wz;
      } else if (autoAct === 'writing') { rx = -0.7; rz = -0.05; ex = -0.82; wx = Math.sin(a.phase * 8) * 0.05; }
      else if (autoAct === 'typing') { rx = -0.64; rz = -0.1; ex = -0.94 + Math.sin(a.phase * 11) * 0.03; }
      else if (autoAct === 'crossArms') { rx = -0.54; ry = 0.24; rz = 0.3; ex = -1.24; }
      armRRef.current.rotation.x = damp(armRRef.current.rotation.x, rx + tx, 8, dt);
      armRRef.current.rotation.y = damp(armRRef.current.rotation.y, ry, 8, dt);
      armRRef.current.rotation.z = damp(armRRef.current.rotation.z, rz + ty, 8, dt);
      foreRRef.current.rotation.x = damp(foreRRef.current.rotation.x, ex, 9, dt);
      handRRef.current.rotation.x = damp(handRRef.current.rotation.x, wx, 10, dt);
      handRRef.current.rotation.z = damp(handRRef.current.rotation.z, wz, 10, dt);
    }

    if (armLRef.current && foreLRef.current && handLRef.current) {
      let rx = sit.shoulderForward + gait.armL * walkWeight;
      let ry = 0, rz = 0.1, ex = sit.elbowFlex + gait.elbowL * walkWeight;
      if (liveArmL) { rx = liveArmL.rx ?? rx; ry = liveArmL.ry ?? ry; rz = liveArmL.rz ?? rz; ex = liveArmL.elbow ?? ex; }
      else if (autoAct === 'checkWatch') { rx = -0.98; ry = -0.45; rz = 0.32; ex = -1.36; }
      else if (autoAct === 'typing') { rx = -0.64; rz = 0.1; ex = -0.94 + Math.cos(a.phase * 12) * 0.03; }
      else if (autoAct === 'crossArms') { rx = -0.56; ry = -0.24; rz = -0.3; ex = -1.26; }
      armLRef.current.rotation.x = damp(armLRef.current.rotation.x, rx - tx * 0.5, 8, dt);
      armLRef.current.rotation.y = damp(armLRef.current.rotation.y, ry, 8, dt);
      armLRef.current.rotation.z = damp(armLRef.current.rotation.z, rz, 8, dt);
      foreLRef.current.rotation.x = damp(foreLRef.current.rotation.x, ex, 9, dt);
    }

    fingersRRef.current.forEach((f, idx) => {
      if (!f) return;
      const base = 0.14 + idx * 0.055 + Math.sin(a.phase * 1.3 + idx * 0.5) * (0.04 + stressNorm * 0.08);
      f.rotation.x = damp(f.rotation.x, THREE.MathUtils.lerp(base, 1.2 - idx * 0.04, liveGripR), 13 - idx * 0.8, dt);
    });
    fingersLRef.current.forEach((f, idx) => {
      if (!f) return;
      const base = 0.14 + idx * 0.055 + Math.cos(a.phase * 1.2 + idx * 0.6) * (0.04 + stressNorm * 0.08);
      f.rotation.x = damp(f.rotation.x, THREE.MathUtils.lerp(base, 1.2 - idx * 0.04, liveGripL), 13 - idx * 0.8, dt);
    });
  });

  const shoulderX = female ? 0.175 : 0.2;
  const upperMat = hasJacket ? mats.jacket : mats.shirt;
  const torsoScaleX = female ? 0.88 : 1.0;
  const jawScale = facePreset?.jawScale ?? 0.86;
  const cheekScale = facePreset?.cheekScale ?? 0.94;
  const noseScale = facePreset?.noseScale ?? 1.0;

  const renderHand = (side) => {
    const isRight = side === 'r';
    const refArr = isRight ? fingersRRef : fingersLRef;
    return (
      <group>
        {/* Sculpted tapered palm */}
        <mesh material={mats.skin} castShadow position={[0, -0.038, 0]} scale={[1, 1, 0.42]}>
          <sphereGeometry args={[0.038, 12, 10]} />
        </mesh>
        {[-0.024, -0.008, 0.008, 0.024].map((fx, i) => (
          <group key={i} position={[fx, -0.072, 0]} ref={(el) => { refArr.current[i] = el; }}>
            <mesh material={mats.skin} castShadow position={[0, -0.021, 0]}>
              <capsuleGeometry args={[0.0068, 0.032, 4, 8]} />
            </mesh>
            <mesh material={mats.skin} castShadow position={[0, -0.048, 0.003]} rotation={[0.16, 0, 0]}>
              <capsuleGeometry args={[0.0056, 0.02, 4, 8]} />
            </mesh>
          </group>
        ))}
        <group position={[isRight ? 0.035 : -0.035, -0.032, 0.008]} rotation={[0, 0, isRight ? -0.58 : 0.58]}>
          <mesh material={mats.skin} castShadow position={[0, -0.018, 0]}>
            <capsuleGeometry args={[0.0078, 0.026, 4, 8]} />
          </mesh>
        </group>
      </group>
    );
  };

  return (
    <group ref={rootRef} position={position} rotation={rotation} scale={scale}>
      <group ref={pelvisRef} position={[0, 0.9, 0]}>
        {/* Sculpted Pelvis & Belt */}
        <mesh geometry={geos.pelvis} material={mats.trousers} castShadow receiveShadow scale={[torsoScaleX, 1, 1]} />
        <mesh position={[0, 0.072, 0]} material={mats.belt} castShadow scale={[torsoScaleX * 1.18, 1, 0.78]}>
          <cylinderGeometry args={[0.132, 0.136, 0.028, 22]} />
        </mesh>
        <mesh position={[0, 0.072, 0.105]} material={mats.metal}>
          <boxGeometry args={[0.04, 0.032, 0.01]} />
        </mesh>

        {/* Sculpted Legs + Fitted Leather Dress Shoes */}
        {['l', 'r'].map((side) => {
          const s = side === 'l' ? -1 : 1;
          return (
            <group key={side} position={[s * 0.088, -0.045, 0]} ref={side === 'l' ? thighLRef : thighRRef}>
              <mesh geometry={geos.thigh} material={mats.trousers} castShadow receiveShadow />
              <group position={[0, -0.415, 0]} ref={side === 'l' ? calfLRef : calfRRef}>
                <mesh geometry={geos.calf} material={mats.trousers} castShadow receiveShadow />
                <group position={[0, -0.41, 0]} ref={side === 'l' ? footLRef : footRRef}>
                  {/* Sole */}
                  <mesh position={[0, -0.024, 0.055]} material={mats.sole} castShadow receiveShadow>
                    <boxGeometry args={[0.076, 0.016, 0.215]} />
                  </mesh>
                  {/* Upper leather vamp & tapered toe */}
                  <mesh position={[0, 0.0, 0.045]} material={mats.shoes} castShadow scale={[0.92, 0.65, 1.85]}>
                    <sphereGeometry args={[0.046, 14, 12]} />
                  </mesh>
                  <mesh position={[0, -0.022, -0.032]} material={mats.sole}>
                    <boxGeometry args={[0.068, 0.024, 0.056]} />
                  </mesh>
                </group>
              </group>
            </group>
          );
        })}

        {/* Sculpted Torso */}
        <group ref={torsoRef} position={[0, 0.065, 0]}>
          <mesh geometry={geos.torso} material={upperMat} castShadow receiveShadow scale={[torsoScaleX, 1, 1]} />

          {/* Tailored Jacket Lapels & Shirt Placket */}
          {hasJacket ? (
            <>
              <mesh position={[0, 0.34, 0.095]} rotation={[-0.12, 0, 0]} material={mats.shirt}>
                <boxGeometry args={[0.088, 0.22, 0.012]} />
              </mesh>
              <mesh position={[-0.058, 0.34, 0.104]} rotation={[-0.1, 0.12, -0.22]} material={mats.jacket}>
                <boxGeometry args={[0.046, 0.22, 0.014]} />
              </mesh>
              <mesh position={[0.058, 0.34, 0.104]} rotation={[-0.1, -0.12, 0.22]} material={mats.jacket}>
                <boxGeometry args={[0.046, 0.22, 0.014]} />
              </mesh>
              {hasTie && (
                <mesh position={[0, 0.32, 0.107]} rotation={[-0.12, 0, 0]} material={mats.tie}>
                  <boxGeometry args={[0.028, 0.23, 0.008]} />
                </mesh>
              )}
            </>
          ) : (
            <>
              {/* Subtle placket seam & buttons */}
              <mesh position={[0, 0.26, 0.104]} rotation={[-0.05, 0, 0]} material={mats.shirt}>
                <boxGeometry args={[0.024, 0.34, 0.006]} />
              </mesh>
              {[0.14, 0.22, 0.3, 0.38].map((by, i) => (
                <mesh key={i} position={[0, by, 0.11]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.0045, 0.0045, 0.004, 10]} />
                  <meshStandardMaterial color="#F2F4F7" roughness={0.28} />
                </mesh>
              ))}
            </>
          )}

          {/* Tailored Spread Shirt Collar */}
          <mesh position={[0, 0.485, -0.004]} material={mats.shirt} castShadow>
            <cylinderGeometry args={[0.062, 0.072, 0.042, 20]} />
          </mesh>
          <mesh position={[-0.036, 0.48, 0.058]} rotation={[0.45, -0.35, -0.55]} material={mats.shirt}>
            <boxGeometry args={[0.044, 0.032, 0.006]} />
          </mesh>
          <mesh position={[0.036, 0.48, 0.058]} rotation={[0.45, 0.35, 0.55]} material={mats.shirt}>
            <boxGeometry args={[0.044, 0.032, 0.006]} />
          </mesh>

          {/* Tapered Neck + Subtle Adam's Apple */}
          <group position={[0, 0.5, 0]}>
            <mesh geometry={geos.neck} material={mats.skin} castShadow />
            <mesh ref={throatRef} position={[0, 0.045, 0.048]} material={mats.skin}>
              <sphereGeometry args={[0.013, 8, 8]} />
            </mesh>

            {/* Realistic 1:7.6 Proportioned Sculpted Head */}
            <group ref={headRef} position={[0, 0.195, 0.01]}>
              <mesh
                geometry={geos.head}
                material={mats.skin}
                castShadow
                receiveShadow
                scale={[cheekScale, 1.0, 1.0]}
              />
              {/* Face preset subtle jaw shaping */}
              <mesh
                position={[0, -0.055, 0.018]}
                material={mats.skin}
                scale={[jawScale * 0.88, 0.68, 0.82]}
              >
                <sphereGeometry args={[0.074, 18, 14]} />
              </mesh>

              {/* Soft Cheek Blush */}
              <mesh position={[-0.044, -0.012, 0.072]} material={mats.blush}><sphereGeometry args={[0.024, 10, 10]} /></mesh>
              <mesh position={[0.044, -0.012, 0.072]} material={mats.blush}><sphereGeometry args={[0.024, 10, 10]} /></mesh>

              {/* Contoured Ears */}
              <mesh position={[-0.088 * cheekScale, -0.005, -0.005]} scale={[0.32, 0.88, 0.56]} material={mats.skin} castShadow>
                <sphereGeometry args={[0.028, 12, 10]} />
              </mesh>
              <mesh position={[0.088 * cheekScale, -0.005, -0.005]} scale={[0.32, 0.88, 0.56]} material={mats.skin} castShadow>
                <sphereGeometry args={[0.028, 12, 10]} />
              </mesh>

              {/* Sculpted Nose Bridge & Tip */}
              <group scale={[noseScale, noseScale, noseScale]}>
                <mesh geometry={geos.nose} position={[0, -0.008, 0.094]} rotation={[-0.22, 0, 0]} material={mats.skin} castShadow />
                <mesh position={[0, -0.025, 0.102]} material={mats.skin} scale={[1.15, 0.72, 0.9]}>
                  <sphereGeometry args={[0.012, 10, 10]} />
                </mesh>
              </group>

              {/* Subtle Realistic Almond Eyes (no giant cartoon orbs!) */}
              {[-1, 1].map((side) => (
                <group key={side} position={[side * 0.031, 0.014, 0.083]} scale={[1.05, 0.7, 0.78]}>
                  <mesh material={mats.sclera}><sphereGeometry args={[0.0125, 14, 12]} /></mesh>
                  <group ref={side < 0 ? irisLRef : irisRRef}>
                    <mesh position={[0, 0, 0.009]} material={mats.iris}><sphereGeometry args={[0.0068, 10, 10]} /></mesh>
                    <mesh position={[0, 0, 0.012]} material={mats.pupil}><sphereGeometry args={[0.0036, 8, 8]} /></mesh>
                  </group>
                  {/* Eyelash upper line */}
                  <mesh position={[0, 0.009, 0.008]} material={mats.lash} scale={[1.05, 0.16, 0.45]}>
                    <sphereGeometry args={[0.013, 10, 6]} />
                  </mesh>
                  {/* Blinking upper eyelid */}
                  <mesh
                    ref={side < 0 ? lidLRef : lidRRef}
                    position={[0, 0.007, 0.008]}
                    scale={[1.1, 0.18, 0.7]}
                    material={mats.skin}
                  >
                    <sphereGeometry args={[0.013, 10, 8]} />
                  </mesh>
                </group>
              ))}

              {/* Natural Eyebrows */}
              <mesh ref={browLRef} position={[-0.032, 0.032, 0.091]} material={mats.hair} rotation={[0, -0.18, 0]}>
                <boxGeometry args={[0.03, 0.0055, 0.008]} />
              </mesh>
              <mesh ref={browRRef} position={[0.032, 0.032, 0.091]} material={mats.hair} rotation={[0, 0.18, 0]}>
                <boxGeometry args={[0.03, 0.0055, 0.008]} />
              </mesh>

              {/* Natural Lips */}
              <mesh ref={mouthRef} position={[0, -0.054, 0.082]} material={mats.lip} scale={[1, 1, 1]}>
                <capsuleGeometry args={[0.0045, 0.026, 4, 8]} />
              </mesh>

              {/* Soft Stubble / Trimmed Beard */}
              {!female && facialHair !== 'clean' && (
                <mesh
                  position={[0, -0.06, 0.026]}
                  scale={[jawScale * 0.9, facialHair === 'trimmed' ? 0.65 : 0.56, 0.82]}
                  material={mats.beard}
                >
                  <sphereGeometry args={[0.072, 16, 12]} />
                </mesh>
              )}

              {/* Slim Executive Glasses */}
              {glasses && (
                <group position={[0, 0.014, 0.1]}>
                  {[-0.031, 0.031].map((gx, i) => (
                    <group key={i} position={[gx, 0, 0]}>
                      <mesh material={mats.glassLens}><boxGeometry args={[0.04, 0.022, 0.003]} /></mesh>
                      <mesh position={[0, 0.012, 0]} material={mats.glassesFrame}><boxGeometry args={[0.042, 0.003, 0.005]} /></mesh>
                      <mesh position={[0, -0.012, 0]} material={mats.glassesFrame}><boxGeometry args={[0.042, 0.003, 0.005]} /></mesh>
                      <mesh position={[-0.02, 0, 0]} material={mats.glassesFrame}><boxGeometry args={[0.003, 0.024, 0.005]} /></mesh>
                      <mesh position={[0.02, 0, 0]} material={mats.glassesFrame}><boxGeometry args={[0.003, 0.024, 0.005]} /></mesh>
                    </group>
                  ))}
                  <mesh position={[0, 0.004, 0]} material={mats.glassesFrame}><boxGeometry args={[0.02, 0.003, 0.005]} /></mesh>
                  <mesh position={[-0.054, 0.003, -0.046]} rotation={[0, 0.08, 0]} material={mats.glassesFrame}><boxGeometry args={[0.003, 0.003, 0.095]} /></mesh>
                  <mesh position={[0.054, 0.003, -0.046]} rotation={[0, -0.08, 0]} material={mats.glassesFrame}><boxGeometry args={[0.003, 0.003, 0.095]} /></mesh>
                </group>
              )}

              {/* Layered Natural Hair Crown (replaces round helmet) */}
              <group position={[0, 0.044, -0.014]}>
                <mesh material={mats.hair} castShadow scale={[0.92 * cheekScale, 0.86, 1.05]}>
                  <sphereGeometry args={[0.094, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
                </mesh>
                {hairStyle !== 'cropped' && (
                  <>
                    <mesh
                      position={[hairStyle === 'slicked' ? 0.012 : -0.005, 0.064, 0.022]}
                      rotation={[-0.24, hairStyle === 'slicked' ? -0.18 : 0.08, hairStyle === 'slicked' ? -0.16 : 0.04]}
                      scale={[hairStyle === 'bob' ? 1.15 : 1.0, hairStyle === 'curly' ? 0.5 : 0.34, 0.88]}
                      material={mats.hair}
                      castShadow
                    >
                      <sphereGeometry args={[0.072, 16, 12]} />
                    </mesh>
                    {/* Front side swept texture tuft */}
                    <mesh
                      position={[0.024, 0.056, 0.056]}
                      rotation={[-0.4, 0.25, -0.25]}
                      scale={[0.75, 0.25, 0.55]}
                      material={mats.hair}
                    >
                      <sphereGeometry args={[0.048, 12, 10]} />
                    </mesh>
                  </>
                )}
                {/* Tapered back & nape */}
                <mesh position={[0, -0.024, -0.052]} scale={[0.88 * cheekScale, 0.85, 0.62]} material={mats.hair} castShadow>
                  <sphereGeometry args={[0.082, 16, 12]} />
                </mesh>
                {hairStyle === 'bob' && (
                  <>
                    <mesh position={[-0.082, -0.072, -0.02]} material={mats.hair} castShadow><capsuleGeometry args={[0.032, 0.11, 6, 12]} /></mesh>
                    <mesh position={[0.082, -0.072, -0.02]} material={mats.hair} castShadow><capsuleGeometry args={[0.032, 0.11, 6, 12]} /></mesh>
                  </>
                )}
                {templeGrey && (
                  <>
                    <mesh position={[-0.085, -0.02, 0.022]} scale={[0.22, 0.72, 0.75]} material={mats.grey}><sphereGeometry args={[0.032, 8, 8]} /></mesh>
                    <mesh position={[0.085, -0.02, 0.022]} scale={[0.22, 0.72, 0.75]} material={mats.grey}><sphereGeometry args={[0.032, 8, 8]} /></mesh>
                  </>
                )}
              </group>
            </group>
          </group>

          {/* Left Sculpted Arm + Wristwatch */}
          <group position={[-shoulderX, 0.41, 0]} ref={shoulderLRef}>
            <group ref={armLRef}>
              <mesh geometry={geos.upperArm} material={upperMat} castShadow />
              <group position={[0, -0.285, 0]} ref={foreLRef}>
                <mesh geometry={geos.forearm} material={upperMat} castShadow />
                {watch && (
                  <group position={[0, -0.235, 0]}>
                    <mesh material={mats.belt}><cylinderGeometry args={[0.035, 0.035, 0.018, 16]} /></mesh>
                    <mesh position={[0, 0, 0.035]} rotation={[Math.PI / 2, 0, 0]} material={mats.metal}><cylinderGeometry args={[0.016, 0.016, 0.007, 16]} /></mesh>
                    <mesh position={[0, 0, 0.039]} rotation={[Math.PI / 2, 0, 0]} material={mats.dial}><cylinderGeometry args={[0.013, 0.013, 0.002, 16]} /></mesh>
                  </group>
                )}
                <group position={[0, -0.268, 0]} ref={handLRef}>{renderHand('l')}</group>
              </group>
            </group>
          </group>

          {/* Right Sculpted Arm */}
          <group position={[shoulderX, 0.41, 0]} ref={shoulderRRef}>
            <group ref={armRRef}>
              <mesh geometry={geos.upperArm} material={upperMat} castShadow />
              <group position={[0, -0.285, 0]} ref={foreRRef}>
                <mesh geometry={geos.forearm} material={upperMat} castShadow />
                <group position={[0, -0.268, 0]} ref={handRRef}>{renderHand('r')}</group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
