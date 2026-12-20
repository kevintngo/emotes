import bpy


def play_emote(name, props=True):
    scene = next(
        (
            s
            for s in bpy.data.scenes
            if s.get("emote") and (s["emote"] == name or s.objects.get(name))
        ),
        None,
    )
    if scene is None:
        raise ValueError("Unknown emote " + name)
    bpy.context.window.scene = scene
    for obj in scene.objects:
        if obj.get("emote_prop"):
            obj.hide_viewport = obj.hide_render = not props
    scene.frame_set(0)
    return scene


if __name__ == "__main__":
    play_emote("QuickDraw")
