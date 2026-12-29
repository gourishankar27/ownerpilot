"""Photos open only for their owner, and carry nothing hidden."""

from io import BytesIO

from PIL import Image
import pytest

from conftest import authorization
from work import JOB

pytestmark = pytest.mark.integration


def picture(kind="JPEG", size=(2000, 1000), color="red", **extra) -> bytes:
    out = BytesIO()
    mode = "RGBA" if kind == "PNG" else "RGB"
    Image.new(mode, size, color).save(out, kind, **extra)
    return out.getvalue()


def upload(person, job, content, kind="receipt"):
    path = f"/api/work/jobs/{job['id']}/photos"
    return person.client.post(
        path,
        data={"kind": kind},
        files={"photo": ("photo.jpg", content, "image/jpeg")},
        headers=authorization("POST", path, None, person.user),
    )


def test_a_receipt_is_kept_described_and_deleted(ann):
    job = ann.post("/jobs", JOB)
    saved = upload(ann, job, picture())
    assert saved.status_code == 200, saved.text
    [photo] = saved.json()["photos"]
    assert (photo["kind"], photo["width"], photo["height"]) == ("receipt", 1600, 800)
    path = f"/jobs/{job['id']}/photos/{photo['id']}"
    changed = ann.post(path, {"label": "Parts", "cents": 8450})
    assert changed["photos"][0]["cents"] == 8450

    small = ann.send("GET", f"{path}/small")
    assert small.headers["content-type"] == "image/jpeg"
    assert Image.open(BytesIO(small.content)).size == (400, 200)
    assert ann.delete(path)["photos"] == []
    assert ann.send("GET", path).status_code == 404


def test_where_it_was_taken_is_removed_and_it_stands_upright(ann):
    exif = Image.Exif()
    exif[0x0112] = 6  # Turned a quarter.
    exif[0x010F] = "SecretPhone"
    exif.get_ifd(0x8825)[1] = "N"
    content = picture(exif=exif.tobytes(), comment=b"SecretComment")
    assert b"SecretPhone" in content
    job = ann.post("/jobs", JOB)
    [photo] = upload(ann, job, content, "before").json()["photos"]
    assert (photo["width"], photo["height"]) == (800, 1600)
    for size in ("", "/small"):
        kept = ann.send("GET", f"/jobs/{job['id']}/photos/{photo['id']}{size}").content
        assert b"Secret" not in kept and not Image.open(BytesIO(kept)).getexif()


def test_see_through_pictures_get_a_white_background(ann):
    job = ann.post("/jobs", JOB)
    content = picture("PNG", (50, 50), (0, 0, 0, 0))
    [photo] = upload(ann, job, content, "after").json()["photos"]
    kept = ann.send("GET", f"/jobs/{job['id']}/photos/{photo['id']}").content
    assert Image.open(BytesIO(kept)).getpixel((5, 5)) == (255, 255, 255)


def test_files_that_are_not_photos_are_refused(ann):
    job = ann.post("/jobs", JOB)
    for content in [b"", b"<svg onload=alert(1)>", picture()[:300], picture("GIF")]:
        assert upload(ann, job, content).status_code == 422
    assert upload(ann, job, picture(size=(9000, 9000))).status_code == 422
    assert upload(ann, job, picture(), "selfie").status_code == 422
    assert upload(ann, job, b"x" * (16 * 1024 * 1024)).status_code == 413
    assert ann.get(f"/jobs/{job['id']}")["photos"] == []


def test_a_job_has_room_for_only_so_many(ann, monkeypatch):
    from api.work import photos

    monkeypatch.setattr(photos, "PER_JOB", 1)
    job = ann.post("/jobs", JOB)
    assert upload(ann, job, picture()).status_code == 200
    assert upload(ann, job, picture()).status_code == 409


def test_another_account_is_refused(ann, bob):
    job = ann.post("/jobs", JOB)
    [photo] = upload(ann, job, picture()).json()["photos"]
    path = f"/jobs/{job['id']}/photos/{photo['id']}"
    own = bob.post("/jobs", JOB)
    # Neither with the right job, nor by naming their own.
    for url in (path, f"/jobs/{own['id']}/photos/{photo['id']}"):
        assert bob.send("GET", url).status_code == 404
        assert bob.send("GET", f"{url}/small").status_code == 404
        assert bob.send("POST", url, {"label": "", "cents": 1}).status_code == 404
    assert bob.send("DELETE", path).status_code == 404
    bob.delete(f"/jobs/{own['id']}/photos/{photo['id']}")
    assert upload(bob, job, picture()).status_code == 404
    assert len(ann.get(f"/jobs/{job['id']}")["photos"]) == 1


def test_deleting_the_job_deletes_the_files(ann):
    from api.rfq.db import connection

    job = ann.post("/jobs", JOB)
    [photo] = upload(ann, job, picture()).json()["photos"]
    ann.delete(f"/jobs/{job['id']}")
    with connection() as conn:
        assert not conn.execute(
            "select 1 from work.photo_files where photo_id = %s", (photo["id"],)
        ).fetchone()
