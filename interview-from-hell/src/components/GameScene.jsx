import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import OfficeWorld from '../environments/OfficeWorld';
import SmartCharacter from '../characters/SmartCharacter';
import FirstPersonHands from './FirstPersonHands';
import { useGameStore } from '../systems/useGameStore';
import { audio } from '../systems/AudioManager';
import { getResumeTexture } from '../systems/ProceduralTextures';
import {
  HAIR_COLORS,
  SHIRT_COLORS,
  SHOE_COLORS,
  SKIN_TONES,
  TROUSER_COLORS,
  getColorById,
} from '../data/customization';

/** Interactive water droplet spill particles */
function SpillParticles({ active, origin = [0.22, 0.92, 0.25] }) {
  const ref = useRef();
  const drops = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        vx: (Math.random() - 0.5) * 0.9,
        vy: Math.random() * 0.8 + 0.2,
        vz: (Math.random() - 0.5) * 0.9,
        t: i * 0.04,
      })),
    []
  );

  useFrame((_, dt) => {
    if (!ref.current || !active) return;
    ref.current.children.forEach((m, i) => {
      const d = drops[i];
      d.t = (d.t + dt * 1.4) % 0.9;
      m.position.set(
        origin[0] + d.vx * d.t,
        origin[1] + d.vy * d.t - 1.8 * d.t * d.t,
        origin[2] + d.vz * d.t
      );
      m.scale.setScalar(Math.max(0.01, 1 - d.t));
    });
  });

  if (!active) return null;
  return (
    <group ref={ref}>
      {drops.map((_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.016, 6, 6]} />
          <meshPhysicalMaterial color="#8BC4F0" transparent opacity={0.8} roughness={0.05} />
        </mesh>
      ))}
    </group>
  );
}

/** Patrolling background employee with smooth turning and stride-coupled gait */
function CorridorEmployee() {
  const empRef = useRef({
    x: 0, z: 8.2, yaw: Math.PI / 2, walkSpeed: 1.05, turnRate: 0, sitAmount: 0,
    pose: 'idle', mood: 'neutral', stress: 0, armR: null, armL: null, headLook: [0, 0], gripR: 0.15, gripL: 0.15,
  });
  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const t = clock.elapsedTime * 0.36;
    const x = Math.sin(t) * 3.1;
    const vx = Math.cos(t) * 3.1 * 0.36;
    const targetYaw = vx >= 0 ? -Math.PI / 2 : Math.PI / 2;
    const m = empRef.current;
    let diff = targetYaw - m.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const prevYaw = m.yaw;
    m.yaw += diff * (1 - Math.exp(-3.8 * dt));
    m.turnRate = (m.yaw - prevYaw) / Math.max(0.001, dt);
    m.x = x;
    m.walkSpeed = Math.abs(vx);
  });
  return (
    <SmartCharacter
      motionRef={empRef}
      skinColor="#C99C7E"
      hairColor="#231914"
      hairStyle="slicked"
      shirtColor="#DCE2EA"
      jacketColor="#283140"
      trouserColor="#1E242E"
    />
  );
}

/** Main 3D Gameplay & Showcase Scene */
export default function GameScene({ onOpenSignature, badgeReady = false, onPickupBadge }) {
  const { camera, gl } = useThree();
  const screen = useGameStore((s) => s.screen);
  const stageIndex = useGameStore((s) => s.stageIndex);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const stress = useGameStore((s) => s.stress);
  const customization = useGameStore((s) => s.customization);
  const settings = useGameStore((s) => s.settings);
  const resetToken = useGameStore((s) => s.resetToken);
  const interviewerMood = useGameStore((s) => s.interviewerMood);
  const doorState = useGameStore((s) => s.doorState);
  const spillState = useGameStore((s) => s.spillState);
  const playerState = useGameStore((s) => s.playerState);
  const setDoorState = useGameStore((s) => s.setDoorState);
  const setSpillState = useGameStore((s) => s.setSpillState);
  const setActivePrompt = useGameStore((s) => s.setActivePrompt);
  const setInteractionMeter = useGameStore((s) => s.setInteractionMeter);
  const setDialogueLine = useGameStore((s) => s.setDialogueLine);
  const setInterviewerMood = useGameStore((s) => s.setInterviewerMood);
  const triggerFailure = useGameStore((s) => s.triggerFailure);
  const completeStage = useGameStore((s) => s.completeStage);
  const tickTimer = useGameStore((s) => s.tickTimer);
  const adjustStats = useGameStore((s) => s.adjustStats);

  // Smooth inertial physics & biomechanical motion state ref (zero React lag!)
  const pRef = useRef({
    x: 0,
    z: 17.5,
    vx: 0,
    vz: 0,
    yaw: 0,
    prevYaw: 0,
    turnRate: 0,
    pitch: -0.05,
    walkSpeed: 0,
    walkPhase: 0,
    sitAmount: 0,
    stepTimer: 0,
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    keys: {},
    pullCount: 0,
    handshakeHold: 0,
    handshakeActive: false,
    shakeDone: false,
    resumeX: 0,
    resumeZ: 0.45,
    resumeRot: 0.14,
    resumeHeld: false,
    glassLift: 0,
    glassTilt: 0,
    sipProgress: 0,
    spilling: false,
    chairFallen: false,
    elevatorOpen: 0,
    standingDone: false,
    watchTimer: 5,
    sharmaWatch: false,
  });

  // 60fps direct motion bus passed into Alex Morgan's ArticulatedHuman rig
  const playerMotionRef = useRef({
    x: 0,
    z: 17.5,
    yaw: 0,
    walkSpeed: 0,
    turnRate: 0,
    sitAmount: 0,
    pose: 'idle',
    mood: 'neutral',
    stress: 18,
    armR: null,
    armL: null,
    headLook: [0, 0],
    gripR: 0.12,
    gripL: 0.12,
  });

  // Refs for visual meshes updated directly at 60fps
  const playerVisualRef = useRef();
  const resumeMeshRef = useRef();
  const glassMeshRef = useRef();
  const camTargetQuat = useRef(new THREE.Quaternion());
  const camLookPos = useRef(new THREE.Vector3());
  const camLookMatrix = useRef(new THREE.Matrix4());
  const camLookTarget = useRef(new THREE.Vector3());
  const fpHandsStateRef = useRef({ mouseX: 0, mouseY: 0, grip: 0, glassLift: 0, glassTilt: 0, walkSpeed: 0, walkPhase: 0, resumeX: 0, resumeZ: 0 });
  const [renderPose, setRenderPose] = useState({
    pos: [0, 0, 17.5],
    yaw: 0,
    sit: 0,
    walk: 0,
    chairFallen: false,
    elevatorOpen: 0,
    spilling: false,
    armR: null,
    gripR: 0,
    mood: 'nervous',
    sharmaWatch: false,
    sharmaArmR: null,
  });

  const resumeTexDry = useMemo(() => getResumeTexture(false), []);
  const resumeTexWet = useMemo(() => getResumeTexture(true), []);

  // Reset stage state whenever resetToken / stageIndex changes
  useEffect(() => {
    const s = useGameStore.getState();
    const stPos = s.playerPos;
    const p = pRef.current;
    p.x = stPos[0];
    p.z = stPos[2];
    p.vx = 0;
    p.vz = 0;
    p.yaw = s.playerYaw;
    p.prevYaw = s.playerYaw;
    p.turnRate = 0;
    p.walkPhase = 0;
    p.pitch = stageIndex === 5 ? -0.52 : stageIndex === 6 ? -0.22 : -0.06;
    p.walkSpeed = 0;
    p.sitAmount = stageIndex >= 5 && stageIndex <= 7 ? 1 : 0;
    if (stageIndex === 8) p.sitAmount = 1; // Level 9 begins seated!
    p.pullCount = 0;
    p.handshakeHold = 0;
    p.handshakeActive = false;
    p.shakeDone = false;
    p.resumeX = -0.05;
    p.resumeZ = 0.42;
    p.resumeRot = 0.16;
    p.resumeHeld = false;
    p.glassLift = 0;
    p.glassTilt = 0;
    p.sipProgress = 0;
    p.spilling = false;
    p.chairFallen = false;
    p.elevatorOpen = 0;
    p.standingDone = false;
    p.mouseX = 0;
    p.mouseY = 0;
    p.mouseDown = false;

    setSpillState({ resumeWet: false, laptopWet: false, puddleRadius: 0 });
    setDoorState({ entranceOpen: 0, room403Open: stageIndex >= 3 ? 1 : 0 });
    setInteractionMeter(null);
    setDialogueLine(null);

    if (stageIndex === 0) {
      setDialogueLine({ speaker: 'Receptionist', text: '“Just push the right door, dear. The right one.”' });
    } else if (stageIndex === 3) {
      setDialogueLine({ speaker: 'Mr. Sharma', text: '“Alex Morgan. Come in. Have a handshake like an adult.”' });
    } else if (stageIndex === 4) {
      setDialogueLine({ speaker: 'Ms. Meera', text: '“Please, have a seat right across from us.”' });
    } else if (stageIndex === 5) {
      setDialogueLine({ speaker: 'Ms. Meera', text: '“Could you slide your resume over? Careful near the water.”' });
    } else if (stageIndex === 6) {
      setDialogueLine({ speaker: 'Ms. Meera', text: '“You look… tense. Please have some water.”' });
    } else if (stageIndex === 8) {
      setDialogueLine({ speaker: 'Mr. Sharma', text: '“Thank you for coming. The elevator is down the corridor on the right.”' });
    }
  }, [resetToken, stageIndex]);

  // Keyboard & mouse listeners
  useEffect(() => {
    const onDown = (e) => {
      const code = e.code;
      pRef.current.keys[code] = true;
      if (code === 'KeyC' || code === 'KeyV') {
        useGameStore.getState().toggleCameraMode();
      }
      if (code === 'KeyQ') useGameStore.getState().setArmMode('left');
      if (code === 'KeyE') useGameStore.getState().setArmMode('right');
      if (code === 'KeyR' && useGameStore.getState().screen === 'playing') {
        useGameStore.getState().restartCurrentStage();
      }
      if (code === 'Escape') {
        const sc = useGameStore.getState().screen;
        if (sc === 'playing') useGameStore.getState().setScreen('paused');
        else if (sc === 'paused') useGameStore.getState().setScreen('playing');
      }
    };
    const onUp = (e) => {
      pRef.current.keys[e.code] = false;
      // Release check for Handshake (Stage 4!)
      if (e.code === 'MouseLeft') pRef.current.mouseDown = false;
    };
    const onMouseMove = (e) => {
      const rect = gl.domElement.getBoundingClientRect();
      pRef.current.mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pRef.current.mouseY = ((e.clientY - rect.top) / rect.height) * 2 - 1;

      const s = useGameStore.getState();
      if (s.screen === 'playing' && s.stageIndex !== 5 && s.stageIndex !== 6 && s.stageIndex !== 7) {
        if (e.buttons === 2 || document.pointerLockElement === gl.domElement) {
          pRef.current.yaw -= e.movementX * 0.003 * s.settings.mouseSensitivity;
          const signY = s.settings.invertY ? 1 : -1;
          pRef.current.pitch = THREE.MathUtils.clamp(
            pRef.current.pitch + e.movementY * 0.002 * s.settings.mouseSensitivity * signY,
            -0.55,
            0.45
          );
        }
      }
    };
    const onMouseDown = (e) => {
      if (e.button === 0) {
        pRef.current.mouseDown = true;
        handleStageClick();
      }
    };
    const onMouseUp = (e) => {
      if (e.button === 0) {
        pRef.current.mouseDown = false;
        handleStageRelease();
      }
    };
    const onContext = (e) => e.preventDefault();

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('mousemove', onMouseMove);
    gl.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    gl.domElement.addEventListener('contextmenu', onContext);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('mousemove', onMouseMove);
      gl.domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      gl.domElement.removeEventListener('contextmenu', onContext);
    };
  }, [gl]);

  const handleStageClick = () => {
    const s = useGameStore.getState();
    if (s.screen !== 'playing') return;
    const p = pRef.current;

    // Stage 1: Glass entrance door
    if (s.stageIndex === 0) {
      if (p.z < 18.0 && p.z > 15.8) {
        const tryingLeft = p.x < -0.25 || (Math.abs(p.x) <= 0.25 && p.mouseX < -0.1);
        if (tryingLeft) {
          p.pullCount += 1;
          audio.doorRattle();
          adjustStats({ stressDelta: 10, confidenceDelta: -5 });
          setDialogueLine({ speaker: 'Receptionist', text: '“That side is fixed. Push the right one.”' });
          if (p.pullCount >= 3) {
            audio.failBoom();
            triggerFailure('You pulled a fixed PUSH door three times.', 'The receptionist silently watched your entire struggle through crystal-clear glass.');
          }
        } else {
          audio.doorPush();
          setDoorState({ entranceOpen: 1 });
          setActivePrompt('Door opened! Walk through into the lobby.');
        }
      }
    }

    // Stage 2: Reception Sign-In & Badge Pickup (2-step tactile flow!)
    if (s.stageIndex === 1) {
      if (badgeReady) {
        audio.successChime();
        onPickupBadge?.();
      } else if (p.z < 14.8) {
        audio.uiClick();
        onOpenSignature?.();
      }
    }

    // Stage 3: Corridor Doors
    if (s.stageIndex === 2) {
      if (p.x < -3.0 && Math.abs(p.z - 6.2) < 1.6) {
        audio.failBoom();
        triggerFailure('You barged into the CEO’s Q4 earnings call.', 'Twelve board members turned in unison. Nobody invited you back.');
      } else if (p.x < -3.0 && Math.abs(p.z - 9.2) < 1.6) {
        audio.failBoom();
        triggerFailure('Wrong meeting room.', 'HR Operations was mid-layoff review. It got very quiet.');
      } else if (Math.abs(p.x) < 1.3 && p.z < 5.0) {
        audio.doorPush();
        setDoorState({ room403Open: 1 });
        audio.successChime();
        completeStage(92, 'Found Room 403 without disturbing a single VP.');
      }
    }

    // Stage 4: Handshake start or Slap check!
    if (s.stageIndex === 3 && !p.shakeDone) {
      const aimDist = Math.hypot(p.mouseX + 0.05, p.mouseY - 0.05);
      if (p.mouseY < -0.32 || p.mouseX < -0.46) {
        audio.slap();
        triggerFailure('You swung too hard and slapped the Senior Executive.', 'Mr. Sharma blinked slowly. His glasses stayed on. Your career did not.');
        return;
      }
      if (aimDist > 0.42) {
        audio.handshakeClap();
        adjustStats({ stressDelta: 12 });
        setInterviewerMood({ sharma: 'skeptical' });
        setDialogueLine({ speaker: 'Mr. Sharma', text: '“You just grabbed empty air. Aim for my actual hand.”' });
        return;
      }
      audio.handshakeClap();
      p.handshakeActive = true;
      p.handshakeHold = 0;
    }

    // Stage 6: Resume pickup / place
    if (s.stageIndex === 5) {
      if (!p.resumeHeld) {
        audio.paperRustle();
        p.resumeHeld = true;
      } else {
        // Placing resume!
        if (Math.abs(p.resumeRot) > 0.45) {
          audio.failBoom();
          triggerFailure('You handed Ms. Meera a sideways resume.', 'She tilted her head 90 degrees and silently questioned your degree.');
          return;
        }
        if (p.resumeZ < 0.02 && Math.abs(p.resumeX - 0.0) < 0.45) {
          audio.successChime();
          const score = Math.round(96 - Math.abs(p.resumeRot) * 50 - Math.abs(p.resumeX) * 20);
          completeStage(score, 'Crisp, dry, upright resume delivery.');
        } else {
          adjustStats({ stressDelta: 8 });
          setDialogueLine({ speaker: 'Ms. Meera', text: '“Slide it closer to the gold tray in front of me, please.”' });
        }
      }
    }

    // Stage 9: Elevator Call button
    if (s.stageIndex === 8 && p.x > 3.2 && Math.abs(p.z - 7.4) < 1.8) {
      audio.elevatorDing();
      p.elevatorOpen = 1;
      setTimeout(() => {
        completeStage(94, 'Clean exit! Didn’t even hit the clear glass wall.');
      }, 650);
    }
  };

  const handleStageRelease = () => {
    const s = useGameStore.getState();
    const p = pRef.current;
    if (s.stageIndex === 3 && p.handshakeActive && !p.shakeDone) {
      p.handshakeActive = false;
      const t = p.handshakeHold;
      setInteractionMeter(null);
      if (t < 1.1) {
        audio.failBoom();
        triggerFailure('You grazed his fingertips and panicked away.', 'Mr. Sharma wiped his palm on his trousers.');
      } else if (t > 3.1) {
        audio.failBoom();
        triggerFailure('You shook his hand for way too long.', 'Ms. Meera eventually had to whisper “Alex, let go.”');
      } else {
        p.shakeDone = true;
        audio.successChime();
        const ideal = 2.1;
        const score = Math.round(98 - Math.abs(t - ideal) * 18);
        setInterviewerMood({ sharma: 'impressed', meera: 'impressed' });
        completeStage(score, `Firm, balanced ${t.toFixed(1)}s handshake.`);
      }
    }
  };

  // Main real-time loop
  useFrame((state, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const s = useGameStore.getState();
    const p = pRef.current;
    const t = state.clock.elapsedTime;

    // 1. Live Showcase Cameras for Main Menu & Customization
    if (s.screen === 'menu' || s.screen === 'levels' || s.screen === 'settings') {
      camera.position.set(
        Math.sin(t * 0.16) * 2.4,
        1.78 + Math.sin(t * 0.25) * 0.08,
        2.95 + Math.cos(t * 0.16) * 0.55
      );
      camera.lookAt(0, 1.15, -0.5);
      return;
    }

    if (s.screen === 'customize') {
      camera.position.set(
        Math.sin(t * 0.35) * 0.9,
        1.35,
        1.95
      );
      camera.lookAt(-0.55, 1.08, 0);
      return;
    }

    // 2. Active Playing Logic
    if (s.screen === 'playing') {
      tickTimer(dt);

      // Mr. Sharma occasionally checks his watch impatiently
      p.watchTimer -= dt;
      if (p.watchTimer <= 0) {
        p.sharmaWatch = !p.sharmaWatch;
        p.watchTimer = p.sharmaWatch ? 2.2 : 5.5 + Math.random() * 4;
      }

      // Smooth inertial WASD acceleration & deceleration (zero robotic snapping!)
      const canMove = [0, 1, 2, 4, 8].includes(s.stageIndex) && (s.stageIndex !== 8 || p.standingDone);
      let moveF = 0;
      let moveR = 0;
      if (canMove) {
        if (p.keys['KeyW'] || p.keys['ArrowUp']) moveF += 1;
        if (p.keys['KeyS'] || p.keys['ArrowDown']) moveF -= 1;
        if (p.keys['KeyD'] || p.keys['ArrowRight']) moveR += 1;
        if (p.keys['KeyA'] || p.keys['ArrowLeft']) moveR -= 1;
      }

      // Track angular turn velocity so character performs pivot steps when turning in place!
      if (s.stageIndex === 4) {
        if (p.keys['KeyQ']) p.yaw += dt * 1.9;
        if (p.keys['KeyE']) p.yaw -= dt * 1.9;
      }
      const dYaw = Math.atan2(Math.sin(p.yaw - p.prevYaw), Math.cos(p.yaw - p.prevYaw));
      p.turnRate = THREE.MathUtils.lerp(p.turnRate, dt > 0.001 ? dYaw / dt : 0, Math.min(1, dt * 10));
      p.prevYaw = p.yaw;

      const targetMaxSpeed = p.keys['ShiftLeft'] ? 1.2 : 2.35;
      const mag = Math.hypot(moveF, moveR);
      let targetVx = 0;
      let targetVz = 0;
      if (mag > 0.01) {
        const nf = moveF / mag;
        const nr = moveR / mag;
        const sinY = Math.sin(p.yaw);
        const cosY = Math.cos(p.yaw);
        targetVx = (-sinY * nf + cosY * nr) * targetMaxSpeed;
        targetVz = (-cosY * nf - sinY * nr) * targetMaxSpeed;
      }

      // Realistic human acceleration vs braking inertia
      const accelLambda = mag > 0.01 ? 7.2 : 9.8;
      p.vx = THREE.MathUtils.lerp(p.vx, targetVx, 1 - Math.exp(-accelLambda * dt));
      p.vz = THREE.MathUtils.lerp(p.vz, targetVz, 1 - Math.exp(-accelLambda * dt));
      const actualSpeed = Math.hypot(p.vx, p.vz);

      if (actualSpeed > 0.025) {
        const nx = p.x + p.vx * dt;
        const nz = p.z + p.vz * dt;

        // Basic room boundary clamps
        let clampedX = THREE.MathUtils.clamp(nx, -4.8, 4.8);
        let clampedZ = THREE.MathUtils.clamp(nz, 1.0, 18.6);

        // STAGE 1: Glass entrance collision & walk-through
        if (s.stageIndex === 0) {
          if (clampedZ < 16.25 && s.doorState.entranceOpen < 0.5) {
            audio.glassBonk();
            triggerFailure('You walked straight into the glass.', 'Leave a forehead print next time so HR knows you arrived.');
            return;
          }
          if (clampedZ < 14.7 && s.doorState.entranceOpen > 0.5) {
            audio.successChime();
            completeStage(93, 'Clean push-door entry. Zero glass prints.');
            return;
          }
        }

        // STAGE 9: Clear glass wall trap right before elevator lobby (x 2.6..5.2, z 5.6)!
        if (s.stageIndex === 8 && clampedX > 2.55 && Math.abs(clampedZ - 5.6) < 0.42 && p.z > 5.8) {
          audio.glassBonk();
          triggerFailure('You strode out with supreme confidence into a clear glass wall.', 'Mr. Sharma, Ms. Meera, and Mr. Daniel all heard the thud.');
          return;
        }

        p.x = clampedX;
        p.z = clampedZ;
        p.walkSpeed = actualSpeed;
        const strideLen = 0.72 + Math.min(0.4, actualSpeed * 0.15);
        p.walkPhase += (actualSpeed / strideLen) * Math.PI * dt;
        p.stepTimer -= dt;
        if (p.stepTimer <= 0 && actualSpeed > 0.35) {
          audio.footstep();
          p.stepTimer = Math.max(0.32, Math.min(0.68, strideLen / actualSpeed));
        }
      } else {
        p.walkSpeed = 0;
        p.vx = 0;
        p.vz = 0;
      }

      // STAGE-SPECIFIC LIVE UPDATES
      if (s.stageIndex === 0) {
        if (p.z < 17.5 && p.x >= 0) setActivePrompt('Click LMB on the RIGHT door handle to PUSH');
        else if (p.z < 17.5 && p.x < 0) setActivePrompt('Careful: LEFT door is fixed!');
        else setActivePrompt('Walk forward to the glass entrance');
      }

      if (s.stageIndex === 1) {
        setActivePrompt(
          badgeReady
            ? 'Click LMB to pick up your glowing gold Visitor Badge!'
            : p.z < 14.8
            ? 'Click LMB to open Visitor Sign-In Tablet'
            : 'Walk up to the marble reception counter'
        );
      }

      if (s.stageIndex === 2) {
        if (p.x < -3.0 && Math.abs(p.z - 6.2) < 1.8) setActivePrompt('LMB — Open Room 401 (CEO Suite?)');
        else if (p.x < -3.0 && Math.abs(p.z - 9.2) < 1.8) setActivePrompt('LMB — Open Room 402 (HR Ops?)');
        else if (Math.abs(p.x) < 1.4 && p.z < 5.4) setActivePrompt('LMB — Open Room 403 (Interview Room)');
        else setActivePrompt('Check room signs carefully & walk to Room 403');
      }

      // STAGE 4: Handshake live timer
      if (s.stageIndex === 3 && !p.shakeDone) {
        if (p.handshakeActive) {
          p.handshakeHold += dt;
          setInteractionMeter({
            label: `HOLDING HAND: ${p.handshakeHold.toFixed(1)}s — RELEASE IN GOLD WINDOW`,
            value: Math.min(1, p.handshakeHold / 3.4),
            sweetMin: 1.2 / 3.4,
            sweetMax: 3.0 / 3.4,
          });
          setActivePrompt('Release LMB inside the gold sweet spot (1.2s–3.0s)');
          if (p.handshakeHold > 3.8) {
            p.handshakeActive = false;
            audio.failBoom();
            triggerFailure('You held his hand for 4 awkward seconds.', 'Nobody knew how to disconnect.');
          }
        } else {
          const aimed = Math.hypot(p.mouseX + 0.05, p.mouseY - 0.05) < 0.36;
          setActivePrompt(aimed ? 'HOLD LMB to Shake Hands!' : 'Aim Mouse at Mr. Sharma’s extended hand (Avoid Slap!)');
        }
      }

      // STAGE 5: Sit Down carefully on the candidate chair
      if (s.stageIndex === 4) {
        const distChair = Math.hypot(p.x - 0, p.z - 1.38);
        const angleErr = Math.abs(Math.atan2(Math.sin(p.yaw), Math.cos(p.yaw)));
        const aligned = distChair < 0.42 && angleErr < 0.48;
        setActivePrompt(
          aligned
            ? 'ALIGNED! Hold SPACE to lower yourself slowly onto the chair'
            : `Align over gold ring (${distChair.toFixed(2)}m) · Q/E face interviewers`
        );
        if (p.keys['Space']) {
          p.sitAmount = Math.min(1, p.sitAmount + dt * 1.1);
          setInteractionMeter({
            label: 'LOWERING ONTO CHAIR…',
            value: p.sitAmount,
            sweetMin: 0.78,
            sweetMax: 1.0,
          });
          if (p.sitAmount >= 0.96) {
            if (!aligned) {
              audio.chairSqueak();
              audio.failBoom();
              p.chairFallen = true;
              triggerFailure(
                distChair >= 0.42 ? 'You missed the chair completely.' : 'You sat sideways and launched off the swivel chair.',
                'All three interviewers stared in total silence for four full seconds.',
                'falling'
              );
              return;
            }
            audio.chairSqueak();
            audio.successChime();
            const score = Math.round(98 - distChair * 45 - angleErr * 28);
            completeStage(score, 'Actually sat on a chair like a functioning adult.');
          }
        } else {
          p.sitAmount = Math.max(0, p.sitAmount - dt * 1.8);
          setInteractionMeter(null);
        }
      }

      // STAGE 6: Resume Disaster
      if (s.stageIndex === 5) {
        if (p.resumeHeld) {
          p.resumeX = THREE.MathUtils.clamp(p.mouseX * 0.95, -0.85, 0.85);
          p.resumeZ = THREE.MathUtils.clamp(0.48 + p.mouseY * 0.62, -0.25, 0.58);
          if (p.keys['KeyQ']) p.resumeRot += dt * 1.5;
          if (p.keys['KeyE']) p.resumeRot -= dt * 1.5;
          setActivePrompt('Move Mouse to Gold Tray · Q/E Rotate Straight · LMB Place');
          // Water jug collision!
          if (Math.hypot(p.resumeX - (-0.42), p.resumeZ - (-0.08)) < 0.22) {
            audio.waterSplash();
            setSpillState({ resumeWet: true, puddleRadius: 0.34 });
            p.spilling = true;
            triggerFailure('Your resume slid straight into the water jug.', 'Your GPA literally dissolved into blue ink.');
            return;
          }
          // Right glass collision
          if (Math.hypot(p.resumeX - 0.38, p.resumeZ - (-0.12)) < 0.16) {
            audio.glassClink();
            audio.waterSplash();
            setSpillState({ resumeWet: true, puddleRadius: 0.3 });
            p.spilling = true;
            triggerFailure('You knocked over a water glass while passing your resume.', 'A silent tear rolled down Ms. Meera’s notepad.');
            return;
          }
        } else {
          setActivePrompt('Click LMB to grab your printed resume');
        }
      }

      // STAGE 7: Drink Water
      if (s.stageIndex === 6) {
        if (p.mouseDown) {
          p.glassLift = Math.min(1, p.glassLift + dt * 1.9);
          // Tilt controlled by vertical mouse OR W/S
          let targetTilt = THREE.MathUtils.clamp((0.35 - p.mouseY) * 0.72, 0, 1.05);
          if (p.keys['KeyW']) targetTilt = Math.min(1.05, p.glassTilt + dt * 0.85);
          if (p.keys['KeyS']) targetTilt = Math.max(0, p.glassTilt - dt * 0.85);
          p.glassTilt = THREE.MathUtils.lerp(p.glassTilt, targetTilt, dt * 6);

          setInteractionMeter({
            label: `GLASS TILT (${Math.round(p.glassTilt * 100)}%) — DRINK IN GOLD ZONE`,
            value: p.glassTilt,
            sweetMin: 0.38,
            sweetMax: 0.66,
          });

          if (p.glassTilt > 0.82) {
            p.spilling = true;
            audio.waterSplash();
            setSpillState({ laptopWet: true, resumeWet: true, puddleRadius: 0.42 });
            triggerFailure('You poured water directly onto Mr. Daniel’s laptop.', 'It fizzled, blue-screened, and displayed “CRITICAL: LIQUID DETECTED.”');
            return;
          }
          if (p.glassTilt >= 0.38 && p.glassTilt <= 0.66 && p.glassLift > 0.65) {
            p.sipProgress = Math.min(1, p.sipProgress + dt * 0.55);
            if (Math.random() < dt * 2.5) audio.waterSip();
          }
          setActivePrompt(
            p.sipProgress >= 1
              ? 'Hydrated! Release LMB to set glass down cleanly!'
              : `Drinking… ${Math.round(p.sipProgress * 100)}% (Keep tilt inside gold zone!)`
          );
        } else {
          p.glassLift = Math.max(0, p.glassLift - dt * 2.4);
          p.glassTilt = THREE.MathUtils.lerp(p.glassTilt, 0, dt * 6);
          if (p.sipProgress >= 1 && p.glassLift < 0.08) {
            audio.glassClink();
            audio.successChime();
            completeStage(95, 'Graceful, bone-dry hydration.');
            return;
          }
          setInteractionMeter(null);
          setActivePrompt('HOLD LMB to lift glass · Tilt gently with Mouse or W/S to drink');
        }
      }

      // STAGE 9: Stand up & Exit
      if (s.stageIndex === 8) {
        if (!p.standingDone) {
          setActivePrompt('Press SPACE to stand up cleanly from your chair');
          if (p.keys['Space']) {
            p.standingDone = true;
            p.sitAmount = 0;
            audio.chairSqueak();
            setDialogueLine({ speaker: 'Elevator', text: 'Go through Door 403 → Right down the corridor to the Elevator.' });
          }
        } else if (p.x > 3.1 && Math.abs(p.z - 7.4) < 2.2) {
          setActivePrompt('Click LMB to press the gold Elevator CALL button!');
        } else {
          setActivePrompt('Walk out Door 403 → Turn RIGHT to the Elevator (Watch for clear glass!)');
        }
      }
    }

    // 3. Hybrid Camera System (Smooth First-Person vs Third-Person)
    if (s.screen === 'playing' || s.screen === 'failed' || s.screen === 'stageClear') {
      const eyeY = 1.56 - p.sitAmount * 0.34;
      const desiredPos = new THREE.Vector3();
      const lookTarget = new THREE.Vector3();

      if (s.stageIndex === 3) {
        // Handshake cinematic close-up facing Mr. Sharma
        desiredPos.set(0.32, 1.48, 0.72);
        lookTarget.set(-0.62, 1.24, -1.05);
      } else if (s.stageIndex === 5) {
        // Overhead precision table view for Resume
        desiredPos.set(0, 1.72, 1.28);
        lookTarget.set(0, 0.78, -0.05);
      } else if (s.stageIndex === 6) {
        // First-person water glass focus
        desiredPos.set(0.08, 1.28, 1.18);
        lookTarget.set(0.08, 0.96, -0.18);
      } else if (s.stageIndex === 7) {
        // Dramatic cinematic panel interview framing
        desiredPos.set(Math.sin(t * 0.25) * 0.16, 1.38, 1.35);
        lookTarget.set(0, 1.2, -1.25);
      } else if (cameraMode === 'first') {
        desiredPos.set(p.x, eyeY, p.z);
        lookTarget.set(
          p.x - Math.sin(p.yaw) * 4,
          eyeY + Math.sin(p.pitch) * 3,
          p.z - Math.cos(p.yaw) * 4
        );
      } else {
        // Third-person smooth follow
        desiredPos.set(
          p.x + Math.sin(p.yaw) * 2.55,
          1.78 - p.sitAmount * 0.18,
          p.z + Math.cos(p.yaw) * 2.55
        );
        lookTarget.set(p.x, 1.15 - p.sitAmount * 0.2, p.z - Math.cos(p.yaw) * 0.8);
      }

      camera.position.lerp(desiredPos, 1 - Math.exp(-7.5 * dt));

      // Restrained natural walking head-bob & lateral weight sway in FP mode
      if (cameraMode === 'first' && p.walkSpeed > 0.15 && [0, 1, 2, 8].includes(s.stageIndex)) {
        const bobScale = Math.min(1, p.walkSpeed / 2.2);
        camera.position.y += Math.abs(Math.sin(p.walkPhase)) * 0.012 * bobScale;
        camera.position.x += Math.cos(p.walkPhase) * 0.008 * bobScale;
      }

      // Smooth quaternion slerp instead of hard snap lookAt (seamless FP <-> TP transitions!)
      camLookPos.current.copy(camera.position);
      camLookMatrix.current.lookAt(camLookPos.current, lookTarget, camera.up);
      camTargetQuat.current.setFromRotationMatrix(camLookMatrix.current);
      camera.quaternion.slerp(camTargetQuat.current, 1 - Math.exp(-9.0 * dt));
    }

    // 4. Direct updates for Resume, Drinking Glass, FP Hands & Alex's 60fps MotionBus!
    fpHandsStateRef.current.mouseX = p.mouseX;
    fpHandsStateRef.current.mouseY = p.mouseY;
    fpHandsStateRef.current.grip = p.handshakeActive || p.mouseDown ? 0.95 : 0.1;
    fpHandsStateRef.current.glassLift = p.glassLift;
    fpHandsStateRef.current.glassTilt = p.glassTilt;
    fpHandsStateRef.current.walkSpeed = p.walkSpeed;
    fpHandsStateRef.current.walkPhase = p.walkPhase;

    // Update Alex Morgan's direct 60fps motion ref (zero React frame jitter!)
    const stressMood = s.screen === 'failed' ? 'embarrassed' : stress > 62 ? 'nervous' : stress < 22 ? 'confident' : 'neutral';
    const pm = playerMotionRef.current;
    pm.x = s.screen === 'customize' ? 0.15 : p.x;
    pm.z = s.screen === 'customize' ? 0 : p.z;
    pm.yaw = s.screen === 'customize' ? (0.25 - Math.PI) : p.yaw;
    pm.walkSpeed = s.screen === 'customize' ? 0 : p.walkSpeed;
    pm.turnRate = s.screen === 'customize' ? 0 : p.turnRate;
    pm.sitAmount = s.screen === 'customize' ? 0 : p.sitAmount;
    pm.pose = s.playerState;
    pm.mood = stressMood;
    pm.stress = stress;
    pm.gripR = p.handshakeActive || p.mouseDown ? 0.95 : 0.14;
    pm.headLook = s.stageIndex === 7
      ? [p.mouseX * 0.25, p.mouseY * 0.18]
      : s.stageIndex === 6 && p.glassLift > 0.3
      ? [0, -p.glassTilt * 0.38] // Head subtly tilts back naturally when drinking!
      : [0, 0];
    pm.armR =
      s.stageIndex === 3
        ? { rx: -1.12 + p.mouseY * 0.42, rz: p.mouseX * 0.36, elbow: -0.35 + (p.handshakeActive ? Math.sin(t * 13) * 0.16 : 0), wristZ: 0.72 }
        : s.stageIndex === 6 && p.mouseDown
        ? { rx: -1.08 - p.glassLift * 0.35, rz: -0.05, elbow: -0.65 - p.glassTilt * 0.5 }
        : null;

    if (resumeMeshRef.current) {
      resumeMeshRef.current.position.set(p.resumeX, p.resumeHeld ? 0.82 : 0.78, p.resumeZ);
      resumeMeshRef.current.rotation.set(-Math.PI / 2, 0, p.resumeRot);
    }
    if (glassMeshRef.current) {
      glassMeshRef.current.position.set(0.18, 0.835 + p.glassLift * 0.34, 0.28 + p.glassLift * 0.26);
      glassMeshRef.current.rotation.set(p.glassTilt * 1.15, 0, 0);
    }

    // 5. Sync discrete state flags only (continuous transforms run directly at 60fps via playerMotionRef!)
    setRenderPose((prev) => {
      const nextSharArm = s.stageIndex === 3 ? { rx: -1.12, ry: 0, rz: -0.05, elbow: -0.35, wristZ: -0.72 } : null;
      if (
        prev.chairFallen === p.chairFallen &&
        prev.elevatorOpen === p.elevatorOpen &&
        prev.spilling === p.spilling &&
        prev.sharmaWatch === p.sharmaWatch &&
        prev.mood === stressMood &&
        Boolean(prev.sharmaArmR) === Boolean(nextSharArm)
      ) {
        return prev;
      }
      return {
        ...prev,
        chairFallen: p.chairFallen,
        elevatorOpen: p.elevatorOpen,
        spilling: p.spilling,
        mood: stressMood,
        sharmaWatch: p.sharmaWatch,
        sharmaArmR: nextSharArm,
      };
    });
  });

  // Resolve candidate customization hex colors
  const cSkin = getColorById(SKIN_TONES, customization.skinTone);
  const cHair = getColorById(HAIR_COLORS, customization.hairColor);
  const cShirt = getColorById(SHIRT_COLORS, customization.shirtColor);
  const cTrousers = getColorById(TROUSER_COLORS, customization.trouserColor);
  const cShoes = getColorById(SHOE_COLORS, customization.shoeColor);

  const showCandidateInWorld =
    screen === 'customize' || screen === 'menu' || cameraMode === 'third' || screen === 'failed' || stageIndex === 4;

  const candidatePos = screen === 'customize' ? [0.15, 0, 0] : renderPose.pos;
  const candidateRotY = screen === 'customize' ? 0.25 : renderPose.yaw + Math.PI;

  return (
    <>
      <color attach="background" args={['#D7DCE2']} />
      <fog attach="fog" args={['#DCE1E8', 18, 42]} />

      {/* Cinematic Luxury Architectural Lighting */}
      <ambientLight intensity={0.48} color="#F2EFEA" />
      <directionalLight
        position={[4, 7.5, -6]}
        intensity={2.2}
        color="#FFEAD0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      <pointLight position={[0, 3.1, 1.2]} intensity={1.3} color="#FFF6E8" distance={10} />
      <pointLight position={[0, 3.1, 9]} intensity={1.1} color="#EDF2F8" distance={12} />
      <pointLight position={[0, 3.1, 15]} intensity={1.2} color="#FFF6EA" distance={12} />
      <Environment preset="city" environmentIntensity={0.45} />
      <ContactShadows position={[0, 0.01, 2]} opacity={0.35} scale={20} blur={2} far={4} />

      {/* Luxury Corporate HQ Environment */}
      <OfficeWorld
        entranceDoorOpen={doorState.entranceOpen}
        room403DoorOpen={doorState.room403Open}
        elevatorOpen={renderPose.elevatorOpen}
        highlightChair={stageIndex === 4 && screen === 'playing'}
        chairFallen={renderPose.chairFallen}
        laptopWet={spillState.laptopWet}
        puddleRadius={spillState.puddleRadius}
        showDoorHints={stageIndex === 0}
        activeStage={screen === 'playing' ? stageIndex : -1}
        badgeReady={badgeReady}
      />

      {/* Patrolling Background Employee in the Corridor */}
      <CorridorEmployee />

      {/* Stage 4 Glowing 3D Handshake Target Ring on Mr. Sharma's extended palm */}
      {screen === 'playing' && stageIndex === 3 && (
        <mesh position={[-0.78, 1.18, -0.58]}>
          <ringGeometry args={[0.095, 0.13, 28]} />
          <meshBasicMaterial color="#E6C97A" transparent opacity={0.92} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* First-Person Articulated Hands & Wristwatch */}
      <FirstPersonHands
        visible={
          screen === 'playing' &&
          (stageIndex === 3 || stageIndex === 5 || stageIndex === 6 || (cameraMode === 'first' && stageIndex !== 4 && stageIndex !== 7))
        }
        skinColor={cSkin}
        shirtColor={cShirt}
        watch={customization.watch}
        stress={stress}
        mode={
          stageIndex === 0 ? 'door' :
          stageIndex === 3 ? 'handshake' :
          stageIndex === 5 ? 'resume' :
          stageIndex === 6 ? 'water' : 'idle'
        }
        stateRef={fpHandsStateRef}
      />

      {/* Printed Resume Sheet (Stage 6 interactive!) */}
      <mesh ref={resumeMeshRef} position={[-0.05, 0.78, 0.42]} rotation={[-Math.PI / 2, 0, 0.16]} castShadow receiveShadow>
        <planeGeometry args={[0.24, 0.31]} />
        <meshStandardMaterial
          map={spillState.resumeWet ? resumeTexWet : resumeTexDry}
          roughness={0.85}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Ms. Meera's Gold Resume Target Tray on Stage 6 */}
      {stageIndex === 5 && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.778, -0.15]}>
          <ringGeometry args={[0.16, 0.21, 32]} />
          <meshBasicMaterial color="#C8A96B" transparent opacity={0.9} />
        </mesh>
      )}

      {/* Candidate Water Glass (Stage 7 interactive!) */}
      <group ref={glassMeshRef} position={[0.18, 0.835, 0.28]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.038, 0.033, 0.125, 18]} />
          <meshPhysicalMaterial color="#DCECF8" transparent opacity={0.44} roughness={0.04} metalness={0.06} />
        </mesh>
        <mesh position={[0, -0.015, 0]}>
          <cylinderGeometry args={[0.033, 0.03, 0.078, 16]} />
          <meshPhysicalMaterial color="#7EB8E8" transparent opacity={0.62} roughness={0.06} />
        </mesh>
      </group>
      <SpillParticles active={renderPose.spilling} />

      {/* ===== THE CANDIDATE (Alex Morgan) ===== */}
      {showCandidateInWorld && (
        <group ref={playerVisualRef}>
          <SmartCharacter
            modelName="alex"
            motionRef={playerMotionRef}
            position={candidatePos}
            rotation={[0, candidateRotY, 0]}
            skinColor={cSkin}
            hairColor={cHair}
            hairStyle={customization.hairStyle}
            facialHair={customization.facialHair}
            eyeColor={customization.eyeColor}
            shirtColor={cShirt}
            trouserColor={cTrousers}
            shoeColor={cShoes}
            glasses={customization.glasses}
            watch={customization.watch}
            stress={stress}
            mood={renderPose.mood}
            pose={playerState}
            sitAmount={screen === 'customize' ? 0 : renderPose.sit}
            walkSpeed={screen === 'customize' ? 0 : renderPose.walk}
            rightArmTarget={renderPose.armR}
            handGripR={renderPose.gripR}
          />
        </group>
      )}

      {/* ===== INTERVIEWER 1: MR. SHARMA (Strict Senior Executive, Left) ===== */}
      <SmartCharacter
        modelName="interviewer-sharma"
        position={[-1.08, 0, -1.26]}
        rotation={[0, 0.18, 0]}
        skinColor="#B68462"
        hairColor="#181718"
        hairStyle="slicked"
        templeGrey
        facialHair="clean"
        eyeColor="#2A1D15"
        shirtColor="#EEF0F3"
        jacketColor="#24272D"
        tieColor="#5A1F24"
        trouserColor="#1F2228"
        shoeColor="#181615"
        watch
        behavior="sharma"
        mood={interviewerMood.sharma}
        sitAmount={stageIndex === 3 ? 0 : 1}
        checkingWatch={renderPose.sharmaWatch && stageIndex !== 3}
        rightArmTarget={renderPose.sharmaArmR}
        headLook={[stageIndex === 3 ? 0.18 : 0.14, 0]}
      />

      {/* ===== INTERVIEWER 2: MS. MEERA (HR Manager, Center) ===== */}
      <SmartCharacter
        modelName="interviewer-meera"
        position={[0, 0, -1.26]}
        rotation={[0, 0, 0]}
        female
        skinColor="#C99674"
        hairColor="#1E1714"
        hairStyle="bob"
        facialHair="clean"
        eyeColor="#3B2618"
        shirtColor="#ECE7DF"
        jacketColor="#1E2D45"
        trouserColor="#1A263A"
        shoeColor="#1C1918"
        watch={false}
        behavior="meera"
        mood={interviewerMood.meera}
        sitAmount={1}
        scale={0.95}
      />

      {/* ===== INTERVIEWER 3: MR. DANIEL (Silent Tech Observer, Right) ===== */}
      <SmartCharacter
        modelName="interviewer-daniel"
        position={[1.08, 0, -1.26]}
        rotation={[0, -0.2, 0]}
        skinColor="#E0BDA6"
        hairColor="#2F231B"
        hairStyle="textured"
        facialHair="trimmed"
        eyeColor="#4C5F6E"
        shirtColor="#DDE4EC"
        jacketColor="#1C2536"
        tieColor="#2E4A66"
        trouserColor="#1A2230"
        shoeColor="#2E1E16"
        glasses
        watch
        behavior="daniel"
        mood={interviewerMood.daniel}
        sitAmount={1}
        headLook={[-0.14, interviewerMood.daniel === 'writing' ? 0.2 : 0]}
      />

      {/* ===== RECEPTIONIST (Seated behind Marble Counter) ===== */}
      <SmartCharacter
        position={[-0.65, 0, 11.8]}
        rotation={[0, 0, 0]}
        female
        skinColor="#D6AD92"
        hairColor="#2B1D16"
        hairStyle="bob"
        shirtColor="#E8ECEF"
        jacketColor="#2B3240"
        trouserColor="#222630"
        behavior="receptionist"
        mood={stageIndex === 0 ? 'skeptical' : 'neutral'}
        sitAmount={1}
        scale={0.95}
      />
    </>
  );
}
