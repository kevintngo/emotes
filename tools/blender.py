import json
import runpy
import sys
from pathlib import Path

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1 :]
blend_only = "--blend-only" in args
args = [v for v in args if v != "--blend-only"]
root = Path(__file__).resolve().parents[1]
output = Path(args[1]).resolve() if len(args) > 1 else root / "pack"
source = Path(args[0]).resolve() if args else root / "pack/Emotes.glb"
catalog = json.loads((source.parent / "catalog.json").read_text())
records = {c["id"]: c for c in catalog["clips"]}
for sub in ("FBX", "Blender"):
    (output / sub).mkdir(parents=True, exist_ok=True)


def unwrap(mesh):
    bpy.ops.object.select_all(action="DESELECT")
    mesh.select_set(True)
    bpy.context.view_layer.objects.active = mesh
    if not mesh.data.uv_layers:
        mesh.data.uv_layers.new(name="UVMap")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    status = bpy.ops.uv.smart_project(
        angle_limit=1.16,
        island_margin=0.0012,
        margin_method="ADD",
        correct_aspect=False,
        scale_to_bounds=True,
    )
    bpy.ops.object.mode_set(mode="OBJECT")
    assert status == {"FINISHED"} and mesh.data.uv_layers.active
    print("UV", mesh.name, len(mesh.data.uv_layers.active.data))


def load(unit):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = unit
    scene.render.fps = 60
    scene.render.fps_base = 1
    scene.frame_start = 0
    scene.frame_end = records["MatchPoint"]["frames"]
    assert bpy.ops.import_scene.gltf(
        filepath=str(source), bone_heuristic="BLENDER", merge_vertices=False
    ) == {"FINISHED"}
    arm = next(o for o in scene.objects if o.type == "ARMATURE")
    arm.name = "Armature"
    arm.data.name = "Emotes"
    arm.data.display_type = "OCTAHEDRAL"
    an = arm.animation_data
    an.use_nla = False
    for tr in list(an.nla_tracks):
        an.nla_tracks.remove(tr)
    an.action = None
    actions = list(bpy.data.actions)
    for a in actions:
        a.use_fake_user = True
        assert tuple(a.frame_range) == (0, records[a.name]["frames"])
    assert len(arm.data.bones) == 53
    for b in arm.pose.bones:
        b.custom_shape = None
    mesh = next(
        o for o in scene.objects if o.type == "MESH" and len(o.vertex_groups) == 53
    )
    for helper in [
        o for o in scene.objects if o.type == "MESH" and not o.vertex_groups
    ]:
        bpy.data.objects.remove(helper, do_unlink=True)
    mesh.name = "Dummy"
    mesh.data.name = "Enamel"
    scene.frame_set(0)
    bpy.context.view_layer.update()
    print(
        "UNITS",
        unit,
        list(mesh.dimensions),
        list(arm.scale),
        list(arm.data.bones["head"].head_local),
    )
    unwrap(mesh)
    return scene, arm, mesh, actions


def pose(arm, a):
    arm.animation_data.action = a
    if a and a.slots:
        arm.animation_data.action_slot = a.slots[0]
    bpy.context.scene.frame_set(0)
    bpy.context.view_layer.update()


def export(arm, path, animated, mesh=None):
    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    if mesh:
        mesh.select_set(True)
    bpy.context.view_layer.objects.active = arm
    result = bpy.ops.export_scene.fbx(
        filepath=str(output / "FBX" / path),
        use_selection=True,
        object_types={"ARMATURE", "MESH"},
        axis_forward="-Y",
        axis_up="Z",
        global_scale=1.0,
        apply_unit_scale=True,
        apply_scale_options="FBX_SCALE_UNITS",
        use_mesh_modifiers=False,
        bake_space_transform=False,
        mesh_smooth_type="FACE",
        colors_type="SRGB",
        add_leaf_bones=False,
        primary_bone_axis="Y",
        secondary_bone_axis="X",
        armature_nodetype="NULL",
        bake_anim=animated,
        bake_anim_use_all_bones=True,
        bake_anim_use_nla_strips=False,
        bake_anim_use_all_actions=False,
        bake_anim_force_startend_keying=True,
        bake_anim_step=1,
        bake_anim_simplify_factor=0.0,
        path_mode="STRIP",
    )
    assert result == {"FINISHED"}


if not blend_only:
    scene, arm, mesh, actions = load(0.01)
    arm.data.pose_position = "REST"
    export(arm, "SK_Dummy.fbx", False, mesh)
    arm.data.pose_position = "POSE"
    for a in actions:
        scene.frame_end = records[a.name]["frames"]
        pose(arm, a)
        export(arm, "A_" + a.name + ".fbx", True)


scene, arm, mesh, actions = load(1)
scene.name = "Emotes"
scene.view_settings.view_transform = "Standard"
scene.render.resolution_x = 1920
scene.render.resolution_y = 1080
scene.render.resolution_percentage = 100
for a in actions:
    clip = records[a.name]
    a.asset_mark()
    a.use_frame_range = True
    a.frame_start = 0
    a.frame_end = clip["frames"]
    a.asset_data.description = clip["cue"]
    a.asset_data.tags.new("Emote")
    a.asset_data.tags.new("Pair" if "partner" in clip else "Solo")
    a["hit"] = clip["hit"]
    if "partner" in clip:
        a["partner"] = clip["partner"]
        a["spacing"] = clip["spacing"]

build_views = runpy.run_path(str(Path(__file__).with_name("blender_views.py")))[
    "previews"
]
build_views(scene, arm, mesh, catalog, source)
pose(arm, bpy.data.actions["MatchPoint"])
scene.frame_set(records["MatchPoint"]["hit"])
bpy.ops.object.select_all(action="DESELECT")
arm.select_set(True)
bpy.context.view_layer.objects.active = arm
for screen in bpy.data.screens:
    for area in screen.areas:
        for space in area.spaces:
            if space.type == "FILE_BROWSER" and space.params:
                space.params.directory = b" " * 1023
                space.params.directory = b"//"
        if area.type == "VIEW_3D":
            view = area.spaces.active
            view.overlay.show_overlays = False
            view.overlay.show_extras = False
            view.overlay.show_bones = False
            view.overlay.show_relationship_lines = False
            view.overlay.show_outline_selected = False
            view.shading.type = "SOLID"
            view.shading.color_type = "VERTEX"
            view.shading.show_cavity = True
            view.shading.cavity_type = "BOTH"
            v = view.region_3d
            v.view_distance = 2.73
            v.view_perspective = "ORTHO"
            v.view_location = (0, 0, 0.865)
            v.view_rotation = Vector((-1, -0.21, -0.08)).to_track_quat("-Z", "Y")
        if screen.name == "Layout" and area.type == "DOPESHEET_EDITOR":
            area.spaces.active.mode = "ACTION"
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(
    filepath=str(output / "Blender/Emotes.blend"), compress=True
)
print("Saved", len(actions), "actions")
