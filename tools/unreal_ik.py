import unreal as u

folder = "/Game/Emotes"
lib = u.EditorAssetLibrary
mesh = lib.load_asset(folder + "/SK_Dummy")
tools = u.AssetToolsHelpers.get_asset_tools()
rig_path = folder + "/IK_Emotes"
rig = (
    lib.load_asset(rig_path)
    if lib.does_asset_exist(rig_path)
    else tools.create_asset(
        "IK_Emotes", folder, u.IKRigDefinition, u.IKRigDefinitionFactory()
    )
)
control = u.IKRigController.get_controller(rig)
control.set_skeletal_mesh(mesh)
control.set_retarget_root("pelvis")
assert str(control.get_retarget_root()) == "pelvis"
chains = {
    "Root": ("root", "root"),
    "Spine": ("spine_01", "spine_03"),
    "Head": ("neck_01", "head"),
}
for side, suffix in [("Left", "_l"), ("Right", "_r")]:
    chains[side + "Clavicle"] = ("clavicle" + suffix, "clavicle" + suffix)
    chains[side + "Arm"] = ("upperarm" + suffix, "hand" + suffix)
    chains[side + "Leg"] = ("thigh" + suffix, "foot" + suffix)
    chains[side + "Toe"] = ("ball" + suffix, "ball" + suffix)
    for digit in ("index", "middle", "ring", "pinky", "thumb"):
        chains[side + digit.capitalize()] = (
            digit + "_01" + suffix,
            digit + "_03" + suffix,
        )
existing = [str(c.chain_name) for c in control.get_retarget_chains()]
for name, (start, end) in chains.items():
    if name not in existing:
        control.add_retarget_chain(name, start, end, "")
    assert str(control.get_retarget_chain_start_bone(name)) == start
    assert str(control.get_retarget_chain_end_bone(name)) == end
control.sort_retarget_chains()
lib.save_loaded_asset(rig)
print("CHAINS", len(control.get_retarget_chains()))
