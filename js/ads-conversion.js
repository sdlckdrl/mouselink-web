/* Consent-first Google Ads measurement. Only real installer/store link activations
 * are conversions. The account ID and click action label are from Google Ads;
 * never substitute the separate page-view conversion label.
 */
(function () {
  'use strict';
  const ADS_ID = 'AW-18624044019';
  const CLICK_ACTION = 'AW-18624044019/u_xECIOwj9QdEPO30bBF';
  const VISIT_ACTION = 'AW-18624044019/_paBCJvzi9QdEPO30bBF';
  const VISIT_KEY = 'onemouse_ads_visit_v1';
  const CONSENT_KEY = 'onemouse_ads_measurement_v1';
  const LIFETIME = 180 * 24 * 60 * 60 * 1000;
  const validAction = /^AW-18624044019\/[A-Za-z0-9_-]+$/.test(CLICK_ACTION);
  if (!validAction || !/^AW-18624044019\/[A-Za-z0-9_-]+$/.test(VISIT_ACTION) || !document.body) return;

  // Keep language selection on the current site locale. Each locale has a written
  // disclosure at the privacy policy linked below.
  const UI = {
    ko: ['광고 성과 측정', '동의하시면 Google Ads가 광고 클릭 정보와 쿠키를 사용하여 사이트 방문과 다운로드 버튼 클릭을 측정합니다. 거부해도 원마우스는 이용할 수 있습니다.', '동의', '거부', '광고 측정 설정', '개인정보처리방침'],
    en: ['Ad measurement', 'With your permission, Google Ads uses ad-click information and cookies to measure website visits and download button clicks. OneMouse is available even if you decline.', 'Allow', 'Decline', 'Ad measurement settings', 'Privacy policy'],
    ja: ['広告の効果測定', '同意すると、Google Ads が広告クリック情報と Cookie を使ってサイト訪問とダウンロードボタンのクリックを測定します。拒否しても OneMouse は利用できます。', '同意する', '拒否する', '広告測定設定', 'プライバシーポリシー'],
    zh: ['广告效果衡量', '如您同意，Google Ads 将使用广告点击信息和 Cookie 衡量网站访问和下载按钮的点击。拒绝也不影响 OneMouse 的使用。', '同意', '拒绝', '广告衡量设置', '隐私政策'],
    es: ['Medición de anuncios', 'Si lo permite, Google Ads utilizará información de clics en anuncios y cookies para medir las visitas al sitio y los clics en los botones de descarga. Puede usar OneMouse aunque rechace.', 'Permitir', 'Rechazar', 'Configuración de medición', 'Política de privacidad'],
    'pt-br': ['Medição de anúncios', 'Com sua permissão, o Google Ads usa informações de cliques em anúncios e cookies para medir as visitas ao site e os cliques nos botões de download. Você pode usar o OneMouse mesmo se recusar.', 'Permitir', 'Recusar', 'Configurações de medição', 'Política de privacidade'],
    de: ['Werbeerfolgsmessung', 'Mit Ihrer Einwilligung nutzt Google Ads Informationen zu Anzeigenklicks und Cookies, um Websitebesuche und Klicks auf Download-Schaltflächen zu messen. OneMouse bleibt auch bei Ablehnung verfügbar.', 'Zulassen', 'Ablehnen', 'Einstellungen zur Werbemessung', 'Datenschutzerklärung'],
    'zh-tw': ['廣告成效衡量', '經您同意，Google Ads 會使用廣告點擊資訊及 Cookie 衡量網站瀏覽及下載按鈕的點擊。拒絕也不影響 OneMouse 的使用。', '同意', '拒絕', '廣告衡量設定', '隱私權政策'],
    fr: ['Mesure publicitaire', 'Avec votre accord, Google Ads utilise les informations de clics publicitaires et des cookies pour mesurer les visites du site et les clics sur les boutons de téléchargement. OneMouse reste accessible en cas de refus.', 'Autoriser', 'Refuser', 'Paramètres de mesure', 'Politique de confidentialité'],
    id: ['Pengukuran iklan', 'Dengan izin Anda, Google Ads menggunakan informasi klik iklan dan cookie untuk mengukur kunjungan situs dan klik tombol unduh. OneMouse tetap dapat digunakan jika Anda menolak.', 'Izinkan', 'Tolak', 'Pengaturan pengukuran iklan', 'Kebijakan privasi'],
    ru: ['Измерение эффективности рекламы', 'С вашего разрешения Google Ads использует сведения о кликах по рекламе и файлы cookie для измерения посещений сайта и кликов по кнопкам загрузки. При отказе OneMouse остаётся доступным.', 'Разрешить', 'Отклонить', 'Настройки измерения рекламы', 'Политика конфиденциальности'],
    it: ['Misurazione pubblicitaria', 'Con il tuo consenso Google Ads usa informazioni sui clic sugli annunci e cookie per misurare le visite al sito e i clic sui pulsanti di download. OneMouse resta disponibile anche se rifiuti.', 'Consenti', 'Rifiuta', 'Impostazioni di misurazione', 'Informativa sulla privacy'],
    tr: ['Reklam ölçümü', 'İzninizle Google Ads, site ziyaretlerini ve indirme düğmesi tıklamalarını ölçmek için reklam tıklama bilgilerini ve çerezleri kullanır. Reddetseniz de OneMouse kullanılabilir.', 'İzin ver', 'Reddet', 'Reklam ölçüm ayarları', 'Gizlilik politikası'],
    vi: ['Đo lường quảng cáo', 'Nếu bạn đồng ý, Google Ads sẽ dùng thông tin lượt nhấp quảng cáo và cookie để đo lượt truy cập trang và lượt nhấp nút tải xuống. Bạn vẫn có thể dùng OneMouse nếu từ chối.', 'Đồng ý', 'Từ chối', 'Cài đặt đo lường quảng cáo', 'Chính sách quyền riêng tư']
  };
  const lang = (document.documentElement.lang || 'en').toLowerCase();
  const t = UI[lang] || UI.en;
  const privacy = (lang === 'ko' ? '' : '/' + (UI[lang] ? lang : 'en')) + '/privacy#website-advertising';
  let activated = false;
  function readChoice() {
    try {
      const saved = JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null');
      if (saved && (saved.choice === 'granted' || saved.choice === 'denied') &&
          saved.at <= Date.now() && Date.now() - saved.at < LIFETIME) return saved.choice;
    } catch (_) {}
    return null;
  }
  let choice = readChoice();
  function saveChoice(value) {
    choice = value;
    try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ choice: value, at: Date.now() })); } catch (_) {}
  }
  function consent(state) {
    return { ad_storage: state, ad_user_data: state, ad_personalization: 'denied', analytics_storage: 'denied' };
  }
  function reportVisit() {
    // A single website-visit conversion per consenting browser session. This is
    // the distinct Google Ads page-view action, not the download-click action.
    try {
      if (sessionStorage.getItem(VISIT_KEY)) return;
      sessionStorage.setItem(VISIT_KEY, '1');
    } catch (_) {}
    window.gtag('event', 'conversion', { send_to: VISIT_ACTION });
  }
  function activate() {
    if (activated || choice !== 'granted') return;
    activated = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', consent('denied'));
    window.gtag('set', 'ads_data_redaction', true);
    window.gtag('set', 'allow_ad_personalization_signals', false);
    window.gtag('consent', 'update', consent('granted'));
    window.gtag('js', new Date());
    window.gtag('config', ADS_ID, { send_page_view: false, allow_ad_personalization_signals: false });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ADS_ID;
    document.head.appendChild(script);
    reportVisit();
  }
  function removeMeasurementCookies() {
    try {
      for (const token of document.cookie.split(';')) {
        const name = token.split('=')[0].trim();
        if (!/^_gcl_[a-zA-Z0-9_]+$/.test(name)) continue;
        document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax; Secure';
        document.cookie = name + '=; Max-Age=0; path=/; domain=' + location.hostname + '; SameSite=Lax; Secure';
      }
    } catch (_) {}
  }
  function revoke() {
    removeMeasurementCookies();
    if (!activated) return;
    window.gtag('consent', 'update', consent('denied'));
    // Basic consent mode: reload to unload the tag after the user revokes consent.
    location.reload();
  }
  function installStyle() {
    const style = document.createElement('style');
    style.textContent = '.om-ads-consent{position:fixed;z-index:200;left:12px;bottom:12px;max-width:min(420px,calc(100% - 24px));box-sizing:border-box;padding:14px;border:1px solid #8499a3;border-radius:12px;background:#fff;color:#18333e;box-shadow:0 5px 24px #0002;font:14px/1.5 system-ui,sans-serif}.om-ads-consent[hidden],.om-ads-settings[hidden]{display:none}.om-ads-consent p{margin:6px 0}.om-ads-consent .om-ads-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:9px}.om-ads-consent button{min-height:36px;padding:6px 12px;border:1px solid #53727d;border-radius:7px;color:#18333e;background:white;cursor:pointer;font:inherit;font-weight:650}.om-ads-consent a,.om-ads-settings{color:#176657;text-decoration:underline}.om-ads-settings{display:block;background:none;border:0;padding:6px;cursor:pointer;font:inherit;font-size:.88rem;margin:8px auto}.om-ads-consent button:focus-visible,.om-ads-settings:focus-visible{outline:2px solid #176657;outline-offset:2px}';
    document.head.appendChild(style);
  }
  function element(tag, text, className) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  }
  installStyle();
  const banner = element('section', '', 'om-ads-consent');
  banner.setAttribute('aria-label', t[0]);
  const title = element('strong', t[0]);
  const desc = element('p', t[1]);
  const privacyLink = element('a', t[5]); privacyLink.href = privacy;
  const actions = element('div', '', 'om-ads-actions');
  const allow = element('button', t[2]); allow.type = 'button';
  const decline = element('button', t[3]); decline.type = 'button';
  const settings = element('button', t[4], 'om-ads-settings'); settings.type = 'button';
  actions.append(allow, decline);
  banner.append(title, desc, privacyLink, actions);
  const footer = document.querySelector('footer') || document.body;
  footer.appendChild(settings);
  document.body.appendChild(banner);
  function updateUI() { banner.hidden = choice !== null; settings.hidden = choice === null; }
  allow.addEventListener('click', function () { saveChoice('granted'); activate(); updateUI(); settings.focus({preventScroll:true}); });
  decline.addEventListener('click', function () { saveChoice('denied'); updateUI(); settings.focus({preventScroll:true}); revoke(); });
  settings.addEventListener('click', function () { banner.hidden = false; allow.focus(); });
  updateUI();
  if (choice === 'granted') activate();
  addEventListener('storage', function (event) {
    if (event.key !== CONSENT_KEY && event.key !== null) return;
    choice = readChoice();
    updateUI();
    if (choice === 'granted') activate();
    else revoke();
  });

  function isDownload(link) {
    if (!link || !link.href || link.getAttribute('aria-disabled') === 'true') return false;
    let url;
    try { url = new URL(link.href); } catch (_) { return false; }
    if (url.protocol !== 'https:') return false;
    if (url.hostname === 'github.com') return /^\/sdlckdrl\/mouselink-web\/releases\/download\/[^/]+\/OneMouse-[^/]+\.(?:exe|dmg)$/i.test(url.pathname);
    if (url.hostname === 'apps.microsoft.com') return /^\/detail\/9MZHT0262V7Q\/?$/i.test(url.pathname);
    if (url.hostname === 'play.google.com') return url.pathname === '/store/apps/details' && url.searchParams.get('id') === 'com.mouselink.app';
    if (url.hostname === 'apps.samsung.com') return url.pathname === '/appquery/appDetail.as' && url.searchParams.get('appId') === 'com.mouselink.app.galaxy';
    return false;
  }
  function handleActivation(event) {
    if (choice !== 'granted' || !activated || event.isTrusted === false) return;
    const link = event.target && event.target.closest && event.target.closest('a[href]');
    if (!isDownload(link)) return;
    if (event.type === 'auxclick' && event.button !== 1) return;
    if (event.type === 'click' && event.button !== 0) return;
    // The native and unresolved download handlers retain precedence. For a
    // regular same-window link only, let the tag deliver then resume navigation.
    const wait = event.type === 'click' && !event.defaultPrevented &&
      !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey &&
      !link.hasAttribute('download') && (!link.target || link.target === '_self');
    let timer, finished = false;
    function resume() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      location.assign(link.href);
    }
    const params = { send_to: CLICK_ACTION };
    if (wait) {
      event.preventDefault();
      params.event_callback = resume;
      params.event_timeout = 350;
      timer = setTimeout(resume, 350);
    }
    try { window.gtag('event', 'conversion', params); } catch (_) { if (wait) resume(); }
  }
  document.addEventListener('click', handleActivation);
  document.addEventListener('auxclick', handleActivation);
})();
