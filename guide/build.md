# Editing the source

Use Node.js 22.18 or newer. Run `npm ci` once from the repository root. The offline player and the files in `pack/` do not need Node.

## Motion

[The registry](../motion/index.js) lists individual clips and their display groups. [The pose builder](../motion/core.js) accepts keyframes at 60 fps. Each take provides `sample(frame)` and `at(seconds)`, including fractional times.

- Body keys use frame, pelvis height, lateral offset, front offset, chest pitch, turn, lean, head pitch and gaze. Optional fields control head lean, hip turn, hip pitch, hip roll and knee flare.
- Hand keys pair a frame with the right and left targets in the upper spine's local space. A single target mirrors across the body. [The hand library](../motion/poses.js) supplies named targets and [the finger solver](../body/digits.js) controls curl and spread.
- Foot keys specify frame, X, Z, yaw, lift and roll. Bracket a step with planted keys. Lift the foot before changing its floor position. A take can mark both feet airborne with an `air` interval.
- Pair roles share the frame range and highlight. The [pair builder](../motion/partners.js) assigns the roles and stores the center-to-center distance in meters. See [High Flyers](../motion/jump.js) for a shared contact pose.

The builder uses meters and degrees for the authored keys. The player and export code use quaternions for evaluated joints.

## Build the files

```sh
npm run export
node tools/artwork.mjs
npm run build
npm test
npm run check
```

The export creates the model, motion clips, prop library and catalog. Run `node tools/props.mjs` to regenerate just the prop library. Artwork draws the picker images and the README contact sheet. The build embeds the program, thumbnails and dependency notice in the offline player. Browser tools launch Chrome through Playwright. Set `EMOTES_BROWSER` to select another installed Chromium channel.

For a more detailed motion check, run `SUBSTEPS=4 npm test`. It samples the motion and prop clearances at quarter-frame intervals. Run `node tools/contacts.mjs` for a quick check of hand contacts, megaphone clearance, selfie aim and guitar playing. The browser check saves screenshots in `work/check/`. Neither command needs a network connection after setup.

## Blender and FBX

Use Blender 5.2 with its glTF and FBX importers enabled. Replace `blender` with the executable path if needed.

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/blender.py --
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/check_blender.py
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/check_props.py
node tools/check_native.mjs blend
```

The builder imports the GLB at meter scale for Blender and centimeter scale for FBX. It builds 30 performance scenes, each with an independent timeline, linked dummy data, camera and lights. Fitted props live in separate collections. Append `--blend-only` after the final `--` to refresh only the Blender file. The [Unreal guide](unreal.md) covers native project generation. The checker reads the saved actions, samples the rig and checks deformation. Its transform dump stays under `work/verify/`.

## Rebuild the trailers

[The timeline](../web/film.js) has two 60 fps reels. The default **Encore** reel runs for 38 seconds. **High Flyers** begins at frame 2040 and the palms meet at frame 2136. Pass `--original` to render the 38.4-second first reel, where Quick Draw leads into Shockwave.

```sh
npm run render -- reel.mp4 1920 5 1 --silent
ffmpeg -i guide/encore.mp4 -vn -ar 48000 encore.wav
npm run render -- scored.mp4 1920 5 1 --music=encore.wav
npm run render -- first.mp4 1920 5 1 --original --silent
```

The positional arguments are output path, width, shutter samples and render scale. Supply FFmpeg on the system path or with `--ffmpeg=/path/to/ffmpeg`. Use `--clean` to omit names or `--plain` to omit props. The flags work together. Existing movies are preserved unless `--replace` is present. For the first reel, extract the soundtrack from `guide/trailer.mp4` and pass its file path with `--music`.
