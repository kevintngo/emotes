# Fitting a prop

[Props.glb](../pack/Props.glb) holds 26 pieces for the [Emotes rig](../pack/Emotes.glb). All textures are embedded. The dummy, skeleton and animation tracks are unchanged when a prop is added.

![Material details at close range](props.jpg)

| Clip | Piece | Joint |
| --- | --- | --- |
| `MatchPoint` | Woven headband and two wristbands | `head`, `lowerarm_l`, `lowerarm_r` |
| `CurtainCall` | Satin bow tie and buttons | `spine_03` |
| `ShortCircuit` | Spring antenna | `head` |
| `HeavyLifting` | Leather belt and two wrist straps | `spine_01`, `lowerarm_l`, `lowerarm_r` |
| `PocketBeat` | Over-ear headphones | `head` |
| `ShockwaveA` | Right sparring wrap | `lowerarm_r` |
| `ShockwaveB` | Left sparring wrap | `lowerarm_l` |
| `LeftHangingB` | Sunglasses | `head` |
| `QuickDrawA` | Sandstone felt hat | `head` |
| `QuickDrawB` | Chestnut felt hat | `head` |
| `PerfectTen` | Judging paddle | `hand_r` |
| `LightsOut` | Nightcap | `head` |
| `SoundCheck` | Megaphone | `hand_r` |
| `Rimshot` | Maple drumsticks | `hand_l`, `hand_r` |
| `PowerChord` | Guitar and shoulder strap | `spine_03` |
| `FrontRow` | Foam finger | `hand_r` |
| `RoyalWave` | Garnet crown | `head` |
| `PhotoOp` | Camera phone | `hand_r` |
| `StringTheoryA` | Velvet top hat | `head` |
| `NearMissA` | Red head tie | `head` |
| `NearMissB` | Teal head tie | `head` |

## Three.js

```js
import { loadEmotes } from '../examples/three.js'

const emotes = await loadEmotes()
await emotes.loadProps()
const duel = emotes.create('QuickDraw', { loop: true })
scene.add(duel.group)
```

Call `duel.update(deltaSeconds)` each frame. Set `props: false` when creating an instance to omit accessories. Use `duel.remove()` when the performance ends and `emotes.dispose()` when you are done with the library. Existing performances keep their original setup when the prop library loads.

## Blender

Open [Emotes.blend](../pack/Blender/Emotes.blend) and choose a numbered scene. The prop meshes and textures are embedded. Use **Material Preview** or render with the scene camera. Each fitted scene has a **Props** collection in the Outliner. Switch off its viewport and render visibility to hide all of its accessories.

The optional [Python helper](../examples/blender.py) selects the same scenes. Call `play_emote("QuickDraw")` for the fitted pair or `play_emote("QuickDraw", props=False)` for the plain dummies. Either individual role ID also selects the paired scene.

## Unreal Engine

The [native project](../pack/Unreal) contains a map per emote. Select a prop under its skeletal mesh actor in the World Outliner. For another copy of the supplied skeleton, attach the matching static mesh to the bone listed above with **Snap to Target**. See [the Unreal guide](unreal.md).

## Other rigs and engines

Each `Display_` node positions a piece for browsing. Its child has the local origin needed for attachment and a name like `QuickDrawA_head`. Read its `extras.clip` and `extras.bone` to find the intended action and parent. Keep all material primitives together.

On the supplied glTF rig, parent the child directly to the named joint with zero local translation, identity rotation and unit scale. Discard the display transform. Units are meters, +Y is up and +X is forward. If the importer reorients bones, `extras.bindRotation` gives the original joint orientation in the rest pose, in glTF quaternion order `[x, y, z, w]`. The Blender scene builder uses this to correct the local axes.

For a retargeted character, fit the mesh to the target joint or socket. Check the full action after changing proportions. In particular, check the right index finger during frames 140–152 of `QuickDrawA` and the crossed wrists in any replacement pair.

The [catalog](../pack/catalog.json) stores the node, parent bone and label under each clip's `props` array. A guitar follows the chest so both hands can move independently. For a new character, fit the strap first, then adjust the fret hand and strumming hand. See [contact checks](retarget.md#check-the-fit) for the phone, megaphone and other close gestures.

## Editing

Change the clip assignments in [props.js](../body/props.js). [surfaces.js](../body/surfaces.js) builds repeatable base color, normal and roughness maps. [western.js](../body/western.js) defines the crown, curved brim, edge binding, stitching and hardware of each hat.

Run `npm run export` after edits, then rebuild the artwork and player as described in [the build notes](build.md). `npm test` checks the motions and attachment clearance. `npm run check` checks the offline player and compares the exported props with their source meshes during playback.
