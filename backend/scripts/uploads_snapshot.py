"""Offline uploads snapshots. Restore only into a new staging directory."""
import argparse
import hashlib
import json
import shutil
from pathlib import Path


def inventory(root):
    if root.is_symlink() or not root.is_dir():
        raise ValueError("Expected a real directory")
    files = {}
    for entry in root.rglob("*"):
        if entry.is_symlink() or getattr(entry, "is_junction", lambda: False)():
            raise ValueError("Linked entries are not supported")
        if entry.is_dir():
            continue
        if not entry.is_file():
            raise ValueError("Unsupported file type")
        with entry.open("rb") as stream:
            files[entry.relative_to(root).as_posix()] = hashlib.file_digest(stream, "sha256").hexdigest()
    return files


def snapshot(action, source, target):
    if source.is_symlink() or target.resolve().is_relative_to(source.resolve()):
        raise ValueError("Use separate directories")
    if action == "backup":
        data = source
        expected = inventory(data)
    elif action == "restore":
        data = source / "uploads"
        expected = json.loads((source / "sha256.json").read_text(encoding="utf-8"))
        if inventory(data) != expected:
            raise ValueError("Snapshot verification failed")
    else:
        raise ValueError("Unknown action")
    target.mkdir(mode=0o700, parents=True, exist_ok=False)
    try:
        output = target / "uploads" if action == "backup" else target
        shutil.copytree(data, output, symlinks=True, dirs_exist_ok=True)
        output.chmod(0o700)
        if inventory(output) != expected or inventory(data) != expected:
            raise ValueError("Data changed during copy")
        if action == "backup":
            (target / "sha256.json").write_text(json.dumps(expected, sort_keys=True), encoding="utf-8")
    except BaseException:
        shutil.rmtree(target)
        raise
    return len(expected)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["backup", "restore"])
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    args = parser.parse_args()
    print(f"Verified {snapshot(args.action, args.source, args.target)} files")
