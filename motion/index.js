import { matchPoint, notMe, curtain } from './openers.js'
import { shortCircuit, louder, veto } from './replies.js'
import { heavyLifting, cantLook, yourMove } from './challenges.js'
import { switchstep, peakForm, pocketBeat } from './accents.js'
import { shockwave, leftHanging, quickDraw } from './partners.js'
export const clips = [
  matchPoint,
  notMe,
  curtain,
  shortCircuit,
  louder,
  veto,
  heavyLifting,
  cantLook,
  yourMove,
  switchstep,
  peakForm,
  pocketBeat,
  ...leftHanging,
  ...quickDraw,
  ...shockwave,
]
export const groups = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [9, 10, 11],
  [12, 13],
  [14, 15],
  [16, 17],
]
export const emotes = clips
  .filter((c) => c.role !== 'B')
  .map((c) => ({
    id: c.pairing ?? c.id,
    label: c.label,
    frames: c.frames,
    hit: c.hit,
    spacing: c.spacing,
    takes: c.partner ? [c, clips.find((k) => k.id === c.partner)] : [c],
  }))
