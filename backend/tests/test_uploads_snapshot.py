import pytest
try:
    from backend.scripts.uploads_snapshot import snapshot
except ModuleNotFoundError:
    from scripts.uploads_snapshot import snapshot


def test_roundtrip_and_corruption(tmp_path):
    src, dest, out = [tmp_path / name for name in ("src", "backup", "out")]
    (src / "receipts").mkdir(parents=True)
    receipt = "receipts/إيصال.pdf"
    (src / receipt).write_bytes(b"test")
    assert snapshot("backup", src, dest) == 1
    assert snapshot("restore", dest, out) == 1
    assert (out / receipt).read_bytes() == b"test"
    with pytest.raises(FileExistsError):
        snapshot("restore", dest, out)
    (dest / "uploads" / receipt).write_bytes(b"changed")
    with pytest.raises(ValueError):
        snapshot("restore", dest, tmp_path / "bad")
    assert not (tmp_path / "bad").exists()


def test_no_recursion_or_links(tmp_path):
    src = tmp_path / "uploads"
    src.mkdir()
    with pytest.raises(ValueError):
        snapshot("backup", src, src / "copy")
    try:
        (src / "link").symlink_to(tmp_path, target_is_directory=True)
    except OSError:
        pytest.skip("Symlink creation unavailable")
    with pytest.raises(ValueError):
        snapshot("backup", src, tmp_path / "copy")
