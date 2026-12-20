import unreal as u

folder = "/Game/Emotes"
lib = u.EditorAssetLibrary
asset = folder + "/Bones_Precise"
if lib.does_asset_exist(asset):
    compression = lib.load_asset(asset)
else:
    tools = u.AssetToolsHelpers.get_asset_tools()
    compression = tools.create_asset(
        "Bones_Precise",
        folder,
        u.AnimBoneCompressionSettings,
        u.AnimBoneCompressionSettingsFactory(),
    )
    cls = u.load_class(None, "/Script/Engine.AnimCompress_LeastDestructive")
    assert cls
    codec = u.new_object(cls, outer=compression)
    compression.set_editor_property("codecs", [codec])
    compression.set_editor_property("error_threshold", 0.00005)
    lib.save_loaded_asset(compression)
print("CODECS", compression.get_editor_property("codecs"))
for path in lib.list_assets(folder + "/Animations", True, False):
    sequence = lib.load_asset(path)
    if sequence.get_editor_property("compression_error_threshold_scale") != 1.0:
        sequence.set_editor_property("compression_error_threshold_scale", 1.0)
    sequence.set_editor_property("bone_compression_settings", compression)
    lib.save_loaded_asset(sequence)
    print(
        "PRECISION",
        sequence.get_name(),
        sequence.get_editor_property("bone_compression_settings"),
    )
