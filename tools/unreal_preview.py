import json
from pathlib import Path

import unreal as u

root = Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
catalog = json.loads((root / "SourceArt/catalog.json").read_text())
props = json.loads((root / "SourceArt/Props/props.json").read_text())["items"]
content = "/Game/Emotes/"
lib = u.EditorAssetLibrary
tools = u.AssetToolsHelpers.get_asset_tools()
levels = u.get_editor_subsystem(u.LevelEditorSubsystem)
editor = u.get_editor_subsystem(u.EditorActorSubsystem)
util = u.MaterialEditingLibrary


def make_actor(cls, name, loc=(0, 0, 0), pitch=0, yaw=0):
    obj = editor.spawn_actor_from_class(
        cls, u.Vector(*loc), u.Rotator(roll=0, pitch=pitch, yaw=yaw)
    )
    assert obj, name
    obj.set_actor_label(name)
    return obj


def base_material():
    asset = content + "M_Preview"
    if lib.does_asset_exist(asset):
        return lib.load_asset(asset)
    mat = tools.create_asset(
        "M_Preview", content.rstrip("/"), u.Material, u.MaterialFactoryNew()
    )
    color = util.create_material_expression(
        mat, u.MaterialExpressionConstant3Vector, -320, 0
    )
    color.set_editor_property("constant", u.LinearColor(0.025, 0.048, 0.067, 1))
    util.connect_material_property(color, "", u.MaterialProperty.MP_BASE_COLOR)
    rough = util.create_material_expression(
        mat, u.MaterialExpressionConstant, -320, 160
    )
    rough.set_editor_property("r", 0.83)
    util.connect_material_property(rough, "", u.MaterialProperty.MP_ROUGHNESS)
    util.recompile_material(mat)
    lib.save_loaded_asset(mat)
    return mat


def dummy(path):
    label = path["id"]
    mesh = lib.load_asset(content + "SK_Dummy")
    seq = lib.load_asset(content + "Animations/A_" + label)
    obj = make_actor(
        u.SkeletalMeshActor, label, (0, path["z"] * 100, 0), 0, -path["yaw"]
    )
    m = obj.get_component_by_class(u.SkeletalMeshComponent)
    m.set_mobility(u.ComponentMobility.MOVABLE)
    m.set_skeletal_mesh_asset(mesh)
    m.set_animation_mode(u.AnimationMode.ANIMATION_SINGLE_NODE)
    data = m.get_editor_property("animation_data")
    data.set_editor_property("anim_to_play", seq)
    data.set_editor_property("saved_looping", True)
    data.set_editor_property("saved_playing", True)
    data.set_editor_property("saved_position", 0)
    data.set_editor_property("saved_play_rate", 1.0)
    m.set_editor_property("animation_data", data)
    m.set_animation(seq)
    m.play(True)
    m.set_update_animation_in_editor(True)
    for entry in props:
        if entry["clip"] != label:
            continue
        item = make_actor(u.StaticMeshActor, entry["mesh"])
        component = item.get_component_by_class(u.StaticMeshComponent)
        component.set_mobility(u.ComponentMobility.MOVABLE)
        component.set_static_mesh(
            lib.load_asset(content + "Props/" + entry["mesh"])
        )
        component.set_collision_enabled(u.CollisionEnabled.NO_COLLISION)
        snap = u.AttachmentRule.SNAP_TO_TARGET
        assert item.attach_to_component(m, entry["bone"], snap, snap, snap, False)
        item.modify()
    obj.modify()
    return obj


def plane(name, loc, scale, angle):
    actor = make_actor(u.StaticMeshActor, name, loc, angle, 0)
    comp = actor.get_component_by_class(u.StaticMeshComponent)
    comp.set_mobility(u.ComponentMobility.MOVABLE)
    comp.set_static_mesh(lib.load_asset("/Engine/BasicShapes/Plane"))
    comp.set_material(0, base_material())
    actor.set_actor_scale3d(u.Vector(*scale))


def lamp(name, pos, tint, brightness, radius):
    obj = make_actor(u.PointLight, name, pos)
    c = obj.get_component_by_class(u.PointLightComponent)
    c.set_mobility(u.ComponentMobility.MOVABLE)
    c.set_light_color(u.LinearColor(*tint, 1))
    c.set_editor_property("source_radius", radius)
    c.set_editor_property("attenuation_radius", 1050)
    c.set_editor_property("cast_shadows", name == "Key")
    c.set_intensity(brightness)


def studio():
    plane("Floor", (0, 0, -0.04), (22, 22, 1), 0)
    plane("Backdrop", (-288, 0, 393), (8, 22, 1), -90)
    lamp("Key", (218, 159, 353), (1, 0.895, 0.788), 67, 46)
    lamp("Fill", (188, -254, 241), (0.58, 0.766, 1), 38, 75)
    lamp("Rim", (-136, -21, 292), (0.70, 0.94, 1), 49, 50)
    view = make_actor(u.CameraActor, "Preview", (725, 0, 169), -6.7, 180)
    lens = view.get_component_by_class(u.CameraComponent)
    lens.set_editor_property("field_of_view", 35.0)
    lens.set_editor_property("constrain_aspect_ratio", False)
    view.set_editor_property(
        "auto_activate_for_player", u.AutoReceiveInput.PLAYER0
    )
    view.modify()
    viewtool = u.get_editor_subsystem(u.UnrealEditorSubsystem)
    viewtool.set_level_viewport_camera_info(
        u.Vector(273, 0, 117), u.Rotator(roll=0, pitch=-6.7, yaw=180)
    )


for emote in catalog["emotes"]:
    path = content + "Previews/" + emote["id"]
    if lib.does_asset_exist(path):
        continue
    assert levels.new_level(path, False)
    for at in emote.get(
        "placement", [{"id": emote["id"], "z": 0, "yaw": emote["previewYaw"]}]
    ):
        dummy(at)
    studio()
    editor.set_selected_level_actors([])
    assert levels.save_current_level()
    print("PREVIEW", path)
