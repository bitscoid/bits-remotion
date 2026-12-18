import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import React from 'react';
import type {Beat} from './cue';
import {STYLE} from './style-brief';

/**
 * BEAT D — a 3D beat (Three.js via @remotion/three).
 *
 * Three.js is required on every BITS browser-engine film: `qc/three_gate.mjs`
 * fails until at least one beat renders a real `<ThreeCanvas>` with `THREE`
 * objects. This file is one working example, not the shape of your film —
 * replace the object, camera and lighting with a form born from the topic.
 *
 * Mechanics that still apply here:
 *   - everything is a pure function of the frame (rotation = f(frame));
 *   - the beat lives inside its <Sequence> window;
 *   - the keyword stays DOM text over the canvas so the sync and geometry
 *     gates can measure it.
 */
export const SceneThree: React.FC<{beat: Beat}> = ({beat}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const turn = frame * 0.012;
  const accent = React.useMemo(() => new THREE.Color(STYLE.palette.accent), []);
  const lightAt = React.useMemo(() => new THREE.Vector3(3, 2, 4), []);

  return (
    <AbsoluteFill style={{backgroundColor: STYLE.palette.ground}}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{fov: 42, position: [0, 0, 4.2]}}
      >
        <color attach="background" args={[STYLE.palette.ground]} />
        <ambientLight intensity={0.75} />
        <directionalLight position={lightAt} intensity={1.3} />
        <mesh rotation={[0.35, turn, 0.08]} scale={1.4}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={accent} roughness={0.45} />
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
