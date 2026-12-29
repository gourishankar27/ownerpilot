"""Receipts and before-and-after photos of a job. Only their owner can open them."""

from io import BytesIO
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile
from PIL import Image, ImageOps
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.responses import JSONResponse

from .db import Account, account
from .jobs import load_job, lock_job
from .models import Job, PhotoInput, PhotoKind

router = APIRouter(prefix="/api/work/jobs/{job_id}/photos")

PER_JOB = 40
PER_ACCOUNT = 2000
MAX_BYTES = 15 * 1024 * 1024
MAX_PIXELS = 60_000_000
FULL, SMALL = 1600, 400


def save_as(image: Image.Image, longest: int, quality: int) -> bytes:
    copy = image.copy()
    copy.thumbnail((longest, longest))
    out = BytesIO()
    copy.save(out, "JPEG", quality=quality, optimize=True)
    return out.getvalue()


def clean(content: bytes) -> tuple[bytes, bytes, tuple[int, int]]:
    """A new, smaller picture and its thumbnail.

    Drawing the picture again leaves out everything hidden in the file, such as the
    place it was taken.
    """
    try:
        with Image.open(BytesIO(content), formats=["JPEG", "PNG", "WEBP"]) as opened:
            if opened.width * opened.height > MAX_PIXELS:
                raise HTTPException(422, "That photo is too large.")
            opened.draft("RGB", (FULL, FULL))
            image = ImageOps.exif_transpose(opened)
            image.thumbnail((FULL, FULL))
            if image.has_transparency_data:
                image = image.convert("RGBA")
                paper = Image.new("RGB", image.size, "white")
                paper.paste(image, mask=image.getchannel("A"))
                image = paper
            image = image.convert("RGB")
            image.info.clear()
            return save_as(image, FULL, 80), save_as(image, SMALL, 70), image.size
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        raise HTTPException(
            422, "That file is not a photo we can read. Try a JPEG or a screenshot."
        ) from None


@router.post("", response_model=Job)
def add_photo(
    job_id: UUID,
    kind: PhotoKind = Form(),
    photo: UploadFile = File(),
    me: Account = Depends(account),
):
    lock_job(me, job_id)
    count = me.one(
        """
        select count(*) as everywhere, count(*) filter (where p.job_id = %s) as here
        from work.photos p join work.jobs j on j.id = p.job_id
        where j.workspace_id = %s
        """,
        job_id,
        me.workspace,
    )
    if count["here"] >= PER_JOB:
        raise HTTPException(409, f"A job can have up to {PER_JOB} photos.")
    if count["everywhere"] >= PER_ACCOUNT:
        raise HTTPException(409, "Your photo space is full. Delete some photos first.")
    image, small, (width, height) = clean(photo.file.read())
    row = me.one(
        "insert into work.photos(job_id, kind, width, height) values (%s, %s, %s, %s) returning id",
        job_id,
        kind,
        width,
        height,
    )
    me.conn.execute(
        "insert into work.photo_files(photo_id, image, small) values (%s, %s, %s)",
        (row["id"], image, small),
    )
    return load_job(me, job_id)


def send(me: Account, job_id: UUID, photo_id: UUID, size: str) -> Response:
    row = me.one(
        f"""
        select f.{size} as content from work.photo_files f
        join work.photos p on p.id = f.photo_id
        join work.jobs j on j.id = p.job_id
        where j.workspace_id = %s and j.id = %s and p.id = %s
        """,
        me.workspace,
        job_id,
        photo_id,
    )
    if row is None:
        raise HTTPException(404, "That photo was not found.")
    return Response(
        row["content"], media_type="image/jpeg", headers={"Cache-Control": "no-store"}
    )


@router.get("/{photo_id}")
def full_photo(job_id: UUID, photo_id: UUID, me: Account = Depends(account)):
    return send(me, job_id, photo_id, "image")


@router.get("/{photo_id}/small")
def small_photo(job_id: UUID, photo_id: UUID, me: Account = Depends(account)):
    return send(me, job_id, photo_id, "small")


@router.post("/{photo_id}", response_model=Job)
def describe_photo(
    job_id: UUID, photo_id: UUID, body: PhotoInput, me: Account = Depends(account)
):
    """Say what a receipt was for, and how much."""
    lock_job(me, job_id)
    if not me.one(
        "update work.photos set label = %s, cents = %s where job_id = %s and id = %s returning id",
        body.label,
        body.cents,
        job_id,
        photo_id,
    ):
        raise HTTPException(404, "That photo was not found.")
    return load_job(me, job_id)


@router.delete("/{photo_id}", response_model=Job)
def delete_photo(job_id: UUID, photo_id: UUID, me: Account = Depends(account)):
    lock_job(me, job_id)
    me.conn.execute(
        "delete from work.photos where job_id = %s and id = %s", (job_id, photo_id)
    )
    return load_job(me, job_id)


class WorkBodyLimit:
    """Stops a request that is too large before it fills the disk or memory."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or not scope["path"].startswith("/api/work"):
            return await self.app(scope, receive, send)
        limit = MAX_BYTES if scope["path"].endswith("/photos") else 1024 * 1024
        # Room for the form around the photo.
        limit += 64 * 1024
        length = dict(scope["headers"]).get(b"content-length", b"0")
        if not length.isdigit() or int(length) > limit:
            return await JSONResponse(
                {"detail": "That file is too large."}, status_code=413
            )(scope, receive, send)
        size = 0

        async def bounded():
            nonlocal size
            message = await receive()
            size += len(message.get("body", b""))
            if size > limit:
                raise StarletteHTTPException(413, "That file is too large.")
            return message

        await self.app(scope, bounded, send)
