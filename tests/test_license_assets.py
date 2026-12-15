import hashlib
import json
import unittest
import zipfile
from pathlib import Path
from urllib.parse import urlsplit

from scripts.generate_full_web_locales import LANGS, pagefile
from test_web_locales import Page


ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets" / "licenses"
INDEX = ASSETS / "license-assets.json"


class LicenseAssetsTests(unittest.TestCase):
    def test_inventory_and_notice_bundle(self):
        index = json.loads(INDEX.read_bytes())
        records = {row["file"]: row for row in index["assets"]}
        self.assertEqual(len(records), len(index["assets"]))
        instructions = index["renderedInstructions"]
        rendered = {instructions["url"], *instructions["additionalUrls"]}
        files = {
            path.relative_to(ASSETS).as_posix()
            for path in ASSETS.rglob("*") if path.is_file() and path != INDEX
        }
        self.assertEqual(files, set(records) | {url.removeprefix("/assets/licenses/") for url in rendered})
        for name, row in records.items():
            with self.subTest(asset=name):
                path = ASSETS / name
                self.assertEqual(row["url"], "/assets/licenses/" + name)
                self.assertEqual(row["bytes"], path.stat().st_size)
                self.assertEqual(row["sha256"], hashlib.sha256(path.read_bytes()).hexdigest())
        with zipfile.ZipFile(ASSETS / "onemouse-license-notices.zip") as bundle:
            names = set(bundle.namelist())
            self.assertEqual(len(names), len(bundle.namelist()))
            self.assertTrue({"README.md", *(n for n, r in records.items() if r.get("noticeBundleIncluded"))} <= names)
            for name in names:
                self.assertIn(Path(name).suffix, {".txt", ".md", ".html"})
                self.assertIn(name, records)
                self.assertEqual(bundle.read(name), (ASSETS / name).read_bytes(), name)

    def test_locales_link_the_same_files_and_all_windows_kits(self):
        kits = {p.relative_to(ASSETS).as_posix() for p in ASSETS.glob("pc-*/README.html")}
        reference = None
        for lang in LANGS:
            with self.subTest(lang=lang):
                file = pagefile(lang, "licenses")
                page = Page(file.read_text(encoding="utf-8"))
                links = set()
                for anchor in page.tags["a"]:
                    url = urlsplit(anchor.get("href", ""))
                    if url.netloc or "assets/licenses/" not in url.path:
                        continue
                    base = ROOT if url.path.startswith("/") else file.parent
                    path = (base / url.path.lstrip("/")).resolve()
                    self.assertTrue(path.is_file(), path)
                    links.add(path.relative_to(ASSETS).as_posix())
                self.assertTrue(kits <= links)
                self.assertIn(INDEX.name, links)
                self.assertIn("onemouse-license-notices.zip", links)
                self.assertTrue({
                    "pywinrt-3.2.1-LICENSE.txt",
                    "typing_extensions-4.16.0-LICENSE.txt",
                    "android-1.2.59-runtime-components.json",
                    "android-1.2.58-runtime-components.json",
                    "Android-1.2.58-THIRD-PARTY-NOTICES.txt",
                } <= links)
                self.assertIn("resources/licenses/pc-1.8.2/", file.read_text(encoding="utf-8"))
                if reference is None:
                    reference = links
                self.assertEqual(reference, links)

    def test_offline_windows_kit_and_shared_android_notices(self):
        records = {row["file"]: row for row in json.loads(INDEX.read_bytes())["assets"]}
        self.assertFalse((ASSETS / "pc-1.8.2").exists())
        for name in ("pywinrt-3.2.1-LICENSE.txt", "typing_extensions-4.16.0-LICENSE.txt"):
            self.assertTrue(records[name]["noticeBundleIncluded"])
            self.assertTrue({
                "windows-web-setup-1.8.2",
                "windows-local-portable-1.8.2",
                "windows-local-msix-1.8.2.0",
            } <= set(records[name]["scope"]))
        current = json.loads((ASSETS / "android-1.2.59-runtime-components.json").read_bytes())
        previous = json.loads((ASSETS / "android-1.2.58-runtime-components.json").read_bytes())
        self.assertEqual((current["appVersion"], current["versionCode"]), ("1.2.59", 95))
        for key in ("components", "nativeAndVendored", "mplSource"):
            self.assertEqual(current[key], previous[key])
        self.assertTrue({"android-1.2.58", "android-1.2.59"} <= set(records[current["noticeFile"]]["scope"]))

    def test_windows_recomposition_materials(self):
        for folder in ASSETS.glob("pc-*"):
            with self.subTest(kit=folder.name):
                manifest = json.loads((folder / "object-manifest.json").read_bytes())
                report = json.loads((folder / "recomposition-verification.json").read_bytes())
                backend = hashlib.sha256()
                for part in manifest["parts"]:
                    data = (folder / part["filename"]).read_bytes()
                    self.assertEqual(len(data), part["bytes"])
                    self.assertEqual(hashlib.sha256(data).hexdigest(), part["sha256"])
                    backend.update(data)
                self.assertEqual(backend.hexdigest(), manifest["sha256"])
                self.assertEqual(backend.hexdigest(), report["original_backend_sha256"])
                source = manifest["zeroconf"]
                with zipfile.ZipFile(next(folder.glob("*-LGPL-kit.zip"))) as kit:
                    self.assertIsNone(kit.testzip())
                    self.assertEqual(json.loads(kit.read("object-manifest.json")), manifest)
                    self.assertEqual(hashlib.sha256(kit.read(source["source_file"])).hexdigest(), source["source_sha256"])
                for line in (folder / "SHA256SUMS.txt").read_text(encoding="utf-8-sig").splitlines():
                    if line.strip():
                        digest, name = line.strip().split(maxsplit=1)
                        self.assertEqual(hashlib.sha256((folder / name).read_bytes()).hexdigest(), digest.lower(), name)
