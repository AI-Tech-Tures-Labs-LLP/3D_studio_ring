// src/three/Scene.jsx
// ────────────────────────────────────────────────────────────────────────────
// The velvet stage. Sets up the canvas, studio environment, lighting,
// contact shadow, and orbit controls, and registers a snapshot function in
// the store so the order flow can capture the exact ring on screen.
// ────────────────────────────────────────────────────────────────────────────

import React, { Suspense, useEffect, useMemo } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { ContactShadows, OrbitControls } from '@react-three/drei'
import { useStore } from '../store.js'
import { usToInnerDiameterMM } from '../data/catalog.js'
import { bandThicknessMM } from './gems.js'
import { createStudioEnv } from './envTexture.js'
import Ring from './Ring.jsx'

function SnapshotRegistrar() {
  const gl = useThree((s) => s.gl)
  const setSnapshotFn = useStore((s) => s.setSnapshotFn)
  useEffect(() => {
    setSnapshotFn(() => {
      try {
        return gl.domElement.toDataURL('image/png')
      } catch {
        return null
      }
    })
    return () => setSnapshotFn(null)
  }, [gl, setSnapshotFn])
  return null
}

function StageContents() {
  const env = useMemo(() => createStudioEnv(), [])
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    scene.environment = env
    return () => {
      scene.environment = null
    }
  }, [scene, env])

  const autoRotate = useStore((s) => s.autoRotate)
  const ringSize = useStore((s) => s.config.ringSize)
  const bandWidth = useStore((s) => s.config.band.width)
  const floorY = -(usToInnerDiameterMM(ringSize) / 2 + bandThicknessMM(bandWidth) + 0.4)

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[8, 16, 8]} intensity={1.6} />
      <directionalLight position={[-12, 6, -6]} intensity={0.5} color="#cfd8ff" />

      <Ring envMap={env} />

      <ContactShadows
        position={[0, floorY, 0]}
        opacity={0.55}
        scale={60}
        blur={2.4}
        far={24}
        resolution={512}
        color="#000000"
        frames={1}
      />

      <OrbitControls
        autoRotate={autoRotate && !reducedMotion}
        autoRotateSpeed={1.2}
        enablePan={false}
        minDistance={18}
        maxDistance={80}
        target={[0, 5, 0]}
        makeDefault
      />
    </>
  )
}

export default function Scene() {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [13, 9, 26], fov: 35 }}
      gl={{ preserveDrawingBuffer: true, antialias: true, alpha: true, toneMappingExposure: 1.15 }}
    >
      <Suspense fallback={null}>
        <StageContents />
      </Suspense>
      <SnapshotRegistrar />
    </Canvas>
  )
}
