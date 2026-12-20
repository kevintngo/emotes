# Retarget the emotes

Use [Royal Wave](../pack/clips/RoyalWave.glb) as a first test. The raised hand makes a reversed wrist or a misplaced thumb easy to spot. Once the shoulders and fingers look right, save that mapping and reuse it for all 36 clips.

## Choose a source

| Workflow | Start with |
| --- | --- |
| Three.js or a glTF editor | [Emotes.glb](../pack/Emotes.glb) for the skinned reference, or [one GLB per action](../pack/clips) |
| Blender | [Emotes.blend](../pack/Blender/Emotes.blend) with one Action per role and separate scenes for checking props and spacing |
| Unreal Engine 5.9 | [The project](../pack/Unreal) with the source IK Rig, or [the FBX reference mesh](../pack/FBX/SK_Dummy.fbx) and [animation files](../pack/FBX) |

If the names, hierarchy, local axes, bind transforms and scale match, play the clips directly. For other rigs, use the source and target rest poses to convert rotations, then bake the result. A matching list of bone names alone can still leave the palms facing the wrong way.

## Map the skeleton

The source bind pose is a T-pose. Frame 0 is a relaxed stance. Use the bind pose for calibration. Match the direction of the upper arms, elbows, palms, thumbs, knees and toes. Set the floor first. In glTF, units are meters, +X is forward, +Y is up and +Z points to the character's right.

| Region | Source joints | Target |
| --- | --- | --- |
| Origin and hips | `root`, `pelvis` | Stationary origin and moving hips. Preserve the vertical hip track for jumps. |
| Torso | `spine_01` through `spine_03` | Lower spine through chest |
| Head | `neck_01`, `head` | Neck and head |
| Shoulders and arms | `clavicle_l`, `upperarm_l`, `lowerarm_l`, `hand_l` | Collarbone, upper arm, forearm and wrist |
| Legs | `thigh_l`, `calf_l`, `foot_l`, `ball_l` | Thigh, shin, ankle and toe base |
| Fingers | `thumb`, `index`, `middle`, `ring`, `pinky` | Each has three segments in order from palm to fingertip, such as `index_01_l` to `index_03_l` |

Repeat the left side with the `_r` suffix. Leave twist helpers and fingertip end markers out of the direct mapping. Drive twist helpers with the target rig's usual constraints. The [catalog](../pack/catalog.json) lists all 53 joints and their parents.

## Apply it

**Unreal Engine.** Create an IK Rig for your character and an IK Retargeter with `IK_Emotes` as the source. Use the hips as the retarget root. Match the retarget pose, map the 21 source chains including the fingers, preview one clip, then export the selected sequences. See [placement and migration](unreal.md).

**Blender.** For compatible rigs, append an Action from the blend file. For different rigs, open the source armature alongside the target and map their rest poses with your retargeting tool. Bake the evaluated pose to a new Action at 60 fps, one frame per step. Reopen the action on the target alone to check it. Keep a copy before adding foot or hand corrections.

**Three.js.** Use [the example loader](../examples/three.js) to preview the supplied rig. For another skeleton, you can retarget once in an editor and export a GLB containing your character and the baked clips. Play the animation on that character with an `AnimationMixer`. This example assumes `character` is the loaded glTF object and the exported clip kept its name.

```js
import { AnimationClip, AnimationMixer, LoopOnce } from 'three'

const mixer = new AnimationMixer(character.scene)
const clip = AnimationClip.findByName(character.animations, 'RoyalWave')
const action = mixer.clipAction(clip)
action.setLoop(LoopOnce, 1)
action.clampWhenFinished = true
action.play()
```

Add `character.scene` to your scene and call `mixer.update(deltaSeconds)` in the render loop. If you export the target actions separately, look up the clip in the animation file and keep the mixer on the character.

## Check the fit

Frame numbers start at zero and run at 60 fps. Review from the front and side. Set the hand pose before adjusting an accessory's socket. Preserve the target's bone lengths. Scale hip travel to the leg length and correct foot plants where needed.

| Emote | Frames | Inspect |
| --- | --- | --- |
| `FullSend` | 52, 71 | Keep the tuck airborne and both feet on the floor at the landing. |
| `SlowClap` | 59, 90, 113, 124, 135, 146 | Palms meet without crossing. |
| `LightsOut` | 95–140 | The hands rest together against the cheek. |
| `SoundCheck` | 89–139 | Aim at the mouth. The reference has about 3.3 cm of clearance. |
| `PhotoOp` | 86–124 | Look through the front lens. Keep the eyes and both raised fingers in frame. |
| `PowerChord` | 48, 83, 116, 162 | The strap follows the chest, the fret hand stays on the neck and the picking hand crosses the strings. |
| `NearMiss` | 119 | Check the gap between the kicking foot and the other actor's head. |
| `HighFlyers` | 96 | Meet palms at the top of the jump. |

For a pair, start both roles on the same tick. Begin with the [reference distances](../README.md#pair-placement), adjust for the actors' reach, then correct the contact pose. Keep both actions at the same playback rate. Refit [props](props.md) on the target joints before checking the rest of the motion.
