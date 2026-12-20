import math

import bpy
from mathutils import Matrix, Quaternion, Vector


def colors(obj):
    mesh = obj.data
    attr = mesh.color_attributes.active_color
    if attr is None:
        return
    source = attr.name
    palette = []
    for mat in mesh.materials:
        color = mat.name.split()[1].split(".")[0].zfill(6)
        assert len(color) == 6, mat.name
        channels = [int(color[i : i + 2], 16) / 255 for i in (0, 2, 4)]
        tint = Vector(
            tuple(
                x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4
                for x in channels
            )
        )
        palette.append(tint)
        for node in mat.node_tree.nodes:
            if node.type == "VERTEX_COLOR":
                node.layer_name = source
            if node.type == "ATTRIBUTE" and not node.attribute_name:
                node.attribute_name = source
    display = mesh.color_attributes.new(
        name="Solid preview", type="FLOAT_COLOR", domain="POINT"
    )
    attr = mesh.color_attributes[source]
    done = set()
    for tri in mesh.polygons:
        c = palette[tri.material_index]
        for i in tri.loop_indices:
            v = mesh.loops[i].vertex_index
            if v in done:
                continue
            shade = attr.data[v if attr.domain == "POINT" else i].color
            display.data[v].color = (*[c[k] * shade[k] for k in range(3)], 1)
            done.add(v)
    mesh.color_attributes.active_color = display
    mesh.color_attributes.render_color_index = mesh.color_attributes.find(source)


def studio():
    group = bpy.data.collections.new("Studio")
    group.hide_select = True

    def link(name, data, location):
        obj = bpy.data.objects.new(name, data)
        obj.location = location
        obj.rotation_euler = (
            (Vector((0, 0, 0.926)) - obj.location)
            .to_track_quat("-Z", "Y")
            .to_euler()
        )
        group.objects.link(obj)
        return obj

    for name, location, energy, color, size in (
        ("Key", (3.4, -2.6, 4.8), 415, (1, 0.875, 0.752), 3.5),
        ("Fill", (2.3, 3.2, 2.4), 210, (0.632, 0.788, 1), 3.1),
        ("Rim", (-2.9, 1.1, 3.5), 525, (0.556, 0.81, 1), 2.2),
    ):
        lamp = bpy.data.lights.new(name, "AREA")
        lamp.energy = energy
        lamp.color = color
        lamp.shape = "DISK"
        lamp.size = size
        link(name, lamp, location)
    profile = [(8, -0.001), (-1.95, -0.001)]
    for i in range(1, 25):
        a = i * math.pi / 48
        profile.append((-1.95 - 1.8 * math.sin(a), 1.799 - 1.8 * math.cos(a)))
    profile.append((-3.75, 7))
    verts = [(x, y, z) for x, z in profile for y in (-10, 10)]
    faces = [(i, i + 1, i + 3, i + 2) for i in range(0, len(verts) - 2, 2)]
    sweep = bpy.data.meshes.new("Seamless floor")
    sweep.from_pydata(verts, [], faces)
    for face in sweep.polygons:
        face.use_smooth = True
    stage = bpy.data.objects.new("Backdrop", sweep)
    stage.hide_viewport = True
    group.objects.link(stage)
    floor = bpy.data.materials.new("Slate")
    floor.use_nodes = True
    bsdf = floor.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.014, 0.033, 0.056, 1)
    bsdf.inputs["Roughness"].default_value = 0.68
    sweep.materials.append(floor)
    cam = bpy.data.cameras.new("Studio")
    cam.type = "ORTHO"
    cam.ortho_scale = 4.49
    view = link("Camera", cam, (10, 0, 2.086))
    world = bpy.data.worlds.new("Studio")
    world.color = (0.014, 0.028, 0.047)
    return group, view, world


def previews(scene, arm, mesh, catalog, source):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(
        filepath=str(source.parent / "Props.glb"), merge_vertices=False
    )
    imported = set(bpy.data.objects) - before
    props = {}
    for obj in sorted(imported, key=lambda obj: obj.name):
        if obj.type != "MESH" or "clip" not in obj:
            continue
        props.setdefault(obj["clip"], []).append(obj)
        obj.parent = None
        for group in list(obj.users_collection):
            group.objects.unlink(obj)
        colors(obj)
    for obj in imported:
        if obj.type == "EMPTY" and not obj.children:
            bpy.data.objects.remove(obj, do_unlink=True)
    for image in bpy.data.images:
        if image.type == "IMAGE" and image.source == "FILE":
            if not image.packed_file:
                image.pack()
            image.filepath_raw = "//" + image.name.split(".png")[0] + ".png"
    rigging, cam, world = studio()
    for number, entry in enumerate(catalog["emotes"], 1):
        preview = bpy.data.scenes.new(f"{number:02} · {entry['label']}")
        preview["emote"] = entry["id"]
        preview.frame_start = 0
        preview.frame_end = entry["frames"]
        preview.render.fps = 60
        preview.render.fps_base = 1
        preview.render.resolution_x = 1920
        preview.render.resolution_y = 1080
        preview.render.resolution_percentage = 100
        preview.unit_settings.system = "METRIC"
        preview.view_settings.view_transform = "AgX"
        preview.timeline_markers.new(entry["label"], frame=entry["hit"])
        preview.collection.children.link(rigging)
        preview.camera = cam
        preview.world = world
        gear = None
        for place in entry.get(
            "placement", [{"id": entry["id"], "yaw": entry["previewYaw"], "z": 0}]
        ):
            name = place["id"]
            actor = arm.copy()
            actor.name = name
            actor.animation_data_clear()
            data = actor.animation_data_create()
            data.action = bpy.data.actions[name]
            data.action_slot = data.action.slots[0]
            actor.location = (0, -place["z"], 0)
            actor.rotation_mode = "XYZ"
            actor.rotation_euler = (0, 0, math.radians(place["yaw"]))
            model = mesh.copy()
            model.name = "Dummy · " + name
            model.parent = actor
            next(
                m for m in model.modifiers if m.type == "ARMATURE"
            ).object = actor
            preview.collection.objects.link(actor)
            preview.collection.objects.link(model)
            preview.view_layers[0].objects.active = actor
            for obj in props.get(name, []):
                if gear is None:
                    gear = bpy.data.collections.new("Props · " + entry["label"])
                    preview.collection.children.link(gear)
                gear.objects.link(obj)
                bone = actor.data.bones[obj["bone"]]
                x, y, z, w = obj["bindRotation"]
                rest = Quaternion((w, x, -z, y)).to_matrix().to_4x4()
                rest.translation = bone.head_local
                obj.parent = actor
                obj.parent_type = "BONE"
                obj.parent_bone = bone.name
                obj.matrix_parent_inverse = Matrix.Identity(4)
                offset = Matrix.Translation((0, -bone.length, 0))
                obj.matrix_basis = offset @ bone.matrix_local.inverted() @ rest
                obj["emote_prop"] = True
        preview.frame_set(entry["hit"])
    bpy.context.window.scene = scene
