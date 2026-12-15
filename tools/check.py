"""CPU-only checks for Mac, Linux, Codespaces and CI."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[1]
project = json.loads((root / "Harbor7.uproject").read_text())
assert project["Modules"][0]["Name"] == "Harbor7"
for path in (root / "tools").glob("*.py"):
    compile(path.read_text(), str(path), "exec")
subprocess.run([sys.executable, "tools/fetch_bulkhead_textures.py"], cwd=root, check=True)
with tempfile.TemporaryDirectory() as folder:
    binary = Path(folder) / "encounter"
    subprocess.run([os.environ.get("CXX", "c++"), "-std=c++17", "-O2",
                    "-Wall", "-Wextra", "-Werror", "-ISource/Harbor7",
                    "tests/encounter.cpp", "-o", binary], cwd=root, check=True)
    subprocess.run([binary], check=True)
