import json
import struct
from pathlib import Path

import unreal as u

folder = "/Game/Emotes"
load = u.EditorAssetLibrary.load_asset
rig = load(folder + "/IK_Emotes")
assert rig
controller = u.IKRigController.get_controller(rig)
assert str(controller.get_retarget_root()) == "pelvis"
assert len(controller.get_retarget_chains()) == 21
seqs = u.EditorAssetLibrary.list_assets(folder + "/Animations", True, False)

root = Path(__file__).resolve().parents[1]
out = root / "work" / "verify"
out.mkdir(parents=True, exist_ok=True)
cat = json.loads((root / "pack/catalog.json").read_text())
folder = "/Game/Emotes/"
mesh = u.EditorAssetLibrary.load_asset(folder + "SK_Dummy")
skeltools = u.get_editor_subsystem(u.SkeletalMeshEditorSubsystem)
bind = {
    str(b.name): b.component_transform.rotation.inversed()
    for b in skeltools.list_bones(mesh)
}
assert len(cat["clips"]) == len(seqs)
assert all(
    s.material_interface and s.material_interface.get_name() == "M_Dummy"
    for s in mesh.get_editor_property("materials")
)
keys = [b["name"] for b in cat["skeleton"]]
assert sorted(keys) == sorted(bind.keys())
opt = u.AnimPoseEvaluationOptions()
opt.evaluation_type = u.AnimDataEvalType.COMPRESSED
opt.optional_skeletal_mesh = mesh
opt.extract_root_motion = False
opt.incorporate_root_motion_into_pose = True
opt.evaluate_curves = True
print(
    "SLOTS",
    [
        s.material_interface.get_name() if s.material_interface else "NONE"
        for s in mesh.get_editor_property("materials")
    ],
)
with open(out / "unreal.bin", "wb") as f:
    for c in cat["clips"]:
        seq = u.EditorAssetLibrary.load_asset(folder + "Animations/A_" + c["id"])
        assert isinstance(seq, u.AnimSequence)
        assert seq.get_editor_property("bone_compression_settings") == load(
            folder + "Bones_Precise"
        )
        assert seq.get_editor_property("number_of_sampled_keys") == c["samples"]
        assert abs(seq.get_play_length() - c["duration"]) < 1e-5
        for i in range(c["samples"]):
            pose = u.AnimPoseExtensions.get_anim_pose_at_time(seq, i / 60, opt)
            for k in keys:
                t = pose.get_bone_pose(k, u.AnimPoseSpaces.WORLD)
                p = t.translation
                q = t.rotation * bind[k]
                f.write(
                    struct.pack(
                        "<7f",
                        p.x * 0.01,
                        p.z * 0.01,
                        p.y * 0.01,
                        -q.x,
                        -q.z,
                        -q.y,
                        q.w,
                    )
                )
        print("CHECK", c["id"])

editor = u.get_editor_subsystem(u.EditorActorSubsystem)
levels = u.get_editor_subsystem(u.LevelEditorSubsystem)
props = {}
for asset in u.EditorAssetLibrary.list_assets(folder + "Props", False, False):
    mesh = load(asset)
    if isinstance(mesh, u.StaticMesh):
        role, bone = mesh.get_name().removeprefix("SM_").split("_", 1)
        props.setdefault(role, {})[bone] = mesh
        assert all(
            m.material_interface
            and m.material_interface.get_name().startswith("M_")
            for m in mesh.get_editor_property("static_materials")
        )
loaded = 0
for entry in cat["emotes"]:
    assert levels.load_level(folder + "Previews/" + entry["id"])
    actors = editor.get_all_level_actors()
    cameras = [c for c in actors if isinstance(c, u.CameraActor)]
    assert len(cameras) == 1
    assert (
        cameras[0].get_editor_property("auto_activate_for_player")
        == u.AutoReceiveInput.PLAYER0
    )
    roles = {
        a.get_actor_label(): a
        for a in actors
        if isinstance(a, u.SkeletalMeshActor)
    }
    assert set(roles) == set(entry["clips"])
    for at in entry.get(
        "placement", [{"id": entry["id"], "z": 0, "yaw": entry["previewYaw"]}]
    ):
        obj = roles[at["id"]]
        assert abs(obj.get_actor_location().y - at["z"] * 100) < 0.0001
        assert abs(obj.get_actor_rotation().yaw + at["yaw"]) < 0.0001
        comp = obj.get_component_by_class(u.SkeletalMeshComponent)
        assert (
            comp.get_editor_property("animation_mode")
            == u.AnimationMode.ANIMATION_SINGLE_NODE
        )
        d = comp.get_editor_property("animation_data")
        assert d.anim_to_play == load(folder + "Animations/A_" + at["id"])
        assert d.saved_playing and d.saved_looping
        assert d.saved_play_rate == 1
        pieces = [
            a
            for a in actors
            if isinstance(a, u.StaticMeshActor)
            and a.get_attach_parent_actor() == obj
        ]
        expected = props.get(at["id"], {})
        assert len(pieces) == len(expected), (
            at["id"],
            len(pieces),
            len(expected),
        )
        for item in pieces:
            part = item.get_component_by_class(u.StaticMeshComponent)
            bone = str(item.get_attach_parent_socket_name())
            assert part.get_editor_property("static_mesh") == expected[bone]
            offset = part.get_editor_property("relative_location")
            assert max(abs(offset.x), abs(offset.y), abs(offset.z)) < 0.001
            angle = part.get_editor_property("relative_rotation")
            assert max(abs(angle.roll), abs(angle.yaw), abs(angle.pitch)) < 0.001
            loaded += 1
    print("MAP", entry["id"])
assert loaded == sum(len(c["props"]) for c in cat["clips"]), loaded
print("CHECKED ACCESSORIES", loaded)
