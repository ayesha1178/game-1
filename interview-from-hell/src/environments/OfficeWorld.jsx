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

/** Reusable Executive Swivel Chair */
export function OfficeChair({ position = [0, 0, 0], rotation = [0, 0, 0], executive = true, highlight = false, fallen = false }) {
  const leatherColor = executive ? '#181B20' : '#242933';
  const backH = executive ? 0.68 : 0.54;
  return (
    <group position={position} rotation={[fallen ? -1.15 : 0, rotation[1] ?? 0, 0]}>
      {/* 5-star Chrome Base */}
      {[0, 1, 2, 3, 4].map((i) => {
        const ang = (i * Math.PI * 2) / 5;
        return (
          <group key={i} rotation={[0, ang, 0]} position={[0, 0.06, 0]}>
            <mesh position={[0.16, 0, 0]} castShadow>
              <boxGeometry args={[0.32, 0.025, 0.032]} />
              <meshStandardMaterial color="#BFC6CE" metalness={0.88} roughness={0.22} />
            </mesh>
            <mesh position={[0.3, -0.035, 0]}>
              <cylinderGeometry args={[0.026, 0.026, 0.025, 10]} />
              <meshStandardMaterial color="#14161A" roughness={0.7} />
            </mesh>
          </group>
        );
      })}
      {/* Pneumatic Piston */}
      <mesh position={[0, 0.27, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.034, 0.42, 12]} />
        <meshStandardMaterial color="#20242A" metalness={0.75} roughness={0.28} />
      </mesh>
      {/* Seat Cushion */}
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.085, 0.5]} />
        <meshStandardMaterial color={leatherColor} roughness={0.52} metalness={0.05} />
      </mesh>
      {/* Backrest */}
      <mesh position={[0, 0.48 + backH / 2, -0.23]} rotation={[-0.08, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.48, backH, 0.075]} />
        <meshStandardMaterial color={leatherColor} roughness={0.5} metalness={0.06} />
      </mesh>
      {/* Armrests */}
      {[-0.27, 0.27].map((ax, i) => (
        <group key={i} position={[ax, 0.62, -0.02]}>
          <mesh position={[0, -0.08, 0]}>
            <boxGeometry args={[0.024, 0.16, 0.03]} />
            <meshStandardMaterial color="#BFC6CE" metalness={0.85} roughness={0.24} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.055, 0.028, 0.34]} />
            <meshStandardMaterial color="#15181C" roughness={0.58} />
          </mesh>
        </group>
      ))}
      {highlight && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
          <ringGeometry args={[0.42, 0.5, 32]} />
          <meshBasicMaterial color="#C8A96B" transparent opacity={0.85} />
        </mesh>
      )}
    </group>
  );
}

/** Potted Luxury Indoor Ficus Plant */
function IndoorPlant({ position = [0, 0, 0], scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.18, 0.52, 16]} />
        <meshStandardMaterial color="#ECEAE4" roughness={0.58} />
      </mesh>
      <mesh position={[0, 0.51, 0]}>
        <cylinderGeometry args={[0.21, 0.21, 0.04, 14]} />
        <meshStandardMaterial color="#3B2E22" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.85, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.04, 0.72, 8]} />
        <meshStandardMaterial color="#59402C" roughness={0.9} />
      </mesh>
      {[
        [0, 1.28, 0, 0.32],
        [-0.2, 1.12, 0.14, 0.24],
        [0.2, 1.16, -0.1, 0.25],
        [0.08, 1.48, 0.06, 0.2],
        [-0.12, 1.38, -0.14, 0.22],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <dodecahedronGeometry args={[r, 1]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#2E5636' : '#3B6A42'} roughness={0.72} />
        </mesh>
      ))}
    </group>
  );
}

/** Sleek Aluminum Corporate Laptop */
export function Laptop({ position = [0, 0, 0], rotation = [0, 0, 0], wet = false }) {
  const screenTex = useMemo(() => getLaptopScreenTexture(wet ? 'wet' : 'notes'), [wet]);
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.34, 0.014, 0.23]} />
        <meshStandardMaterial color="#C8CFD8" metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[0, 0.008, 0.01]}>
        <boxGeometry args={[0.29, 0.004, 0.12]} />
        <meshStandardMaterial color="#1A1E24" roughness={0.62} />
      </mesh>
      <group position={[0, 0.008, -0.115]} rotation={[-0.3, 0, 0]}>
        <mesh position={[0, 0.115, 0]} castShadow>
          <boxGeometry args={[0.34, 0.23, 0.01]} />
          <meshStandardMaterial color="#C8CFD8" metalness={0.86} roughness={0.26} />
        </mesh>
        <mesh position={[0, 0.115, 0.006]}>
          <planeGeometry args={[0.31, 0.2]} />
          <meshStandardMaterial map={screenTex} emissiveMap={screenTex} emissive="#7AA6CE" emissiveIntensity={wet ? 0.5 : 0.35} roughness={0.18} />
        </mesh>
      </group>
    </group>
  );
}

/** Working Wall Clock */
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
        <cylinderGeometry args={[0.28, 0.28, 0.04, 32]} />
        <meshStandardMaterial color="#14181F" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.022]}>
        <circleGeometry args={[0.25, 32]} />
        <meshStandardMaterial color="#F2F0EA" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.028]} rotation={[0, 0, -2.1]}>
        <boxGeometry args={[0.016, 0.13, 0.004]} />
        <meshStandardMaterial color="#111419" />
      </mesh>
      <mesh ref={minRef} position={[0, 0, 0.031]}>
        <boxGeometry args={[0.01, 0.19, 0.004]} />
        <meshStandardMaterial color="#111419" />
      </mesh>
      <mesh ref={secRef} position={[0, 0, 0.035]}>
        <boxGeometry args={[0.004, 0.21, 0.004]} />
        <meshStandardMaterial color="#B8433B" />
      </mesh>
    </group>
  );
}

/** Complete Seamless Luxury Corporate HQ (Reception + Corridor + Interview Room + Elevator Lobby) */
export default function OfficeWorld({
  entranceDoorOpen = 0, // 0..1
  room403DoorOpen = 0, // 0..1
  elevatorOpen = 0,
  highlightChair = false,
  chairFallen = false,
  laptopWet = false,
  puddleRadius = 0,
  showDoorHints = false,
  activeStage = 0,
  badgeReady = false,
}) {
  const marble = useMemo(() => getMarbleTexture(), []);
  const walnut = useMemo(() => getWalnutTexture(), []);
  const skyline = useMemo(() => getCitySkylineTexture(), []);
  const logoWall = useMemo(() => getLogoWallTexture(), []);
  const sign401 = useMemo(() => getSignTexture('401', 'CEO SUITE', '#C95A52'), []);
  const sign402 = useMemo(() => getSignTexture('402', 'HR OPERATIONS', '#8CA3BA'), []);
  const sign403 = useMemo(() => getSignTexture('403', 'INTERVIEW ROOM', '#C8A96B'), []);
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
    <meshPhysicalMaterial
      color="#C9DCEC"
      transparent
      opacity={0.22}
      roughness={0.05}
      metalness={0.12}
      reflectivity={0.95}
    />
  );

  return (
    <group>
      {/* Continuous Luxury Calacatta Marble Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 7]} receiveShadow>
        <planeGeometry args={[22, 28]} />
        <meshStandardMaterial map={marble} roughness={0.18} metalness={0.08} />
      </mesh>

      {/* Subtle Ceiling with Linear Architectural LED Strips */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.6, 7]}>
        <planeGeometry args={[22, 28]} />
        <meshStandardMaterial color="#EAECEF" roughness={0.85} />
      </mesh>
      {[-2, 1.5, 6.5, 11, 15].map((lz, i) => (
        <mesh key={i} position={[0, 3.55, lz]}>
          <boxGeometry args={[4.4, 0.06, 0.14]} />
          <meshStandardMaterial color="#FFFFFF" emissive="#FFF8E8" emissiveIntensity={1.5} />
        </mesh>
      ))}

      {/* ===== EXTERIOR CITY SKYLINE BACKDROP (Window at z = -5.4) ===== */}
      <mesh position={[0, 2.2, -7.8]}>
        <planeGeometry args={[22, 8.2]} />
        <meshBasicMaterial map={skyline} />
      </mesh>

      {/* ===== INTERVIEW ROOM WALLS (z = -5..3.5, x = -5.5..5.5) ===== */}
      {/* Floor-to-ceiling Window Mullions */}
      {[-4.2, -2.1, 0, 2.1, 4.2].map((mx, i) => (
        <mesh key={i} position={[mx, 1.8, -5]}>
          <boxGeometry args={[0.09, 3.6, 0.12]} />
          <meshStandardMaterial color="#181C22" metalness={0.78} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0, 1.8, -5.05]}>{glassMat}<planeGeometry args={[11, 3.6]} /></mesh>

      {/* Left & Right Wood Slat Feature Walls */}
      <mesh position={[-5.5, 1.8, -0.75]} receiveShadow>
        <boxGeometry args={[0.25, 3.6, 8.8]} />
        <meshStandardMaterial map={walnut} roughness={0.62} />
      </mesh>
      {Array.from({ length: 18 }).map((_, i) => (
        <mesh key={i} position={[-5.34, 1.8, -4.6 + i * 0.45]}>
          <boxGeometry args={[0.06, 3.55, 0.1]} />
          <meshStandardMaterial color="#3A2519" roughness={0.65} />
        </mesh>
      ))}
      <mesh position={[5.5, 1.8, 4.5]} receiveShadow>
        <boxGeometry args={[0.25, 3.6, 20]} />
        <meshStandardMaterial color="#E6E4DF" roughness={0.82} />
      </mesh>
      {/* Left Corridor Wall */}
      <mesh position={[-5.5, 1.8, 10.5]} receiveShadow>
        <boxGeometry args={[0.25, 3.6, 16]} />
        <meshStandardMaterial color="#E4E2DD" roughness={0.82} />
      </mesh>
      {/* Rear Reception Wall */}
      <mesh position={[0, 1.8, 19.8]} receiveShadow>
        <boxGeometry args={[12, 3.6, 0.25]} />
        <meshStandardMaterial color="#DDE0E4" roughness={0.8} />
      </mesh>

      {/* Wall Clock inside Interview Room */}
      <WallClock position={[-5.32, 2.35, -0.8]} />

      {/* ===== INTERVIEW ROOM FURNITURE ===== */}
      {/* Executive Walnut Conference Table */}
      <group position={[0, 0, -0.15]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.7, 0.065, 1.38]} />
          <meshStandardMaterial map={walnut} roughness={0.34} metalness={0.08} />
        </mesh>
        {/* Table matte brass edge trim */}
        <mesh position={[0, 0.74, 0.695]}>
          <boxGeometry args={[3.72, 0.018, 0.012]} />
          <meshStandardMaterial color="#BFA268" metalness={0.85} roughness={0.28} />
        </mesh>
        {/* Heavy Architectural Pedestal Legs */}
        {[-1.25, 1.25].map((lx, i) => (
          <mesh key={i} position={[lx, 0.36, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.14, 0.72, 0.92]} />
            <meshStandardMaterial color="#181C22" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}

        {/* 3 Interviewer Laptops */}
        <Laptop position={[-1.08, 0.775, -0.22]} rotation={[0, 0.14, 0]} />
        <Laptop position={[0.02, 0.775, -0.22]} rotation={[0, 0, 0]} />
        <Laptop position={[1.08, 0.775, -0.22]} rotation={[0, -0.18, 0]} wet={laptopWet} />

        {/* Water Jug (center-left of table) */}
        <group position={[-0.42, 0.775, 0.05]}>
          <mesh position={[0, 0.125, 0]} castShadow>
            <cylinderGeometry args={[0.068, 0.082, 0.25, 20]} />
            <meshPhysicalMaterial color="#DCECF8" transparent opacity={0.42} roughness={0.05} metalness={0.08} />
          </mesh>
          <mesh position={[0, 0.09, 0]}>
            <cylinderGeometry args={[0.062, 0.075, 0.16, 18]} />
            <meshPhysicalMaterial color="#9AC5E6" transparent opacity={0.56} roughness={0.08} />
          </mesh>
        </group>

        {/* Interviewer Water Glasses */}
        {[-0.78, 0.38, 0.78].map((gx, i) => (
          <group key={i} position={[gx, 0.775, -0.02]}>
            <mesh position={[0, 0.058, 0]} castShadow>
              <cylinderGeometry args={[0.036, 0.032, 0.115, 16]} />
              <meshPhysicalMaterial color="#DCECF8" transparent opacity={0.44} roughness={0.05} />
            </mesh>
            <mesh position={[0, 0.036, 0]}>
              <cylinderGeometry args={[0.031, 0.028, 0.068, 14]} />
              <meshPhysicalMaterial color="#8EC0E8" transparent opacity={0.58} roughness={0.06} />
            </mesh>
          </group>
        ))}

        {/* Expanding water spill puddle on table */}
        {puddleRadius > 0.01 && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.28, 0.775, 0.22]}>
            <circleGeometry args={[puddleRadius, 24]} />
            <meshPhysicalMaterial color="#7DB8E8" transparent opacity={0.52} roughness={0.04} metalness={0.1} />
          </mesh>
        )}

        {/* Notepad & Pen beside Ms. Meera */}
        <mesh position={[-0.18, 0.778, -0.35]} rotation={[0, 0.12, 0]}>
          <boxGeometry args={[0.22, 0.008, 0.28]} />
          <meshStandardMaterial color="#F2EFE8" roughness={0.9} />
        </mesh>
      </group>

      {/* 3 Executive Chairs for Interviewers */}
      <OfficeChair position={[-1.08, 0, -1.32]} rotation={[0, 0, 0]} executive />
      <OfficeChair position={[0.0, 0, -1.32]} rotation={[0, 0, 0]} executive />
      <OfficeChair position={[1.08, 0, -1.32]} rotation={[0, 0, 0]} executive />

      {/* Candidate Chair (with highlight ring on Stage 5!) */}
      <OfficeChair
        position={[0, 0, 1.38]}
        rotation={[0, Math.PI, 0]}
        executive={false}
        highlight={highlightChair}
        fallen={chairFallen}
      />

      {/* Interview Room Potted Plants */}
      <IndoorPlant position={[-4.6, 0, -4.1]} scale={1.15} />
      <IndoorPlant position={[4.5, 0, -4.1]} scale={1.1} />

      {/* ===== INTERVIEW ROOM FRONT GLASS WALL & DOOR 403 (z = 3.5) ===== */}
      <mesh position={[-3.1, 1.8, 3.5]}>{glassMat}<planeGeometry args={[4.8, 3.6]} /></mesh>
      <mesh position={[3.1, 1.8, 3.5]}>{glassMat}<planeGeometry args={[4.8, 3.6]} /></mesh>
      {/* Door frame */}
      <mesh position={[-0.72, 1.8, 3.5]}>
        <boxGeometry args={[0.1, 3.6, 0.14]} />
        <meshStandardMaterial color="#181C22" metalness={0.75} roughness={0.3} />
      </mesh>
      <mesh position={[0.72, 1.8, 3.5]}>
        <boxGeometry args={[0.1, 3.6, 0.14]} />
        <meshStandardMaterial color="#181C22" metalness={0.75} roughness={0.3} />
      </mesh>
      {/* Hinged Door 403 */}
      <group position={[-0.68, 0, 3.5]} ref={r403DoorRef}>
        <mesh position={[0.68, 1.15, 0]} castShadow>
          <boxGeometry args={[1.36, 2.3, 0.05]} />
          <meshPhysicalMaterial color="#BBD2E6" transparent opacity={0.32} roughness={0.05} metalness={0.1} />
        </mesh>
        {/* Brass door handle */}
        <mesh position={[1.18, 1.05, 0.06]} castShadow>
          <cylinderGeometry args={[0.018, 0.018, 0.42, 10]} />
          <meshStandardMaterial color="#C8A96B" metalness={0.9} roughness={0.25} />
        </mesh>
        {activeStage === 2 && (
          <mesh position={[1.18, 1.05, 0.1]}>
            <ringGeometry args={[0.09, 0.125, 24]} />
            <meshBasicMaterial color="#E6C97A" transparent opacity={0.9} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>
      {/* Room 403 Sign */}
      <mesh position={[1.45, 2.05, 3.58]}>
        <planeGeometry args={[0.92, 0.29]} />
        <meshStandardMaterial map={sign403} roughness={0.3} />
      </mesh>

      {/* ===== CORRIDOR WRONG DOORS (401 CEO Suite, 402 HR Ops) ===== */}
      {/* 401 CEO Suite (Left Wall) */}
      <group position={[-5.35, 0, 6.2]}>
        <mesh position={[0, 1.15, 0]}>
          <boxGeometry args={[0.08, 2.3, 1.1]} />
          <meshStandardMaterial map={walnut} roughness={0.48} />
        </mesh>
        <mesh position={[0.07, 1.9, 0.95]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.92, 0.29]} />
          <meshStandardMaterial map={sign401} roughness={0.3} />
        </mesh>
      </group>
      {/* 402 HR Ops (Left Wall) */}
      <group position={[-5.35, 0, 9.2]}>
        <mesh position={[0, 1.15, 0]}>
          <boxGeometry args={[0.08, 2.3, 1.1]} />
          <meshStandardMaterial map={walnut} roughness={0.48} />
        </mesh>
        <mesh position={[0.07, 1.9, 0.95]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.92, 0.29]} />
          <meshStandardMaterial map={sign402} roughness={0.3} />
        </mesh>
      </group>

      {/* ===== ELEVATOR LOBBY (Right side of Corridor, x = 5.35, z = 7.4) ===== */}
      <group position={[5.35, 0, 7.4]}>
        {/* Stainless Steel Double Doors */}
        <mesh position={[0, 1.2, -0.58 - elevatorOpen * 0.45]}>
          <boxGeometry args={[0.08, 2.4, 1.12]} />
          <meshStandardMaterial color="#BFC6CE" metalness={0.9} roughness={0.22} />
        </mesh>
        <mesh position={[0, 1.2, 0.58 + elevatorOpen * 0.45]}>
          <boxGeometry args={[0.08, 2.4, 1.12]} />
          <meshStandardMaterial color="#BFC6CE" metalness={0.9} roughness={0.22} />
        </mesh>
        {/* Brass elevator frame */}
        <mesh position={[-0.06, 2.48, 0]}>
          <boxGeometry args={[0.08, 0.16, 2.45]} />
          <meshStandardMaterial color="#C8A96B" metalness={0.85} roughness={0.28} />
        </mesh>
        {/* Illuminated Call Button Panel */}
        <mesh position={[-0.06, 1.22, -1.4]}>
          <boxGeometry args={[0.05, 0.28, 0.12]} />
          <meshStandardMaterial color="#181C22" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[-0.095, 1.22, -1.4]} rotation={[0, -Math.PI / 2, 0]}>
          <circleGeometry args={[0.028, 16]} />
          <meshStandardMaterial color="#E6C97A" emissive="#E6C97A" emissiveIntensity={activeStage === 8 ? 2.8 : 1.4} />
        </mesh>
        {activeStage === 8 && (
          <mesh position={[-0.12, 1.22, -1.4]} rotation={[0, -Math.PI / 2, 0]}>
            <ringGeometry args={[0.075, 0.105, 24]} />
            <meshBasicMaterial color="#E6C97A" transparent opacity={0.92} side={THREE.DoubleSide} />
          </mesh>
        )}
        {/* Subtle Clear Glass Trap Partition right beside corridor exit! */}
        <mesh position={[-1.4, 1.5, -1.8]} rotation={[0, 0, 0]}>
          <boxGeometry args={[2.6, 3.0, 0.04]} />
          <meshPhysicalMaterial color="#CFE4F4" transparent opacity={0.14} roughness={0.04} metalness={0.1} />
        </mesh>
        {/* Minimalist glass edge strip for fair readability */}
        <mesh position={[-1.4, 0.04, -1.8]}>
          <boxGeometry args={[2.62, 0.08, 0.06]} />
          <meshStandardMaterial color="#252B33" metalness={0.75} roughness={0.35} />
        </mesh>
        <mesh position={[-2.72, 1.5, -1.8]}>
          <boxGeometry args={[0.06, 3.0, 0.08]} />
          <meshStandardMaterial color="#1A1E24" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>

      {/* ===== RECEPTION AREA (z = 11.5..19.5) ===== */}
      {/* Corporate Logo Feature Wall */}
      <mesh position={[-2.9, 1.85, 11.7]} receiveShadow>
        <boxGeometry args={[5.2, 3.6, 0.18]} />
        <meshStandardMaterial color="#161B23" roughness={0.62} />
      </mesh>
      <mesh position={[-2.8, 2.15, 11.82]}>
        <planeGeometry args={[3.4, 1.05]} />
        <meshBasicMaterial map={logoWall} transparent />
      </mesh>

      {/* Curved Marble & Walnut Reception Counter */}
      <group position={[0, 0, 12.6]}>
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.9, 1.04, 0.82]} />
          <meshStandardMaterial map={walnut} roughness={0.44} />
        </mesh>
        <mesh position={[0, 1.07, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.02, 0.06, 0.92]} />
          <meshStandardMaterial map={marble} roughness={0.18} metalness={0.06} />
        </mesh>
        {/* Reception Sign-In Tablet */}
        <mesh position={[0.45, 1.18, 0.25]} rotation={[-0.5, 0, 0]} castShadow>
          <boxGeometry args={[0.38, 0.26, 0.02]} />
          <meshStandardMaterial color="#1A2430" emissive="#5C8BB8" emissiveIntensity={0.45} roughness={0.2} />
        </mesh>
        {/* Visitor Badge */}
        <mesh position={[-0.45, 1.11, 0.28]}>
          <boxGeometry args={[0.14, 0.012, 0.2]} />
          <meshStandardMaterial
            color="#C8A96B"
            metalness={0.55}
            roughness={0.32}
            emissive={badgeReady ? '#E6C97A' : '#000000'}
            emissiveIntensity={badgeReady ? 1.2 : 0}
          />
        </mesh>
        {activeStage === 1 && (
          <mesh position={badgeReady ? [-0.45, 1.15, 0.28] : [0.45, 1.24, 0.25]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.12, 0.16, 24]} />
            <meshBasicMaterial color="#E6C97A" transparent opacity={0.92} side={THREE.DoubleSide} />
          </mesh>
        )}
        {/* Desktop Monitor */}
        <mesh position={[-0.65, 1.32, -0.15]}>
          <boxGeometry args={[0.56, 0.34, 0.03]} />
          <meshStandardMaterial color="#14181E" roughness={0.3} />
        </mesh>
      </group>

      {/* Reception Waiting Sofa + Plant */}
      <group position={[-3.4, 0, 14.5]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.42, 0.82]} />
          <meshStandardMaterial color="#2D333E" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.62, -0.34]} castShadow>
          <boxGeometry args={[2.1, 0.56, 0.16]} />
          <meshStandardMaterial color="#2D333E" roughness={0.78} />
        </mesh>
      </group>
      <IndoorPlant position={[3.8, 0, 13.8]} scale={1.25} />
      <IndoorPlant position={[-4.2, 0, 17.5]} scale={1.1} />

      {/* ===== RECEPTION GLASS ENTRANCE DOORS (z = 16.0 — Level 1!) ===== */}
      <mesh position={[-3.4, 1.8, 16.0]}>{glassMat}<planeGeometry args={[4.2, 3.6]} /></mesh>
      <mesh position={[3.4, 1.8, 16.0]}>{glassMat}<planeGeometry args={[4.2, 3.6]} /></mesh>
      {/* Center mullion */}
      <mesh position={[0, 1.8, 16.0]}>
        <boxGeometry args={[0.08, 3.6, 0.1]} />
        <meshStandardMaterial color="#1A1E24" metalness={0.8} roughness={0.28} />
      </mesh>
      {/* Left Fixed Glass Door Trap */}
      <group position={[-0.65, 0, 16.0]}>
        <mesh position={[0, 1.25, 0]}>
          <boxGeometry args={[1.22, 2.5, 0.04]} />
          <meshPhysicalMaterial color="#CBE0F2" transparent opacity={0.26} roughness={0.05} />
        </mesh>
        <mesh position={[0.45, 1.08, 0.06]}>
          <cylinderGeometry args={[0.02, 0.02, 0.46, 10]} />
          <meshStandardMaterial color="#C8A96B" metalness={0.9} roughness={0.25} />
        </mesh>
        {showDoorHints && (
          <mesh position={[0, 1.48, 0.04]}>
            <planeGeometry args={[0.46, 0.17]} />
            <meshBasicMaterial map={pullBadge} transparent />
          </mesh>
        )}
      </group>
      {/* Right Hinged PUSH Glass Door */}
      <group position={[1.26, 0, 16.0]} ref={entDoorRef}>
        <mesh position={[-0.61, 1.25, 0]} castShadow>
          <boxGeometry args={[1.22, 2.5, 0.04]} />
          <meshPhysicalMaterial color="#CBE0F2" transparent opacity={0.26} roughness={0.05} />
        </mesh>
        <mesh position={[-1.02, 1.08, 0.06]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.46, 10]} />
          <meshStandardMaterial color="#C8A96B" metalness={0.9} roughness={0.25} />
        </mesh>
        {activeStage === 0 && (
          <mesh position={[-1.02, 1.08, 0.1]}>
            <ringGeometry args={[0.09, 0.125, 24]} />
            <meshBasicMaterial color="#E6C97A" transparent opacity={0.92} side={THREE.DoubleSide} />
          </mesh>
        )}
        {showDoorHints && (
          <mesh position={[-0.61, 1.48, 0.04]}>
            <planeGeometry args={[0.46, 0.17]} />
            <meshBasicMaterial map={pushBadge} transparent />
          </mesh>
        )}
      </group>
    </group>
  );
}
