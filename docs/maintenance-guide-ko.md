# 홈페이지 유지보수 안내

이 저장소는 정적 사이트입니다. HTML·CSS·JavaScript를 직접 제공하며 앱 실행 코드와
설치 파일 빌드는 [MouseLink 저장소](https://github.com/sdlckdrl/MouseLink)에서 관리합니다.
파일별 역할은 [소스 지도](source-map-ko.md)를 참고합니다.

## 작업 시작·로컬 미리보기

작업 전에 `git status --short --branch`로 기존 변경을 확인합니다. `git fetch origin` 후
`git rev-list --left-right --count HEAD...origin/main`으로 원격 상태를 비교합니다.
작업 트리가 깨끗하고 로컬 전용 커밋이 없을 때만 `git merge --ff-only origin/main`으로
갱신합니다. 이미 변경이 있으면 되돌리지 않고 먼저 차이를 확인합니다.

저장소 루트에서 실행합니다.

```powershell
python -B -m http.server 8000 --bind 127.0.0.1
```

브라우저에서 `http://127.0.0.1:8000/`를 엽니다. Python 서버는 배포 사이트의 확장자 없는
경로 처리를 제공하지 않으므로 하위 페이지는 `/guide.html`, `/en/guide.html`처럼 엽니다.
배포판의 `/guide`·`/en/guide` 연결과 404 처리는 공개 사이트에서 별도로 확인합니다.
서버는 확인 후 `Ctrl+C`로 종료합니다.

## 페이지·다국어 수정

한국어는 루트에 있고, 나머지 13개 언어는 언어별 디렉터리에 있습니다.
한국어·영어·일본어·중국어 간체·스페인어 HTML은 직접 수정합니다. 나머지 9개 언어는
영어 HTML과 번역 사전을 바탕으로 생성합니다. 고객 문의는 러시아어·이탈리아어·튀르키예어·
베트남어만 생성하고 기존 10개 언어는 직접 수정합니다. [번역 사전과 생성 명령](added-web-locales.md)

- 사용자 설정 절차는 `guide.html`, 문제 해결은 `help.html`, 연결 구조·권한은
  `technical.html`에서 관리합니다. README에 같은 절차를 다시 쓰지 않습니다.
- 번역을 갱신할 때는 `python scripts/generate_full_web_locales.py`로 HTML을 다시 생성합니다.
  데모 문구는 별도 사전인 `js/demo-locales.json`에서 관리합니다.
- 링크·앵커, `lang`, title/description, canonical, hreflang, 구조화 데이터도 함께 확인합니다.
- 홈페이지의 기기 배치 체험은 각 `index.html`의 인라인 스크립트입니다. 앱 자체의 배치
  로직과 별개이므로 시연을 바꿨다고 앱 동작을 바꾼 것은 아닙니다.
- 공개 페이지를 수정하면 `sitemap.xml`의 해당 URL과 `lastmod`를 확인합니다. 404·검색 엔진
  소유권 확인 파일은 일반 사용자 페이지 목록에 추가하지 않습니다.
- `llms.txt`에는 공개판의 짧은 요약과 안내 링크만 남깁니다. 설치 절차·경쟁사 정보·구매
  조건을 별도 복제하면 불일치가 생기므로 원문을 연결합니다.

### 단축키 안내를 바꿀 때

PC 기본 키·역할 조건·변경/끄기 설정은 앱 저장소의
[`shortcuts-config.js`](https://github.com/sdlckdrl/MouseLink/blob/main/pc/electron/renderer/shortcuts-config.js)와
[`shortcut-manager.js`](https://github.com/sdlckdrl/MouseLink/blob/main/pc/electron/shortcut-manager.js)를
기준으로 확인합니다. 실제 동작은 `main.js`, `input_bridge.py`, `local_hotkeys.py`와 플랫폼별
수신 코드를 대조합니다. Android 입력 조합과 Mac 수정키 변환을 PC 전역 단축키와 구분합니다.

`guide.html#shortcuts` 언어별 표와 조건, 첫 연결의 캡처 안내, 번호 연결 안내,
`help.html`의 기본 복귀 키 설명을 함께 확인합니다. 배포 전 기능은 예정 표시로 공개판과
구분합니다. 해당 버전이 실제로 공개되면 언어별 공개 버전·예정 표시·번호 배정 조건을
현재 배포판에 맞게 갱신하며, 버전 숫자만 소스에 맞춰 올리지 않습니다.
원격창 열기는 별도 버전 안내 박스가 아니라 Windows 기본 단축키 표의 항목으로 관리합니다.
`#shortcuts-next-release`는 기존 링크 주소이므로 원격창 단축키 행에 유지합니다.
`tests/test_release_guide.py`는 5개 언어의 표 안에 해당 행이 있고 키 조합·메인 PC 조건·
LAN 번호 배정 안내가 일치하며 별도 버전 안내 박스가 없는지 확인합니다.

### 연결 방법 선택·원격 조작 예시

언어별 가이드의 Google 계정·Wi-Fi·Bluetooth 안내는 `js/guide-help.js`와
`css/guide-help.css`로 전환합니다. `connect-account`·`connect-wifi`·`connect-bluetooth`
앵커와 버튼의 `aria-controls`를 함께 유지하세요. JavaScript를 쓰지 못하면 세 절차가 모두
표시되고 동작하지 않는 선택 버튼은 숨겨집니다. 도움말의 증상 앵커로 직접 이동하면 해당
항목이 펼쳐집니다.

`#remote-gesture-examples`는 실제 앱 녹화가 아닌 설명용 애니메이션입니다. 실제 제스처와
지원 버전을 대조해 언어별 내용을 함께 수정하고, 재생·정지 문구도 번역합니다. 동작 줄이기
설정을 사용하면 자동 재생하지 않으며, 사용자가 재생을 선택할 수 있습니다. 배포 전에는
키보드 선택·직접 링크·JavaScript 비활성·좁은 화면·재생 정지를 확인합니다.

### 가이드 안의 커서 넘기기 체험

공개 가이드의 `#android-handoff`, `#mac-handoff`, `#windows-handoff`에서
`js/guide-handoff.js`와 `css/guide-handoff.css`가 각 기기의 마지막 배치 단계를 보강합니다.
언어는 가이드의 `lang`을, 책상은 방문자 OS가 아닌 해당 단계의 `data-handoff`를 따릅니다.
사진과 화면 모서리 좌표를 함께 바꾸세요. Android는 폰과 태블릿 책상을 따로 사용합니다.
배치 그림은 각 단계의 정적 `details.handoff-original`에 넣고, 데모가 로드된 뒤에도
접기 상태를 유지합니다. 이미지나 스크립트를 불러오지 못해도 배치 설명과 그림 링크가 남아야 합니다.
마우스·상대 이동 터치·키보드의 양방향 이동, Android에서만 원형인 커서, 페이지 스크롤,
기기 탭·직접 링크 및 뒤로 가기, 언어별 좁은 화면을 확인하세요.
`guide-handoff-workspace.js`의 가상 파일, 기기별 메모장과 가상 클립보드는 각 체험의
메모리 안에서만 동작합니다. 파일을 넘겼다가 되돌리기, 양쪽 메모를 Ctrl+C/V로
붙여넣기, 빈 화면에서 마우스로 영역을 잡아 파일을 여럿 넘기기를 확인하세요.
터치는 데모 카드의 빈 공간에서 짧게 밀어 커서를 움직이고, 빈 곳이나 파일에 커서를 둔 채 잠깐 누르고
밀어 영역 선택 또는 파일 드래그를 시작합니다. 체험 밖의 페이지 스크롤은 그대로입니다.
`guide-handoff-capture.js`는 체험에 포커스했을 때 Ctrl+Alt+S 또는 캡처 버튼으로
가상 화면을 선택합니다. 어느 기기를 캡처해도 메인 Windows 화면 안의 미리보기에서
보내기를 선택하면 반대쪽에만 PNG가 생기고,
보내기 전 취소하면 파일이 생기지 않아야 합니다. 브라우저·기기의
실제 파일, 화면, 클립보드를 읽거나 쓰면 안 됩니다.

## 다운로드·앱 호환성

홈페이지 다운로드와 앱 업데이트가 함께 사용하는 파일이므로 배포된 자산을 먼저 확인합니다.
소스 버전만 올랐다고 매니페스트나 공개 기능 설명을 올리지 않습니다.

| 대상                 | 확인·수정할 곳                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Windows              | GitHub Releases의 Setup EXE, `js/downloads.js`의 `windowsFallbackUrl`, 언어별 `index.html`의 폴백 링크, `latest.json`의 `pc.version`        |
| Android 최소 PC 버전 | `latest.json`의 `android.minimumPcVersion`·`pcUpdateMessage`. 실제 기능 호환성이 바뀔 때만 변경                                            |
| macOS                | `downloads.json`의 `macos.status`·`version`·`minimumOs`·아키텍처별 자산 URL/파일명/SHA-256·`downloadPageUrl`, 언어별 `index.html`의 폴백 링크 |

`js/downloads.js`는 Windows 릴리스 목록에서 draft/prerelease를 제외하고 Setup EXE를
찾습니다. `/releases/latest`만 읽는 Windows 앱 업데이트와 다르므로, Windows Setup
릴리스를 GitHub의 Latest로 유지해야 합니다. 조회 실패에는 폴백 URL을 사용하고,
성공 결과는 세션 저장소에서 1시간 캐시합니다. 브라우저 검증 시 이전 캐시도 확인합니다.

macOS는 `status=released`일 때 HTTPS 자산을 선택합니다. 우선순위는 universal 자산,
다운로드 가능한 단일 자산, `downloadPageUrl`입니다. 여러 아키텍처이면 선택 페이지가
필요합니다. 공개 버튼은 SHA-256·서명·공증을 검사하지 않으므로 릴리스 단계에서 확인합니다.
Mac 앱의 업데이트에도 사용되는 SHA-256을 실제 업로드 파일과 일치시킵니다.

전체 빌드·서명·업로드 절차는 앱 저장소의
[Windows 릴리스 안내](https://github.com/sdlckdrl/MouseLink/blob/main/docs/windows-release-guide-ko.md)와
[macOS 릴리스 안내](https://github.com/sdlckdrl/MouseLink/blob/main/docs/macos-release-guide-ko.md)를
따릅니다. 이 문서에 빌드 절차나 예시 버전을 복제하지 않습니다.

## 남아 있는 과거 안내

언어별 `pricing.html`은 Android 요금과 제공 기능을 확인할 수 있도록 공식 스토어를 연결합니다.
`css/style.css`에는 과거 Free/Pro 안내를 숨기던 선택자도 남아 있습니다.

요금 안내를 다시 공개할 때는 앱 저장소의
[현재 정책](https://github.com/sdlckdrl/MouseLink/blob/main/docs/monetization.md),
`Monetization.kt`, 스토어별 `BillingManager.kt`, 실제 배포판·스토어 상품 상태를 함께
대조해 언어별 본문·메타데이터·약관·요약을 갱신합니다.

언어별 `technical.html`의 과거 업데이트 기록 중에는 “다음 배포 예정” 표시가 있습니다.
해당 기능이 어느 출시 태그에 들어갔는지 확인한 뒤에만 완료 기록으로 변경합니다.
새 소스 기능을 공개 안내에 추가할 때도 다운로드 가능한 Windows·Android·Mac 조합에서
사용할 수 있는지 확인합니다.

## 자산·중복 정리

`assets/`와 `bg.png`는 HTML뿐 아니라 CSS·README·직접 다운로드 링크에서도 참조할 수
있습니다. 파일명 검색, Git 이력, 대체 자산, 실제 내용까지 확인한 뒤 제거합니다. GIF와
MP4는 형식별 용도가 다르므로 이름이 같아도 중복 파일로 판단하지 않습니다.
빌드 산출물·로컬 실행 캐시는 커밋하지 않습니다.

## 검증·커밋·푸시

루트에서 다음 검증을 실행합니다. 테스트는 언어별 페이지 구조, 링크, 메타데이터,
마우스 제스처 안내와 FAQ 등을 확인합니다. 언어별 웹 데모는
[별도 생성 및 브라우저 검증](added-web-locales.md) 절차를 따릅니다.

```powershell
python -B -m unittest discover -s tests -v
node --check js/downloads.js
node --check js/guide-help.js
git diff --check
```

포맷은 `.prettierrc.json`을 따릅니다. 전체 사이트에 포맷터를 적용하지 말고 바꾼 지원 파일만
검사합니다. `.prettierignore`에 있는 파일은 의도적으로 검사에서 빠집니다.

```powershell
npx.cmd --yes prettier@3.6.2 --check ja/guide.html
```

변경에 맞춰 다음도 확인합니다.

- 로컬 파일·앵커, 언어별 메뉴와 canonical/hreflang, JSON·구조화 데이터·sitemap 유효성.
- 본문이나 스타일 변경: 데스크톱·모바일 화면, 표·긴 문구의 가로 넘침, 언어별 변경 내용.
- 다운로드 변경: API/매니페스트 실패 시 폴백, 실제 선택 URL, 자산 HTTP 응답·파일명·해시.

`git diff --stat`과 `git diff`를 검토한 뒤 관련 파일만 명시해서 커밋합니다. 푸시 전 다시
fetch해 원격 변경을 확인합니다. 일반 `git push origin main` 후
`git ls-remote --heads origin refs/heads/main`의 해시를 로컬 HEAD와 비교하고
`git status --short --branch`를 확인합니다.

공개 호스팅 주소는 `onemouse.pages.dev`입니다. 이 저장소에는 Cloudflare 배포 워크플로나
대시보드 설정이 없으므로 Git 푸시 성공만으로 공개 반영을 확정하지 않습니다. 페이지 변경이
있으면 배포 사이트의 해당 응답도 확인합니다.
