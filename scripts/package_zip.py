"""Package the NIZHAL project into a clean distribution ZIP file."""
import os
import pathlib
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
PARENT = ROOT.parent
ZIP_PATH = PARENT / "NIZHAL_Urban_Heat_Intelligence_Chennai_MVP.zip"

EXCLUDE_DIRS = {
    ".venv",
    "node_modules",
    "__pycache__",
    ".pytest_cache",
    ".git",
    ".idea",
    ".vscode"
}

EXCLUDE_EXTS = {
    ".pyc",
    ".pyo",
    ".pyd",
    ".tmp",
    ".log",
    ".tsbuildinfo"
}

print(f"Packaging {ROOT} -> {ZIP_PATH}")

file_count = 0
total_size = 0

with zipfile.ZipFile(ZIP_PATH, "w", zipfile.ZIP_DEFLATED) as zf:
    for root, dirs, files in os.walk(ROOT):
        # Exclude directories in-place
        dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]
        
        for file in files:
            p = pathlib.Path(root) / file
            if p.suffix in EXCLUDE_EXTS:
                continue
            if p.name.endswith(".zip"):
                continue
            
            rel_path = p.relative_to(ROOT)
            archive_name = pathlib.Path("urban-heat") / rel_path
            zf.write(p, archive_name)
            file_count += 1
            total_size += p.stat().st_size

print(f"Packaged {file_count} files ({total_size / (1024*1024):.2f} MB uncompressed)")
print(f"Archive written to: {ZIP_PATH} ({ZIP_PATH.stat().st_size / (1024*1024):.2f} MB compressed)")

