import json
import runpy
from pathlib import Path

import bpy
from mathutils import Quaternion

root = Path(__file__).resolve().parents[1]
catalog = json.loads((root / "pack/catalog.json").read_text())
actions = catalog["emotes"]
bpy.ops.wm.open_mainfile(
    filepath=str(root / "pack/Blender/Emotes.blend"), load_ui=False
)
play = runpy.run_path(str(root / "examples/blender.py"))["play_emote"]
seen = set()
samples = 0
peak = 0
for action in actions:
    name = action["clips"][0]
    scene = play(name, props=True)
    items = [
        o for o in scene.objects if o.get("emote_prop") and not o.hide_render
    ]
    assert all(o["clip"] in action["clips"] for o in items)
    assert all(o.visible_get() for o in items)
    if not items:
        continue
    for obj in items:
        seen.add(obj.name)
        assert len(obj.data.uv_layers) and len(obj.material_slots)
        assert obj.parent_bone == obj["bone"]
    for frame in range(action["frames"] + 1):
        scene.frame_set(frame)
        for obj in items:
            arm = obj.parent
            bone = arm.pose.bones[obj.parent_bone]
            x, y, z, w = obj["bindRotation"]
            m = bone.matrix @ bone.bone.matrix_local.inverted()
            rotation = m.to_quaternion() @ Quaternion((w, x, -z, y))
            target = rotation.to_matrix().to_4x4()
            target.translation = bone.matrix.translation
            target = arm.matrix_world @ target
            gap = max(
                abs(a - b)
                for l, r in zip(target, obj.matrix_world)
                for a, b in zip(l, r)
            )
            assert gap < 1e-5, (obj.name, frame, gap)
            peak = max(gap, peak)
            samples += 1
    play(name, props=False)
    assert all(o.hide_render and o.hide_viewport for o in items)
assert seen == {p["node"] for c in catalog["clips"] for p in c["props"]}, seen
assert len([obj for obj in bpy.data.objects if obj.get("emote_prop")]) == len(
    seen
)
print(
    "Verified",
    len(seen),
    "accessories at",
    samples,
    "frames. Maximum matrix entry difference",
    peak,
)
