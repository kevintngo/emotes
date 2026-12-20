import json
from pathlib import Path

import unreal as u

src = (
    Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
    / "SourceArt/Props"
)
data = json.loads((src / "props.json").read_text())
dest = "/Game/Emotes/Props"
tools = u.AssetToolsHelpers.get_asset_tools()
lib = u.EditorAssetLibrary
ml = u.MaterialEditingLibrary
channel = u.MaterialProperty
sampler = u.MaterialSamplerType


def set_values(obj, **values):
    for name, value in values.items():
        obj.set_editor_property(name, value)
    return obj


def request(path, sub, options=None):
    dst = dest + sub
    if lib.does_asset_exist(dst + "/" + path.stem):
        return None
    item = set_values(
        u.AssetImportTask(),
        filename=str(path),
        destination_path=dst,
        destination_name=path.stem,
        automated=True,
        replace_existing=False,
        save=True,
    )
    if options is not None:
        item.set_editor_property("options", options)
    return item


def static(path):
    mode = u.FBXImportType.FBXIT_STATIC_MESH
    form = set_values(
        u.FbxImportUI(),
        automated_import_should_detect_type=False,
        import_as_skeletal=False,
        mesh_type_to_import=mode,
        original_import_type=mode,
        import_mesh=True,
        import_animations=False,
        import_materials=False,
        import_textures=False,
    )
    set_values(
        form.static_mesh_import_data,
        combine_meshes=True,
        convert_scene=True,
        convert_scene_unit=True,
        force_front_x_axis=False,
        auto_generate_collision=False,
        generate_lightmap_u_vs=False,
        vertex_color_import_option=u.VertexColorImportOption.REPLACE,
        normal_import_method=u.FBXNormalImportMethod.FBXNIM_IMPORT_NORMALS,
        remove_degenerates=True,
    )
    return request(path, "", form)


def material(kind, maps):
    base = dest + "/Materials"
    path = base + "/M_" + kind
    if lib.does_asset_exist(path):
        return lib.load_asset(path)
    mat = tools.create_asset("M_" + kind, base, u.Material, u.MaterialFactoryNew())
    mat.set_editor_property("two_sided", True)

    def make(cls, x, y, **settings):
        return set_values(ml.create_material_expression(mat, cls, x, y), **settings)

    def sample(key, y, mode, compression):
        name = dest + "/Textures/" + maps[key]
        tex = lib.load_asset(name)
        assert tex, name
        set_values(tex, compression_settings=compression, srgb=key == "dye")
        if key == "relief":
            tex.set_editor_property("flip_green_channel", True)
        lib.save_loaded_asset(tex)
        return make(
            u.MaterialExpressionTextureSample, -730, y, texture=tex, sampler_type=mode
        )

    colors = make(u.MaterialExpressionVertexColor, -730, -480)
    if maps:
        pigment = sample(
            "dye",
            -270,
            sampler.SAMPLERTYPE_COLOR,
            u.TextureCompressionSettings.TC_DEFAULT,
        )
        surface = make(u.MaterialExpressionMultiply, -300, -305)
        assert ml.connect_material_expressions(colors, "", surface, "A")
        assert ml.connect_material_expressions(pigment, "RGB", surface, "B")
        rough = sample(
            "grain",
            65,
            sampler.SAMPLERTYPE_MASKS,
            u.TextureCompressionSettings.TC_MASKS,
        )
        normals = sample(
            "relief",
            427,
            sampler.SAMPLERTYPE_NORMAL,
            u.TextureCompressionSettings.TC_NORMALMAP,
        )
        assert ml.connect_material_property(rough, "G", channel.MP_ROUGHNESS)
        assert ml.connect_material_property(normals, "RGB", channel.MP_NORMAL)
    else:
        surface = colors
        rough = make(u.MaterialExpressionConstant, -298, 30, r=0.4)
        assert ml.connect_material_property(rough, "", channel.MP_ROUGHNESS)
    metal = make(
        u.MaterialExpressionConstant,
        -283,
        -55,
        r={"brushed": 0.82, "trim": 0.18, "satin": 0.02}.get(kind, 0.0),
    )
    assert ml.connect_material_property(metal, "", channel.MP_METALLIC)
    assert ml.connect_material_property(surface, "", channel.MP_BASE_COLOR)
    ml.recompile_material(mat)
    lib.save_loaded_asset(mat)
    return mat


jobs = [request(p, "/Textures") for p in sorted(src.glob("*.png"))]
jobs.extend(static(p) for p in sorted(src.glob("*.fbx")))
tools.import_asset_tasks([item for item in jobs if item])
mats = {k: material(k, v) for k, v in {**data["images"], "trim": {}}.items()}
for record in data["items"]:
    mesh = lib.load_asset(dest + "/" + record["mesh"])
    assert isinstance(mesh, u.StaticMesh), record["mesh"]
    box = mesh.get_bounding_box()
    for v, key in ((box.min, "low"), (box.max, "high")):
        error = max(abs(a - b) for a, b in zip([v.x, v.y, v.z], record[key]))
        assert error < 0.08, (record["mesh"], key, record[key], v, error)
    slots = mesh.get_editor_property("static_materials")
    assert len(slots) == len(record["materials"]), record["mesh"]
    for i, s in enumerate(slots):
        name = str(s.get_editor_property("material_slot_name"))
        k = name[2:].lower()
        assert k in record["materials"], (name, record["mesh"])
        mesh.set_material(i, mats[k])
    lib.save_loaded_asset(mesh)
    print("PROP", record["mesh"], record["bone"], len(slots))
lib.save_directory(dest)
