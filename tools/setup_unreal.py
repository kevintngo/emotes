import json
import shutil
import sys
from pathlib import Path

base = Path(__file__).resolve().parents[1]
folder = Path(sys.argv[1]).resolve() / "Emotes"
folder.mkdir(parents=True, exist_ok=False)
project = {
    "FileVersion": 3,
    "EngineAssociation": "5.9",
    "Category": "Animation",
    "Description": "Emotes",
    "Plugins": [
        {"Name": k, "Enabled": True}
        for k in ("IKRig", "PythonScriptPlugin", "EditorScriptingUtilities")
    ],
}
(folder / "Emotes.uproject").write_text(json.dumps(project, indent=2) + "\n")
(folder / "Config").mkdir()
(
    folder / "Config/DefaultEngine.ini"
).write_text("""[/Script/EngineSettings.GameMapsSettings]
EditorStartupMap=/Engine/Maps/Entry
GameDefaultMap=/Engine/Maps/Entry

[/Script/Engine.RendererSettings]
r.DefaultFeature.AutoExposure=False
r.DefaultFeature.MotionBlur=False
r.DynamicGlobalIlluminationMethod=0
r.ReflectionMethod=0
r.Shadow.Virtual.Enable=0

[ConsoleVariables]
Interchange.FeatureFlags.Import.FBX=False
Interchange.FeatureFlags.Import.PNG=False
""")
shutil.copytree(
    base / "pack/FBX", folder / "SourceArt/FBX", ignore=shutil.ignore_patterns(".*")
)
shutil.copy2(base / "pack/catalog.json", folder / "SourceArt/catalog.json")
print(folder / "Emotes.uproject")
