import { V, X, Y, PI, rx, ry, rz, rot } from './math.js'

export const handleBase = V(0.0833, -0.033, 0)
export const handleRotation = rx(-PI / 2).multiply(rz(-0.24))
const held = (p) => rot(handleRotation, p).add(handleBase)

export const hornCenter = V(-0.025, 0.151, 0.003)
export const hornAngle = ry(-0.5).multiply(rz(-0.31))
export const hornFrame = handleRotation.clone().multiply(hornAngle)
export const mic = held(hornCenter).add(rot(hornFrame, [-0.16865, 0, 0]))
export const hornAxis = rot(hornFrame, X)
export const mouth = V(0.132, 0.0315, 0)

export const cradle = V(0, 0.142, 0)
export const tilt = ry(-0.4).multiply(rz(PI / 2 + 0.68))
export const cameraFrame = handleRotation.clone().multiply(tilt)
export const sensor = V(0.067, 0.012, 0)
export const phoneCenter = V(0.104, 0, 0)
export const lens = held(cradle).add(rot(cameraFrame, sensor.clone().add(phoneCenter)))
export const viewAxis = rot(cameraFrame, Y)
