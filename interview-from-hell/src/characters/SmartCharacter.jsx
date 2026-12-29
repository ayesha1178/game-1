import React, { useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import ArticulatedHuman from './ArticulatedHuman';

const glbExistsCache = new Map();

function LoadedGLBModel({ url, position, rotation, scale = 1, pose }) {
  const { scene, animations } = useGLTF(url);
  const { actions, names } = useAnimations(animations, scene);

  useEffect(() => {
    if (!names.length) return;
    const desired =
      pose === 'walking' ? names.find((n) => /walk/i.test(n)) :
      pose === 'sitting' ? names.find((n) => /sit/i.test(n)) :
      names.find((n) => /idle/i.test(n)) || names[0];
    if (desired && actions[desired]) {
      Object.values(actions).forEach((a) => a?.fadeOut(0.2));
      actions[desired].reset().fadeIn(0.25).play();
    }
  }, [actions, names, pose]);

  useFrame(() => {
    scene.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
  });

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <primitive object={scene} />
    </group>
  );
}

/**
 * Automatically loads `/models/<modelName>.glb` if placed in `public/models/`.
 * Uses a quiet fetch check first so missing optional GLBs never spam console errors,
 * and seamlessly falls back to the articulated procedural human rig.
 */
export default function SmartCharacter({ modelName, ...humanProps }) {
  const url = modelName ? `/models/${modelName}.glb` : null;
  const [hasGlb, setHasGlb] = useState(() => (url ? glbExistsCache.get(url) === true : false));

  useEffect(() => {
    if (!url || glbExistsCache.has(url)) return;
    let active = true;
    fetch(url, { method: 'HEAD' })
      .then((res) => {
        const ok = res.ok && !(res.headers.get('content-type') || '').includes('text/html');
        glbExistsCache.set(url, ok);
        if (active && ok) setHasGlb(true);
      })
      .catch(() => {
        glbExistsCache.set(url, false);
      });
    return () => {
      active = false;
    };
  }, [url]);

  if (hasGlb && url) {
    return (
      <LoadedGLBModel
        url={url}
        position={humanProps.position}
        rotation={humanProps.rotation}
        scale={humanProps.scale}
        pose={humanProps.pose}
      />
    );
  }

  return <ArticulatedHuman {...humanProps} />;
}
