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
 * High-detail articulated procedural PBR human character with full biomechanical motion:
 * - Stride-coupled walk cycle (zero foot sliding) with ankle heel-to-toe roll, pelvis bob/sway/twist
 * - Multi-phase sit/stand transitions with forward preparation lean & weight shift
 * - Turn-in-place stepping when rotating
 * - Smooth cross-blended 15-expression facial system + irregular eye saccades & double-blinks
 * - Nervous body language (chest/shoulder breathing, throat swallow, subtle shrug, finger fidgets, tremors)
 * - Autonomous interviewer behaviors (watch-check, arm-crossing, typing, note-writing, posture shifts, nods)
 */
export default function ArticulatedHuman({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  motionRef = null, // Optional 60fps ref { x, z, yaw, walkSpeed, turnRate, sitAmount, pose, mood, stress, armR, armL, headLook, gripR, gripL }
  skinColor = '#D7B094',
  hairColor = '#2B1E17',
  hairStyle = 'textured', // textured | slicked | curly | cropped | bob
  templeGrey = false,
  facialHair = 'stubble', // clean | stubble | trimmed
  eyeColor = '#5B3E28',
  shirtColor = '#A9C4DC',
  jacketColor = null,
  tieColor = null,
  trouserColor = '#3C3E42',
  shoeColor = '#3E261B',
  glasses = false,
  watch = true,
  female = false,
  scale = 1,
  // Static/prop state fallbacks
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
  behavior = 'none', // none | sharma | meera | daniel | receptionist
}) {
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
    turnPhase: 0,
    // Interviewer autonomous sub-behavior cycle
    actTimer: 2.5 + Math.random() * 4.0,
    actMode: 'idle', // idle | typing | writing | crossArms | checkWatch | nod | shift
    // Smoothed state
    sitSmooth: sitAmount,
    speedSmooth: 0,
    headY: 0,
    headX: 0,
    // Smoothed expression channels
    expr: { ...EXPRESSION_PRESETS.neutral },
  });

  // Allocate materials ONCE per character instance and update colors in-place (zero memory leak!)
  const hasJacket = Boolean(jacketColor);
  const hasTie = Boolean(tieColor);
  const mats = useMemo(() => {
    return {
      skin: new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.54, metalness: 0.02 }),
      blush: new THREE.MeshStandardMaterial({ color: '#C95A52', transparent: true, opacity: 0, roughness: 0.65, depthWrite: false }),
      hair: new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.66, metalness: 0.08 }),
      grey: new THREE.MeshStandardMaterial({ color: '#9BA0A6', roughness: 0.7, metalness: 0.05 }),
      shirt: new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.82, metalness: 0.02 }),
      jacket: new THREE.MeshStandardMaterial({ color: jacketColor || '#24272D', roughness: 0.74, metalness: 0.04 }),
      tie: new THREE.MeshStandardMaterial({ color: tieColor || '#5A1F24', roughness: 0.46, metalness: 0.14 }),
      trousers: new THREE.MeshStandardMaterial({ color: trouserColor, roughness: 0.84, metalness: 0.03 }),
      shoes: new THREE.MeshStandardMaterial({ color: shoeColor, roughness: 0.34, metalness: 0.08 }),
      belt: new THREE.MeshStandardMaterial({ color: '#2C1D15', roughness: 0.42, metalness: 0.05 }),
      metal: new THREE.MeshStandardMaterial({ color: '#C6CCD4', roughness: 0.24, metalness: 0.9 }),
      sclera: new THREE.MeshStandardMaterial({ color: '#F2EFE9', roughness: 0.18, metalness: 0.0 }),
      iris: new THREE.MeshStandardMaterial({ color: eyeColor, roughness: 0.12, metalness: 0.06 }),
      pupil: new THREE.MeshStandardMaterial({ color: '#0D0D0F', roughness: 0.08, metalness: 0.1 }),
      lip: new THREE.MeshStandardMaterial({ color: new THREE.Color(skinColor).lerp(new THREE.Color('#A85B56'), 0.48), roughness: 0.44 }),
      beard: new THREE.MeshStandardMaterial({ color: new THREE.Color(hairColor).lerp(new THREE.Color(skinColor), facialHair === 'stubble' ? 0.56 : 0.08), roughness: 0.88 }),
      glassesFrame: new THREE.MeshStandardMaterial({ color: '#14161A', roughness: 0.32, metalness: 0.4 }),
      glassLens: new THREE.MeshPhysicalMaterial({ color: '#DCEBFF', transparent: true, opacity: 0.18, roughness: 0.04, metalness: 0.1 }),
    };
  }, []);

  // Update colors cleanly without reallocating GPU materials
  useEffect(() => {
    mats.skin.color.set(skinColor);
    mats.hair.color.set(hairColor);
    mats.shirt.color.set(shirtColor);
    if (jacketColor) mats.jacket.color.set(jacketColor);
    if (tieColor) mats.tie.color.set(tieColor);
    mats.trousers.color.set(trouserColor);
    mats.shoes.color.set(shoeColor);
    mats.iris.color.set(eyeColor);
    mats.lip.color.copy(new THREE.Color(skinColor).lerp(new THREE.Color('#A85B56'), 0.48));
    mats.beard.color.copy(new THREE.Color(hairColor).lerp(new THREE.Color(skinColor), facialHair === 'stubble' ? 0.56 : 0.08));
  }, [mats, skinColor, hairColor, facialHair, eyeColor, shirtColor, jacketColor, tieColor, trouserColor, shoeColor]);

  // Properly dispose all GPU materials on unmount
  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m?.dispose?.());
    };
  }, [mats]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const a = animRef.current;

    // Pull live motionRef values when driven by the 60fps player controller
    const m = motionRef?.current;
    const liveWalkSpeed = m ? m.walkSpeed : walkSpeed;
    const liveTurnRate = m ? (m.turnRate ?? 0) : 0;
    const liveSit = m ? m.sitAmount : sitAmount;
    const livePose = m ? m.pose : pose;
    const liveMood = m ? (m.mood ?? mood) : mood;
    const liveStress = m ? (m.stress ?? stress) : stress;
    const liveArmR = m ? m.armR : rightArmTarget;
    const liveArmL = m ? m.armL : leftArmTarget;
    const liveGripR = m ? (m.gripR ?? 0.12) : handGripR;
    const liveGripL = m ? (m.gripL ?? 0.12) : handGripL;
    const liveHeadLook = m?.headLook ?? headLook;

    // Sync world root transform directly if driven by motionRef (zero React lag!)
    if (rootRef.current && m) {
      rootRef.current.position.x = m.x;
      rootRef.current.position.z = m.z;
      rootRef.current.rotation.y = m.yaw + Math.PI;
    }

    const stressNorm = THREE.MathUtils.clamp(liveStress / 100, 0, 1);
    a.phase += dt * (1.55 + stressNorm * 1.9);
    a.speedSmooth = damp(a.speedSmooth, liveWalkSpeed, 8, dt);
    a.sitSmooth = damp(a.sitSmooth, liveSit, 7, dt);

    // 1. Stride-coupled gait phase (eliminates foot sliding!)
    const strideLen = 0.72 + Math.min(0.4, a.speedSmooth * 0.15);
    if (a.speedSmooth > 0.04 && a.sitSmooth < 0.35) {
      a.walkPhase += (a.speedSmooth / strideLen) * Math.PI * dt;
    }
    const turnAbs = Math.abs(liveTurnRate);
    const turnStepAmt = a.sitSmooth < 0.35 && a.speedSmooth < 0.25 ? THREE.MathUtils.clamp((turnAbs - 0.18) / 1.4, 0, 1) : 0;
    if (turnStepAmt > 0.05) {
      a.walkPhase += dt * (4.2 + turnStepAmt * 3.0);
    }

    const speedRatio = a.speedSmooth / 2.2;
    const gait = evaluateGait(a.walkPhase, speedRatio, turnStepAmt);
    const sit = evaluateSitStand(a.sitSmooth);
    const walkWeight = 1 - THREE.MathUtils.clamp(a.sitSmooth * 2.2, 0, 1);

    // 2. Autonomous interviewer micro-behavior state machine
    let autoAct = checkingWatch ? 'checkWatch' : 'idle';
    if (behavior !== 'none' && !liveArmR) {
      a.actTimer -= dt;
      if (a.actTimer <= 0) {
        const r = Math.random();
        if (behavior === 'sharma') {
          a.actMode = r < 0.26 ? 'checkWatch' : r < 0.56 ? 'crossArms' : r < 0.72 ? 'nod' : 'idle';
          a.actTimer = a.actMode === 'checkWatch' ? 2.4 : a.actMode === 'nod' ? 1.4 : 4.2 + Math.random() * 3.5;
        } else if (behavior === 'meera') {
          a.actMode = r < 0.38 ? 'writing' : r < 0.68 ? 'nod' : r < 0.85 ? 'shift' : 'idle';
          a.actTimer = a.actMode === 'writing' ? 3.8 : 2.8 + Math.random() * 3.2;
        } else if (behavior === 'daniel') {
          a.actMode = r < 0.52 ? 'typing' : r < 0.76 ? 'idle' : 'shift';
          a.actTimer = a.actMode === 'typing' ? 4.4 : 2.5 + Math.random() * 2.8;
        } else if (behavior === 'receptionist') {
          a.actMode = r < 0.55 ? 'typing' : 'idle';
          a.actTimer = 3.5 + Math.random() * 4.0;
        }
      }
      autoAct = checkingWatch ? 'checkWatch' : a.actMode;
    }

    // 3. Irregular natural blinking (with occasional realistic double-blinks!)
    a.blinkTimer -= dt;
    if (a.blinkTimer <= 0) {
      a.blinkAmt = 1;
      if (a.doubleBlinkQueued) {
        a.doubleBlinkQueued = false;
        a.blinkTimer = 1.8 + Math.random() * 3.2 - stressNorm * 1.1;
      } else if (Math.random() < (0.18 + stressNorm * 0.2)) {
        a.doubleBlinkQueued = true;
        a.blinkTimer = 0.22;
      } else {
        a.blinkTimer = Math.max(0.9, 3.8 - stressNorm * 1.9 + Math.random() * 2.4);
      }
    }
    if (a.blinkAmt > 0) a.blinkAmt = Math.max(0, a.blinkAmt - dt * 10.5);
    const lidScale = Math.max(0.06, a.blinkAmt > 0.5 ? 1 - (1 - a.blinkAmt) * 2 : a.blinkAmt * 2);
    if (lidLRef.current && lidRRef.current) {
      lidLRef.current.scale.y = lidScale;
      lidRRef.current.scale.y = lidScale;
    }

    // 4. Eye saccades (tiny micro-darts so eyes never freeze dead!)
    a.saccadeTimer -= dt;
    if (a.saccadeTimer <= 0) {
      const lookAway = liveMood === 'embarrassed' ? 0.0045 : 0.0022;
      a.saccadeTargetX = (Math.random() - 0.5) * lookAway * 2 + (liveMood === 'embarrassed' ? 0.003 : 0);
      a.saccadeTargetY = (Math.random() - 0.5) * 0.0014 + (liveMood === 'embarrassed' ? -0.0028 : 0);
      a.saccadeTimer = 0.7 + Math.random() * 1.8;
    }
    a.saccadeX = damp(a.saccadeX, a.saccadeTargetX, 16, dt);
    a.saccadeY = damp(a.saccadeY, a.saccadeTargetY, 16, dt);
    if (irisLRef.current && irisRRef.current) {
      irisLRef.current.position.x = a.saccadeX;
      irisLRef.current.position.y = a.saccadeY;
      irisRRef.current.position.x = a.saccadeX;
      irisRRef.current.position.y = a.saccadeY;
    }

    // 5. Smooth expression cross-blending (all 15 emotional states!)
    const targetExpr = EXPRESSION_PRESETS[liveMood] ?? EXPRESSION_PRESETS.neutral;
    const e = a.expr;
    Object.keys(targetExpr).forEach((k) => {
      e[k] = damp(e[k], targetExpr[k], 6.5, dt);
    });
    mats.blush.opacity = damp(mats.blush.opacity, Math.max(e.blush, stressNorm * 0.2), 4.0, dt);

    if (browLRef.current && browRRef.current) {
      browLRef.current.position.y = e.browLY + Math.sin(a.phase * 0.8) * 0.001;
      browRRef.current.position.y = e.browRY + Math.sin(a.phase * 0.8) * 0.001;
      browLRef.current.rotation.z = e.browLR;
      browRRef.current.rotation.z = e.browRR;
    }
    if (mouthRef.current) {
      mouthRef.current.scale.set(e.mouthSX, e.mouthSY, 1);
      mouthRef.current.rotation.z = e.mouthRZ;
      mouthRef.current.position.y = e.mouthY;
    }

    // 6. Nervous throat swallow micro-animation
    a.swallowTimer -= dt;
    if (a.swallowTimer <= 0 && stressNorm > 0.25) {
      a.swallowAmt = 1;
      a.swallowTimer = 4.2 + Math.random() * 5.0 - stressNorm * 1.5;
    }
    if (a.swallowAmt > 0) a.swallowAmt = Math.max(0, a.swallowAmt - dt * 2.4);
    if (throatRef.current) {
      throatRef.current.position.y = 0.045 - Math.sin(a.swallowAmt * Math.PI) * 0.012;
      throatRef.current.scale.z = 1 + Math.sin(a.swallowAmt * Math.PI) * 0.14;
    }

    // Subtle stress tremor (visual presentation only — never alters gameplay physics!)
    const tremor = stressNorm * stressNorm * 0.012;
    const tx = Math.sin(a.phase * 21.3) * tremor;
    const ty = Math.cos(a.phase * 24.7) * tremor;

    // 7. Pelvis (Root height, weight shift, walk bob, sit/stand shift, fall/bonk!)
    if (pelvisRef.current) {
      let fallRotX = 0;
      let fallY = 0;
      if (livePose === 'falling') { fallRotX = -1.25; fallY = 0.16; }
      else if (livePose === 'bonked') { fallRotX = -0.28; fallY = -0.04; }

      const idleShiftX = Math.sin(a.phase * 0.34) * (0.012 + stressNorm * 0.008) * walkWeight;
      const seatedShift = autoAct === 'shift' ? Math.sin(a.phase * 1.1) * 0.018 : 0;

      pelvisRef.current.position.x = damp(pelvisRef.current.position.x, gait.pelvisSwayX * walkWeight + idleShiftX + seatedShift, 9, dt);
      pelvisRef.current.position.y = damp(pelvisRef.current.position.y, 0.9 - sit.pelvisDrop + gait.pelvisBobY * walkWeight + fallY, 9, dt);
      pelvisRef.current.position.z = damp(pelvisRef.current.position.z, sit.pelvisShiftZ, 9, dt);
      pelvisRef.current.rotation.x = damp(pelvisRef.current.rotation.x, fallRotX, 7, dt);
      pelvisRef.current.rotation.y = damp(pelvisRef.current.rotation.y, gait.pelvisYawY * walkWeight, 9, dt);
      pelvisRef.current.rotation.z = damp(pelvisRef.current.rotation.z, gait.pelvisRollZ * walkWeight, 9, dt);
    }

    // 8. Upper Torso / Spine (breathing chest expansion, counter-rotation, lean forward to sit/stand!)
    if (torsoRef.current) {
      const breath = Math.sin(a.phase) * (0.014 + stressNorm * 0.014);
      torsoRef.current.scale.set(1 + breath * 0.4, 1, 1 + breath);
      const actLeanX = autoAct === 'writing' ? 0.14 : autoAct === 'typing' ? 0.1 : autoAct === 'crossArms' ? -0.05 : 0;
      const targetLeanX = sit.torsoLeanX + gait.spineLeanX * walkWeight + actLeanX + Math.sin(a.phase * 0.5) * 0.01;
      torsoRef.current.rotation.x = damp(torsoRef.current.rotation.x, targetLeanX, 7, dt);
      torsoRef.current.rotation.y = damp(torsoRef.current.rotation.y, gait.spineYawY * walkWeight, 9, dt);
      torsoRef.current.rotation.z = damp(torsoRef.current.rotation.z, gait.spineRollZ * walkWeight + Math.sin(a.phase * 0.36) * 0.008, 8, dt);
    }

    // Subtle shoulder breathing lift + nervous tension shrug
    const shoulderLift = Math.sin(a.phase) * (0.004 + stressNorm * 0.005) + e.shoulderShrug * (stressNorm * 0.8 + 0.2);
    if (shoulderLRef.current) shoulderLRef.current.position.y = damp(shoulderLRef.current.position.y, 0.42 + shoulderLift, 8, dt);
    if (shoulderRRef.current) shoulderRRef.current.position.y = damp(shoulderRRef.current.position.y, 0.42 + shoulderLift, 8, dt);

    // 9. Head (tracks direction of attention smoothly without unnatural neck twisting!)
    if (headRef.current) {
      const shakeHead = liveMood === 'disappointed' ? Math.sin(a.phase * 3.1) * 0.09 : 0;
      const nodHead = autoAct === 'nod' ? Math.sin(a.phase * 3.6) * 0.085 : 0;
      const actPitch = autoAct === 'writing' ? 0.3 : autoAct === 'typing' ? 0.2 : autoAct === 'checkWatch' ? 0.28 : 0;
      const actYaw = autoAct === 'checkWatch' ? -0.26 : 0;
      const rawYaw = THREE.MathUtils.clamp((liveHeadLook[0] ?? 0) + gait.headCounterY * walkWeight + shakeHead + actYaw, -0.78, 0.78);
      const rawPitch = THREE.MathUtils.clamp((liveHeadLook[1] ?? 0) + e.headPitch + actPitch + nodHead + gait.headBobX * walkWeight, -0.42, 0.45);
      a.headY = dampAngle(a.headY, rawYaw, 6.5, dt);
      a.headX = damp(a.headX, rawPitch, 6.5, dt);
      headRef.current.rotation.y = a.headY;
      headRef.current.rotation.x = a.headX;
    }

    // 10. Legs & Feet (true heel-to-toe ankle pitch + sit/stand blend!)
    if (thighLRef.current && calfLRef.current && footLRef.current && thighRRef.current && calfRRef.current && footRRef.current) {
      const nervousTap = stressNorm > 0.45 && a.sitSmooth > 0.6 ? Math.max(0, Math.sin(a.phase * 4.8)) * 0.09 * stressNorm : 0;
      thighLRef.current.rotation.x = damp(thighLRef.current.rotation.x, sit.hipFlex + gait.hipL * walkWeight, 11, dt);
      thighRRef.current.rotation.x = damp(thighRRef.current.rotation.x, sit.hipFlex + gait.hipR * walkWeight, 11, dt);
      calfLRef.current.rotation.x = damp(calfLRef.current.rotation.x, sit.kneeFlex + gait.kneeL * walkWeight, 11, dt);
      calfRRef.current.rotation.x = damp(calfRRef.current.rotation.x, sit.kneeFlex + gait.kneeR * walkWeight, 11, dt);
      footLRef.current.rotation.x = damp(footLRef.current.rotation.x, sit.anklePitch + gait.footL * walkWeight, 12, dt);
      footRRef.current.rotation.x = damp(footRRef.current.rotation.x, sit.anklePitch + gait.footR * walkWeight - nervousTap, 12, dt);
    }

    // 11. Right Arm (preparation/execution/recovery spring damping!)
    if (armRRef.current && foreRRef.current && handRRef.current) {
      let rx = sit.shoulderForward + gait.armR * walkWeight;
      let ry = 0;
      let rz = -0.14;
      let ex = sit.elbowFlex + gait.elbowR * walkWeight;
      let wx = 0;
      let wz = 0;
      if (liveArmR) {
        rx = liveArmR.rx ?? rx;
        ry = liveArmR.ry ?? ry;
        rz = liveArmR.rz ?? rz;
        ex = liveArmR.elbow ?? ex;
        wx = liveArmR.wristX ?? wx;
        wz = liveArmR.wristZ ?? wz;
      } else if (autoAct === 'writing') {
        rx = -0.72; rz = -0.06; ex = -0.84; wx = Math.sin(a.phase * 8.2) * 0.06; wz = Math.cos(a.phase * 6.1) * 0.04;
      } else if (autoAct === 'typing') {
        rx = -0.66; rz = -0.12; ex = -0.94 + Math.sin(a.phase * 11) * 0.04; wx = Math.sin(a.phase * 15) * 0.05;
      } else if (autoAct === 'crossArms') {
        rx = -0.56; ry = 0.25; rz = 0.34; ex = -1.25;
      }
      armRRef.current.rotation.x = damp(armRRef.current.rotation.x, rx + tx, 8, dt);
      armRRef.current.rotation.y = damp(armRRef.current.rotation.y, ry, 8, dt);
      armRRef.current.rotation.z = damp(armRRef.current.rotation.z, rz + ty, 8, dt);
      foreRRef.current.rotation.x = damp(foreRRef.current.rotation.x, ex, 9, dt);
      handRRef.current.rotation.x = damp(handRRef.current.rotation.x, wx, 10, dt);
      handRRef.current.rotation.z = damp(handRRef.current.rotation.z, wz, 10, dt);
    }

    // 12. Left Arm
    if (armLRef.current && foreLRef.current && handLRef.current) {
      let rx = sit.shoulderForward + gait.armL * walkWeight;
      let ry = 0;
      let rz = 0.14;
      let ex = sit.elbowFlex + gait.elbowL * walkWeight;
      let wx = 0;
      if (liveArmL) {
        rx = liveArmL.rx ?? rx;
        ry = liveArmL.ry ?? ry;
        rz = liveArmL.rz ?? rz;
        ex = liveArmL.elbow ?? ex;
      } else if (autoAct === 'checkWatch') {
        rx = -0.98; ry = -0.45; rz = 0.34; ex = -1.36;
      } else if (autoAct === 'typing') {
        rx = -0.66; rz = 0.12; ex = -0.94 + Math.cos(a.phase * 12) * 0.04; wx = Math.cos(a.phase * 14) * 0.05;
      } else if (autoAct === 'crossArms') {
        rx = -0.58; ry = -0.25; rz = -0.34; ex = -1.28;
      }
      armLRef.current.rotation.x = damp(armLRef.current.rotation.x, rx - tx * 0.6, 8, dt);
      armLRef.current.rotation.y = damp(armLRef.current.rotation.y, ry, 8, dt);
      armLRef.current.rotation.z = damp(armLRef.current.rotation.z, rz, 8, dt);
      foreLRef.current.rotation.x = damp(foreLRef.current.rotation.x, ex, 9, dt);
      handLRef.current.rotation.x = damp(handLRef.current.rotation.x, wx, 10, dt);
    }

    // 13. Independent sequential finger articulation (index leads, pinky trails)
    fingersRRef.current.forEach((f, idx) => {
      if (!f) return;
      const wave = Math.sin(a.phase * (1.3 + stressNorm * 1.4) + idx * 0.55) * (0.045 + stressNorm * 0.1);
      const baseCurl = 0.14 + idx * 0.055 + wave;
      f.rotation.x = damp(f.rotation.x, THREE.MathUtils.lerp(baseCurl, 1.24 - idx * 0.04, liveGripR), 13 - idx * 0.8, dt);
    });
    fingersLRef.current.forEach((f, idx) => {
      if (!f) return;
      const wave = Math.cos(a.phase * (1.2 + stressNorm * 1.3) + idx * 0.6) * (0.045 + stressNorm * 0.1);
      const baseCurl = 0.14 + idx * 0.055 + wave;
      f.rotation.x = damp(f.rotation.x, THREE.MathUtils.lerp(baseCurl, 1.24 - idx * 0.04, liveGripL), 13 - idx * 0.8, dt);
    });
  });

  const shoulderW = female ? 0.185 : 0.215;
  const upperMat = hasJacket ? mats.jacket : mats.shirt;
  const torsoW = female ? 0.155 : 0.18;

  const renderHand = (side) => {
    const isRight = side === 'r';
    const refArr = isRight ? fingersRRef : fingersLRef;
    return (
      <group>
        <mesh material={mats.skin} castShadow position={[0, -0.04, 0]}>
          <boxGeometry args={[0.072, 0.082, 0.026]} />
        </mesh>
        {[-0.026, -0.009, 0.009, 0.026].map((fx, i) => (
          <group key={i} position={[fx, -0.078, 0]} ref={(el) => { refArr.current[i] = el; }}>
            <mesh material={mats.skin} castShadow position={[0, -0.024, 0]}>
              <capsuleGeometry args={[0.0072, 0.036, 4, 8]} />
            </mesh>
            <mesh material={mats.skin} castShadow position={[0, -0.056, 0.004]} rotation={[0.18, 0, 0]}>
              <capsuleGeometry args={[0.0062, 0.024, 4, 8]} />
            </mesh>
          </group>
        ))}
        <group position={[isRight ? 0.038 : -0.038, -0.038, 0.008]} rotation={[0, 0, isRight ? -0.58 : 0.58]}>
          <mesh material={mats.skin} castShadow position={[0, -0.02, 0]}>
            <capsuleGeometry args={[0.0085, 0.03, 4, 8]} />
          </mesh>
        </group>
      </group>
    );
  };

  return (
    <group ref={rootRef} position={position} rotation={rotation} scale={scale}>
      {/* Pelvis / Hip block */}
      <group ref={pelvisRef} position={[0, 0.9, 0]}>
        <mesh material={mats.trousers} castShadow receiveShadow>
          <boxGeometry args={[torsoW * 1.72, 0.16, 0.21]} />
        </mesh>
        <mesh position={[0, 0.068, 0]} material={mats.belt} castShadow>
          <boxGeometry args={[torsoW * 1.76, 0.034, 0.216]} />
        </mesh>
        <mesh position={[0, 0.068, 0.111]} material={mats.metal}>
          <boxGeometry args={[0.046, 0.038, 0.012]} />
        </mesh>

        {/* Left & Right Legs with dedicated ankle/foot pivots */}
        {['l', 'r'].map((side) => {
          const s = side === 'l' ? -1 : 1;
          return (
            <group key={side} position={[s * 0.095, -0.04, 0]} ref={side === 'l' ? thighLRef : thighRRef}>
              <mesh position={[0, -0.21, 0]} material={mats.trousers} castShadow receiveShadow>
                <capsuleGeometry args={[0.072, 0.31, 6, 12]} />
              </mesh>
              <group position={[0, -0.43, 0]} ref={side === 'l' ? calfLRef : calfRRef}>
                <mesh position={[0, -0.2, 0]} material={mats.trousers} castShadow receiveShadow>
                  <capsuleGeometry args={[0.06, 0.3, 6, 12]} />
                </mesh>
                {/* Dedicated Ankle / Foot Pivot */}
                <group position={[0, -0.415, 0]} ref={side === 'l' ? footLRef : footRRef}>
                  <mesh material={mats.shoes} castShadow receiveShadow position={[0, 0, 0.045]}>
                    <boxGeometry args={[0.088, 0.056, 0.21]} />
                  </mesh>
                  <mesh material={mats.shoes} castShadow position={[0, -0.004, 0.14]} rotation={[0.12, 0, 0]}>
                    <sphereGeometry args={[0.045, 10, 8]} />
                  </mesh>
                </group>
              </group>
            </group>
          );
        })}

        {/* Upper Body / Torso */}
        <group ref={torsoRef} position={[0, 0.08, 0]}>
          <mesh position={[0, 0.23, 0]} material={upperMat} castShadow receiveShadow>
            <boxGeometry args={[torsoW * 1.98, 0.44, 0.22]} />
          </mesh>
          <mesh position={[0, 0.44, 0]} rotation={[0, 0, Math.PI / 2]} material={upperMat} castShadow>
            <capsuleGeometry args={[0.108, torsoW * 1.35, 6, 12]} />
          </mesh>

          {hasJacket ? (
            <>
              <mesh position={[0, 0.32, 0.108]} material={mats.shirt}>
                <boxGeometry args={[0.11, 0.26, 0.015]} />
              </mesh>
              <mesh position={[-0.072, 0.33, 0.116]} rotation={[0, 0, -0.18]} material={mats.jacket}>
                <boxGeometry args={[0.058, 0.26, 0.018]} />
              </mesh>
              <mesh position={[0.072, 0.33, 0.116]} rotation={[0, 0, 0.18]} material={mats.jacket}>
                <boxGeometry args={[0.058, 0.26, 0.018]} />
              </mesh>
              {hasTie && (
                <mesh position={[0, 0.31, 0.121]} material={mats.tie}>
                  <boxGeometry args={[0.036, 0.26, 0.012]} />
                </mesh>
              )}
            </>
          ) : (
            <>
              <mesh position={[0, 0.23, 0.111]} material={mats.shirt}>
                <boxGeometry args={[0.032, 0.42, 0.008]} />
              </mesh>
              {[0.08, 0.16, 0.24, 0.32, 0.39].map((by, i) => (
                <mesh key={i} position={[0, by, 0.116]}>
                  <cylinderGeometry args={[0.0055, 0.0055, 0.006, 8]} />
                  <meshStandardMaterial color="#EEF2F6" roughness={0.3} />
                </mesh>
              ))}
            </>
          )}

          <mesh position={[0, 0.475, 0]} material={mats.shirt} castShadow>
            <cylinderGeometry args={[0.072, 0.084, 0.055, 16]} />
          </mesh>

          {/* Neck (with subtle nervous swallow mesh!) & Head */}
          <group position={[0, 0.51, 0]}>
            <mesh position={[0, 0.04, 0]} material={mats.skin} castShadow>
              <cylinderGeometry args={[0.058, 0.064, 0.12, 14]} />
            </mesh>
            <mesh ref={throatRef} position={[0, 0.045, 0.052]} material={mats.skin}>
              <sphereGeometry args={[0.018, 8, 8]} />
            </mesh>

            <group ref={headRef} position={[0, 0.165, 0.008]}>
              <mesh material={mats.skin} castShadow receiveShadow scale={[0.92, 1.12, 0.98]}>
                <sphereGeometry args={[0.106, 20, 18]} />
              </mesh>
              <mesh position={[0, -0.058, 0.022]} material={mats.skin} scale={[0.84, 0.72, 0.85]}>
                <sphereGeometry args={[0.082, 14, 12]} />
              </mesh>

              {/* Dynamic Blush */}
              <mesh position={[-0.048, -0.008, 0.078]} material={mats.blush}>
                <sphereGeometry args={[0.028, 10, 10]} />
              </mesh>
              <mesh position={[0.048, -0.008, 0.078]} material={mats.blush}>
                <sphereGeometry args={[0.028, 10, 10]} />
              </mesh>

              {/* Ears */}
              <mesh position={[-0.098, 0, -0.005]} scale={[0.45, 1, 0.72]} material={mats.skin} castShadow>
                <sphereGeometry args={[0.028, 10, 10]} />
              </mesh>
              <mesh position={[0.098, 0, -0.005]} scale={[0.45, 1, 0.72]} material={mats.skin} castShadow>
                <sphereGeometry args={[0.028, 10, 10]} />
              </mesh>

              {/* Nose */}
              <mesh position={[0, -0.006, 0.098]} rotation={[0.25, 0, 0]} material={mats.skin} castShadow>
                <capsuleGeometry args={[0.011, 0.032, 4, 8]} />
              </mesh>
              <mesh position={[0, -0.022, 0.108]} material={mats.skin}>
                <sphereGeometry args={[0.0125, 8, 8]} />
              </mesh>

              {/* Eyes with independent saccade iris/pupil refs */}
              {[-1, 1].map((side) => (
                <group key={side} position={[side * 0.034, 0.016, 0.089]}>
                  <mesh material={mats.sclera}>
                    <sphereGeometry args={[0.0145, 12, 12]} />
                  </mesh>
                  <group ref={side < 0 ? irisLRef : irisRRef}>
                    <mesh position={[0, 0, 0.0105]} material={mats.iris}>
                      <sphereGeometry args={[0.0072, 10, 10]} />
                    </mesh>
                    <mesh position={[0, 0, 0.0138]} material={mats.pupil}>
                      <sphereGeometry args={[0.0038, 8, 8]} />
                    </mesh>
                  </group>
                  <mesh
                    ref={side < 0 ? lidLRef : lidRRef}
                    position={[0, 0.006, 0.009]}
                    scale={[1.15, 0.05, 0.7]}
                    material={mats.skin}
                  >
                    <sphereGeometry args={[0.015, 10, 8]} />
                  </mesh>
                </group>
              ))}

              {/* Expressive Brows & Lips */}
              <mesh ref={browLRef} position={[-0.035, 0.036, 0.095]} material={mats.hair}>
                <boxGeometry args={[0.034, 0.0075, 0.01]} />
              </mesh>
              <mesh ref={browRRef} position={[0.035, 0.036, 0.095]} material={mats.hair}>
                <boxGeometry args={[0.034, 0.0075, 0.01]} />
              </mesh>
              <mesh ref={mouthRef} position={[0, -0.052, 0.086]} material={mats.lip}>
                <boxGeometry args={[0.038, 0.011, 0.014]} />
              </mesh>

              {!female && facialHair !== 'clean' && (
                <mesh
                  position={[0, -0.064, 0.036]}
                  scale={[0.88, facialHair === 'trimmed' ? 0.66 : 0.56, 0.78]}
                  material={mats.beard}
                >
                  <sphereGeometry args={[0.076, 14, 12]} />
                </mesh>
              )}

              {glasses && (
                <group position={[0, 0.016, 0.106]}>
                  {[-0.034, 0.034].map((gx, i) => (
                    <group key={i} position={[gx, 0, 0]}>
                      <mesh material={mats.glassLens}><boxGeometry args={[0.046, 0.028, 0.004]} /></mesh>
                      <mesh position={[0, 0.015, 0]} material={mats.glassesFrame}><boxGeometry args={[0.05, 0.004, 0.006]} /></mesh>
                      <mesh position={[0, -0.015, 0]} material={mats.glassesFrame}><boxGeometry args={[0.05, 0.004, 0.006]} /></mesh>
                      <mesh position={[-0.024, 0, 0]} material={mats.glassesFrame}><boxGeometry args={[0.004, 0.032, 0.006]} /></mesh>
                      <mesh position={[0.024, 0, 0]} material={mats.glassesFrame}><boxGeometry args={[0.004, 0.032, 0.006]} /></mesh>
                    </group>
                  ))}
                  <mesh position={[0, 0.005, 0]} material={mats.glassesFrame}><boxGeometry args={[0.022, 0.004, 0.006]} /></mesh>
                  <mesh position={[-0.06, 0.004, -0.05]} rotation={[0, 0.08, 0]} material={mats.glassesFrame}><boxGeometry args={[0.004, 0.004, 0.1]} /></mesh>
                  <mesh position={[0.06, 0.004, -0.05]} rotation={[0, -0.08, 0]} material={mats.glassesFrame}><boxGeometry args={[0.004, 0.004, 0.1]} /></mesh>
                </group>
              )}

              {/* Hair */}
              <group position={[0, 0.038, -0.012]}>
                <mesh material={mats.hair} castShadow scale={[0.98, 0.88, 1.04]}>
                  <sphereGeometry args={[0.103, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
                </mesh>
                {hairStyle !== 'cropped' && (
                  <mesh
                    position={[hairStyle === 'slicked' ? 0.012 : 0, 0.072, 0.022]}
                    rotation={[-0.18, 0, hairStyle === 'slicked' ? -0.15 : 0.06]}
                    scale={[hairStyle === 'bob' ? 1.2 : 1.05, hairStyle === 'curly' ? 0.56 : 0.42, 0.95]}
                    material={mats.hair}
                    castShadow
                  >
                    <sphereGeometry args={[0.082, 14, 12]} />
                  </mesh>
                )}
                <mesh position={[0, -0.02, -0.05]} scale={[0.96, 0.9, 0.72]} material={mats.hair} castShadow>
                  <sphereGeometry args={[0.086, 14, 12]} />
                </mesh>
                {hairStyle === 'bob' && (
                  <>
                    <mesh position={[-0.088, -0.075, -0.02]} material={mats.hair} castShadow><capsuleGeometry args={[0.038, 0.11, 5, 10]} /></mesh>
                    <mesh position={[0.088, -0.075, -0.02]} material={mats.hair} castShadow><capsuleGeometry args={[0.038, 0.11, 5, 10]} /></mesh>
                  </>
                )}
                {templeGrey && (
                  <>
                    <mesh position={[-0.095, -0.022, 0.022]} scale={[0.25, 0.75, 0.8]} material={mats.grey}><sphereGeometry args={[0.036, 8, 8]} /></mesh>
                    <mesh position={[0.095, -0.022, 0.022]} scale={[0.25, 0.75, 0.8]} material={mats.grey}><sphereGeometry args={[0.036, 8, 8]} /></mesh>
                  </>
                )}
              </group>
            </group>
          </group>

          {/* Left Shoulder + Arm */}
          <group position={[-shoulderW, 0.42, 0]} ref={shoulderLRef}>
            <group ref={armLRef}>
              <mesh position={[0, -0.145, 0]} material={upperMat} castShadow>
                <capsuleGeometry args={[0.048, 0.21, 5, 10]} />
              </mesh>
              <group position={[0, -0.29, 0]} ref={foreLRef}>
                <mesh position={[0, -0.135, 0]} material={upperMat} castShadow>
                  <capsuleGeometry args={[0.041, 0.2, 5, 10]} />
                </mesh>
                {watch && (
                  <group position={[0, -0.242, 0]}>
                    <mesh material={mats.belt}><cylinderGeometry args={[0.042, 0.042, 0.022, 14]} /></mesh>
                    <mesh position={[0, 0, 0.042]} rotation={[Math.PI / 2, 0, 0]} material={mats.metal}><cylinderGeometry args={[0.019, 0.019, 0.008, 14]} /></mesh>
                    <mesh position={[0, 0, 0.0465]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.0155, 0.0155, 0.002, 14]} /><meshStandardMaterial color="#F4F5F7" roughness={0.2} /></mesh>
                  </group>
                )}
                <group position={[0, -0.268, 0]} ref={handLRef}>{renderHand('l')}</group>
              </group>
            </group>
          </group>

          {/* Right Shoulder + Arm */}
          <group position={[shoulderW, 0.42, 0]} ref={shoulderRRef}>
            <group ref={armRRef}>
              <mesh position={[0, -0.145, 0]} material={upperMat} castShadow>
                <capsuleGeometry args={[0.048, 0.21, 5, 10]} />
              </mesh>
              <group position={[0, -0.29, 0]} ref={foreRRef}>
                <mesh position={[0, -0.135, 0]} material={upperMat} castShadow>
                  <capsuleGeometry args={[0.041, 0.2, 5, 10]} />
                </mesh>
                <group position={[0, -0.268, 0]} ref={handRRef}>{renderHand('r')}</group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
