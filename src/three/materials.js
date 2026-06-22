// src/three/materials.js
// ────────────────────────────────────────────────────────────────────────────
// Material factories. One metal material per (color, finish) pair, one melee
// material, diamond tints by colour grade, plus a physically-plausible glass
// fallback for the centre stone when MeshRefractionMaterial can't run.
// ────────────────────────────────────────────────────────────────────────────

import * as THREE from 'three'
import { METALS } from '../data/catalog.js'

const FINISH_ROUGHNESS = { polished: 0.15, matte: 0.5, hammered: 0.32 }

export function metalHex(metalCfg) {
  const m = METALS[metalCfg.kind]
  const color = m.colors[metalCfg.color] || Object.values(m.colors)[0]
  return color.hex
}

export function makeMetalMaterial(metalCfg, finish, envMap) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(metalHex(metalCfg)),
    metalness: 1.0,
    roughness: FINISH_ROUGHNESS[finish] ?? 0.18,
    envMap,
    envMapIntensity: 1.4,
  })
}

// Faint body tint per colour grade — D–F read icy white, sliding toward a
// warm champagne at J. Deliberately subtle; the grade note in the panel does
// the explaining, the stone just whispers it.
export const DIAMOND_TINT = {
  D: '#ffffff',
  E: '#ffffff',
  F: '#ffffff',
  G: '#fffefa',
  H: '#fefcf2',
  I: '#fdf7e3',
  J: '#fbf2d4',
}

export function diamondTint(colorGrade) {
  return new THREE.Color(DIAMOND_TINT[colorGrade] || '#ffffff')
}

// Melee (accent) stones are too small to refract individually on screen —
// a bright glossy standard material with cranked env intensity reads as
// "tiny lit diamond" far better than real refraction would at 1.3 mm.
export function makeMeleeMaterial(envMap) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    metalness: 0.1,
    roughness: 0.06,
    envMap,
    envMapIntensity: 2.2,
  })
}

// Fallback centre-stone material (no custom shader): transmission glass.
export function makePhysicalDiamond(colorGrade, widthMM, envMap) {
  return new THREE.MeshPhysicalMaterial({
    color: diamondTint(colorGrade),
    metalness: 0,
    roughness: 0.02,
    transmission: 0.92,
    ior: 2.4,
    thickness: widthMM * 0.6,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMap,
    envMapIntensity: 1.6,
  })
}
