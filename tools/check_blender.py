import json
import math
import struct
from pathlib import Path

import bpy

root = Path(__file__).resolve().parents[1]
dst = root / "work" / "verify"
dst.mkdir(parents=True, exist_ok=True)
cat = json.loads((root / "pack/catalog.json").read_text())
bpy.ops.wm.open_mainfile(
    filepath=str(root / "pack/Blender/Emotes.blend"), load_ui=False
)
s = bpy.context.scene
arm = next(o for o in s.objects if o.type == "ARMATURE")
assert s.frame_end == cat["clips"][0]["frames"] and s.render.fps == 60
assert len(arm.data.bones) == 53 and len(bpy.data.actions) == len(cat["clips"])
keys = [b["name"] for b in cat["skeleton"]]
bind = [arm.data.bones[k].matrix_local.inverted() for k in keys]
bones = [arm.pose.bones[k] for k in keys]
with open(dst / "blend.bin", "wb") as out:
    for c in cat["clips"]:
        a = bpy.data.actions[c["id"]]
        assert a.asset_data and tuple(a.frame_range) == (0, c["frames"])
        arm.animation_data.action = a
        arm.animation_data.action_slot = a.slots[0]
        for i in range(c["samples"]):
            s.frame_set(i)
            for b, r in zip(bones, bind):
                m = b.matrix
                p = m.to_translation()
                q = (m @ r).to_quaternion()
                out.write(struct.pack("<7f", p.x, p.z, -p.y, q.x, q.z, -q.y, q.w))
        print(c["id"], "read")

meshes = [m for m in s.objects if m.type == "MESH"]
assert sorted(o.name for o in meshes) == ["Dummy"]

for mesh in meshes:
    assert mesh.find_armature() == arm
    assert not mesh.hide_get()
    assert mesh.data.color_attributes.active_color
    assert len(mesh.data.uv_layers.active.data) > 0
    mesh.hide_set(False)
for i, c in enumerate(cat["clips"]):
    a = bpy.data.actions[c["id"]]
    arm.animation_data.action = a
    arm.animation_data.action_slot = a.slots[0]
    s.frame_set(c["hit"])
    graph = bpy.context.evaluated_depsgraph_get()
    peak = 0
    for mesh in meshes:
        model = mesh.evaluated_get(graph)
        inv = mesh.matrix_world.inverted() @ arm.matrix_world
        matrices = [
            inv
            @ arm.pose.bones[g.name].matrix
            @ arm.data.bones[g.name].matrix_local.inverted()
            @ inv.inverted()
            for g in mesh.vertex_groups
        ]
        for v in list(mesh.data.vertices)[::41]:
            assert v.groups[0].weight == 1
            q = matrices[v.groups[0].group] @ v.co
            peak = max(peak, (q - model.data.vertices[v.index].co).length)
    print("DEFORM", c["id"], peak)
    assert peak < 1e-5

for entry in cat["emotes"]:
    scene = next(s for s in bpy.data.scenes if s.get("emote") == entry["id"])
    bpy.context.window.scene = scene
    scene.frame_set(entry["hit"])
    bpy.context.view_layer.update()
    assert scene.frame_end == entry["frames"] and scene.camera
    assert len([a for a in scene.objects if a.type == "ARMATURE"]) == len(
        entry["clips"]
    )
    for at in entry.get(
        "placement", [{"id": entry["id"], "z": 0, "yaw": entry["previewYaw"]}]
    ):
        arm = scene.objects[at["id"]]
        assert arm.animation_data.action.name == at["id"]
        assert abs(arm.location.y + at["z"]) < 0.00001
        print(
            "Placement",
            arm.name,
            list(arm.location),
            list(arm.rotation_euler),
            list(arm.matrix_world.to_3x3().col[0]),
        )
        forward = arm.matrix_world.to_3x3().col[0]
        assert abs(forward.x - math.cos(math.radians(at["yaw"]))) < 1e-5
        assert abs(forward.y - math.sin(math.radians(at["yaw"]))) < 1e-5
        assert scene.objects["Dummy · " + at["id"]].find_armature() == arm
    print("Scene", entry["label"])
