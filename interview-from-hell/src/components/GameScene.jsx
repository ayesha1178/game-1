import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment } from '@react-three/drei';
import * as THREE from 'three';
import OfficeWorld from '../environments/OfficeWorld';
import SmartCharacter from '../characters/SmartCharacter';
import FirstPersonHands from './FirstPersonHands';
import { useGameStore } from '../systems/useGameStore';
import { audio } from '../systems/AudioManager';
import {
  EYE_COLORS,
  FACE_PRESETS,
  HAIR_COLORS,
  SHIRT_COLORS,
  SHOE_COLORS,
  SKIN_TONES,
  TROUSER_COLORS,
  getColorById,
  getPresetById,
} from '../data/customization';
import { checkInteractionReach, resolvePlayerCollisions } from '../physics/worldColliders';

/** Patrolling background employee moving smoothly across the bright glass corridor */
function CorridorEmployee({ empPosRef }) {
  const empRef = useRef({
    x: 0, z: 8.2, yaw: -Math.PI / 2, walkSpeed: 1.0, turnRate: 0, sitAmount: 0,
    pose: 'idle', mood: 'neutral', stress: 0, armR: null, armL: null, headLook: [0, 0], gripR: 0.14, gripL: 0.14,
  });
  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const t = clock.elapsedTime * 0.34;
    const x = Math.sin(t) * 3.1;
    const vx = Math.cos(t) * 3.1 * 0.34;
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
    if (empPosRef) { empPosRef.current.x = x; empPosRef.current.z = 8.2; }
  });
  return (
    <SmartCharacter
      motionRef={empRef}
      skinColor="#C4936F"
      hairColor="#1E1714"
      hairStyle="slicked"
      shirtColor="#E8ECEF"
      jacketColor="#242C38"
      trouserColor="#1D222B"
    />
  );
}

/**
 * Redesigned 5-Chapter Realistic Corporate Simulation Scene.
 * Matches the bright sheer-curtain sunlit boardroom aesthetic with full physics collisions,
 * smooth inertial movement, quaternion camera transitions, and live customization preview.
 */
export default function GameScene({ onOpenCheckIn }) {
  const { camera, gl } = useThree();
  const screen = useGameStore((s) => s.screen);
  const chapterIndex = useGameStore((s) => s.chapterIndex);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const stress = useGameStore((s) => s.stress);
  const customization = useGameStore((s) => s.customization);
  const resetToken = useGameStore((s) => s.resetToken);
  const interviewerMood = useGameStore((s) => s.interviewerMood);
  const doorState = useGameStore((s) => s.doorState);
  const badgeCollected = useGameStore((s) => s.badgeCollected);
  const setDoorState = useGameStore((s) => s.setDoorState);
  const setActivePrompt = useGameStore((s) => s.setActivePrompt);
  const setDialogueLine = useGameStore((s) => s.setDialogueLine);
  const completeChapter = useGameStore((s) => s.completeChapter);
  const tickTimer = useGameStore((s) => s.tickTimer);

  const pRef = useRef({
    x: 0, z: 17.6, vx: 0, vz: 0, yaw: 0, prevYaw: 0, turnRate: 0, pitch: -0.05,
    walkSpeed: 0, walkPhase: 0, sitAmount: 0, stepTimer: 0, keys: {},
    mouseX: 0, mouseY: 0, standingDone: false, farewellDone: false,
  });

  const playerMotionRef = useRef({
    x: 0, z: 17.6, yaw: 0, walkSpeed: 0, turnRate: 0, sitAmount: 0,
    pose: 'idle', mood: 'neutral', stress: 22, armR: null, armL: null, headLook: [0, 0], gripR: 0.14, gripL: 0.14,
  });

  const empPosRef = useRef({ x: 0, z: 8.2 });
  const fpHandsRef = useRef({ mouseX: 0, mouseY: 0, grip: 0, glassLift: 0, glassTilt: 0, walkSpeed: 0, walkPhase: 0 });
  const camQuat = useRef(new THREE.Quaternion());
  const camMat = useRef(new THREE.Matrix4());
  const lastPromptRef = useRef('');
  const cbRef = useRef({ onOpenCheckIn });
  cbRef.current = { onOpenCheckIn };

  const emitPrompt = (txt) => {
    if (lastPromptRef.current !== txt) {
      lastPromptRef.current = txt;
      setActivePrompt(txt);
    }
  };

  useEffect(() => {
    const st = useGameStore.getState();
    const p = pRef.current;
    p.x = st.playerPos[0];
    p.z = st.playerPos[2];
    p.vx = 0; p.vz = 0;
    p.yaw = st.playerYaw; p.prevYaw = st.playerYaw; p.turnRate = 0;
    p.walkPhase = 0;
    p.sitAmount = chapterIndex === 2 || chapterIndex === 3 || chapterIndex === 4 ? 1 : 0;
    p.standingDone = false;
    p.farewellDone = false;
    lastPromptRef.current = '';

    if (chapterIndex === 0) {
      setDialogueLine({ speaker: 'Reception', text: 'Enter through the glass lobby doors and check in at the marble desk.' });
    } else if (chapterIndex === 4) {
      setDialogueLine({ speaker: 'Mr. Sharma', text: '“Thank you for coming in. Shake hands, push your chair back, and return your pass at reception.”' });
    }
  }, [resetToken, chapterIndex]);

  useEffect(() => {
    const onDown = (e) => {
      pRef.current.keys[e.code] = true;
      if (e.code === 'KeyC') useGameStore.getState().toggleCameraMode();
      if (e.code === 'Escape') useGameStore.getState().goBack();
    };
    const onUp = (e) => { pRef.current.keys[e.code] = false; };
    const onMove = (e) => {
      const rect = gl.domElement.getBoundingClientRect();
      pRef.current.mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pRef.current.mouseY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      const st = useGameStore.getState();
      if (st.screen === 'playing' && e.buttons === 2) {
        pRef.current.yaw -= e.movementX * 0.003 * st.settings.mouseSensitivity;
        const sy = st.settings.invertY ? 1 : -1;
        pRef.current.pitch = THREE.MathUtils.clamp(pRef.current.pitch + e.movementY * 0.002 * st.settings.mouseSensitivity * sy, -0.45, 0.35);
      }
    };
    const onClick = (e) => {
      if (e.button !== 0) return;
      const st = useGameStore.getState();
      if (st.screen !== 'playing') return;
      const p = pRef.current;

      // Chapter 1: Arrival — open right entrance door & check in at Reception
      if (st.chapterIndex === 0) {
        if (st.doorState.entranceOpen < 0.5) {
          const rd = checkInteractionReach(p.x, p.z, 'entrance_door_right', st.doorState);
          if (rd.reachable) {
            audio.doorPush();
            setDoorState({ entranceOpen: 1 });
          } else {
            emitPrompt('Move closer to the glass entrance door');
          }
          return;
        }
        const rt = checkInteractionReach(p.x, p.z, 'reception_tablet', st.doorState);
        if (rt.reachable) {
          audio.uiClick();
          cbRef.current.onOpenCheckIn?.();
        } else {
          emitPrompt(`Walk to the marble reception counter (${rt.distance.toFixed(1)}m)`);
        }
      }

      // Chapter 5: Return Visitor Badge at Reception
      if (st.chapterIndex === 4 && p.standingDone) {
        const rb = checkInteractionReach(p.x, p.z, 'visitor_badge', st.doorState);
        if (rb.reachable) {
          audio.successChime();
          const finalExitScore = Math.max(70, Math.round(96 - st.totalMistakes * 5));
          completeChapter(finalExitScore, 'Composed exit and visitor badge returned cleanly.');
        } else {
          emitPrompt(`Walk back to Reception to return your pass (${rb.distance.toFixed(1)}m)`);
        }
      }
    };
    const onCtx = (e) => e.preventDefault();

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('mousemove', onMove);
    gl.domElement.addEventListener('mousedown', onClick);
    gl.domElement.addEventListener('contextmenu', onCtx);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('mousemove', onMove);
      gl.domElement.removeEventListener('mousedown', onClick);
      gl.domElement.removeEventListener('contextmenu', onCtx);
    };
  }, [gl]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const s = useGameStore.getState();
    const p = pRef.current;
    const t = state.clock.elapsedTime;

    // Main Menu / Chapters / Settings — Bright sunlit Boardroom hero view
    if (s.screen === 'menu' || s.screen === 'chapters' || s.screen === 'briefing' || s.screen === 'settings' || s.screen === 'results') {
      camera.position.set(Math.sin(t * 0.14) * 1.85, 1.56 + Math.sin(t * 0.2) * 0.05, 2.55 + Math.cos(t * 0.14) * 0.35);
      camera.lookAt(0, 1.15, -0.75);
      return;
    }

    // Customization Studio — Open marble floor in front of conference table (ZERO clipping!)
    if (s.screen === 'customize') {
      camera.position.set(0.28 + Math.sin(t * 0.28) * 0.55, 1.32, 4.45);
      camera.lookAt(-0.32, 1.14, 2.55);
      const pm = playerMotionRef.current;
      pm.x = 0.28;
      pm.z = 2.55;
      pm.yaw = -Math.PI + 0.12 + Math.sin(t * 0.24) * 0.26;
      pm.walkSpeed = 0; pm.turnRate = 0; pm.sitAmount = 0;
      pm.pose = 'idle'; pm.mood = 'confident'; pm.stress = 8;
      return;
    }

    if (s.screen === 'playing') {
      tickTimer(dt);

      const canWalk = s.chapterIndex === 0 || (s.chapterIndex === 4 && p.standingDone);
      let mf = 0, mr = 0;
      if (canWalk) {
        if (p.keys['KeyW'] || p.keys['ArrowUp']) mf += 1;
        if (p.keys['KeyS'] || p.keys['ArrowDown']) mf -= 1;
        if (p.keys['KeyD'] || p.keys['ArrowRight']) mr += 1;
        if (p.keys['KeyA'] || p.keys['ArrowLeft']) mr -= 1;
      }

      const dYaw = Math.atan2(Math.sin(p.yaw - p.prevYaw), Math.cos(p.yaw - p.prevYaw));
      p.turnRate = THREE.MathUtils.lerp(p.turnRate, dt > 0.001 ? dYaw / dt : 0, Math.min(1, dt * 10));
      p.prevYaw = p.yaw;

      const maxSpd = p.keys['ShiftLeft'] ? 1.2 : 2.2;
      const mag = Math.hypot(mf, mr);
      const tvx = mag > 0.01 ? (-Math.sin(p.yaw) * (mf / mag) + Math.cos(p.yaw) * (mr / mag)) * maxSpd : 0;
      const tvz = mag > 0.01 ? (-Math.cos(p.yaw) * (mf / mag) - Math.sin(p.yaw) * (mr / mag)) * maxSpd : 0;
      const lam = mag > 0.01 ? 7.2 : 9.8;
      p.vx = THREE.MathUtils.lerp(p.vx, tvx, 1 - Math.exp(-lam * dt));
      p.vz = THREE.MathUtils.lerp(p.vz, tvz, 1 - Math.exp(-lam * dt));
      const spd = Math.hypot(p.vx, p.vz);

      if (spd > 0.025) {
        const res = resolvePlayerCollisions(p.x + p.vx * dt, p.z + p.vz * dt, {
          entranceOpen: s.doorState.entranceOpen,
          room403Open: s.doorState.room403Open,
          includeCandidateChairBack: s.chapterIndex !== 4 || p.standingDone,
          employeePos: empPosRef.current,
        });
        p.x = res.x; p.z = res.z; p.walkSpeed = spd;
        const stride = 0.72 + Math.min(0.4, spd * 0.15);
        p.walkPhase += (spd / stride) * Math.PI * dt;
        p.stepTimer -= dt;
        if (p.stepTimer <= 0 && spd > 0.35) {
          audio.footstep();
          p.stepTimer = Math.max(0.32, Math.min(0.68, stride / spd));
        }
      } else {
        p.walkSpeed = 0; p.vx = 0; p.vz = 0;
      }

      if (s.chapterIndex === 0) {
        if (s.doorState.entranceOpen < 0.5) emitPrompt('Walk forward & click LMB on the right glass door');
        else emitPrompt('Approach the reception desk & click LMB to check in');
      } else if (s.chapterIndex === 4) {
        if (!p.standingDone) {
          emitPrompt('Press SPACE to push your chair back and stand cleanly');
          if (p.keys['Space']) {
            p.standingDone = true;
            p.sitAmount = 0;
            p.z = 1.18;
            p.yaw = Math.PI;
            audio.chairSqueak();
            setDialogueLine({ speaker: 'Final Step', text: 'Walk out through Room 403 and click the Reception desk to return your visitor badge.' });
          }
        } else {
          const rb = checkInteractionReach(p.x, p.z, 'visitor_badge', s.doorState);
          emitPrompt(rb.reachable ? 'Click LMB to return your Visitor Badge & finish!' : `Exit Room 403 → Reception desk (${rb.distance.toFixed(1)}m)`);
        }
      }

      // Smooth cinematic cameras per chapter
      const desired = new THREE.Vector3();
      const target = new THREE.Vector3();
      if (s.chapterIndex === 1) {
        desired.set(-1.3, 1.48, 15.8);
        target.set(-2.5, 1.12, 13.8);
      } else if (s.chapterIndex === 2 || s.chapterIndex === 3) {
        desired.set(Math.sin(t * 0.22) * 0.14, 1.38, 1.25);
        target.set(0, 1.2, -1.25);
      } else if (cameraMode === 'first') {
        const ey = 1.56 - p.sitAmount * 0.34;
        desired.set(p.x, ey, p.z);
        target.set(p.x - Math.sin(p.yaw) * 4, ey + Math.sin(p.pitch) * 3, p.z - Math.cos(p.yaw) * 4);
      } else {
        desired.set(p.x + Math.sin(p.yaw) * 2.55, 1.76 - p.sitAmount * 0.18, p.z + Math.cos(p.yaw) * 2.55);
        target.set(p.x, 1.16 - p.sitAmount * 0.2, p.z - Math.cos(p.yaw) * 0.8);
      }

      camera.position.lerp(desired, 1 - Math.exp(-7 * dt));
      camMat.current.lookAt(camera.position, target, camera.up);
      camQuat.current.setFromRotationMatrix(camMat.current);
      camera.quaternion.slerp(camQuat.current, 1 - Math.exp(-8.5 * dt));

      const pm = playerMotionRef.current;
      pm.x = p.x; pm.z = p.z; pm.yaw = p.yaw;
      pm.walkSpeed = p.walkSpeed; pm.turnRate = p.turnRate; pm.sitAmount = p.sitAmount;
      pm.pose = p.sitAmount > 0.5 ? 'sitting' : 'idle';
      pm.mood = stress > 65 ? 'nervous' : stress < 26 ? 'confident' : 'neutral';
      pm.stress = stress;

      fpHandsRef.current.mouseX = p.mouseX;
      fpHandsRef.current.mouseY = p.mouseY;
      fpHandsRef.current.walkSpeed = p.walkSpeed;
      fpHandsRef.current.walkPhase = p.walkPhase;
    }
  });

  const cSkin = getColorById(SKIN_TONES, customization.skinTone);
  const cHair = getColorById(HAIR_COLORS, customization.hairColor);
  const cEye = getColorById(EYE_COLORS, customization.eyeColor);
  const cShirt = getColorById(SHIRT_COLORS, customization.shirtColor);
  const cTrousers = getColorById(TROUSER_COLORS, customization.trouserColor);
  const cShoes = getColorById(SHOE_COLORS, customization.shoeColor);
  const facePreset = getPresetById(FACE_PRESETS, customization.facePreset);

  const showCandidate =
    screen === 'customize' ||
    (screen === 'playing' && cameraMode === 'third' && chapterIndex !== 2 && chapterIndex !== 3);

  return (
    <>
      <color attach="background" args={['#E6EAEF']} />
      <fog attach="fog" args={['#E8ECF2', 20, 48]} />

      {/* Bright Sunlit Corporate Daylight Lighting */}
      <ambientLight intensity={0.62} color="#F7F8FA" />
      <directionalLight
        position={[3.5, 6.8, -6.5]}
        intensity={2.4}
        color="#FFF5E4"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
      />
      <pointLight position={[0, 3.2, 1.4]} intensity={1.1} color="#FFFFFF" distance={12} />
      <pointLight position={[0, 3.2, 11]} intensity={1.0} color="#F4F7FC" distance={14} />
      <Environment preset="city" environmentIntensity={0.5} />
      <ContactShadows position={[0, 0.01, 2]} opacity={0.28} scale={20} blur={2.2} far={4} />

      <OfficeWorld
        entranceDoorOpen={doorState.entranceOpen}
        room403DoorOpen={doorState.room403Open}
        activeStage={chapterIndex}
        badgeReady={badgeCollected}
      />

      <CorridorEmployee empPosRef={empPosRef} />

      <FirstPersonHands
        visible={screen === 'playing' && cameraMode === 'first' && chapterIndex !== 1 && chapterIndex !== 2 && chapterIndex !== 3}
        skinColor={cSkin}
        shirtColor={cShirt}
        watch={customization.watch}
        stress={stress}
        mode="idle"
        stateRef={fpHandsRef}
      />

      {showCandidate && (
        <SmartCharacter
          modelName="alex"
          motionRef={playerMotionRef}
          facePreset={facePreset}
          skinColor={cSkin}
          hairColor={cHair}
          hairStyle={customization.hairStyle}
          facialHair={customization.facialHair}
          eyeColor={cEye}
          shirtColor={cShirt}
          trouserColor={cTrousers}
          shoeColor={cShoes}
          glasses={customization.glasses}
          watch={customization.watch}
          stress={stress}
        />
      )}

      {/* Interviewer 1 — Mr. Sharma (Senior VP) */}
      <SmartCharacter
        modelName="interviewer-sharma"
        position={[-1.08, 0, -1.26]}
        rotation={[0, 0.16, 0]}
        skinColor="#AE7C5A"
        hairColor="#19181A"
        hairStyle="slicked"
        templeGrey
        facialHair="clean"
        eyeColor="#261710"
        shirtColor="#F0F2F5"
        jacketColor="#23262C"
        tieColor="#541F24"
        trouserColor="#1E2026"
        shoeColor="#161515"
        watch
        behavior="sharma"
        mood={interviewerMood.sharma}
        sitAmount={1}
        headLook={[0.14, 0]}
      />

      {/* Interviewer 2 — Ms. Meera (HR Director) */}
      <SmartCharacter
        modelName="interviewer-meera"
        position={[0, 0, -1.26]}
        rotation={[0, 0, 0]}
        female
        skinColor="#C6916E"
        hairColor="#1C1512"
        hairStyle="bob"
        facialHair="clean"
        eyeColor="#2E1C12"
        shirtColor="#ECE8E1"
        jacketColor="#1D2C44"
        trouserColor="#1A2538"
        shoeColor="#1A1716"
        watch={false}
        behavior="meera"
        mood={interviewerMood.meera}
        sitAmount={1}
        scale={0.95}
      />

      {/* Interviewer 3 — Mr. Daniel (Engineering Lead) */}
      <SmartCharacter
        modelName="interviewer-daniel"
        position={[1.08, 0, -1.26]}
        rotation={[0, -0.18, 0]}
        skinColor="#DCB79F"
        hairColor="#2D221B"
        hairStyle="textured"
        facialHair="trimmed"
        eyeColor="#485B6B"
        shirtColor="#E0E5EC"
        jacketColor="#1E2636"
        tieColor="#2E4A66"
        trouserColor="#192130"
        shoeColor="#2A1D16"
        glasses
        watch
        behavior="daniel"
        mood={interviewerMood.daniel}
        sitAmount={1}
        headLook={[-0.14, 0]}
      />

      {/* Receptionist */}
      <SmartCharacter
        position={[-0.65, 0, 11.8]}
        rotation={[0, 0, 0]}
        female
        skinColor="#C89675"
        hairColor="#231712"
        hairStyle="bob"
        shirtColor="#E8ECEF"
        jacketColor="#242C3A"
        trouserColor="#1E232D"
        behavior="receptionist"
        mood="neutral"
        sitAmount={1}
        scale={0.95}
      />
    </>
  );
}
