import json
import math
import struct
import sys
from pathlib import Path

import bpy
from mathutils import Matrix

root = Path(__file__).resolve().parents[1]
project = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
folder = project / "SourceArt" / "Props"
folder.mkdir(exist_ok=True, parents=True)

packed = (root / "pack/Props.glb").read_bytes()
n = struct.unpack_from("<I", packed, 12)[0]
gltf = json.loads(packed[20 : 20 + n])
images = {}
for image in gltf["images"]:
    kind, channel = image["name"].split()
    path = f"T_{kind}_{channel}"
    view = gltf["bufferViews"][image["bufferView"]]
    start = 28 + n + view.get("byteOffset", 0)
    (folder / (path + ".png")).write_bytes(
        packed[start : start + view["byteLength"]]
    )
    images.setdefault(kind, {})[channel] = path

bpy.ops.wm.open_mainfile(
    filepath=str(root / "pack/Blender/Emotes.blend"), load_ui=False
)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1.0
bpy.ops.object.select_all(action="DESELECT")
items = []
materials = {}
for source in sorted(bpy.data.objects, key=lambda o: o.name):
    if not source.get("emote_prop"):
        continue
    mesh = source.data.copy()
    name = "SM_" + source.name
    body = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(body)
    mesh.transform(Matrix.Rotation(-math.pi * 0.5, 4, "X"))
    for attr in list(mesh.color_attributes):
        if attr.name != "Solid preview":
            mesh.color_attributes.remove(attr)
    assert len(mesh.color_attributes) == 1 and mesh.uv_layers.active
    mesh.color_attributes.active_color_index = 0
    mesh.color_attributes.render_color_index = 0
    indices = [m.name.split()[0].lower() for m in mesh.materials]
    unique = list(dict.fromkeys(indices))
    slots = [unique.index(indices[face.material_index]) for face in mesh.polygons]
    mesh.materials.clear()
    for kind in unique:
        if kind not in materials:
            materials[kind] = bpy.data.materials.new("M_" + kind)
        mesh.materials.append(materials[kind])
    mesh.polygons.foreach_set("material_index", slots)
    uv = mesh.uv_layers.active.data
    for face in mesh.polygons:
        i, j, k = face.loop_indices
        a, b, c = uv[i].uv, uv[j].uv, uv[k].uv
        area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)
        if abs(area) < 1e-12:
            normal = face.normal
            axis = max(range(3), key=lambda n: abs(normal[n]))
            x, y = (axis + 1) % 3, (axis + 2) % 3
            for loop in face.loop_indices:
                p = mesh.vertices[mesh.loops[loop].vertex_index].co
                uv[loop].uv = (p[x] * 4, p[y] * 4)
    mesh.update()
    bpy.context.view_layer.update()
    body.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.export_scene.fbx(
        filepath=str(folder / (name + ".fbx")),
        use_selection=True,
        object_types={"MESH"},
        axis_forward="-Y",
        axis_up="Z",
        apply_unit_scale=True,
        apply_scale_options="FBX_SCALE_UNITS",
        mesh_smooth_type="FACE",
        colors_type="SRGB",
        use_tspace=False,
        add_leaf_bones=False,
        bake_anim=False,
        path_mode="STRIP",
    )
    low = [min(c[i] for c in body.bound_box) * 100 for i in range(3)]
    high = [max(c[i] for c in body.bound_box) * 100 for i in range(3)]
    items.append(
        {
            "mesh": name,
            "bone": source["bone"],
            "clip": source["clip"],
            "materials": unique,
            "low": [low[0], -high[1], low[2]],
            "high": [high[0], -low[1], high[2]],
        }
    )
    bpy.data.objects.remove(body, do_unlink=True)
assert len(items) == len(gltf["meshes"])
(folder / "props.json").write_text(
    json.dumps({"images": images, "items": items}, indent=2) + "\n"
)
print("Exported", len(items), "bone-local meshes")
