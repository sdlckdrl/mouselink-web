"""Keep standard Bluetooth pairing separate from optional HID setup in all locales."""
import unittest

from test_mouse_gesture_help import Document, ROOT
from test_web_locales import LANGS


INPUT_DEVICE_LABELS = {
    "ko": "입력 기기", "en": "Input device", "ja": "入力デバイス", "zh": "输入设备",
    "es": "Dispositivo de entrada", "pt-BR": "Dispositivo de entrada", "de": "Eingabegerät",
    "zh-TW": "輸入裝置", "fr": "Périphérique d’entrée", "id": "Perangkat input",
}


class BluetoothGuidanceTest(unittest.TestCase):
    def test_android_system_pairing_precedes_onemouse_connection(self):
        for language, prefix in LANGS.items():
            with self.subTest(language=language):
                folder = ROOT / prefix
                steps = []
                for page in ("guide.html", "guide-reference.html"):
                    guide = Document(folder / page)
                    setup = guide.by_id("connect-bluetooth")
                    self.assertNotIn("HID", setup.text())
                    self.assertNotIn("OneMouse Test", setup.text())
                    steps.append([n.text() for n in setup.walk() if n.tag == "li"])
                    overview = guide.by_id("bluetooth").text()
                    self.assertRegex(overview, "WLAN" if language == "de" else r"Wi[-\u2011]Fi")
                    self.assertIn("Google", overview)
                guide_steps, reference_steps = steps
                self.assertEqual(guide_steps, reference_steps)
                self.assertEqual(len(guide_steps), 3)
                android, pairing, connection = guide_steps
                self.assertIn("Android 12", android)
                self.assertIn("OneMouse", android)
                self.assertIn("Windows", pairing)
                self.assertNotIn("OneMouse", pairing)
                self.assertIn("Windows", connection)
                self.assertIn("OneMouse", connection)

    def test_hid_setup_is_separate_collapsed_and_for_test_builds_only(self):
        for language, prefix in LANGS.items():
            with self.subTest(language=language):
                steps = []
                for page in ("guide.html", "guide-reference.html"):
                    guide = Document(ROOT / prefix / page)
                    panels = [n for n in guide.root.walk() if "bt-hid-setup" in n.attrs.get("class", "").split()]
                    self.assertEqual(len(panels), 1, page)
                    panel = panels[0]
                    self.assertEqual(panel.tag, "details")
                    self.assertNotIn("open", panel.attrs)
                    self.assertNotIn(panel, guide.by_id("connect-bluetooth").walk())
                    summaries = [n.text() for n in panel.children if n.tag == "summary"]
                    self.assertEqual(len(summaries), 1)
                    for label in ("HID", "Windows", "Android"):
                        self.assertIn(label, summaries[0])
                    self.assertIn("OneMouse Test", panel.text())
                    steps.append([n.text() for n in panel.walk() if n.tag == "li"])
                guide_steps, reference_steps = steps
                self.assertEqual(guide_steps, reference_steps)
                self.assertEqual(len(guide_steps), 3)
                discover, enable_input, select_mode = guide_steps
                self.assertIn("HID", discover)
                self.assertIn("2", discover)
                self.assertIn(INPUT_DEVICE_LABELS[language].casefold(), enable_input.casefold())
                self.assertIn("OneMouse", select_mode)
                self.assertIn("HID", select_mode)

    def test_home_and_help_link_to_localized_bluetooth_setup(self):
        for language, prefix in LANGS.items():
            for page in ("index.html", "help.html", "help-reference.html"):
                with self.subTest(language=language, page=page):
                    document = Document(ROOT / prefix / page)
                    hrefs = {n.attrs.get("href") for n in document.root.walk() if n.tag == "a"}
                    self.assertIn(f"/{prefix}guide#connect-bluetooth", hrefs)

    def test_reference_help_links_back_to_localized_mac_bluetooth_steps(self):
        for language, prefix in LANGS.items():
            with self.subTest(language=language):
                folder = ROOT / prefix
                reference = Document(folder / "help-reference.html")
                hrefs = {n.attrs.get("href") for n in reference.root.walk() if n.tag == "a"}
                self.assertIn(f"/{prefix}guide#mac-bluetooth", hrefs)
                Document(folder / "guide.html").by_id("mac-bluetooth")
