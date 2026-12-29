import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getMarbleTexture,
  getWalnutTexture,
  getCitySkylineTexture,
  getSignTexture,
  getLogoWallTexture,
  getLaptopScreenTexture,
  getFloorSignTexture,
} from '../systems/ProceduralTextures';

/** Refined Executive Leather Swivel Chair */
export function OfficeChair({ position = [0, 0, 0], rotation = [0, 0, 0], executive = true, highlight = false, fallen = false }) {
  const leatherColor = executive ? '#1E1F23' : '#26282E';
  const backH = executive ? 0.68 : 0.56;
  return (
    <group position={position} rotation={[fallen ? -1.15 : 0, rotation[1] ?? 0, 0]}>
      {[0, 1, 2, 3, 4].map((i) => {
        const ang = (i * Math.PI * 2) / 5;
        return (
          <group key={i} rotation={[0, ang, 0]} position={[0, 0.06, 0]}>
            <mesh position={[0.16, 0, 0]} castShadow>
              <boxGeometry args={[0.32, 0.022, 0.03]} />
              <meshStandardMaterial color="#B8BFC8" metalness={0.88} roughness={0.22} />
            </mesh>
            <mesh position={[0.3, -0.035, 0]}>
              <cylinderGeometry args={[0.024, 0.024, 0.024, 12]} />
              <meshStandardMaterial color="#14161A" roughness={0.68} />
            </mesh>
          </group>
        );
      })}
      <mesh position={[0, 0.27, 0]} castShadow>
        <cylinderGeometry args={[0.026, 0.032, 0.42, 14]} />
        <meshStandardMaterial color="#1F2329" metalness={0.78} roughness={0.26} />
      </mesh>
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.08, 0.5]} />
        <meshPhysicalMaterial color={leatherColor} roughness={0.44} clearcoat={0.14} clearcoatRoughness={0.4} />
      </mesh>
      <mesh position={[0, 0.48 + backH / 2, -0.23]} rotation={[-0.06, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.48, backH, 0.07]} />
        <meshPhysicalMaterial color={leatherColor} roughness={0.42} clearcoat={0.14} clearcoatRoughness={0.4} />
      </mesh>
      {[-0.27, 0.27].map((ax, i) => (
        <group key={i} position={[ax, 0.62, -0.02]}>
          <mesh position={[0, -0.08, 0]}>
            <boxGeometry args={[0.022, 0.16, 0.028]} />
            <meshStandardMaterial color="#B8BFC8" metalness={0.86} roughness={0.24} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.05, 0.024, 0.34]} />
            <meshStandardMaterial color="#15181C" roughness={0.55} />
          </mesh>
        </group>
      ))}
      {highlight && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <ringGeometry args={[0.44, 0.48, 48]} />
          <meshBasicMaterial color="#C8A96B" transparent opacity={0.55} />
        </mesh>
      )}
    </group>
  );
}

function IndoorPlant({ position = [0, 0, 0], scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.18, 0.52, 20]} />
        <meshStandardMaterial color="#ECEAE4" roughness={0.52} />
      </mesh>
      <mesh position={[0, 0.51, 0]}>
        <cylinderGeometry args={[0.21, 0.21, 0.04, 16]} />
        <meshStandardMaterial color="#3B2E22" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.85, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.036, 0.72, 10]} />
        <meshStandardMaterial color="#59402C" roughness={0.9} />
      </mesh>
      {[
        [0, 1.28, 0, 0.31],
        [-0.19, 1.13, 0.14, 0.23],
        [0.19, 1.17, -0.1, 0.24],
        [0.07, 1.46, 0.05, 0.19],
        [-0.11, 1.36, -0.13, 0.21],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <dodecahedronGeometry args={[r, 1]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#2E5134' : '#3A6340'} roughness={0.72} />
        </mesh>
      ))}
    </group>
  );
}

/** Leather Desk Mat + Aluminum Laptop */
export function Laptop({ position = [0, 0, 0], rotation = [0, 0, 0], wet = false }) {
  const screenTex = useMemo(() => getLaptopScreenTexture(wet ? 'wet' : 'notes'), [wet]);
  return (
    <group position={position} rotation={rotation}>
      {/* Stitched dark leather desk pad */}
      <mesh position={[0, -0.006, 0.03]} receiveShadow>
        <boxGeometry args={[0.56, 0.004, 0.36]} />
        <meshStandardMaterial color="#16181C" roughness={0.62} />
      </mesh>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.34, 0.012, 0.23]} />
        <meshStandardMaterial color="#C8CFD8" metalness={0.9} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.007, 0.01]}>
        <boxGeometry args={[0.29, 0.004, 0.12]} />
        <meshStandardMaterial color="#181C22" roughness={0.6} />
      </mesh>
      <group position={[0, 0.007, -0.115]} rotation={[-0.28, 0, 0]}>
        <mesh position={[0, 0.115, 0]} castShadow>
          <boxGeometry args={[0.34, 0.23, 0.009]} />
          <meshStandardMaterial color="#C8CFD8" metalness={0.9} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.115, 0.0055]}>
          <planeGeometry args={[0.31, 0.2]} />
          <meshStandardMaterial map={screenTex} emissiveMap={screenTex} emissive="#7AA6CE" emissiveIntensity={wet ? 0.45 : 0.28} roughness={0.16} />
        </mesh>
      </group>
    </group>
  );
}

/** Tall Crystal Water Glass resting on a Round Cork Coaster (matches reference image!) */
function CoasterGlass({ position = [0, 0, 0] }) {
  return (
    <group position={position}>
      {/* Round cork coaster */}
      <mesh position={[0, 0.004, 0]} receiveShadow>
        <cylinderGeometry args={[0.056, 0.056, 0.008, 24]} />
        <meshStandardMaterial color="#C4B6A1" roughness={0.9} />
      </mesh>
      {/* Tall slim crystal tumbler */}
      <mesh position={[0, 0.088, 0]} castShadow>
        <cylinderGeometry args={[0.036, 0.029, 0.16, 20]} />
        <meshPhysicalMaterial color="#E6F2FA" transparent opacity={0.34} roughness={0.04} metalness={0.08} />
      </mesh>
      {/* Water column */}
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.031, 0.026, 0.105, 18]} />
        <meshPhysicalMaterial color="#9DC8E8" transparent opacity={0.5} roughness={0.06} />
      </mesh>
    </group>
  );
}

function WallClock({ position = [0, 2.3, -4.9] }) {
  const minRef = useRef();
  const secRef = useRef();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (secRef.current) secRef.current.rotation.z = -(t * Math.PI * 2) / 60;
    if (minRef.current) minRef.current.rotation.z = -0.8 - (t * Math.PI * 2) / 3600;
  });
  return (
    <group position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.26, 0.035, 32]} />
        <meshStandardMaterial color="#14181F" metalness={0.72} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <circleGeometry args={[0.235, 32]} />
        <meshStandardMaterial color="#F2F0EA" roughness={0.48} />
      </mesh>
      <mesh position={[0, 0, 0.025]} rotation={[0, 0, -2.1]}><boxGeometry args={[0.014, 0.12, 0.004]} /><meshStandardMaterial color="#111419" /></mesh>
      <mesh ref={minRef} position={[0, 0, 0.028]}><boxGeometry args={[0.009, 0.175, 0.004]} /><meshStandardMaterial color="#111419" /></mesh>
      <mesh ref={secRef} position={[0, 0, 0.032]}><boxGeometry args={[0.003, 0.195, 0.004]} /><meshStandardMaterial color="#B8433B" /></mesh>
    </group>
  );
}

/**
 * Bright, sunlit luxury corporate headquarters inspired by modern boardroom architecture:
 * - Sheer floor-to-ceiling white daylight curtains in Boardroom 403
 * - Matte obsidian-charcoal conference table with recessed aluminum power grommets
 * - Tall crystal water glasses on round cork coasters & dark leather laptop mats
 * - Subtle architectural signage & clean marble reception/lounge
 */
export default function OfficeWorld({
  entranceDoorOpen = 0,
  room403DoorOpen = 0,
  elevatorOpen = 0,
  highlightChair = false,
  chairFallen = false,
  laptopWet = false,
  puddleRadius = 0,
  showDoorHints = false,
  activeStage = -1,
  badgeReady = false,
}) {
  const marble = useMemo(() => getMarbleTexture(), []);
  const walnut = useMemo(() => getWalnutTexture(), []);
  const skyline = useMemo(() => getCitySkylineTexture(), []);
  const logoWall = useMemo(() => getLogoWallTexture(), []);
  const sign401 = useMemo(() => getSignTexture('401', 'CEO SUITE', '#C95A52'), []);
  const sign402 = useMemo(() => getSignTexture('402', 'HR OPERATIONS', '#8CA3BA'), []);
  const sign403 = useMemo(() => getSignTexture('403', 'BOARDROOM', '#C8A96B'), []);
  const pushBadge = useMemo(() => getFloorSignTexture('PUSH'), []);
  const pullBadge = useMemo(() => getFloorSignTexture('FIXED'), []);

  const entDoorRef = useRef();
  const r403DoorRef = useRef();
  useFrame((_, dt) => {
    if (entDoorRef.current) {
      entDoorRef.current.rotation.y = THREE.MathUtils.lerp(
        entDoorRef.current.rotation.y,
        entranceDoorOpen * 1.32,
        Math.min(1, dt * 6)
      );
    }
    if (r403DoorRef.current) {
      r403DoorRef.current.rotation.y = THREE.MathUtils.lerp(
        r403DoorRef.current.rotation.y,
        -room403DoorOpen * 1.32,
        Math.min(1, dt * 6)
      );
    }
  });

  const glassMat = (
    <meshPhysicalMaterial color="#DCE9F5" transparent opacity={0.18} roughness={0.04} metalness={0.1} reflectivity={0.95} />
  );

  return (
    <group>
      {/* Polished Calacatta Marble Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 7]} receiveShadow>
        <planeGeometry args={[22, 28]} />
        <meshStandardMaterial map={marble} roughness={0.16} metalness={0.08} />
      </mesh>

      {/* Ceiling & Recessed Architectural Linear Lights */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.6, 7]}>
        <planeGeometry args={[22, 28]} />
        <meshStandardMaterial color="#F2F3F5" roughness={0.85} />
      </mesh>
      {[-2, 1.5, 6.5, 11, 15].map((lz, i) => (
        <mesh key={i} position={[0, 3.55, lz]}>
          <boxGeometry args={[4.4, 0.05, 0.12]} />
          <meshStandardMaterial color="#FFFFFF" emissive="#FFFBF2" emissiveIntensity={1.65} />
        </mesh>
      ))}

      {/* Exterior Bright City Daylight Backdrop */}
      <mesh position={[0, 2.2, -7.8]}>
        <planeGeometry args={[22, 8.4]} />
        <meshBasicMaterial map={skyline} />
      </mesh>

      {/* ===== BOARDROOM 403 SHEER WHITE DAYLIGHT CURTAINS (matching reference!) ===== */}
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh key={i} position={[-4.9 + i * 0.76, 1.8, -4.82]}>
          <cylinderGeometry args={[0.26, 0.28, 3.58, 12, 1, true]} />
          <meshPhysicalMaterial
            color="#F7F8FA"
            emissive="#F4F6FA"
            emissiveIntensity={0.42}
            transparent
            opacity={0.72}
            roughness={0.85}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      <mesh position={[0, 1.8, -5.05]}>{glassMat}<planeGeometry args={[11, 3.6]} /></mesh>

      {/* Side Walls */}
      <mesh position={[-5.5, 1.8, -0.75]} receiveShadow>
        <boxGeometry args={[0.25, 3.6, 8.8]} />
        <meshStandardMaterial map={walnut} roughness={0.62} />
      </mesh>
      {Array.from({ length: 18 }).map((_, i) => (
        <mesh key={i} position={[-5.34, 1.8, -4.6 + i * 0.45]}>
          <boxGeometry args={[0.055, 3.55, 0.095]} />
          <meshStandardMaterial color="#3A2519" roughness={0.65} />
        </mesh>
      ))}
      <mesh position={[5.5, 1.8, 4.5]} receiveShadow>
        <boxGeometry args={[0.25, 3.6, 20]} />
        <meshStandardMaterial color="#ECEAE6" roughness={0.8} />
      </mesh>
      <mesh position={[-5.5, 1.8, 10.5]} receiveShadow>
        <boxGeometry args={[0.25, 3.6, 16]} />
        <meshStandardMaterial color="#ECEAE6" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.8, 19.8]} receiveShadow>
        <boxGeometry args={[12, 3.6, 0.25]} />
        <meshStandardMaterial color="#E4E6E9" roughness={0.8} />
      </mesh>

      <WallClock position={[-5.32, 2.35, -0.8]} />

      {/* ===== MATTE OBSIDIAN CONFERENCE TABLE (with aluminum power grommets!) ===== */}
      <group position={[0, 0, -0.15]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.7, 0.06, 1.38]} />
          <meshPhysicalMaterial color="#1F2227" roughness={0.28} metalness={0.08} clearcoat={0.22} clearcoatRoughness={0.3} />
        </mesh>
        {/* Subtle brushed-aluminum bevel edge */}
        <mesh position={[0, 0.74, 0.694]}>
          <boxGeometry args={[3.71, 0.014, 0.01]} />
          <meshStandardMaterial color="#9BA3AE" metalness={0.85} roughness={0.28} />
        </mesh>
        {/* Recessed aluminum power/cable grommets down center (from reference photo!) */}
        {[-0.9, 0.0, 0.9].map((gx, i) => (
          <mesh key={i} position={[gx, 0.772, 0.0]}>
            <boxGeometry args={[0.38, 0.004, 0.14]} />
            <meshStandardMaterial color="#2C3037" metalness={0.75} roughness={0.3} />
          </mesh>
        ))}
        {[-0.9, 0.0, 0.9].map((gx, i) => (
          <mesh key={`trim_${i}`} position={[gx, 0.774, 0.0]}>
            <boxGeometry args={[0.4, 0.002, 0.155]} />
            <meshStandardMaterial color="#8F97A2" metalness={0.88} roughness={0.26} />
          </mesh>
        ))}
        {/* Architectural pedestal legs */}
        {[-1.25, 1.25].map((lx, i) => (
          <mesh key={i} position={[lx, 0.36, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.14, 0.72, 0.9]} />
            <meshStandardMaterial color="#15181C" metalness={0.55} roughness={0.4} />
          </mesh>
        ))}

        {/* 3 Laptops on leather desk mats */}
        <Laptop position={[-1.08, 0.775, -0.26]} rotation={[0, 0.14, 0]} />
        <Laptop position={[0.0, 0.775, -0.26]} rotation={[0, 0, 0]} />
        <Laptop position={[1.08, 0.775, -0.26]} rotation={[0, -0.18, 0]} wet={laptopWet} />

        {/* Crystal Water Carafe */}
        <group position={[-0.45, 0.775, 0.06]}>
          <mesh position={[0, 0.13, 0]} castShadow>
            <cylinderGeometry args={[0.064, 0.078, 0.26, 22]} />
            <meshPhysicalMaterial color="#E6F2FA" transparent opacity={0.36} roughness={0.04} metalness={0.08} />
          </mesh>
          <mesh position={[0, 0.09, 0]}>
            <cylinderGeometry args={[0.058, 0.071, 0.16, 18]} />
            <meshPhysicalMaterial color="#9DC8E8" transparent opacity={0.52} roughness={0.06} />
          </mesh>
        </group>

        {/* Tall Crystal Glasses on Round Cork Coasters */}
        <CoasterGlass position={[-0.78, 0.772, 0.06]} />
        <CoasterGlass position={[0.38, 0.772, 0.06]} />
        <CoasterGlass position={[0.78, 0.772, 0.06]} />
        <CoasterGlass position={[0.24, 0.772, 0.42]} />

        {puddleRadius > 0.01 && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.28, 0.773, 0.22]}>
            <circleGeometry args={[puddleRadius, 24]} />
            <meshPhysicalMaterial color="#7DB8E8" transparent opacity={0.48} roughness={0.04} metalness={0.1} />
          </mesh>
        )}

        {/* Executive Notepad */}
        <mesh position={[-0.22, 0.776, -0.35]} rotation={[0, 0.08, 0]}>
          <boxGeometry args={[0.22, 0.008, 0.28]} />
          <meshStandardMaterial color="#F2F0EA" roughness={0.9} />
        </mesh>
      </group>

      {/* Chairs */}
      <OfficeChair position={[-1.08, 0, -1.32]} rotation={[0, 0, 0]} executive />
      <OfficeChair position={[0.0, 0, -1.32]} rotation={[0, 0, 0]} executive />
      <OfficeChair position={[1.08, 0, -1.32]} rotation={[0, 0, 0]} executive />
      <OfficeChair position={[0, 0, 1.38]} rotation={[0, Math.PI, 0]} executive={false} highlight={highlightChair} fallen={chairFallen} />

      <IndoorPlant position={[-4.6, 0, -4.1]} scale={1.15} />
      <IndoorPlant position={[4.5, 0, -4.1]} scale={1.1} />

      {/* ===== BOARDROOM 403 GLASS FRONT WALL & DOOR (z = 3.5) ===== */}
      <mesh position={[-3.1, 1.8, 3.5]}>{glassMat}<planeGeometry args={[4.8, 3.6]} /></mesh>
      <mesh position={[3.1, 1.8, 3.5]}>{glassMat}<planeGeometry args={[4.8, 3.6]} /></mesh>
      <mesh position={[-0.72, 1.8, 3.5]}><boxGeometry args={[0.09, 3.6, 0.12]} /><meshStandardMaterial color="#181C22" metalness={0.78} roughness={0.28} /></mesh>
      <mesh position={[0.72, 1.8, 3.5]}><boxGeometry args={[0.09, 3.6, 0.12]} /><meshStandardMaterial color="#181C22" metalness={0.78} roughness={0.28} /></mesh>
      <group position={[-0.68, 0, 3.5]} ref={r403DoorRef}>
        <mesh position={[0.68, 1.15, 0]} castShadow>
          <boxGeometry args={[1.36, 2.3, 0.045]} />
          <meshPhysicalMaterial color="#CBDCEB" transparent opacity={0.26} roughness={0.04} metalness={0.1} />
        </mesh>
        <mesh position={[1.18, 1.05, 0.06]} castShadow>
          <cylinderGeometry args={[0.016, 0.016, 0.42, 12]} />
          <meshStandardMaterial color="#C8A96B" metalness={0.9} roughness={0.24} />
        </mesh>
      </group>
      <mesh position={[1.45, 2.05, 3.58]}><planeGeometry args={[0.92, 0.29]} /><meshStandardMaterial map={sign403} roughness={0.3} /></mesh>

      {/* Corridor Doors */}
      <group position={[-5.35, 0, 6.2]}>
        <mesh position={[0, 1.15, 0]}><boxGeometry args={[0.08, 2.3, 1.1]} /><meshStandardMaterial map={walnut} roughness={0.48} /></mesh>
        <mesh position={[0.07, 1.9, 0.95]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.92, 0.29]} /><meshStandardMaterial map={sign401} roughness={0.3} /></mesh>
      </group>
      <group position={[-5.35, 0, 9.2]}>
        <mesh position={[0, 1.15, 0]}><boxGeometry args={[0.08, 2.3, 1.1]} /><meshStandardMaterial map={walnut} roughness={0.48} /></mesh>
        <mesh position={[0.07, 1.9, 0.95]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.92, 0.29]} /><meshStandardMaterial map={sign402} roughness={0.3} /></mesh>
      </group>

      {/* Elevator Lobby */}
      <group position={[5.35, 0, 7.4]}>
        <mesh position={[0, 1.2, -0.58 - elevatorOpen * 0.45]}><boxGeometry args={[0.08, 2.4, 1.12]} /><meshStandardMaterial color="#BFC6CE" metalness={0.9} roughness={0.22} /></mesh>
        <mesh position={[0, 1.2, 0.58 + elevatorOpen * 0.45]}><boxGeometry args={[0.08, 2.4, 1.12]} /><meshStandardMaterial color="#BFC6CE" metalness={0.9} roughness={0.22} /></mesh>
        <mesh position={[-0.06, 2.48, 0]}><boxGeometry args={[0.08, 0.16, 2.45]} /><meshStandardMaterial color="#C8A96B" metalness={0.85} roughness={0.28} /></mesh>
        <mesh position={[-0.06, 1.22, -1.4]}><boxGeometry args={[0.05, 0.28, 0.12]} /><meshStandardMaterial color="#181C22" metalness={0.8} roughness={0.3} /></mesh>
        <mesh position={[-0.095, 1.22, -1.4]} rotation={[0, -Math.PI / 2, 0]}>
          <circleGeometry args={[0.025, 16]} />
          <meshStandardMaterial color="#E6C97A" emissive="#E6C97A" emissiveIntensity={activeStage === 4 ? 1.8 : 0.6} />
        </mesh>
        <mesh position={[-1.4, 1.5, -1.8]}><boxGeometry args={[2.6, 3.0, 0.04]} /><meshPhysicalMaterial color="#CFE4F4" transparent opacity={0.14} roughness={0.04} metalness={0.1} /></mesh>
        <mesh position={[-1.4, 0.04, -1.8]}><boxGeometry args={[2.62, 0.08, 0.06]} /><meshStandardMaterial color="#252B33" metalness={0.75} roughness={0.35} /></mesh>
        <mesh position={[-2.72, 1.5, -1.8]}><boxGeometry args={[0.06, 3.0, 0.08]} /><meshStandardMaterial color="#1A1E24" metalness={0.8} roughness={0.3} /></mesh>
      </group>

      {/* Reception Area */}
      <mesh position={[-2.9, 1.85, 11.7]} receiveShadow><boxGeometry args={[5.2, 3.6, 0.18]} /><meshStandardMaterial color="#141820" roughness={0.62} /></mesh>
      <mesh position={[-2.8, 2.15, 11.82]}><planeGeometry args={[3.4, 1.05]} /><meshBasicMaterial map={logoWall} transparent /></mesh>

      <group position={[0, 0, 12.6]}>
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow><boxGeometry args={[2.9, 1.04, 0.82]} /><meshStandardMaterial map={walnut} roughness={0.44} /></mesh>
        <mesh position={[0, 1.07, 0]} castShadow receiveShadow><boxGeometry args={[3.02, 0.06, 0.92]} /><meshStandardMaterial map={marble} roughness={0.16} metalness={0.06} /></mesh>
        <mesh position={[0.45, 1.18, 0.25]} rotation={[-0.5, 0, 0]} castShadow><boxGeometry args={[0.38, 0.26, 0.02]} /><meshStandardMaterial color="#18202B" emissive="#5C8BB8" emissiveIntensity={0.35} roughness={0.2} /></mesh>
        <mesh position={[-0.45, 1.11, 0.28]}>
          <boxGeometry args={[0.14, 0.012, 0.2]} />
          <meshStandardMaterial color="#C8A96B" metalness={0.6} roughness={0.3} emissive={badgeReady ? '#C8A96B' : '#000000'} emissiveIntensity={badgeReady ? 0.65 : 0} />
        </mesh>
        <mesh position={[-0.65, 1.32, -0.15]}><boxGeometry args={[0.56, 0.34, 0.03]} /><meshStandardMaterial color="#14181E" roughness={0.28} /></mesh>
      </group>

      {/* Lounge Sofa */}
      <group position={[-3.4, 0, 14.5]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow><boxGeometry args={[2.1, 0.42, 0.82]} /><meshStandardMaterial color="#272D36" roughness={0.78} /></mesh>
        <mesh position={[0, 0.62, -0.34]} castShadow><boxGeometry args={[2.1, 0.56, 0.16]} /><meshStandardMaterial color="#272D36" roughness={0.78} /></mesh>
      </group>
      <IndoorPlant position={[3.8, 0, 13.8]} scale={1.25} />
      <IndoorPlant position={[-4.2, 0, 17.5]} scale={1.1} />

      {/* Glass Entrance Doors */}
      <mesh position={[-3.4, 1.8, 16.0]}>{glassMat}<planeGeometry args={[4.2, 3.6]} /></mesh>
      <mesh position={[3.4, 1.8, 16.0]}>{glassMat}<planeGeometry args={[4.2, 3.6]} /></mesh>
      <mesh position={[0, 1.8, 16.0]}><boxGeometry args={[0.08, 3.6, 0.1]} /><meshStandardMaterial color="#1A1E24" metalness={0.8} roughness={0.28} /></mesh>
      <group position={[-0.65, 0, 16.0]}>
        <mesh position={[0, 1.25, 0]}><boxGeometry args={[1.22, 2.5, 0.04]} /><meshPhysicalMaterial color="#CBE0F2" transparent opacity={0.22} roughness={0.04} /></mesh>
        <mesh position={[0.45, 1.08, 0.06]}><cylinderGeometry args={[0.018, 0.018, 0.46, 12]} /><meshStandardMaterial color="#C8A96B" metalness={0.9} roughness={0.24} /></mesh>
        {showDoorHints && <mesh position={[0, 1.48, 0.04]}><planeGeometry args={[0.42, 0.15]} /><meshBasicMaterial map={pullBadge} transparent /></mesh>}
      </group>
      <group position={[1.26, 0, 16.0]} ref={entDoorRef}>
        <mesh position={[-0.61, 1.25, 0]} castShadow><boxGeometry args={[1.22, 2.5, 0.04]} /><meshPhysicalMaterial color="#CBE0F2" transparent opacity={0.22} roughness={0.04} /></mesh>
        <mesh position={[-1.02, 1.08, 0.06]} castShadow><cylinderGeometry args={[0.018, 0.018, 0.46, 12]} /><meshStandardMaterial color="#C8A96B" metalness={0.9} roughness={0.24} /></mesh>
        {showDoorHints && <mesh position={[-0.61, 1.48, 0.04]}><planeGeometry args={[0.42, 0.15]} /><meshBasicMaterial map={pushBadge} transparent /></mesh>}
      </group>
    </group>
  );
}
