import runpy
from pathlib import Path

for path in [
    "unreal_pack.py",
    "unreal_compression.py",
    "unreal_ik.py",
    "unreal_props.py",
    "unreal_preview.py",
]:
    runpy.run_path(str(Path(__file__).resolve().with_name(path)))
