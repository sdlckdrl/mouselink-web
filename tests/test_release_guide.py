"""Keep the remote-window shortcut and its requirements in localized PC shortcut tables."""
import re
import unittest

from test_mouse_gesture_help import Document, LOCALES, ROOT
from test_web_locales import LANGS


VERSION_PATTERN = re.compile(r"(?<![\d.])\d+\.\d+\.\d+(?!\d|\.\d)")
PENDING_TERMS = {
    "": ("배포 예정", "아직 포함되지", "포함되지 않습니다"),
    "en": ("planned", "not included"),
    "es": ("previsto", "no está incluido"),
    "ja": ("提供予定", "含まれません"),
    "zh": ("计划", "尚未包含"),
}
NUMBERING_TERMS = {
    "ko": ("메인 PC", "같은", "기기 번호", "Bluetooth 연결에서는 원격 화면을 사용할 수 없"),
    "en": ("main PC", "same", "device numbers", "Bluetooth connections do not support remote screens"),
    "es": ("PC principal", "comparten", "números", "no está disponible por Bluetooth"),
    "ja": ("メインPC", "同じ", "番号", "Bluetooth 接続ではリモート画面を利用できません"),
    "zh": ("主电脑", "相同", "编号", "Bluetooth 连接不支持远程屏幕"),
    "pt-BR": ("PC principal", "mesma numeração", "não está disponível via Bluetooth"),
    "de": ("Haupt-PC", "dieselben Gerätenummern", "Über Bluetooth ist die Bildschirmübertragung nicht verfügbar"),
    "zh-TW": ("主電腦", "相同", "裝置編號", "藍牙連線不支援遠端畫面"),
    "fr": ("PC principal", "mêmes numéros", "n’est pas disponible en Bluetooth"),
    "id": ("PC utama", "nomor perangkat yang sama", "tidak tersedia melalui Bluetooth"),
    "ru": ("основном ПК", "те же номера устройств", "Удалённые экраны не поддерживаются при подключении по Bluetooth"),
    "it": ("PC principale", "stessi numeri dei dispositivi", "Le connessioni Bluetooth non supportano gli schermi remoti"),
    "tr": ("Ana bilgisayarda", "aynı cihaz numaraları", "Bluetooth bağlantıları uzak ekranları desteklemez"),
    "vi": ("PC chính", "cùng số thiết bị", "Kết nối Bluetooth không hỗ trợ màn hình từ xa"),
}


class ReleaseGuideTest(unittest.TestCase):
    def test_remote_window_shortcut_is_the_second_pc_table_row(self):
        for language, prefix in LANGS.items():
            with self.subTest(language=language):
                guide = Document(ROOT / prefix / "guide.html")
                row = guide.by_id("shortcuts-next-release")
                table, = [node for node in guide.root.walk()
                          if node.tag == "table" and node.attrs.get("aria-labelledby") == "pc-shortcuts-title"]
                body, = [node for node in table.children if node.tag == "tbody"]
                rows = [node for node in body.children if node.tag == "tr"]
                self.assertEqual("tr", row.tag)
                self.assertIs(body, row.parent)
                self.assertIs(row, rows[1])
                first_cell = next(node for node in rows[0].children if node.tag == "td")
                self.assertEqual(["Ctrl", "Alt", "1~9"],
                                 [node.text() for node in first_cell.walk() if node.tag == "kbd"])
                self.assertEqual("remote-window", row.attrs.get("data-shortcut-action"))
                self.assertEqual([row], [node for node in guide.root.walk()
                                        if node.attrs.get("data-shortcut-action") == "remote-window"])

    def test_remote_window_shortcut_uses_keyboard_markup_and_plus_separators(self):
        for language, prefix in LANGS.items():
            with self.subTest(language=language):
                row = Document(ROOT / prefix / "guide.html").by_id("shortcuts-next-release")
                cells = [node for node in row.children if node.tag == "td"]
                self.assertEqual(2, len(cells))
                self.assertEqual(["Ctrl", "Alt", "Shift", "1~9"],
                                 [node.text() for node in cells[0].walk() if node.tag == "kbd"])
                self.assertEqual("Ctrl+Alt+Shift+1~9", cells[0].text().replace(" ", ""))

    def test_remote_window_shortcut_has_no_release_heading_or_pending_wording(self):
        for locale in LOCALES:
            with self.subTest(locale=locale or "ko"):
                row = Document(ROOT / locale / "guide.html").by_id("shortcuts-next-release")
                content = row.text()
                self.assertFalse(any(node.tag == "h3" for node in row.walk()))
                self.assertNotRegex(content, VERSION_PATTERN)
                for term in PENDING_TERMS[locale]:
                    self.assertNotIn(term.casefold(), content.casefold())

    def test_remote_window_shortcut_retains_role_and_numbering_conditions(self):
        for language, prefix in LANGS.items():
            for page in ("guide.html", "guide-reference.html"):
                with self.subTest(language=language, page=page):
                    row = Document(ROOT / prefix / page).by_id("shortcuts-next-release")
                    cells = [node for node in row.children if node.tag == "td"]
                    self.assertEqual(2, len(cells))
                    content = cells[1].text()
                    self.assertNotIn("LAN", content)
                    for term in NUMBERING_TERMS[language]:
                        self.assertIn(term.casefold(), content.casefold())
                    connect = next(node for node in row.parent.children if node.tag == "tr")
                    self.assertRegex(connect.text(), "Bluetooth|蓝牙|藍牙")


if __name__ == "__main__":
    unittest.main()
