# Emotes

15 original game emotes for **Three.js, Blender and Unreal Engine**. The set includes 12 solo reactions and three synchronized pairs. Each role has a reusable 60 fps animation with finger poses, a stationary root and a shared starting stance.

[![Quick Draw followed by Shockwave](guide/preview.webp)](https://github.com/kevintngo/emotes/raw/refs/heads/main/guide/trailer.mp4)

[Watch the trailer](https://github.com/kevintngo/emotes/raw/refs/heads/main/guide/trailer.mp4) · [Download the pack](https://github.com/kevintngo/emotes/archive/refs/heads/main.zip) · [Browse all poses](guide/emotes.jpg) · [MIT license](LICENSE)

## Start here

Extract the ZIP or clone the repository. The models, clips, Blender scenes and Unreal maps are already built.

| I want to… | Open | First step |
| --- | --- | --- |
| Preview all 15 offline | [Emotes.html](Emotes.html) | Open the downloaded file in a WebGL 2 browser. Click **Browse** and pick a reaction. |
| Run the Three.js example | [examples/three.html](examples/three.html) | Run `npm ci` and `npm run demo` from the repository root. Open the local URL. |
| Use Blender | [Emotes.blend](pack/Blender/Emotes.blend) | In Blender 5.2, choose **14 · Quick Draw** in the Scene selector and press Space. |
| Use Unreal Engine | [Emotes.uproject](pack/Unreal/Emotes.uproject) | Open the project in Unreal Engine 5.9 and press **Play**. Keep its `Config` and `Content` folders together. |
| Retarget an animation | [GLB clips](pack/clips) or [FBX clips](pack/FBX) | Match the source T-pose and map the pelvis, spine, limbs and fingers. |

The offline player supports dragging to orbit, **P** to toggle props and **H** to hide the controls. Use Space to pause, comma and period to step through frames, and **R** to reset the view. **Save GLB** exports the plain dummy and the selected actions on one skeleton.

## Three.js

The [working demo](examples/three.html) starts with Quick Draw. It uses the same [loader](examples/three.js) you can copy into your own project. The demo uses Node.js 22.18 or newer and serves files on the loopback interface.

```sh
npm ci
npm run demo
```

With an existing Three.js scene, camera and renderer, serve [the model](pack/Emotes.glb), [catalog](pack/catalog.json) and optional [props](pack/Props.glb) from the same directory. Pass its URL to `loadEmotes` if you move it. The loader uses `three` and `three/addons/`.

```js
import { loadEmotes } from './examples/three.js'

const emotes = await loadEmotes()
await emotes.loadProps()
const reaction = emotes.create('QuickDraw', { loop: true })
scene.add(reaction.group)

let last = performance.now()
renderer.setAnimationLoop((now) => {
  reaction.update(Math.max(0, now - last) / 1000)
  last = now
  renderer.render(scene, camera)
})
```

Use `emotes.create('Louder')` for a one-shot. `restart()` replays it and `seek(seconds)` jumps to a pose. Call `reaction.remove()` before replacing a performance and `emotes.dispose()` when you are finished with the library. Skip `loadProps()` to load only the rig and motions.

## Blender

The **Emotes** scene has the plain dummy and 18 reusable Action assets. Select **Armature**, then pick an action in the Action Editor. To reuse an action in another file, use **File → Append**, select `Emotes.blend`, open **Action** and choose a clip.

Each numbered scene has its own playback range, camera, studio lights and highlight marker. **14 · Quick Draw** and **15 · Shockwave** include both roles. Use Material Preview to see the textures. The [optional Python helper](examples/blender.py) lets you switch scenes with `play_emote("QuickDraw")` or hide accessories with `play_emote("QuickDraw", props=False)`.

## Unreal Engine

[The native project](pack/Unreal) includes 15 preview maps, 18 animation sequences, an IK Rig and removable props. In the Content Browser, open **Content → Emotes → Previews** to switch maps. Right-click a sequence or map and choose **Asset Actions → Migrate** to bring it and its dependencies into another project.

For an FBX workflow, import [SK_Dummy.fbx](pack/FBX/SK_Dummy.fbx) as a skeletal mesh, then import any `A_*.fbx` onto that skeleton at 60 Hz. Keep root motion disabled. See the [Unreal guide](guide/unreal.md) for materials, retargeting and rebuilding.

## Performances

![All 15 emotes at their highlight frames](guide/emotes.jpg)

| ID | Gesture | Duration |
| --- | --- | ---: |
| `MatchPoint` | Punch the air and stick the landing | 2.68 s |
| `NotMe` | Plead innocence and point at someone else | 2.83 s |
| `CurtainCall` | Sweep one arm out and take a bow | 2.97 s |
| `ShortCircuit` | Jam, power down and reboot | 2.93 s |
| `Louder` | Cup an ear and ask the crowd for more | 2.97 s |
| `Veto` | Cross the arms, cut wide and wag a finger | 2.80 s |
| `HeavyLifting` | Fight to lift an invisible weight | 3.18 s |
| `CantLook` | Cover both eyes and sneak a peek | 2.92 s |
| `YourMove` | Step into a guard and beckon twice | 2.93 s |
| `Switchstep` | Trade heel taps and shift weight | 3.20 s |
| `PeakForm` | Flex until one arm cramps | 3.07 s |
| `PocketBeat` | Pass a wave from one wrist to the other | 3.20 s |
| `LeftHanging` | Offer a high five and get faked out | 3.73 s |
| `QuickDraw` | Settle a standoff with finger guns | 3.73 s |
| `Shockwave` | Bump fists and recoil together | 3.58 s |

### Pair placement

The Three.js loader, Blender scenes and Unreal maps handle placement. For a custom setup, append `A` and `B` to the ID, place the actors half the listed distance from center and start both actions on the same tick.

| Pair | Distance between roots | Highlight frame |
| --- | ---: | ---: |
| `LeftHanging` | 1.382 m | 81 |
| `QuickDraw` | 1.806 m | 90 |
| `Shockwave` | 1.412 m | 78 |

In glTF, place A on +Z and B on −Z, with Y rotations of +90° and −90°. In Unreal, use +Y and −Y in centimeters with yaw −90° and +90°. Rotate or translate the pair as a unit. When retargeting, check foot plants, hand contact and spacing on the target bodies.

### Props

![Felt hats, wristbands, bow tie, headphones, sunglasses, leather belt and antenna](guide/props.jpg)

Eight emotes use 14 optional pieces with embedded color, normal and roughness maps. The [prop guide](guide/props.md) lists the joint for each piece and how to swap it. The base GLB, FBX motions and skeleton work independently of the props.

## Rig and source

The [full GLB](pack/Emotes.glb) contains one vertex-colored dummy, 53 joints and 18 named animations. [Individual GLBs](pack/clips) contain only the joint hierarchy and a single animation. Units are meters with +Y up, +X forward and +Z to the character's right. The root stays at the origin. Steps and jumps move the pelvis.

The [catalog](pack/catalog.json) lists joint parents, frame counts, clip paths, partner offsets and highlight frames. The inclusive range `0…frames` contains `frames + 1` samples. Use `duration` for playback. Each last key matches the first.

See [the build guide](guide/build.md) to edit the source, regenerate the assets or run the motion, playback and native checks.

## License

The original code, animations, dummy, props and previews are available under the [MIT License](LICENSE). Keep the license with redistributed copies. The offline viewer includes [the Three.js license](THIRD_PARTY.txt). The original score uses [CC0 instrument samples](https://github.com/sgossner/VCSL).
