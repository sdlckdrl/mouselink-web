# Website locales

The site provides 14 languages. The generator uses English as the source for 15 routes, including the two reference guides and the standalone remote demo. It also generates Contact for Russian, Italian, Turkish and Vietnamese. Contact in the other ten languages keeps its own localized HTML.

Use `content/full-web-{ru,it,tr,vi}.json` for the four new languages. Each file maps a normalized English phrase to a translated string. Brazilian Portuguese, German, Traditional Chinese, French and Indonesian continue to use the shared catalogs under `content/full-web-*.json`. The older `content/web-locales.json` is an editorial reference.

Run `python scripts/generate_full_web_locales.py --extract path.json` to list phrases. After editing the English copy or catalogs, run `python scripts/generate_full_web_locales.py` and `python -m unittest discover -s tests -q`. Missing translations stop the build. The generator updates language menus, alternate links and sitemap entries. In Contact, keep the draft form labels and messages in the HTML and keep the empty line before the message heading in the textarea template.

The demos use `js/demo-locales.json`. Keep selectors, IDs, shortcut labels and placeholders in sync. Translate the labels around screenshots and original license or notice assets.

Generate demo bundles with `node --expose-internals tests/test_demo_full_locales_build.cjs --write`. Run the same command without `--write` to verify them, then run `node tests/test_demo_full_locales_browser.cjs` for the interaction checks.
