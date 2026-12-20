# Emotes in Unreal Engine

## Open the project

Open `pack/Unreal/Emotes.uproject` in Unreal Engine 5.9. If you have the standalone Unreal ZIP, extract it and open `Emotes/Emotes.uproject`. Wait for the editor to finish preparing shaders, then press **Play**. **QuickDraw** is the startup map.

| Content Browser location | Contents |
| --- | --- |
| `Content/Emotes/Previews` | 30 playable maps with framing, lights and characters already placed |
| `Content/Emotes/Animations` | 36 in-place Animation Sequences sampled at 60 Hz |
| `Content/Emotes/Props` | 26 separate static meshes plus their materials and textures |
| `Content/Emotes` | `SK_Dummy`, its skeleton, materials, compression settings and `IK_Emotes` |

Double-click a sequence to inspect its timeline. Open the corresponding preview map to see the accessories or both roles of a paired action. The animations work without the preview level.

## Use an emote in another project

1. In the Content Browser, select the desired sequence or map. Right-click and choose **Asset Actions → Migrate**.
2. Keep the dependencies selected and choose the destination project's `Content` directory. Migrate a map to bring its props and camera along with the characters.
3. For a different skeleton, use `IK_Emotes` as the source IK Rig. It includes 21 chains and uses `pelvis` as the retarget root. Create the target rig, match the base poses, map the chains and export your retargeted sequence.

For the FBX route, import `pack/FBX/SK_Dummy.fbx` as a skeletal mesh and set vertex colors to **Replace**. Connect the **Vertex Color** RGB output to **Base Color** on the dummy material. Import any `A_*.fbx` as animation only and select the same skeleton. Use the exported time range and a custom sample rate of 60. Keep root motion disabled.

## Place a pair

A faces −Y and B faces +Y. The actors share X and ground height. Use the same animation rate and start both sequences in the same tick. All distances below are in centimeters.

| Pair | A at yaw −90° | B at yaw +90° | Highlight frame |
| --- | ---: | ---: | ---: |
| `LeftHanging` | Y +69.1 | Y −69.1 | 81 |
| `QuickDraw` | Y +90.3 | Y −90.3 | 90 |
| `Shockwave` | Y +70.6 | Y −70.6 | 78 |
| `StringTheory` | Y +92.5 | Y −92.5 | 111 |
| `NearMiss` | Y +54.8 | Y −54.8 | 119 |
| `HighFlyers` | Y +72.5 | Y −72.5 | 96 |

A prop's name includes its clip ID and socket. For example, attach `SM_QuickDrawA_head` to `head` on `SK_Dummy` using **Snap to Target** for location, rotation and scale. Keep collision off. The prop is already in the local axes of that bone. Check its fit when you change character proportions. In `SoundCheck`, look for a little air between the grille and the face. In `PhotoOp`, check the lens from in front of the phone.

## Rebuild from source

These commands are for maintainers with the full repository. Rebuild the GLB, Blender and FBX assets first. Use a fresh output directory and substitute the executable paths for your local installations. The finished project runs without this build step.

```sh
python3 tools/setup_unreal.py work/ue
project="$PWD/work/ue/Emotes"
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/props_fbx.py -- "$project"
UnrealEditor-Cmd "$project/Emotes.uproject" -run=pythonscript -script="$PWD/tools/import_unreal.py" -AllowCommandletRendering -RenderOffscreen -unattended -nosound -nop4
UnrealEditor-Cmd "$project/Emotes.uproject" -run=pythonscript -script="$PWD/tools/check_unreal.py" -nullrhi -unattended -nosound -nop4
node tools/check_native.mjs unreal
python3 tools/pack_unreal.py "$project" work/Emotes-Unreal-5.9.zip
```

The checker reopens the project, evaluates the compressed poses, loads every map and checks prop sockets. To write a clean project folder, pass a new directory instead of the final ZIP path. Packaging includes the native assets and startup settings. Keep project-local caches and generated editor configuration out of source control.
