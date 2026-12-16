"""Pack the Poly Haven CC0 concrete_road_barrier 1K glTF into a local browser GLB.
Usage: python build/pack-barrier.py /path/to/extracted/source dist/dock-barrier.glb
Put the glTF, bin and source JPEGs (optionally in textures/) in the source directory.
"""
import io, json, struct, sys
from pathlib import Path
from PIL import Image
source, target = map(Path, sys.argv[1:])
g = json.loads((source / "concrete_road_barrier_1k.gltf").read_text())
data = bytearray((source / g["buffers"][0]["uri"]).read_bytes())
def pad(b, char):
    return b + char * (-len(b) % 4)
for image in g["images"]:
    src = source / image.pop("uri")
    if not src.exists():
        src = source / src.name
    photo = Image.open(src).convert("RGB")
    photo.thumbnail((768, 768), Image.Resampling.LANCZOS)
    buff = io.BytesIO()
    photo.save(buff, format="JPEG", quality=86, optimize=True)
    jpg = buff.getvalue()
    data[:] = pad(data, b"\0")
    image["bufferView"] = len(g["bufferViews"])
    g["bufferViews"].append({"buffer": 0, "byteOffset": len(data), "byteLength": len(jpg)})
    data.extend(jpg)
data = pad(data, b"\0")
g["buffers"] = [{"byteLength": len(data)}]
meta = pad(json.dumps(g, separators=(",", ":")).encode(), b" ")
target.write_bytes(struct.pack("<4sII", b"glTF", 2, 28+len(meta)+len(data)) +
                   struct.pack("<I4s", len(meta), b"JSON") + meta +
                   struct.pack("<I4s", len(data), b"BIN\0") + data)
