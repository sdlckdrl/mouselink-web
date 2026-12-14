# OneMouse license notices and source references

Last checked on 2026-12-14.

This directory contains publisher license and copyright notices, source
references and versioned downloads. Combined files add headings to identify
the origin of each notice. The underlying publisher texts are preserved.

## Which files apply to my app?

- Windows Web Setup 1.7.5 and the 1.8.0.0 and 1.8.1.0 MSIX builds use Electron
  45.2.3 and CPython 3.11.9. All three packages include ViGEmClient. Only
  the Web Setup includes the ViGEmBus and MttVDD driver installers and
  the associated Microsoft sample notice. The older Web Setup 1.7.1
  includes ViGEmClient and ViGEmBus.
- The Android 1.2.58 (94) inventory covers the resolved release runtime
  dependencies for Google Play (72) and Galaxy Store (56). The component
  list identifies the channel for each artifact. The module versions and
  channels match 1.2.57 (93) and 1.2.43 (79). Both inventories remain available.
  Shrinking can remove unused code from a packaged application.
- The macOS 1.6.10 source at f7bf49d4c0b27eb048dcfca10194132a0758c184
  pins WebRTC 152.0.0 and Swift Sodium 0.11.0, as did 1.6.0 at
  155de5c310868a20301e9a8e7afff32189d83fc4. This comparison covers
  source references only. The released 1.6.10 DMG was not inspected.

## Downloads

The notice ZIP contains license, NOTICE and provenance texts. Download
the Android runtime inventories, LazySodium sources and Windows object
code separately. The index in license-assets.json records file sizes,
SHA-256 digests, source URLs and the scope of each file.

For zeroconf 0.151.3, select the pc-VERSION directory that matches your
Windows build. Kits are available for 1.6.2, 1.6.4, 1.6.5, 1.6.8, 1.6.9,
1.7.0, 1.7.1, 1.7.2, 1.7.5, 1.8.0 and 1.8.1. Read README.html and compare the
SHA-256 of resources/backend/MouseLinkBackend.exe with object-manifest.json.
Download the kit ZIP and both object-code parts from that same directory.
Use a kit only when its backend digest matches your copy.

The pc-1.8.0 and pc-1.8.1 kits cover the respective MSIX 1.8.0.0 and
1.8.1.0 backends before Store signing. The Store-signed backends have
not been compared. A separate Web build of 1.8.0 has a different backend.

## Coverage notes

Electron's Chromium notice covers browser and media components. The
Android WebRTC notice is the distributor's complete notice at tag
144.7559.05. The repository notices for Android WebRTC and stasel WebRTC
are separate from the WebRTC engine license.

The archived macOS WebRTC license was extracted from the SHA-256-verified
152.0.0 xcframework. It matches the pinned upstream LICENSE. The engine
LICENSE, PATENTS and source commit are recorded. The full set of transitive
third-party notices for that framework has not been independently verified.

The PyInstaller notice includes its bootloader exception. The inventory
keeps build and test tooling separate from application runtime libraries.
