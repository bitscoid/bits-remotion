import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import React from 'react';
import type {Beat} from './cue';
import {STYLE} from './style-brief';

/**
 * BEAT D — a premium 3D beat (Three.js via @remotion/three).
 *
 * Three.js is required on every BITS browser-engine film: `qc/three_gate.mjs`
 * fails until at least one beat renders a real `<ThreeCanvas>` with `THREE`
 * objects. This file is the built-in premium recipe in code form — see
 * references/PREMIUM-3D.md for the full look guide (materials, lighting,
 * post-processing, camera budgets and the checklist).
 *
 * What is already premium here:
 *   - ACES Filmic tone mapping, sRGB output and a studio PMREM environment
 *     (RoomEnvironment) so metal/glass reflections read as real;
 *   - MeshPhysicalMaterial: brushed champagne metal + clearcoat;
 *   - key + rim + hemisphere lighting instead of a flat ambient wash;
 *   - a smooth lathed/icosahedral hero and one slow deterministic camera move.
 *
 * Replace the hero geometry/colour with a form born from the topic. Keep the
 * keyword as DOM text over the canvas so the sync and geometry gates measure it.
 */

const StudioEnvironment: React.FC = () => {
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);

  React.useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
      gl.toneMapping = THREE.NoToneMapping;
      gl.toneMappingExposure = 1;
    };
  }, [gl, scene]);

  return null;
};

export const SceneThree: React.FC<{beat: Beat}> = ({beat}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const turn = 0.18 + frame * 0.006;
  const lift = Math.sin(frame * 0.012) * 0.04;

  const metal = React.useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(STYLE.palette.accent),
        metalness: 0.92,
        roughness: 0.24,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
        reflectivity: 0.9,
      }),
    [],
  );

  const keyPos = React.useMemo(() => new THREE.Vector3(3.2, 4.2, 5), []);
  const rimPos = React.useMemo(() => new THREE.Vector3(-4, 1.4, -3), []);

  return (
    <AbsoluteFill style={{backgroundColor: STYLE.palette.ground}}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{fov: 40, position: [0, 0.1, 4.2]}}
      >
        <color attach="background" args={[STYLE.palette.ground]} />
        <StudioEnvironment />
        <hemisphereLight args={[0xffffff, 0x14141a, 0.45]} />
        <directionalLight position={keyPos} intensity={4} color="#fff1dd" />
        <directionalLight position={rimPos} intensity={2.2} color="#9cc8ff" />
        <mesh
          position={[0, lift, 0]}
          rotation={[0.35, turn, 0.08]}
          scale={1.28}
          material={metal}
        >
          <icosahedronGeometry args={[1, 2]} />
        </mesh>
      </ThreeCanvas>
      <div
        data-qc="display"
        style={{
          position: 'absolute',
          left: 72,
          top: 1360,
          color: STYLE.palette.ink,
          fontFamily: STYLE.type.displayFamily,
          fontWeight: STYLE.type.displayWeight,
          fontSize: 104,
          lineHeight: 1.05,
        }}
      >
        {beat.text}
      </div>
    </AbsoluteFill>
  );
};
