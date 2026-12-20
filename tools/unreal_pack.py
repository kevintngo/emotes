from pathlib import Path

import unreal as u

source = (
    Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir())) / "SourceArt/FBX"
)
if not source.is_dir():
    source = Path(__file__).resolve().parents[1] / "pack/FBX"
folder = "/Game/Emotes"
tools = u.AssetToolsHelpers.get_asset_tools()
lib = u.EditorAssetLibrary
skeltools = u.get_editor_subsystem(u.SkeletalMeshEditorSubsystem)


def opts(obj, **values):
    for k, v in values.items():
        obj.set_editor_property(k, v)
    return obj


def task(path, sk=None):
    anim = path.stem.startswith("A_")
    tp = (
        u.FBXImportType.FBXIT_ANIMATION if anim else u.FBXImportType.FBXIT_SKELETAL_MESH
    )
    ui = opts(
        u.FbxImportUI(),
        automated_import_should_detect_type=False,
        import_as_skeletal=True,
        original_import_type=tp,
        import_mesh=not anim,
        import_animations=anim,
        import_materials=False,
        import_textures=False,
        create_physics_asset=False,
        mesh_type_to_import=tp,
    )
    if anim:
        opts(ui, skeleton=sk, override_animation_name=path.stem)
        opts(
            ui.anim_sequence_import_data,
            use_default_sample_rate=False,
            custom_sample_rate=60,
            convert_scene=True,
            convert_scene_unit=True,
            force_front_x_axis=False,
            animation_length=u.FBXAnimationLengthImportType.FBXALIT_EXPORTED_TIME,
        )
    else:
        if sk:
            opts(ui, skeleton=sk)
        opts(
            ui.skeletal_mesh_import_data,
            convert_scene=True,
            convert_scene_unit=True,
            force_front_x_axis=False,
            import_mesh_lods=False,
            vertex_color_import_option=u.VertexColorImportOption.REPLACE,
            normal_import_method=u.FBXNormalImportMethod.FBXNIM_IMPORT_NORMALS,
        )
    t = opts(
        u.AssetImportTask(),
        filename=str(path),
        destination_path=folder + ("/Animations" if anim else ""),
        destination_name=path.stem,
        replace_existing=False,
        automated=True,
        save=True,
        options=ui,
    )
    return t


def props(t):
    return [str(k) for k in t.get_editor_property("imported_object_paths")]


def load(name):
    return lib.load_asset(name) if lib.does_asset_exist(name) else None


def positions(t):
    return (
        [float(getattr(t.translation, a)) for a in "xyz"]
        + [float(getattr(t.rotation, a)) for a in "xyzw"]
        + [float(getattr(t.scale3d, a)) for a in "xyz"]
    )


mesh = load(folder + "/SK_Dummy")
if not mesh:
    t = task(source / "SK_Dummy.fbx")
    tools.import_asset_tasks([t])
    print("MESHES", props(t))
    mesh = load(folder + "/SK_Dummy")
assert isinstance(mesh, u.SkeletalMesh)
sk = mesh.get_editor_property("skeleton")
bones = {
    str(b.name): [
        str(b.parent_name),
        positions(b.component_transform),
        positions(b.local_transform),
    ]
    for b in skeltools.list_bones(mesh)
}
print("BONES", len(bones), list(bones.items())[:2])
assert len(bones) == 53
tasks = [
    task(p, sk)
    for p in sorted(source.glob("A_*.fbx"))
    if not load(folder + "/Animations/" + p.stem)
]
if tasks:
    tools.import_asset_tasks(tasks)
print("CREATED", [props(t) for t in tasks])
for p in sorted(source.glob("A_*.fbx")):
    seq = load(folder + "/Animations/" + p.stem)
    assert isinstance(seq, u.AnimSequence), p
    print(
        "ACTION",
        seq.get_path_name(),
        seq.get_play_length(),
        seq.get_editor_property("number_of_sampled_keys"),
    )
lib.save_directory(folder)

mat = load(folder + "/M_Dummy")
if not mat:
    mat = tools.create_asset("M_Dummy", folder, u.Material, u.MaterialFactoryNew())
    libmat = u.MaterialEditingLibrary
    vc = libmat.create_material_expression(
        mat, u.MaterialExpressionVertexColor, -370, -80
    )
    libmat.connect_material_property(vc, "", u.MaterialProperty.MP_BASE_COLOR)
    for k, v, y in [
        (u.MaterialProperty.MP_ROUGHNESS, 0.58, 90),
        (u.MaterialProperty.MP_SPECULAR, 0.37, 230),
    ]:
        num = libmat.create_material_expression(
            mat, u.MaterialExpressionConstant, -370, y
        )
        opts(num, r=v)
        libmat.connect_material_property(num, "", k)
    libmat.set_base_material_usage(mat, u.MaterialUsage.MATUSAGE_SKELETAL_MESH)
    libmat.recompile_material(mat)
    lib.save_loaded_asset(mat)
for p in sorted(source.glob("SK_*.fbx")):
    body = load(folder + "/" + p.stem)
    assert body.get_editor_property("skeleton") == sk
    assert len(skeltools.list_bones(body)) == 53
    slots = list(body.get_editor_property("materials"))
    for slot in slots:
        slot.set_editor_property("material_interface", mat)
    body.set_editor_property("materials", slots)
    lib.save_loaded_asset(body)
    print("MODEL", body.get_name(), len(slots))
lib.save_directory(folder)
