"""Reindex legacy filename IDs using an explicit map to the original files."""

import argparse
import hashlib
import json
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory


def migrate(manifest_path, apply=False):
    from app.services import ingestion
    from app.services.extraction import DocumentError, extract_document, max_upload_bytes

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if not isinstance(manifest, dict) or any(not isinstance(path, str) for path in manifest.values()):
        raise ValueError("Manifest must map legacy document IDs to original file paths.")
    records = {record["document_id"]: record for record in ingestion.list_documents()}
    rows = []
    for old_id, record in records.items():
        if len(old_id) == 64 and all(c in "0123456789abcdef" for c in old_id):
            continue
        row = {"old_id": old_id}
        rows.append(row)
        if old_id not in manifest:
            row.update(status="missing_original")
            continue
        try:
            filename = ingestion.validate_filename(record["filename"])
            ingestion.validate_filename(old_id)
            if sum(item["filename"].casefold() == filename.casefold() for item in records.values()) > 1:
                raise DocumentError(409, "Several legacy records have this filename. Resolve the name collision first.")
            path = manifest_path.parent / manifest[old_id]
            with path.open("rb") as original:
                data = original.read(max_upload_bytes() + 1)
            if len(data) > max_upload_bytes():
                raise DocumentError(413, "Original exceeds the upload limit.")
            extract_document(data, filename, None)
            new_id = hashlib.sha256(data).hexdigest()
            row.update(new_id=new_id, status="planned")
            if apply:
                result = ingestion.ingest_document(data, filename, replace=True)
                if result["duplicate"]:
                    ingestion.delete_document(old_id)
                row.update(status="migrated")
        except (DocumentError, OSError) as exc:
            row.update(status="error", reason=str(exc))
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("--apply", action="store_true", help="Write replacements. Stop the backend before applying.")
    args = parser.parse_args()
    if args.apply:
        rows = migrate(args.manifest, apply=True)
    else:
        from app.database import vector_store

        source = Path(vector_store.CHROMA_DATA_PATH)
        if not (source / "chroma.sqlite3").is_file():
            parser.error(f"No Chroma database found at {source}")
        with TemporaryDirectory(prefix="rag-rekey-", ignore_cleanup_errors=True) as directory:
            copy = Path(directory) / "chroma"
            shutil.copytree(source, copy)
            vector_store.CHROMA_DATA_PATH = str(copy)
            rows = migrate(args.manifest)
    print(json.dumps({"dry_run": not args.apply, "documents": rows}, indent=2))
    return int(any(row["status"] == "error" for row in rows))


if __name__ == "__main__":
    raise SystemExit(main())
