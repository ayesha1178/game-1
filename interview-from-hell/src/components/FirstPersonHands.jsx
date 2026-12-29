import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { damp } from '../characters/humanMotion';

/**
 * Visible first-person articulated forearms, shirt cuffs, wristwatch, and 5-finger hands.
 * Uses frame-rate-independent damping, sequential finger articulation, walking sway
 * coupled to the character's stride phase, and natural stress tremors.
 */
export default function FirstPersonHands({
  visible = false,
  skinColor = '#D7B094',
  shirtColor = '#A9C4DC',
  watch = true,
  stress = 0,
  mode = 'idle', // idle | door | handshake | resume | water
  stateRef = null,
}) {
  const { camera } = useThree();
  const rootRef = useRef();
  const rightRef = useRef();
  const leftRef = useRef();
  const fingersR = useRef([]);
  const fingersL = useRef([]);

  const mats = useMemo(() => ({
    skin: new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.54 }),
    shirt: new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.8 }),
    leather: new THREE.MeshStandardMaterial({ color: '#2E1E16', roughness: 0.42 }),
    steel: new THREE.MeshStandardMaterial({ color: '#C6CCD4', metalness: 0.9, roughness: 0.22 }),
    dial: new THREE.MeshStandardMaterial({ color: '#F3F4F6', roughness: 0.22 }),
  }), []);

  useEffect(() => {
    mats.skin.color.set(skinColor);
    mats.shirt.color.set(shirtColor);
  }, [mats, skinColor, shirtColor]);

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m?.dispose?.());
    };
  }, [mats]);

  useFrame(({ clock }, rawDelta) => {
    if (!rootRef.current || !visible) return;
    const dt = Math.min(0.05, rawDelta);
    const t = clock.elapsedTime;
    const s = Math.max(0, Math.min(1, stress / 100));
    const tremor = s * s * 0.0075;
    const st = stateRef?.current ?? {
      mouseX: 0, mouseY: 0, grip: 0, glassLift: 0, glassTilt: 0, walkSpeed: 0, walkPhase: 0,
    };
    const { mouseX, mouseY, grip, glassLift, glassTilt, walkSpeed = 0, walkPhase = 0 } = st;

    rootRef.current.position.copy(camera.position);
    rootRef.current.quaternion.copy(camera.quaternion);

    const walkAmp = Math.min(1, walkSpeed / 2.2);
    const bobX = Math.cos(walkPhase) * 0.014 * walkAmp;
    const bobY = -Math.abs(Math.sin(walkPhase)) * 0.018 * walkAmp;
    const breathY = Math.sin(t * (1.6 + s * 1.4)) * (0.006 + s * 0.005);

    const tx = Math.sin(t * 21.7) * tremor;
    const ty = Math.cos(t * 24.3) * tremor;

    if (rightRef.current) {
      let px = 0.28 + bobX;
      let py = -0.26 + bobY + breathY;
      let pz = -0.46;
      let rx = 0.42;
      let ry = 0.16;
      let rz = 0.14;

      if (mode === 'handshake') {
        px = 0.16 + mouseX * 0.22;
        py = -0.17 - mouseY * 0.18 + breathY;
        pz = -0.56 - grip * 0.09 + Math.sin(t * 11) * (grip * 0.015);
        rx = 0.18;
        ry = 0.08;
        rz = 0.88; // Anatomically neutral vertical handshake palm!
      } else if (mode === 'door') {
        px = 0.24 + mouseX * 0.12 + bobX;
        py = -0.19 - mouseY * 0.08 + bobY;
        pz = -0.53 - grip * 0.11;
        rx = 0.06;
        ry = 0.0;
        rz = 0.06;
      } else if (mode === 'resume') {
        px = 0.14 + mouseX * 0.22;
        py = -0.22 - mouseY * 0.14;
        pz = -0.52;
        rx = 0.68;
        ry = -0.12;
        rz = -0.12;
      } else if (mode === 'water') {
        px = 0.14;
        py = -0.22 + glassLift * 0.15;
        pz = -0.48 + glassLift * 0.1;
        rx = 0.3 + glassTilt * 0.72;
        ry = 0.08;
        rz = 0.38; // Side-grip wrapping cup!
      }

      rightRef.current.position.x = damp(rightRef.current.position.x, px + tx, 12, dt);
      rightRef.current.position.y = damp(rightRef.current.position.y, py + ty, 12, dt);
      rightRef.current.position.z = damp(rightRef.current.position.z, pz, 12, dt);
      rightRef.current.rotation.x = damp(rightRef.current.rotation.x, rx, 11, dt);
      rightRef.current.rotation.y = damp(rightRef.current.rotation.y, ry, 11, dt);
      rightRef.current.rotation.z = damp(rightRef.current.rotation.z, rz, 11, dt);
    }

    if (leftRef.current) {
      const showLeft = mode === 'resume' || mode === 'idle' || mode === 'door';
      leftRef.current.visible = showLeft;
      const lpx = (mode === 'resume' ? -0.14 + mouseX * 0.18 : -0.3) - bobX - tx;
      const lpy = (mode === 'resume' ? -0.23 - mouseY * 0.12 : -0.28) + bobY + breathY + ty;
      leftRef.current.position.x = damp(leftRef.current.position.x, lpx, 11, dt);
      leftRef.current.position.y = damp(leftRef.current.position.y, lpy, 11, dt);
      leftRef.current.position.z = damp(leftRef.current.position.z, mode === 'resume' ? -0.52 : -0.46, 11, dt);
    }

    // Sequential organic finger articulation (index leads, pinky trails)
    fingersR.current.forEach((f, idx) => {
      if (!f) return;
      const base = 0.15 + idx * 0.05 + Math.sin(t * (1.4 + s) + idx * 0.55) * (0.04 + s * 0.06);
      const tgt = THREE.MathUtils.lerp(base, 1.08 - idx * 0.04, grip);
      f.rotation.x = damp(f.rotation.x, tgt, 14 - idx * 0.9, dt);
    });
    fingersL.current.forEach((f, idx) => {
      if (!f) return;
      const base = 0.16 + idx * 0.05 + Math.cos(t * 1.3 + idx * 0.6) * 0.04;
      const tgt = THREE.MathUtils.lerp(base, mode === 'resume' ? 0.45 : 0.25, grip);
      f.rotation.x = damp(f.rotation.x, tgt, 13 - idx * 0.8, dt);
    });
  });

  if (!visible) return null;

  return (
    <group ref={rootRef}>
      {/* Left Forearm + Wristwatch + Articulated Hand */}
      <group ref={leftRef} position={[-0.3, -0.28, -0.46]} rotation={[0.45, -0.25, -0.18]}>
        <mesh position={[0, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]} material={mats.shirt}>
          <cylinderGeometry args={[0.044, 0.056, 0.34, 14]} />
        </mesh>
        {watch && (
          <group position={[0, 0.015, 0.015]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.leather}>
              <cylinderGeometry args={[0.043, 0.043, 0.024, 16]} />
            </mesh>
            <mesh position={[0, 0.042, 0]} material={mats.steel}>
              <cylinderGeometry args={[0.019, 0.019, 0.008, 16]} />
            </mesh>
            <mesh position={[0, 0.0465, 0]} material={mats.dial}>
              <cylinderGeometry args={[0.016, 0.016, 0.002, 16]} />
            </mesh>
          </group>
        )}
        <mesh position={[0, 0, -0.045]} material={mats.skin}>
          <boxGeometry args={[0.072, 0.026, 0.088]} />
        </mesh>
        {[-0.026, -0.009, 0.009, 0.026].map((fx, i) => (
          <group key={i} position={[fx, 0, -0.086]} ref={(el) => { fingersL.current[i] = el; }}>
            <mesh position={[0, 0, -0.026]} rotation={[Math.PI / 2, 0, 0]} material={mats.skin}>
              <capsuleGeometry args={[0.0072, 0.04, 4, 8]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Right Forearm + Articulated 5-Finger Hand */}
      <group ref={rightRef} position={[0.28, -0.26, -0.46]} rotation={[0.42, 0.16, 0.14]}>
        <mesh position={[0, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]} material={mats.shirt}>
          <cylinderGeometry args={[0.044, 0.056, 0.34, 14]} />
        </mesh>
        <mesh position={[0, 0, -0.042]} material={mats.skin}>
          <boxGeometry args={[0.074, 0.026, 0.086]} />
        </mesh>
        {[-0.026, -0.009, 0.009, 0.026].map((fx, i) => (
          <group key={i} position={[fx, 0, -0.084]} ref={(el) => { fingersR.current[i] = el; }}>
            <mesh position={[0, 0, -0.026]} rotation={[Math.PI / 2, 0, 0]} material={mats.skin}>
              <capsuleGeometry args={[0.0075, 0.042, 4, 8]} />
            </mesh>
          </group>
        ))}
        <mesh position={[-0.042, -0.004, -0.036]} rotation={[Math.PI / 2, 0, -0.58]} material={mats.skin}>
          <capsuleGeometry args={[0.0085, 0.032, 4, 8]} />
        </mesh>
      </group>
    </group>
  );
}
