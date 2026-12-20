import { instrument } from './guitar.js'
import { crown, nightCap, topHat, ribbons, foam } from './wardrobe.js'
import { placard, handset, sticks, horn } from './handheld.js'
import { western } from './western.js'
import { sports, lifting, wraps } from './sports.js'
import { phones, antenna } from './audio.js'
import { bow, shades } from './evening.js'
const styles = {
  PowerChord: instrument,
  RoyalWave: crown,
  LightsOut: nightCap,
  FrontRow: foam,
  StringTheoryA: topHat,
  NearMissA: () => ribbons(true),
  NearMissB: () => ribbons(false),
  PerfectTen: placard,
  PhotoOp: handset,
  Rimshot: sticks,
  SoundCheck: horn,
  MatchPoint: sports,
  PocketBeat: phones,
  ShortCircuit: antenna,
  LeftHangingB: shades,
  ShockwaveA: () => wraps('_r'),
  ShockwaveB: () => wraps('_l'),
  CurtainCall: bow,
  HeavyLifting: lifting,
  QuickDrawA: () => [western()],
  QuickDrawB: () => [western(true)],
}
const cache = new Map()
const active = new WeakMap()
export function accessories(id) {
  if (!Object.hasOwn(styles, id)) return []
  if (!cache.has(id)) cache.set(id, styles[id]())
  return cache.get(id)
}
export function dress(root, id) {
  const prev = active.get(root)
  if (prev?.id === id) return
  if (prev) for (const m of prev.items) m.removeFromParent()
  const items = accessories(id).map(({ bone, object }) => {
    const copy = object.clone(true)
    root.getObjectByName(bone).add(copy)
    return copy
  })
  active.set(root, { id, items })
}
