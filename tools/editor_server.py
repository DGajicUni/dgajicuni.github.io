#!/usr/bin/env python3
"""Open the no-code editor and safely save files inside this website folder."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, quote, unquote, urlsplit


DEFAULT_SITE_ROOT = Path(__file__).resolve().parents[1]
MAX_CONTENT_BYTES = 10 * 1024 * 1024
MAX_UPLOAD_BYTES = 100 * 1024 * 1024
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
UPLOAD_FOLDER_NAME = "Upload to Leipzig"


def safe_filename(value: str) -> str:
    """Return a conservative filename without directories or special characters."""
    supplied = Path(value or "file").name
    suffix = Path(supplied).suffix.lower()
    stem = supplied[: -len(suffix)] if suffix else supplied
    stem = re.sub(r"[^A-Za-z0-9_-]+", "-", stem).strip("-") or "file"
    suffix = re.sub(r"[^.a-z0-9]", "", suffix)
    return stem + suffix


def valid_upload(folder: str, filename: str, payload: bytes) -> tuple[bool, str]:
    suffix = Path(filename).suffix.lower()
    if folder == "download":
        if suffix != ".pdf" or not payload.startswith(b"%PDF-"):
            return False, "Preprints and lecture notes must be valid PDF files."
        return True, ""
    if folder != "assets" or suffix not in IMAGE_EXTENSIONS:
        return False, "Portraits must be JPG, PNG or WebP images."
    signatures = {
        ".jpg": payload.startswith(b"\xff\xd8\xff"),
        ".jpeg": payload.startswith(b"\xff\xd8\xff"),
        ".png": payload.startswith(b"\x89PNG\r\n\x1a\n"),
        ".webp": len(payload) >= 12 and payload[:4] == b"RIFF" and payload[8:12] == b"WEBP",
    }
    if not signatures[suffix]:
        return False, "The selected image does not match its file type."
    return True, ""


def atomic_write(path: Path, payload: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary_name = ""
    try:
        with tempfile.NamedTemporaryFile(dir=path.parent, prefix=".editor-", delete=False) as temporary:
            temporary.write(payload)
            temporary.flush()
            os.fsync(temporary.fileno())
            temporary_name = temporary.name
        os.replace(temporary_name, path)
        os.chmod(path, 0o644)
    finally:
        if temporary_name and os.path.exists(temporary_name):
            os.unlink(temporary_name)


def public_app_javascript(source: str) -> str:
    """Remove local editor-preview code from the public app bundle."""
    source, declaration_count = re.subn(
        r'^  var previewMode = .*\n',
        "",
        source,
        count=1,
        flags=re.MULTILINE,
    )
    source, link_count = re.subn(
        r'^    if \(previewMode && .*\n',
        "",
        source,
        count=1,
        flags=re.MULTILINE,
    )
    source, content_count = re.subn(
        r'\n  function getContent\(\) \{.*?\n  \}\n\n  var data = getContent\(\);',
        "\n  var data = window.SITE_CONTENT;",
        source,
        count=1,
        flags=re.DOTALL,
    )
    source, suffix_count = re.subn(
        r'^    var previewSuffix = .*\n',
        '    var previewSuffix = "";\n',
        source,
        count=1,
        flags=re.MULTILINE,
    )
    if declaration_count != 1 or link_count != 1 or content_count != 1 or suffix_count != 1:
        raise ValueError("The public JavaScript could not be safely prepared. Please update the editor helper.")
    return source


def public_content_and_downloads(content_source: Path) -> tuple[bytes, set[Path]]:
    """Remove private editor metadata and collect only files linked by public content."""
    source = content_source.read_text(encoding="utf-8")
    content = json.loads(source[source.index("{"): source.rindex("}") + 1])
    if isinstance(content.get("meta"), dict):
        content["meta"].pop("lastUpdated", None)

    downloads: set[Path] = set()

    def collect(value) -> None:
        if isinstance(value, str) and value.startswith("download/"):
            relative = Path(unquote(value[len("download/"):]))
            if relative.is_absolute() or ".." in relative.parts:
                raise ValueError("A public download path is unsafe.")
            downloads.add(relative)
        elif isinstance(value, list):
            for item in value:
                collect(item)
        elif isinstance(value, dict):
            for item in value.values():
                collect(item)

    collect(content)
    javascript = "window.SITE_CONTENT = " + json.dumps(content, ensure_ascii=False, indent=2) + ";\n"
    return javascript.encode("utf-8"), downloads


def make_handler(site_root: Path, token: str):
    class EditorHandler(SimpleHTTPRequestHandler):
        server_version = "WebsiteEditor/1.0"

        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(site_root), **kwargs)

        def log_message(self, format_string, *args):
            if not self.path.startswith("/__editor/"):
                super().log_message(format_string, *args)

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

        def send_json(self, status: int, payload: dict) -> None:
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def authorised(self) -> bool:
            supplied = self.headers.get("X-Editor-Token", "")
            return bool(supplied) and secrets.compare_digest(supplied, token)

        def read_body(self, maximum: int) -> bytes:
            try:
                length = int(self.headers.get("Content-Length", "0"))
            except ValueError as error:
                raise ValueError("Invalid file size.") from error
            if length <= 0:
                raise ValueError("The selected file is empty.")
            if length > maximum:
                raise ValueError("The selected file is too large.")
            payload = self.rfile.read(length)
            if len(payload) != length:
                raise ValueError("The upload was interrupted.")
            return payload

        def do_GET(self):
            if urlsplit(self.path).path != "/__editor/status":
                return super().do_GET()
            if not self.authorised():
                return self.send_json(403, {"error": "The editor connection is not authorised."})
            self.send_json(200, {"ok": True, "siteRoot": str(site_root)})

        def do_POST(self):
            route = urlsplit(self.path)
            if route.path not in {"/__editor/content", "/__editor/upload", "/__editor/rename", "/__editor/prepare-upload"}:
                return self.send_json(404, {"error": "Unknown editor action."})
            if not self.authorised():
                return self.send_json(403, {"error": "The editor connection is not authorised."})
            try:
                if route.path == "/__editor/content":
                    self.save_content()
                elif route.path == "/__editor/rename":
                    self.rename_download()
                elif route.path == "/__editor/prepare-upload":
                    self.prepare_upload()
                else:
                    self.save_upload(parse_qs(route.query))
            except (OSError, ValueError, json.JSONDecodeError, shutil.Error) as error:
                self.send_json(400, {"error": str(error)})

        def save_content(self) -> None:
            payload = self.read_body(MAX_CONTENT_BYTES)
            content = json.loads(payload.decode("utf-8"))
            if not isinstance(content, dict) or not all(key in content for key in ("meta", "theme", "research")):
                raise ValueError("This is not valid website content.")
            home = content.get("home")
            notice = home.get("notice") if isinstance(home, dict) else None
            if isinstance(notice, dict):
                notice.setdefault("emailImage", "assets/temporary-email.png")
                notice.pop("email", None)
            javascript = "window.SITE_CONTENT = " + json.dumps(content, ensure_ascii=False, indent=2) + ";\n"
            atomic_write(site_root / "data" / "content.js", javascript.encode("utf-8"))
            self.send_json(200, {"ok": True, "path": "data/content.js"})

        def save_upload(self, query: dict[str, list[str]]) -> None:
            folder = (query.get("folder") or [""])[0]
            filename = safe_filename((query.get("name") or ["file"])[0])
            if folder not in {"assets", "download"}:
                raise ValueError("Files can only be saved in assets or download.")
            payload = self.read_body(MAX_UPLOAD_BYTES)
            valid, message = valid_upload(folder, filename, payload)
            if not valid:
                raise ValueError(message)
            relative_path = f"{folder}/{filename}"
            atomic_write(site_root / relative_path, payload)
            self.send_json(200, {"ok": True, "direct": True, "path": relative_path})

        def rename_download(self) -> None:
            payload = json.loads(self.read_body(MAX_CONTENT_BYTES).decode("utf-8"))
            if not isinstance(payload, dict) or payload.get("folder") != "download":
                raise ValueError("Only PDF files in the download folder can be renamed.")
            source_name = str(payload.get("from") or "")
            requested_name = str(payload.get("to") or "")
            if not source_name or "/" in source_name or "\\" in source_name or Path(source_name).suffix.lower() != ".pdf":
                raise ValueError("The existing PDF filename is invalid.")
            target_name = safe_filename(requested_name)
            if Path(target_name).suffix.lower() != ".pdf":
                raise ValueError("The new filename must end in .pdf.")
            download_folder = site_root / "download"
            source = download_folder / source_name
            target = download_folder / target_name
            if not source.is_file():
                raise ValueError("The existing PDF could not be found in the download folder.")
            if target != source and target.exists():
                raise ValueError("A PDF with that filename already exists. Choose a different name.")
            if target != source:
                os.replace(source, target)
                os.chmod(target, 0o644)
            self.send_json(200, {"ok": True, "name": target_name, "path": f"download/{target_name}"})

        def prepare_upload(self) -> None:
            options = json.loads(self.read_body(MAX_CONTENT_BYTES).decode("utf-8"))
            if not isinstance(options, dict):
                raise ValueError("Invalid Cyberduck-folder request.")

            parent = site_root.parent
            destination = parent / UPLOAD_FOLDER_NAME
            ownership_marker = parent / ".leipzig-website-upload-folder"
            if destination.exists():
                if destination.is_symlink() or not destination.is_dir() or not ownership_marker.is_file():
                    raise ValueError(f'A folder named "{UPLOAD_FOLDER_NAME}" already exists and was not created by this editor. Rename it and try again.')

            staging = Path(tempfile.mkdtemp(prefix=".leipzig-upload-", dir=parent))
            try:
                for source in sorted(site_root.glob("*.html")):
                    if source.name != "editor.html":
                        shutil.copy2(source, staging / source.name)
                for filename in ("app.js", "styles.css", "robots.txt", "sitemap.xml"):
                    source = site_root / filename
                    if not source.is_file():
                        raise ValueError(f"Required public website file is missing: {filename}")
                    if filename == "app.js":
                        (staging / filename).write_text(public_app_javascript(source.read_text(encoding="utf-8")), encoding="utf-8")
                        os.chmod(staging / filename, 0o644)
                    else:
                        shutil.copy2(source, staging / filename)
                assets_source = site_root / "assets"
                if assets_source.is_dir():
                    shutil.copytree(assets_source, staging / "assets")
                content_source = site_root / "data" / "content.js"
                if not content_source.is_file():
                    raise ValueError("Required public website file is missing: data/content.js")
                public_content, public_downloads = public_content_and_downloads(content_source)
                (staging / "data").mkdir()
                (staging / "data" / "content.js").write_bytes(public_content)
                os.chmod(staging / "data" / "content.js", 0o644)

                # Give the three frequently changed public files content-based
                # version tags. Phones can otherwise combine a cached CSS or
                # data file with a newly uploaded HTML page.
                versioned_files = {
                    "styles.css": staging / "styles.css",
                    "data/content.js": staging / "data" / "content.js",
                    "app.js": staging / "app.js",
                }
                versions = {
                    name: hashlib.sha256(path.read_bytes()).hexdigest()[:12]
                    for name, path in versioned_files.items()
                }
                cache_meta = (
                    '  <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">\n'
                    '  <meta http-equiv="Pragma" content="no-cache">\n'
                    '  <meta http-equiv="Expires" content="0">\n'
                )
                for html_path in staging.glob("*.html"):
                    html = html_path.read_text(encoding="utf-8")
                    if 'http-equiv="Cache-Control"' not in html:
                        viewport = '  <meta name="viewport" content="width=device-width, initial-scale=1">\n'
                        html = html.replace(viewport, viewport + cache_meta, 1)
                    html = html.replace('href="styles.css"', f'href="styles.css?v={versions["styles.css"]}"')
                    html = html.replace('src="data/content.js"', f'src="data/content.js?v={versions["data/content.js"]}"')
                    html = html.replace('src="app.js"', f'src="app.js?v={versions["app.js"]}"')
                    html_path.write_text(html, encoding="utf-8")
                    os.chmod(html_path, 0o644)

                if public_downloads:
                    (staging / "download").mkdir()
                for relative in sorted(public_downloads, key=str):
                    source = site_root / "download" / relative
                    if not source.is_file():
                        raise ValueError(f"A publicly linked file is missing: download/{relative}")
                    target = staging / "download" / relative
                    target.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(source, target)
                if destination.exists():
                    shutil.rmtree(destination)
                os.replace(staging, destination)
                os.chmod(destination, 0o755)
                ownership_marker.write_text(str(destination.resolve()) + "\n", encoding="utf-8")
            finally:
                if staging.exists():
                    shutil.rmtree(staging)

            file_count = sum(1 for item in destination.rglob("*") if item.is_file())
            self.send_json(200, {
                "ok": True,
                "folderName": UPLOAD_FOLDER_NAME,
                "path": str(destination),
                "fileCount": file_count,
            })
            if options.get("reveal") and sys.platform == "darwin":
                subprocess.Popen(
                    ["open", str(destination)],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    start_new_session=True,
                )

    return EditorHandler


def main() -> None:
    parser = argparse.ArgumentParser(description="Open the local website editor.")
    parser.add_argument("--no-open", action="store_true", help="Do not open a browser (useful for testing).")
    parser.add_argument("--port", type=int, default=8765, help="Local port used by the editor.")
    parser.add_argument("--root", type=Path, default=DEFAULT_SITE_ROOT, help=argparse.SUPPRESS)
    parser.add_argument("--token", default="", help=argparse.SUPPRESS)
    arguments = parser.parse_args()

    site_root = arguments.root.resolve()
    token = arguments.token or secrets.token_urlsafe(32)
    try:
        server = ThreadingHTTPServer(("127.0.0.1", arguments.port), make_handler(site_root, token))
    except OSError as error:
        raise SystemExit("The website editor could not start. Close any other Website Editor window and try again.") from error
    address = f"http://127.0.0.1:{server.server_address[1]}/editor.html?editorToken={quote(token)}"
    print("Website editor is ready.", flush=True)
    print(address, flush=True)
    print("Keep this window open while editing. Press Control-C here when finished.", flush=True)
    if not arguments.no_open:
        webbrowser.open(address)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nWebsite editor closed.", flush=True)
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
