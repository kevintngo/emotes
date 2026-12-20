import json
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

project = Path(sys.argv[1]).resolve()
dest = Path(sys.argv[2]).resolve()
root = Path(__file__).resolve().parents[1]
catalog = json.loads((project / "SourceArt/catalog.json").read_text())
props = json.loads((project / "SourceArt/Props/props.json").read_text())
config = (project / "Config/DefaultEngine.ini").read_text()
config = config.split("[ConsoleVariables]")[0].split(
    "[/Script/AndroidFileServerEditor."
)[0]
config = (
    config.replace("/Engine/Maps/Entry", "/Game/Emotes/Previews/QuickDraw").strip()
    + "\n"
)
assert "SecurityToken" not in config and "Previews/QuickDraw" in config
core = [
    "IK_Emotes",
    "M_Dummy",
    "M_Preview",
    "SK_Dummy",
    "SK_Dummy_Skeleton",
    "Bones_Precise",
]
files = ["Emotes.uproject"]
base = "Content/Emotes/"
files += [base + name + ".uasset" for name in core]
files += [base + "Animations/A_" + c["id"] + ".uasset" for c in catalog["clips"]]
files += [base + "Previews/" + e["id"] + ".umap" for e in catalog["emotes"]]
files += [base + "Props/" + p["mesh"] + ".uasset" for p in props["items"]]
files += [
    base + "Props/Materials/M_" + k + ".uasset" for k in ["trim", *props["images"]]
]
files += [
    base + "Props/Textures/" + t + ".uasset"
    for m in props["images"].values()
    for t in m.values()
]
assert len(set(files)) == len(files)
for filename in files:
    path = project / filename
    data = path.read_bytes()
    for term in ["/Users/", "/private/var/", "/home/", "SecurityToken=", "C:\\Users\\"]:
        assert all(term.encode(codec) not in data for codec in ("utf-8", "utf-16le")), (
            filename
        )
if dest.exists() and "--replace" not in sys.argv:
    raise FileExistsError(dest)
if dest.suffix == ".zip":
    dest.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(dest, "w", ZIP_DEFLATED, compresslevel=6) as archive:
        for filename in files:
            archive.write(project / filename, "Emotes/" + filename)
        archive.writestr("Emotes/Config/DefaultEngine.ini", config)
        archive.write(root / "guide/unreal.md", "Emotes/README.md")
        archive.write(root / "LICENSE", "Emotes/LICENSE")
else:
    for filename in files:
        target = dest / filename
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes((project / filename).read_bytes())
    (dest / "Config").mkdir(exist_ok=True)
    (dest / "Config/DefaultEngine.ini").write_text(config)
print(dest, len(files) + 1, "project files")
