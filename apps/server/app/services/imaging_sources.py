import re
from pathlib import Path

from app.core.config import settings


_DEFAULT_STORAGE_BUCKET = "isles-2022"
MRI_MODALITIES = ("DWI", "ADC", "FLAIR")


def resolve_storage_url(
    file_url: str | None,
    bucket: str | None,
    object_key: str | None,
) -> str | None:
    if file_url and str(file_url).strip():
        return str(file_url).strip()
    if object_key and str(object_key).strip():
        raw_key = str(object_key).strip()
        if raw_key.startswith(("http://", "https://")):
            return raw_key

        bucket_name = (str(bucket).strip() if bucket else "") or _DEFAULT_STORAGE_BUCKET
        clean_key = raw_key.lstrip("/")
        if clean_key.startswith(f"{bucket_name}/"):
            clean_key = clean_key[len(bucket_name) + 1 :]

        isles_base = settings.isles_base_url.rstrip("/")
        if isles_base:
            return f"{isles_base}/{clean_key}"
    return None


def local_isles_file(key: str | None, *, root: Path | None = None) -> Path | None:
    root = root or settings.isles_local_dir
    if not root or not key or not re.fullmatch(
        r"(?:derivatives/)?(sub-strokecase[0-9]{4})/ses-0001/(?:dwi/|anat/)?"
        r"\1_ses-0001_(?:dwi|adc|FLAIR|msk)\.nii\.gz", key
    ):
        return None
    path = (root / key).resolve()
    return path if path.is_relative_to(root.resolve()) and path.is_file() else None


def imaging_url(
    file_url: str | None, bucket: str | None, object_key: str | None, storage_id: str | None = None,
) -> str | None:
    """Resolve a browser download separately from registered grid identity."""
    if storage_id and bucket == _DEFAULT_STORAGE_BUCKET and local_isles_file(object_key):
        return f"{settings.api_prefix}/series/local-files/series/{storage_id}"
    if not (file_url or "").strip() and (object_key or "").lstrip("/").startswith("synthetic/"):
        return None
    # Imported records may retain the URL of a previous project. Resolve registered
    # ISLES object keys against the same configured bucket as the reference mask.
    if bucket == _DEFAULT_STORAGE_BUCKET and settings.isles_base_url and object_key:
        key = object_key.strip().lstrip("/").removeprefix(f"{bucket}/")
        if key.startswith(("sub-strokecase", "derivatives/sub-strokecase")):
            return resolve_storage_url(None, bucket, key)
    return resolve_storage_url(file_url, bucket, object_key)
