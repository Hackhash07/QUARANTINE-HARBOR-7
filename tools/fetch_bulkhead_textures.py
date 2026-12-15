"""Fetch and verify the small CC0 texture set used by the quay bulkhead."""

import hashlib
import json
from pathlib import Path
import tempfile
from urllib.request import Request, urlopen


ASSET = Path(__file__).resolve().parents[1] / "assets" / "quay-bulkhead"
TEXTURE = "green_metal_rust"
MAPS = {"diff": "jpg", "arm": "jpg", "nor_gl": "png", "nor_dx": "png"}
RESOLUTION = "2k"
USER_AGENT = "Quarantine-Harbor-7-Asset-Pipeline/1.0"


def fetch(url):
    with urlopen(Request(url, headers={"User-Agent": USER_AGENT}), timeout=30) as reply:
        return reply.read()


def main():
    folder = ASSET / "textures"
    folder.mkdir(parents=True, exist_ok=True)
    manifest_path = ASSET / "texture-source.json"
    saved = json.loads(manifest_path.read_text()) if manifest_path.is_file() else None
    if saved is None:
        index = json.loads(fetch(f"https://api.polyhaven.com/files/{TEXTURE}"))
        files = {}
        for map_name, extension in MAPS.items():
            entry = index["Diffuse" if map_name == "diff" else map_name][RESOLUTION][extension]
            files[f"{TEXTURE}_{map_name}_{RESOLUTION}.{extension}"] = {
                "url": entry["url"],
                "md5": entry["md5"],
            }
        saved = {
            "credit": "Powered by Poly Haven",
            "asset": f"https://polyhaven.com/a/{TEXTURE}",
            "author": "Rob Tuytel",
            "license": "CC0-1.0",
            "files": files,
        }

    for name, entry in saved["files"].items():
        path = folder / name
        if path.is_file() and hashlib.md5(path.read_bytes()).hexdigest() == entry["md5"]:
            print(f"Verified {name}")
            continue
        data = fetch(entry["url"])
        if hashlib.md5(data).hexdigest() != entry["md5"]:
            raise ValueError(f"Poly Haven checksum mismatch for {name}")
        with tempfile.NamedTemporaryFile(dir=folder, delete=False) as staging:
            staging.write(data)
        Path(staging.name).replace(path)
        print(f"Downloaded and verified {name}")

    if not manifest_path.exists():
        manifest_path.write_text(json.dumps(saved, indent=2) + "\n")
    print(saved["credit"])


if __name__ == "__main__":
    main()
