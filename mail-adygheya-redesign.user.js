// ==UserScript==
// @name         AdygMail Renew
// @namespace    local.mail.adygheya.gov.ru
// @version      4.12.2
// @description  Трёхпанельный ПК-интерфейс для RainLoop: новый дизайн, SVG-иконки, регулируемые панели, режим чтения.
// @updateURL    https://raw.githubusercontent.com/Yoogai/userscripts/main/mail-adygheya-redesign.user.js
// @downloadURL  https://raw.githubusercontent.com/Yoogai/userscripts/main/mail-adygheya-redesign.user.js
// @match        https://mail.adygheya.gov.ru/*
// @match        http://mail.adygheya.gov.ru/*
// @include      *mail.adygheya.gov.ru*
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        unsafeWindow
// ==/UserScript==

(() => {
  'use strict';

  // Detect RainLoop Mobile mode: if AppData@mobile-0 fails (e.g. HTTP 503), auto-escape to DesktopVersion
  (function handleBrokenMobileBoot() {
    const isMobileUrl = /\?\/MobileVersion\/?/i.test(location.search) || /\/MobileVersion\/?/i.test(location.pathname);
    let isMobileMeta = false;
    try {
      const bootMeta = document.querySelector('meta[name="AppBootData"]')?.content || '';
      if (bootMeta) {
        const parsed = JSON.parse(bootMeta);
        isMobileMeta = Boolean(parsed.mobile) || /^Mobile$/i.test(String(parsed.theme || ''));
      }
    } catch (_) {}
    if (!isMobileUrl && !isMobileMeta) return;

    function hasFailedMobileAppData() {
      try {
        return performance.getEntriesByType('resource').some(
          (r) => /AppData@mobile/i.test(r.name) && Number(r.responseStatus || 0) >= 400
        );
      } catch (_) {
        return false;
      }
    }

    function showMobileRecoveryCard() {
      const mount = () => {
        if (!document.body || document.getElementById('ady-mobile-recovery')) return;
        const wrap = document.createElement('div');
        wrap.id = 'ady-mobile-recovery';
        wrap.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;background:#19191a;color:#e7e8ea;font-family:Inter,-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;box-sizing:border-box;';
        wrap.innerHTML = `
          <div style="width:100%;max-width:400px;background:#232325;border:1px solid #35363a;border-radius:14px;padding:22px 24px;box-shadow:0 20px 50px rgba(0,0,0,.5);text-align:center;">
            <div style="font-size:17px;font-weight:700;margin-bottom:8px;">Мобильная версия сервера недоступна</div>
            <div style="font-size:13.5px;line-height:1.5;color:#b8bbc2;margin-bottom:18px;">
              Сервер RainLoop вернул ошибку (HTTP 503) для мобильного загрузчика <code style="background:#2f3034;padding:1px 5px;border-radius:4px;">AppData@mobile-0</code>.
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;">
              <button type="button" id="ady-rec-desktop" style="width:100%;height:42px;border:0;border-radius:9px;background:#2563eb;color:#fff;font-size:14px;font-weight:600;cursor:pointer;">Открыть рабочую версию</button>
              <button type="button" id="ady-rec-retry" style="width:100%;height:40px;border:1px solid #3a3b40;border-radius:9px;background:transparent;color:#e7e8ea;font-size:13.5px;font-weight:500;cursor:pointer;">Повторить попытку</button>
            </div>
          </div>
        `;
        document.body.appendChild(wrap);
        wrap.querySelector('#ady-rec-desktop')?.addEventListener('click', () => {
          sessionStorage.setItem('ady_desktop_escaped', '1');
          location.href = `${location.origin}/?/DesktopVersion/${location.hash || ''}`;
        });
        wrap.querySelector('#ady-rec-retry')?.addEventListener('click', () => {
          sessionStorage.removeItem('ady_desktop_escaped');
          location.reload();
        });
      };
      if (document.body) mount();
      else document.addEventListener('DOMContentLoaded', mount, { once: true });
    }

    const checkBoot = () => {
      const koApi = typeof unsafeWindow !== 'undefined' ? unsafeWindow.ko : window.ko;
      if (koApi && document.querySelector('#rl-left .b-folders, #rl-sub-left .messageListItem')) {
        try { sessionStorage.removeItem('ady_desktop_escaped'); } catch (_) {}
        return;
      }
      const failed = hasFailedMobileAppData();
      if (!koApi || failed) {
        let alreadyEscaped = false;
        try { alreadyEscaped = sessionStorage.getItem('ady_desktop_escaped') === '1'; } catch (_) {}
        if (!alreadyEscaped) {
          try { sessionStorage.setItem('ady_desktop_escaped', '1'); } catch (_) {}
          location.replace(`${location.origin}/?/DesktopVersion/${location.hash || ''}`);
          return;
        }
        showMobileRecoveryCard();
      }
    };

    if (hasFailedMobileAppData()) checkBoot();
    else setTimeout(checkBoot, 1400);
  })();

  // Dark Reader: у скрипта своя тёмная тема, просим расширение не трогать страницу
  function lockDarkReader() {
    if (!document.querySelector('meta[name="darkreader-lock"]')) {
      const m = document.createElement('meta');
      m.name = 'darkreader-lock';
      (document.head || document.documentElement).appendChild(m);
    }
  }
  function cleanupDarkReaderLeftovers() {
    document.querySelectorAll('style.darkreader, style[class*="darkreader"]').forEach((s) => s.remove());
    const root = document.documentElement;
    ['data-darkreader-mode', 'data-darkreader-scheme', 'data-darkreader-proxy-injected'].forEach((a) => root.removeAttribute(a));
    document.querySelectorAll('meta[name="darkreader"]').forEach((m) => m.remove());
    document.querySelectorAll('*').forEach((el) => {
      for (const attr of [...el.attributes]) {
        if (attr.name.startsWith('data-darkreader')) el.removeAttribute(attr.name);
      }
      const st = el.style;
      if (st && st.length) {
        for (let i = st.length - 1; i >= 0; i--) {
          const p = st[i];
          if (p.startsWith('--darkreader')) st.removeProperty(p);
        }
      }
    });
  }
  lockDarkReader();
  cleanupDarkReaderLeftovers();
  setTimeout(cleanupDarkReaderLeftovers, 1200);
  setTimeout(cleanupDarkReaderLeftovers, 4000);

  console.log('[AdygMail Renew v4.12.2] Скрипт инициализирован');

  const fontLink = document.createElement('link');
  fontLink.rel = 'stylesheet';
  fontLink.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap';
  document.head.appendChild(fontLink);

  const KEYS = {
    enabled: 'ady-redesign-enabled',
    theme: 'ady-redesign-theme',
    density: 'ady-redesign-density',
    folderWidth: 'ady-folder-width',
    listWidth: 'ady-list-width',
    focus: 'ady-focus-mode',
    collapsed: 'ady-sidebar-collapsed',
    recentRecipients: 'ady-recent-recipients',
    pinnedRecipients: 'ady-pinned-recipients',
    libraryPinOrderMigrated: 'ady-library-pin-order-migrated-v1',
    availableRecipients: 'ady-available-recipients',
    templates: 'ady-mail-templates',
    notifyEnabled: 'ady-notify-enabled',
    notifySound: 'ady-notify-sound',
    localEnabled: 'ady-local-archive-enabled',
    localAutoAttach: 'ady-local-archive-auto-attach',
    localAttachLimitMb: 'ady-local-archive-attach-limit-mb',
    localWarnGb: 'ady-local-archive-warn-gb'
  };
  const DENSITIES = ['compact', 'normal', 'spacious'];
  const DENSITY_LABELS = { compact: 'плотно', normal: 'обычно', spacious: 'свободно' };
  const MIN_FOLDER = 196;
  const MIN_LIST = 288;
  const MIN_READER = 440;
  const FREQUENT_RECIPIENTS = [
    ['АРЮБ', 'arub@adygheya.gov.ru'],
    ['АРДБ', 'ardb01@adygheya.gov.ru'],
    ['АРСБС', 'arsbs@adygheya.gov.ru'],
    ['ЦБС г. Адыгейска', 'cbs.adg@adygheya.gov.ru'],
    ['ЦБС г. Майкопа', 'csistema@mail.ru'],
    ['Гиагинская МЦБС', 'gmcbs@adygheya.gov.ru'],
    ['Кошехабльская МЦБС', 'mcbs.koshehabl@adygheya.gov.ru'],
    ['Красногвардейская МЦБС', 'bib.kr01@yandex.ru'],
    ['Майкопский район', 'mbs.mr@adygheya.gov.ru'],
    ['Тахтамукайская МЦБС', 'biblioteka-tahtamukai@adygheya.gov.ru'],
    ['Теучежская МЦБС', 'teuchcbs@yandex.ru'],
    ['Шовгеновская МЦБС', 'shmcbs.shov@adygheya.gov.ru'],
  ];

  const state = {
    enabled: Boolean(GM_getValue(KEYS.enabled, true)),
    theme: GM_getValue(KEYS.theme, 'light'),
    density: GM_getValue(KEYS.density, 'normal'),
    folderWidth: Number(GM_getValue(KEYS.folderWidth, 236)) || 236,
    listWidth: Number(GM_getValue(KEYS.listWidth, 410)) || 410,
    focus: Boolean(GM_getValue(KEYS.focus, false)),
    collapsed: Boolean(GM_getValue(KEYS.collapsed, false)),
  };
  let recentRecipients = GM_getValue(KEYS.recentRecipients, []);
  if (!Array.isArray(recentRecipients)) recentRecipients = [];
  let pinnedRecipients = GM_getValue(KEYS.pinnedRecipients, null);
  if (!Array.isArray(pinnedRecipients)) {
    pinnedRecipients = FREQUENT_RECIPIENTS.map(([name, address]) => ({ name, address }));
  }
  let availableRecipients = GM_getValue(KEYS.availableRecipients, []);
  if (!Array.isArray(availableRecipients)) availableRecipients = [];

  // Keep old addresses as aliases of the current built-in contact. Resolve
  // the destination from FREQUENT_RECIPIENTS so future address changes have
  // a single authoritative destination. Never overwrite an unknown address.
  const BUILTIN_RECIPIENT_ALIASES = new Map([
    ['ardb01@mail.ru', 'АРДБ'],
    ['gmcbs@mail.ru', 'Гиагинская МЦБС'],
    ['biblioteka_ta@mail.ru', 'Тахтамукайская МЦБС'],
    ['suriet@bk.ru', 'ЦБС г. Адыгейска'],
    ['biblioteka.k@mail.ru', 'Майкопский район'],
    ['arsbs_mbo@mail.ru', 'АРСБС'],
    ['koshbiblioteka@mail.ru', 'Кошехабльская МЦБС'],
  ]);
  const builtinAddressesByName = new Map(FREQUENT_RECIPIENTS);

  function migratePinnedLibraryRecipient(entry) {
    const rawAddress = Array.isArray(entry) ? entry[1] :
      typeof entry === 'string' ? entry : entry?.address;
    const address = String(rawAddress || '').trim();
    const library = BUILTIN_RECIPIENT_ALIASES.get(address.toLowerCase());
    const replacement = builtinAddressesByName.get(library);
    if (!replacement || replacement.toLowerCase() === address.toLowerCase()) return entry;

    const rawName = Array.isArray(entry) ? entry[0] :
      typeof entry === 'string' ? '' : entry?.name;
    const name = String(rawName || '').trim();
    const displayName = !name || name.toLowerCase() === address.toLowerCase() ? library : rawName;
    return {
      ...(entry && typeof entry === 'object' && !Array.isArray(entry) ? entry : {}),
      name: displayName,
      address: replacement
    };
  }

  const migratedPinnedRecipients = pinnedRecipients.map(migratePinnedLibraryRecipient);
  if (migratedPinnedRecipients.some((entry, index) => entry !== pinnedRecipients[index])) {
    pinnedRecipients = migratedPinnedRecipients;
    GM_setValue(KEYS.pinnedRecipients, pinnedRecipients);
  }

  // Restore the default library order once for existing installations, without
  // re-pinning removed contacts or overriding subsequent manual ordering.
  if (!GM_getValue(KEYS.libraryPinOrderMigrated, false)) {
    const libraryRank = new Map(FREQUENT_RECIPIENTS.map(([, address], index) => [address.toLowerCase(), index]));
    const rank = (entry) => {
      const address = Array.isArray(entry) ? entry[1] :
        typeof entry === 'string' ? entry : entry?.address;
      return libraryRank.get(String(address || '').trim().toLowerCase()) ?? libraryRank.size;
    };
    const ordered = [...pinnedRecipients].sort((a, b) => rank(a) - rank(b));
    if (ordered.some((entry, index) => entry !== pinnedRecipients[index])) {
      pinnedRecipients = ordered;
      GM_setValue(KEYS.pinnedRecipients, pinnedRecipients);
    }
    GM_setValue(KEYS.libraryPinOrderMigrated, true);
  }

  let center;
  let left;
  let right;
  let subLeft;
  let subRight;
  let folderHandle;
  let listHandle;
  let observer;
  let autoRefreshTimer;
  let infiniteScrollTarget;
  let infiniteScrollBusy = false;
  let scheduled = false;
  let captured = false;
  const originals = new Map();

  function getSvgIcon(color, content) {
    color = color.replace(/^%23/i, '#');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 20"><path d="M0 2C0 0.9 0.9 0 2 0H11L16 5V18C16 19.1 15.1 20 14 20H2C0.9 20 0 19.1 0 18V2Z" fill="${color}"/><path d="M11 0V4C11 4.6 11.4 5 12 5H16L11 0Z" fill="rgba(255,255,255,0.4)"/>${content}</svg>`;
    return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
  }

  function getFileTypeClass(filename) {
    const ext = (filename || '').split('.').pop().toLowerCase();
    const map = {
      pdf: 'pdf',
      doc: 'doc', docx: 'doc', odt: 'doc', rtf: 'doc',
      xls: 'xls', xlsx: 'xls', ods: 'xls', csv: 'xls',
      ppt: 'ppt', pptx: 'ppt', odp: 'ppt',
      zip: 'zip', rar: 'zip', '7z': 'zip', tar: 'zip', gz: 'zip', bz2: 'zip',
      jpg: 'img', jpeg: 'img', png: 'img', gif: 'img', svg: 'img', webp: 'img', bmp: 'img', ico: 'img', tiff: 'img',
      mp4: 'vid', avi: 'vid', mov: 'vid', mkv: 'vid', webm: 'vid', wmv: 'vid', flv: 'vid',
      mp3: 'aud', wav: 'aud', ogg: 'aud', flac: 'aud', aac: 'aud', wma: 'aud',
      html: 'code', css: 'code', js: 'code', json: 'code', xml: 'code', py: 'code', java: 'code', php: 'code', sql: 'code',
      txt: 'txt', log: 'txt', md: 'txt', cfg: 'txt', ini: 'txt',
      eml: 'eml', msg: 'eml',
    };
    return `ady-ftype-${map[ext] || 'unknown'}`;
  }

  function getFolderIcon(name) {
    const key = name.toLocaleLowerCase('ru');
    let body = '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>';
    if (key.includes('входящ')) body = '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>';
    else if (key.includes('отправ')) body = '<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>';
    else if (key.includes('чернов')) body = '<path d="M14.364 13.634a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506l4.013-4.009a1 1 0 0 0-3.004-3.004z"/><path d="M14.487 7.858A1 1 0 0 1 14 7V2"/><path d="M20 19.645V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l2.516 2.516"/><path d="M8 18h1"/>';
    else if (key.includes('спам')) body = '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>';
    else if (key.includes('корзин')) body = '<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>';
    else if (key.includes('архив')) body = '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>';
    else if (key === '__compose__') body = '<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z"/>';
    else if (key === '__contacts__') body = '<path d="M16 2v2"/><path d="M17.915 21a6 6 0 1 0-12 0"/><path d="M8 2v2"/><circle cx="12" cy="11" r="4"/><rect x="3" y="3" width="18" height="18" rx="2"/>';
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
  }

  function getActionIcon(name) {
    const paths = {
      reload: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
      archive: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
      spam: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
      check: '<path d="m9 11 3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
      trash: '<path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M10 11v6"/><path d="M14 11v6"/>',
      more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
      panel: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
      panelLeftClose: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m16 15-3-3 3-3"/>',
      panelLeftOpen: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m14 9 3 3-3 3"/>',
      folderAdd: '<path d="M12 10v6"/><path d="M9 13h6"/><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
      settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.09a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2Z"/><circle cx="12" cy="12" r="3"/>',
      user: '<path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="7" r="4"/>'
      ,userAdd: '<path d="M15 21a7 7 0 0 0-14 0"/><circle cx="8" cy="7" r="4"/><path d="M19 8v6"/><path d="M16 11h6"/>'
      ,help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.7 2.7 0 1 1 4.8 1.7c-.9 1-2.4 1.3-2.4 3.3"/><path d="M12 18h.01"/>'
      ,laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/><path d="M9 19h6"/>'
      ,mobile: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>'
      ,logout: '<path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/>'
      ,mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'
      ,mailOpen: '<path d="M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0l8 6Z"/><path d="m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10"/>'
      ,checkCheck: '<path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/>'
      ,flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>'
      ,flagOff: '<path d="M8 2c3 0 5 2 8 2s4-1 4-1v11"/><path d="M4 22V4"/><path d="M4 15s1-1 4-1 5 2 8 2"/><line x1="2" x2="22" y1="2" y2="22"/>'
      ,forward: '<polyline points="15 17 20 12 15 7"/><path d="M4 18v-2a4 4 0 0 1 4-4h12"/>'
      ,reply: '<path d="m9 17-5-5 5-5"/><path d="M4 12h10a6 6 0 0 1 6 6v1"/>'
      ,replyAll: '<path d="m11 17-5-5 5-5"/><path d="M6 12h9a5 5 0 0 1 5 5v2"/><path d="m6 7-5 5 5 5"/>'
      ,edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>'
      ,forwardAttachment: '<rect x="3" y="3" width="11" height="18" rx="2"/><path d="M7 8h3"/><path d="M7 12h3"/><path d="m17 10 4 4-4 4"/><path d="M21 14h-5"/>'
      ,print: '<path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/><path d="M18 12h.01"/>'
      ,externalWindow: '<rect x="3" y="9" width="12" height="12" rx="2"/><path d="M13 3h8v8"/><path d="m21 3-10 10"/>'
      ,sourceCode: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="m10 13-2 2 2 2"/><path d="m14 13 2 2-2 2"/>'
      ,download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 17v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>'
      ,folderMove: '<path d="M3 6h6l2 2h10v11H3Z"/><path d="M13 13h6"/><path d="m16 10 3 3-3 3"/>'
      ,fire: '<path d="M12 3c2 3 5 4 5 9a5 5 0 0 1-10 0c0-2 1-4 3-6 0 3 2 3 2 5 1-2 1-4 0-8Z"/>'
      ,send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>'
      ,save: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>'
      ,paperclip: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>'
      ,alertCircle: '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>'
      ,mailCheck: '<path d="M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h8"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/><path d="m16 19 2 2 4-4"/>'
      ,bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>'
      ,minus: '<path d="M5 12h14"/>'
      ,maximize2: '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/>'
      ,minimize2: '<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" x2="21" y1="10" y2="3"/><line x1="3" x2="10" y1="21" y2="14"/>'
      ,closeX: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'
      ,fileText: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>'
      ,volume2: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>'
      ,volumeX: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>'
      ,sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>'
      ,moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'
      ,monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>'
      ,info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'
      ,star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>'
      ,starOff: '<path d="M8.34 8.34 2 9.27l5 4.87L5.82 21 12 17.77 18.18 21l-.59-3.43"/><path d="M18.42 12.76 22 9.27l-6.91-1L12 2l-1.44 2.91"/><line x1="2" x2="22" y1="2" y2="22"/>'
      ,chevronDown: '<path d="m6 9 6 6 6-6"/>'
    };
    return `<svg class="ady-inline-icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.more}</svg>`;
  }

  const style = document.createElement('style');
  style.id = 'ady-redesign-style';
  style.textContent = `
    html:not(.ady-redesign) .ady-recipient-menu,
    html:not(.ady-redesign) .ady-recipient-editor-backdrop,
    html:not(.ady-redesign) .ady-storage-backdrop,
    html:not(.ady-redesign) .ady-inline-icon,
    html:not(.ady-redesign) .ady-folder-icon,
    html:not(.ady-redesign) .ady-toolbar-icon,
    html:not(.ady-redesign) .ady-page-arrow {
      display: none !important;
    }

    @media (min-width: 320px) {
      html.ady-redesign {
        --ady-ink: #111827;
        --ady-ink-soft: #374151;
        --ady-muted: #6B7280;
        --ady-paper: #FAFBFD;
        --ady-paper-strong: #FFFFFF;
        --ady-panel: #F0F2F5;
        --ady-line: #E5E7EB;
        --ady-line-strong: #D1D5DB;
        --ady-navy: #1D4ED8;
        --ady-navy-deep: #0F172A;
        --ady-accent: #EF4444;
        --ady-accent-soft: #FEE2E2;
        --ady-blue-soft: #EFF6FF;
        color-scheme: light;
      }
      html.ady-redesign[data-ady-theme="dark"] {
        --ady-ink: #E7E8EA;
        --ady-ink-soft: #B8BBC2;
        --ady-muted: #8C8E94;
        --ady-paper: #232324;
        --ady-paper-strong: #2A2A2B;
        --ady-panel: #2C2C2E;
        --ady-line: #323336;
        --ady-line-strong: #424348;
        --ady-navy: #60A5FA;
        --ady-navy-deep: #19191A;
        --ady-accent: #F87171;
        --ady-accent-soft: rgba(248, 113, 113, .16);
        --ady-blue-soft: rgba(96, 165, 250, .14);
        color-scheme: dark;
      }

      html.ady-redesign,
      html.ady-redesign body,
      html.ady-redesign input,
      html.ady-redesign button,
      html.ady-redesign .btn {
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif !important;
      }
      html.ady-redesign body {
        background: var(--ady-paper) !important;
        color: var(--ady-ink) !important;
        transition: background-color 350ms ease, color 250ms ease !important;
      }
      html.ady-redesign * {
        scrollbar-color: var(--ady-line-strong) transparent; scrollbar-width: thin;
      }
      
      html.ady-redesign #rl-bg {
        background: var(--ady-paper) !important;
        filter: none !important;
      }
      html.ady-redesign #rl-center { inset: 0 !important; }
      html.ady-redesign #rl-left {
        background: var(--ady-navy-deep) !important;
        color: #eef5f8 !important;
        box-shadow: none !important;
        transition: width 180ms ease !important;
      }
      html.ady-redesign #rl-left::before { display: none !important; }
      html.ady-redesign #rl-left .b-folders { color: #eef5f8 !important; }
      html.ady-redesign #rl-left .b-toolbar {
        top: 0 !important;
        height: 60px !important;
        padding: 10px 12px 8px !important;
        box-sizing: border-box !important;
        background: transparent !important;
      }
      html.ady-redesign #rl-left .b-toolbar .buttonCompose {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 6px !important;
        height: 40px !important;
        min-width: 0 !important;
        padding: 0 13px !important;
        box-sizing: border-box !important;
        border: 0 !important;
        border-radius: 10px !important;
        background: linear-gradient(135deg, var(--ady-accent), #DC2626) !important;
        box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3) !important;
        color: #fff !important;
        text-shadow: none !important;
        transition: transform 180ms ease, box-shadow 180ms ease !important;
      }
      html.ady-redesign #rl-left .b-toolbar .buttonCompose:hover {
        transform: translateY(-1px) !important;
        box-shadow: 0 6px 16px rgba(239, 68, 68, 0.4) !important;
      }
      html.ady-redesign #rl-left .b-toolbar .buttonComposeText {
        display: inline-flex !important;
        align-items: center !important;
        height: 18px !important;
        margin: 0 !important;
        line-height: 18px !important;
        white-space: nowrap !important;
      }
      html.ady-redesign #rl-left .b-toolbar .buttonComposeText .i18n {
        display: block !important;
        line-height: 18px !important;
      }
      html.ady-redesign #rl-left .b-toolbar .buttonContacts {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        height: 40px !important;
        margin-left: 6px !important;
        padding: 0 12px !important;
        box-sizing: border-box !important;
        border-color: rgba(255,255,255,.2) !important;
        border-radius: 10px !important;
        background: rgba(255,255,255,.08) !important;
        box-shadow: none !important;
        color: #fff !important;
        transition: background 180ms ease !important;
      }
      html.ady-redesign #rl-left .b-content {
        top: 60px !important;
        right: 0 !important;
        bottom: 62px !important;
        left: 0 !important;
        width: auto !important;
        height: auto !important;
      }
      html.ady-redesign #rl-left .b-content > .content.g-scrollbox {
        overflow-y: auto !important;
        scrollbar-width: none !important;
      }
      html.ady-redesign #rl-left .b-content > .content.g-scrollbox::-webkit-scrollbar {
        display: none !important;
      }
      html.ady-redesign #rl-left .b-content > .pane {
        display: none !important;
      }
      html.ady-redesign #rl-left .content-wrapper { padding: 4px 10px 4px !important; }
      html.ady-redesign #rl-left .b-list-delimiter { margin: 8px 4px !important; }
      html.ady-redesign #rl-left .ady-sidebar-create-folder { margin-top: 4px !important; }
      html.ady-redesign #rl-left .b-list-delimiter {
        margin: 18px 10px 12px !important;
        border-color: rgba(255,255,255,.13) !important;
      }
      html.ady-redesign #rl-left .e-item { margin: 2px 0 !important; }
      html.ady-redesign #rl-left .e-link {
        height: 40px !important;
        padding: 0 10px !important;
        border: 0 !important;
        border-radius: 8px !important;
        background: transparent !important;
        color: rgba(238,245,248,.72) !important;
        line-height: 40px !important;
        text-shadow: none !important;
        transition: background 180ms ease, color 180ms ease !important;
      }
      html.ady-redesign #rl-left .e-link:hover {
        background: rgba(255,255,255,.07) !important;
        color: #fff !important;
      }
      html.ady-redesign #rl-left .e-link.selected {
        box-shadow: inset 3px 0 var(--ady-accent) !important;
        background: rgba(255,255,255,.12) !important;
        color: #fff !important;
        font-weight: 600 !important;
      }
      html.ady-redesign #rl-left .badge {
        margin-top: 10px !important;
        border: 0 !important;
        border-radius: 10px !important;
        background: var(--ady-navy) !important;
        color: #fff !important;
        text-shadow: none !important;
      }
      html.ady-redesign #rl-left .b-footer {
        right: 0 !important;
        bottom: 0 !important;
        left: 0 !important;
        width: auto !important;
        height: 54px !important;
        padding: 10px 12px !important;
        border-top: 1px solid rgba(255,255,255,.12) !important;
        background: rgba(0,0,0,.1) !important;
      }

      /* Mailbox storage quota: only inserted when RainLoop supplies usage data. */
      html:not(.ady-redesign) .ady-quota-panel { display: none !important; }
      html.ady-redesign.ady-has-quota #rl-left .b-content {
        bottom: 190px !important;
      }
      html.ady-redesign #rl-left .ady-quota-panel {
        position: absolute !important;
        z-index: 20 !important;
        right: 0 !important;
        bottom: 54px !important;
        left: 0 !important;
        display: block !important;
        height: 70px !important;
        padding: 9px 13px 8px !important;
        box-sizing: border-box !important;
        overflow: hidden !important;
        border-top: 1px solid rgba(226, 232, 240, .16) !important;
        background: rgba(15, 23, 42, .96) !important;
        color: #E2E8F0 !important;
        font: 400 11px/16px 'Inter', sans-serif !important;
      }
      html.ady-redesign #rl-left .ady-quota-header,
      html.ady-redesign #rl-left .ady-quota-detail {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 6px !important;
        white-space: nowrap !important;
      }
      html.ady-redesign #rl-left .ady-quota-header {
        margin-bottom: 5px !important;
        font-size: 11px !important;
        font-weight: 600 !important;
      }
      html.ady-redesign #rl-left .ady-quota-value {
        font-variant-numeric: tabular-nums !important;
        color: #CBD5E1 !important;
      }
      html.ady-redesign #rl-left .ady-quota-track {
        display: block !important;
        width: 100% !important;
        height: 6px !important;
        overflow: hidden !important;
        margin-bottom: 6px !important;
        border-radius: 999px !important;
        background: rgba(226, 232, 240, .18) !important;
      }
      html.ady-redesign #rl-left .ady-quota-fill {
        display: block !important;
        height: 100% !important;
        width: 0;
        border-radius: 999px !important;
        background: #94A3B8 !important;
        transition: width 180ms ease !important;
      }
      html.ady-redesign #rl-left .ady-quota-panel[data-level="unavailable"] .ady-quota-track,
      html.ady-redesign #rl-left .ady-quota-panel[data-level="unavailable"] .ady-quota-detail {
        display: none !important;
      }
      html.ady-redesign #rl-left .ady-quota-panel[data-level="unavailable"] .ady-quota-header {
        flex-direction: column !important;
        align-items: flex-start !important;
        gap: 5px !important;
        margin: 0 !important;
      }
      html.ady-redesign #rl-left .ady-quota-panel[data-level="unavailable"] .ady-quota-value {
        color: #AEBBCD !important;
        font-size: 10px !important;
        font-weight: 400 !important;
      }
      html.ady-redesign #rl-left .ady-quota-panel[data-level="warning"] .ady-quota-fill { background: #F59E0B !important; }
      html.ady-redesign #rl-left .ady-quota-panel[data-level="critical"] .ady-quota-fill { background: #F87171 !important; }
      html.ady-redesign #rl-left .ady-quota-panel[data-level="warning"] .ady-quota-value { color: #FCD34D !important; }
      html.ady-redesign #rl-left .ady-quota-panel[data-level="critical"] .ady-quota-value { color: #FCA5A5 !important; }
      html.ady-redesign #rl-left .ady-quota-detail {
        font-size: 10px !important;
        color: #AEBBCD !important;
      }
      html.ady-redesign #rl-left .ady-quota-compact {
        display: none !important;
      }
      html.ady-redesign.ady-collapsed.ady-has-quota #rl-left .b-content {
        bottom: 100px !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .ady-quota-panel {
        height: 46px !important;
        padding: 5px 8px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .ady-quota-header,
      html.ady-redesign.ady-collapsed #rl-left .ady-quota-track,
      html.ady-redesign.ady-collapsed #rl-left .ady-quota-detail {
        display: none !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .ady-quota-compact {
        display: flex !important;
        width: 34px !important;
        height: 34px !important;
        align-items: center !important;
        justify-content: center !important;
        border: 1px solid rgba(226, 232, 240, .26) !important;
        border-radius: 9px !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .ady-quota-compact svg {
        display: block !important;
        width: 17px !important;
        height: 17px !important;
        fill: none !important;
        stroke: currentColor !important;
        stroke-width: 1.8 !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }

      html.ady-redesign #rl-left .ady-folder-icon {
        display: inline-flex !important;
        align-items: center;
        justify-content: center;
        width: 18px;
        height: 18px;
        margin-right: 8px;
        vertical-align: middle;
        color: currentColor;
      }
      html.ady-redesign #rl-left .ady-folder-icon svg {
        width: 18px;
        height: 18px;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.6;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      html.ady-redesign #rl-left .ady-toolbar-icon {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 18px;
        height: 18px;
        flex: 0 0 18px;
      }
      html.ady-redesign #rl-left .ady-toolbar-icon svg {
        width: 18px;
        height: 18px;
        fill: none;
        stroke: currentColor;
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      html.ady-redesign #rl-left .buttonCompose > i,
      html.ady-redesign #rl-left .buttonContacts > i { display: none !important; }
      html.ady-redesign #rl-left .b-toolbar::before,
      html.ady-redesign #rl-left .b-toolbar::after,
      html.ady-redesign #rl-left .buttonCompose::before,
      html.ady-redesign #rl-left .buttonCompose::after,
      html.ady-redesign #rl-left .buttonContacts::before,
      html.ady-redesign #rl-left .buttonContacts::after,
      html.ady-redesign #rl-left .buttonCompose .caret,
      html.ady-redesign #rl-left .buttonContacts .caret {
        display: none !important;
        content: none !important;
        border: 0 !important;
        background: none !important;
      }

      html.ady-redesign.ady-collapsed #rl-left .b-toolbar {
        height: 100px !important;
        padding: 8px !important;
      }
      html.ady-redesign.ady-collapsed #rl-left {
        width: 56px !important;
        min-width: 56px !important;
      }
      html.ady-redesign.ady-collapsed #rl-right { left: 56px !important; }
      html.ady-redesign.ady-collapsed #rl-left .b-toolbar .buttonCompose,
      html.ady-redesign.ady-collapsed #rl-left .b-toolbar .buttonContacts {
        display: flex !important;
        float: none !important;
        width: 40px !important;
        min-width: 40px !important;
        height: 40px !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .b-toolbar .buttonContacts { margin-top: 6px !important; }
      html.ady-redesign.ady-collapsed #rl-left .buttonComposeText { display: none !important; }
      html.ady-redesign.ady-collapsed #rl-left .b-content {
        top: 104px !important;
        bottom: 54px !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .content-wrapper {
        width: 56px !important;
        min-width: 0 !important;
        max-width: 56px !important;
        padding: 4px 8px 4px !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .b-folders,
      html.ady-redesign.ady-collapsed #rl-left .b-folders-system,
      html.ady-redesign.ady-collapsed #rl-left .b-folders-user {
        width: 40px !important;
        min-width: 0 !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .e-item {
        width: 40px !important;
        margin: 2px 0 !important;
        padding: 0 !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .b-list-delimiter {
        width: 32px !important;
        margin: 14px 4px !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .e-link {
        position: relative !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 40px !important;
        height: 40px !important;
        margin: 0 !important;
        padding: 0 !important;
        border-radius: 10px !important;
        overflow: visible !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .e-link.selected,
      html.ady-redesign.ady-collapsed #rl-left .b-folders-user > .e-item > .e-link.ady-descendant-selected {
        box-shadow: inset 0 0 0 1px rgba(255,255,255,.16) !important;
        background: rgba(255,255,255,.14) !important;
        color: #fff !important;
        font-weight: 600 !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .e-link > :not(.ady-folder-icon):not(.badge) { display: none !important; }
      html.ady-redesign.ady-collapsed #rl-left .e-link.ady-folder-decorated > .badge,
      html.ady-redesign.ady-collapsed #rl-left .e-link > .badge,
      html.ady-redesign.ady-collapsed #rl-left .e-item > .badge {
        position: absolute !important;
        top: 0 !important;
        right: 0 !important;
        left: auto !important;
        bottom: auto !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        min-width: 17px !important;
        height: 17px !important;
        margin: 0 !important;
        padding: 0 4px !important;
        border: 2px solid var(--ady-navy-deep) !important;
        border-radius: 999px !important;
        background: #2563EB !important;
        color: #FFFFFF !important;
        font-size: 9.5px !important;
        font-weight: 700 !important;
        line-height: 1 !important;
        box-sizing: border-box !important;
        pointer-events: none !important;
        z-index: 2 !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .e-link > .badge:empty,
      html.ady-redesign.ady-collapsed #rl-left .e-item > .badge:empty {
        display: none !important;
      }
      /* Keep RainLoop-hidden/service folders hidden when collapsed.
         The generic display:flex above would otherwise resurrect .e-link.hidden. */
      html.ady-redesign.ady-collapsed #rl-left .e-link.hidden {
        display: none !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .e-item:has(> .e-link.hidden) {
        display: none !important;
        margin: 0 !important;
      }
      /* One icon per top-level user-folder branch in the collapsed rail. */
      html.ady-redesign.ady-collapsed #rl-left .b-folders-user .b-sub-folders {
        display: none !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .ady-folder-icon {
        margin: 0 !important;
        pointer-events: none !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .b-footer {
        display: flex !important;
        height: 54px !important;
        padding: 9px 8px !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .b-footer .btn:not(.buttonResize) { display: none !important; }
      html.ady-redesign.ady-collapsed #rl-left .b-footer .buttonResize { margin: 0 auto !important; }

      html.ady-redesign #rl-right,
      html.ady-redesign #rl-sub-left,
      html.ady-redesign #rl-sub-right { background: transparent !important; }
      html.ady-redesign #rl-sub-left { border-right: 1px solid var(--ady-line-strong, #CBD5E1) !important; transition: left 180ms ease !important; }
      html.ady-redesign #rl-sub-left .messageList > .b-toolbar {
        height: 58px !important;
        padding: 10px 12px !important;
        border: 0 !important;
        border-bottom: 1px solid var(--ady-line) !important;
        background: var(--ady-paper-strong) !important;
        box-shadow: none !important;
      }
      html.ady-redesign #rl-sub-left .b-message-list-wrapper {
        top: 58px !important;
        right: 0 !important;
        bottom: 0 !important;
        left: 0 !important;
        width: auto !important;
        height: auto !important;
        border: 0 !important;
        border-radius: 0 !important;
        background: var(--ady-paper) !important;
        box-shadow: none !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar {
        height: 54px !important;
        padding: 11px 13px !important;
        border: 0 !important;
        border-bottom: 1px solid var(--ady-line) !important;
        border-radius: 0 !important;
        background: var(--ady-panel) !important;
      }
      html.ady-redesign #rl-sub-left > div > div.toolbar {
        position: relative !important;
        z-index: 130 !important;
        display: flex !important;
        align-items: center !important;
        min-height: 58px !important;
        pointer-events: auto !important;
        padding: 10px 12px !important;
        border-bottom: 1px solid var(--ady-line) !important;
        background: var(--ady-paper-strong) !important;
        box-sizing: border-box !important;
        border-radius: 0 !important;
        overflow: visible !important;
      }
      html.ady-redesign #rl-sub-left > div > div.toolbar > .btn-toolbar {
        position: relative !important;
        z-index: 131 !important;
        display: flex !important;
        align-items: center !important;
        pointer-events: auto !important;
        gap: 6px !important;
        width: 100% !important;
      }
      html.ady-redesign #rl-sub-left > div > div.toolbar .btn-group {
        display: inline-flex !important;
        align-items: center !important;
        gap: 4px !important;
      }
      html.ady-redesign #rl-sub-left > div > div.toolbar .btn-group[style*="display: none"] {
        display: none !important;
      }
      html.ady-redesign #rl-sub-left > div > div.toolbar .btn {
        display: inline-flex !important;
        align-items: center !important;
        pointer-events: auto !important;
        justify-content: center !important;
        width: 36px !important;
        height: 36px !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 2px solid rgba(226, 232, 240, .42) !important;
        border-radius: 9px !important;
        background: var(--ady-paper-strong) !important;
        color: var(--ady-ink-soft) !important;
        box-sizing: border-box !important;
        outline: none !important;
        -webkit-tap-highlight-color: transparent !important;
        text-shadow: none !important;
        transition: background 160ms ease, border-color 160ms ease, color 160ms ease, transform 160ms ease !important;
      }

      /* Width-aware message toolbar: never let actions overlap the reader. */
      html.ady-redesign #rl-sub-left > .messageList > .toolbar,
      html.ady-redesign #rl-sub-left > div > div.toolbar {
        min-width: 0 !important;
      }
      html.ady-redesign #rl-sub-left .messageList > .toolbar > .btn-toolbar {
        min-width: 0 !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
        flex-wrap: nowrap !important;
      }
      html.ady-redesign #rl-sub-left .messageList > .toolbar > .btn-toolbar > .btn-group {
        flex: 0 0 auto !important;
      }
      html.ady-redesign #rl-sub-left .messageList > .toolbar > .btn-toolbar > .btn-group:not(:has(> .btn)) {
        display: none !important;
      }
      html.ady-redesign #rl-sub-left .messageList > .toolbar .btn.ady-toolbar-overflowed,
      html.ady-redesign #rl-sub-left .messageList > .toolbar .btn[style*="display: none"] {
        display: none !important;
      }
      html.ady-redesign #rl-sub-left .messageList > .toolbar .btn-group.ady-toolbar-empty-group {
        display: none !important;
      }
      html.ady-redesign #rl-sub-left .messageList > .toolbar .btn-group:has(.buttonMore) {
        margin-left: auto !important;
      }
      html.ady-redesign #rl-sub-left .messageList > .toolbar > .btn-toolbar.ady-toolbar-tight {
        gap: 2px !important;
      }
      html.ady-redesign #rl-sub-left .messageList > .toolbar > .btn-toolbar.ady-toolbar-tight > .btn-group {
        gap: 2px !important;
      }
      html.ady-redesign #rl-sub-left .messageList > .toolbar > .btn-toolbar.ady-toolbar-tight .btn {
        width: 32px !important;
        height: 34px !important;
      }
      html.ady-redesign #rl-sub-left .ady-overflow-item[hidden],
      html.ady-redesign #rl-sub-left .ady-overflow-divider[hidden] {
        display: none !important;
      }
      html.ady-redesign #rl-sub-left .ady-overflow-item .ady-inline-icon {
        width: 18px !important;
        height: 18px !important;
        margin-right: 7px !important;
      }
      html.ady-redesign #rl-sub-left .ady-overflow-item .e-link {
        display: flex !important;
        align-items: center !important;
        gap: 7px !important;
      }
      html.ady-redesign #rl-sub-left .ady-overflow-item.disabled {
        opacity: .48 !important;
        pointer-events: none !important;
      }
      /* Search turns into a small trigger at the narrowest list widths. */
      html.ady-redesign #rl-sub-left .ady-search-toggle {
        display: none !important;
        width: 34px !important;
        height: 32px !important;
        min-width: 34px !important;
        margin: 0 !important;
        padding: 0 !important;
        align-items: center !important;
        justify-content: center !important;
        border: 1px solid var(--ady-line-strong) !important;
        border-radius: 7px !important;
        background: var(--ady-paper-strong) !important;
        color: var(--ady-ink-soft) !important;
        cursor: pointer !important;
      }
      html.ady-redesign #rl-sub-left .ady-search-toggle svg {
        display: block !important;
        width: 17px !important;
        height: 17px !important;
        fill: none !important;
        stroke: currentColor !important;
        stroke-width: 1.8 !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar.ady-search-compact .ady-search-toggle {
        display: inline-flex !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar.ady-search-compact:not(.ady-search-expanded) .input-append {
        display: none !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar.ady-search-compact.ady-search-expanded .checkboxCkeckAll {
        display: none !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar.ady-search-compact.ady-search-expanded .form-inline > .input-append {
        width: calc(100% - 44px) !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar.ady-search-compact .checkboxCkeckAll {
        order: -1 !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar.ady-search-compact .form-inline {
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
        min-width: 0 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem > .wrapper,
      html.ady-redesign #rl-sub-left .messageListItem .senderParent,
      html.ady-redesign #rl-sub-left .messageListItem .subjectParent {
        min-width: 0 !important;
        max-width: 100% !important;
      }
      html.ady-redesign #rl-sub-left.ady-narrow-message-list .messageListItem .dateParent {
        max-width: 68px !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
      }
      html.ady-redesign #rl-sub-left.ady-narrow-message-list .messageListItem .subjectParent,
      html.ady-redesign #rl-sub-left.ady-narrow-message-list .messageListItem .senderParent {
        text-overflow: ellipsis !important;
        overflow: hidden !important;
        white-space: nowrap !important;
      }
      html.ady-redesign #ady-list-resizer:hover::after {
        width: 2px !important;
        background: rgba(37, 99, 235, .55) !important;
        box-shadow: none !important;
      }
      html.ady-redesign #ady-list-resizer.ady-dragging::after {
        width: 3px !important;
        background: var(--ady-navy, #1D4ED8) !important;
        box-shadow: none !important;
      }
      html.ady-redesign #rl-sub-left > div > div.toolbar::before,
      html.ady-redesign #rl-sub-left > div > div.toolbar::after,
      html.ady-redesign #rl-sub-left > div > div.toolbar .btn::before,
      html.ady-redesign #rl-sub-left > div > div.toolbar .btn::after,
      html.ady-redesign #rl-sub-left > div > div.toolbar .btn .caret {
        display: none !important;
        content: none !important;
        border: 0 !important;
        background: none !important;
      }
      html.ady-redesign .opentip,
      html.ady-redesign .opentip-container { display: none !important; }
      html.ady-redesign #rl-sub-left > div > div.toolbar .btn .ady-inline-icon {
        color: var(--ady-muted) !important;
      }
      html.ady-redesign #rl-sub-left > div > div.toolbar .btn:hover {
        border-color: var(--ady-navy) !important;
        background: var(--ady-blue-soft) !important;
        color: var(--ady-navy) !important;
        outline: 0 !important;
        transform: translateY(-1px) !important;
      }
      html.ady-redesign #rl-sub-left > div > div.toolbar .btn:focus,
      html.ady-redesign #rl-sub-left > div > div.toolbar .btn:active,
      html.ady-redesign #rl-sub-left > div > div.toolbar .btn:focus-visible {
        outline: none !important;
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--ady-navy) 32%, transparent) !important;
      }
      html.ady-redesign #rl-sub-left > div > div.toolbar .btn.disabled,
      html.ady-redesign #rl-sub-left > div > div.toolbar .btn.disable {
        opacity: .52 !important;
      }
      html.ady-redesign #rl-sub-left > div > div.toolbar .btn-group:has(.buttonMore) { margin-left: auto !important; }
      html.ady-redesign .ady-inline-icon {
        width: 18px !important;
        height: 18px !important;
        fill: none !important;
        stroke: currentColor !important;
        stroke-width: 1.8 !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }
      html.ady-redesign .ady-reload-icon {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 18px !important;
        height: 18px !important;
        font-size: 0 !important;
        line-height: 0 !important;
      }
      html.ady-redesign .ady-icon-replaced {
        font-size: 0 !important;
      }
      html.ady-redesign .ady-icon-replaced::before,
      html.ady-redesign .ady-icon-replaced::after {
        display: none !important;
        content: none !important;
      }
      html.ady-redesign #rl-sub-left > div > div.toolbar > div > div:nth-child(3) .ady-icon-replaced,
      html.ady-redesign #rl-sub-left > div > div.toolbar > div > div:nth-child(3) .ady-icon-replaced::before,
      html.ady-redesign #rl-sub-left > div > div.toolbar > div > div:nth-child(3) .ady-icon-replaced::after {
        background-image: none !important;
        background: transparent !important;
        text-shadow: none !important;
      }
      html.ady-redesign #rl-left .b-footer {
        display: flex !important;
        align-items: center !important;
        justify-content: flex-end !important;
        gap: 6px !important;
        height: 54px !important;
        padding: 9px 12px !important;
        box-sizing: border-box !important;
        border-top: 1px solid rgba(226, 232, 240, .16) !important;
        background: rgba(15, 23, 42, .96) !important;
        color: #E2E8F0 !important;
      }
      html.ady-redesign #rl-left .b-footer .btn-group { display: contents !important; }
      html.ady-redesign #rl-left .b-footer .btn {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 34px !important;
        height: 34px !important;
        padding: 0 !important;
        border: 1px solid rgba(226, 232, 240, .26) !important;
        border-radius: 9px !important;
        background: rgba(15, 23, 42, .96) !important;
        color: #E2E8F0 !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign #rl-left .b-footer .buttonResize { margin-right: auto !important; }
      html.ady-redesign #rl-left .b-footer .btn:hover {
        border-color: var(--ady-navy) !important;
        background: rgba(96, 165, 250, .18) !important;
        color: #fff !important;
      }
      html.ady-redesign #rl-right > div.rl-view-model.RL-SystemDropDown > div > div {
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
        height: 58px !important;
        padding: 10px 14px !important;
        border-bottom: 1px solid var(--ady-line) !important;
        background: var(--ady-paper-strong) !important;
        box-sizing: border-box !important;
        border-radius: 0 !important;
        overflow: visible !important;
      }
      html.ady-redesign #rl-right > div.rl-view-model.RL-SystemDropDown > div > div.b-toolbar {
        background: transparent !important;
      }
      html.ady-redesign #rl-right > div.rl-view-model.RL-SystemDropDown > div > div {
        background: transparent !important;
      }
      html.ady-redesign #rl-right .accountPlace {
        display: flex !important;
        align-items: center !important;
        height: 36px !important;
        box-sizing: border-box !important;
        order: 1 !important;
        margin-left: auto !important;
        padding: 8px 12px !important;
        border: 1px solid var(--ady-line) !important;
        border-radius: 9px !important;
        background: #fff !important;
        color: var(--ady-ink-soft) !important;
        font-weight: 400 !important;
        letter-spacing: .01em !important;
        border-radius: 8px !important;
        font-size: 12px !important;
        line-height: 18px !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
      }
      html.ady-redesign #rl-right > div.rl-view-model.RL-SystemDropDown > .b-system-drop-down > .btn-toolbar {
        position: absolute !important;
        z-index: 30 !important;
        top: 0 !important;
        right: 0 !important;
        left: 0 !important;
        width: auto !important;
        margin: 0 !important;
        background: transparent !important;
        border-bottom-color: transparent !important;
        pointer-events: none !important;
      }
      html.ady-redesign #rl-right .accountPlace {
        display: inline-flex !important;
        align-items: center !important;
        gap: 6px !important;
        background: var(--ady-paper-strong) !important;
        text-shadow: none !important;
        cursor: pointer !important;
        user-select: none !important;
        pointer-events: auto !important;
        transition: border-color 160ms ease, background 160ms ease, color 160ms ease !important;
      }
      html.ady-redesign #rl-right .accountPlace .ady-account-copy-icon {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 14px !important;
        height: 14px !important;
        opacity: .55 !important;
        flex: 0 0 14px !important;
        transition: opacity 150ms ease, color 150ms ease, transform 150ms ease !important;
      }
      html.ady-redesign #rl-right .accountPlace .ady-account-copy-icon svg {
        width: 13px !important;
        height: 13px !important;
        fill: none !important;
        stroke: currentColor !important;
        stroke-width: 1.9 !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }
      html.ady-redesign #rl-right .accountPlace:hover .ady-account-copy-icon {
        opacity: 1 !important;
      }
      html.ady-redesign #rl-right .accountPlace.is-copied {
        border-color: #16a34a !important;
        background: color-mix(in srgb, #16a34a 12%, var(--ady-paper-strong)) !important;
        color: #15803d !important;
      }
      html.ady-redesign #rl-right .accountPlace.is-copied .ady-account-copy-icon {
        opacity: 1 !important;
        color: #16a34a !important;
        transform: scale(1.08) !important;
      }
      html.ady-redesign #rl-right .accountPlace::before,
      html.ady-redesign #rl-right .accountPlace::after {
        display: none !important;
        content: none !important;
      }
      html.ady-redesign #rl-right .accountPlace:hover {
        border-color: var(--ady-navy) !important;
        background: var(--ady-blue-soft) !important;
        color: var(--ady-navy) !important;
      }
      html.ady-redesign #rl-right .accountPlace:focus-visible {
        outline: none !important;
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--ady-navy) 32%, transparent) !important;
      }
      html.ady-redesign .ady-copy-toast {
        position: fixed !important;
        z-index: 2147483000 !important;
        top: 18px !important;
        left: 50% !important;
        padding: 9px 14px !important;
        border: 1px solid var(--ady-line-strong) !important;
        border-radius: 9px !important;
        background: var(--ady-paper-strong) !important;
        color: var(--ady-ink) !important;
        box-shadow: 0 8px 24px rgba(15, 23, 42, .18) !important;
        font: 500 12px/18px 'Inter', sans-serif !important;
        white-space: nowrap !important;
        pointer-events: none !important;
        opacity: 0 !important;
        transform: translate(-50%, -8px) !important;
        transition: opacity 160ms ease, transform 160ms ease !important;
      }
      html.ady-redesign .ady-copy-toast.is-visible {
        opacity: 1 !important;
        transform: translate(-50%, 0) !important;
      }
      html.ady-redesign #rl-right .btn-group-last { order: 2 !important; }
      html.ady-redesign #rl-right .system-dropdown {
        display: inline-flex !important;
        pointer-events: auto !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 7px !important;
        min-width: 42px !important;
        height: 36px !important;
        padding: 0 11px !important;
        border: 1px solid var(--ady-line-strong) !important;
        border-radius: 9px !important;
        background: var(--ady-paper-strong) !important;
        color: var(--ady-ink-soft) !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign #rl-right .system-dropdown:hover {
        border-color: var(--ady-navy) !important;
        background: var(--ady-blue-soft) !important;
        color: var(--ady-navy) !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar .form-inline > .input-append {
        display: flex !important;
        width: calc(100% - 42px) !important;
        min-width: 0 !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar .close-input-wrp {
        position: relative !important;
        flex: 1 1 auto !important;
        width: auto !important;
        min-width: 0 !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar .close-input-wrp a.close {
        position: absolute !important;
        top: 50% !important;
        right: 6px !important;
        transform: translateY(-50%) !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 22px !important;
        height: 22px !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        border-radius: 6px !important;
        background: transparent !important;
        color: var(--ady-muted, #64748B) !important;
        font-size: 0 !important;
        line-height: 1 !important;
        text-shadow: none !important;
        opacity: .85 !important;
        z-index: 2 !important;
        cursor: pointer !important;
        transition: background 140ms ease, color 140ms ease !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar .close-input-wrp a.close:hover {
        background: rgba(148, 163, 184, .18) !important;
        color: var(--ady-ink, #0F172A) !important;
        opacity: 1 !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar .close-input-wrp a.close svg {
        width: 14px !important;
        height: 14px !important;
        stroke: currentColor !important;
        stroke-width: 2.1 !important;
        fill: none !important;
        stroke-linecap: round !important;
      }
      html.ady-redesign #rl-sub-left input.inputSearch {
        width: 100% !important;
        height: 32px !important;
        min-width: 0 !important;
        padding: 5px 30px 5px 10px !important;
        border: 1px solid var(--ady-line-strong) !important;
        border-radius: 5px 0 0 5px !important;
        box-sizing: border-box !important;
        background: var(--ady-paper-strong) !important;
        color: var(--ady-ink) !important;
        box-shadow: none !important;
      }
      html.ady-redesign #rl-sub-left .buttonMoreSearch {
        flex: 0 0 auto !important;
        height: 32px !important;
        box-sizing: border-box !important;
        border-color: var(--ady-line-strong) !important;
        border-radius: 0 5px 5px 0 !important;
        background: var(--ady-paper-strong) !important;
        color: var(--ady-muted) !important;
        box-shadow: none !important;
      }
      html.ady-redesign #rl-sub-left .b-message-list-wrapper > .b-content {
        top: 54px !important;
        bottom: 54px !important;
        background: var(--ady-paper) !important;
      }
      html.ady-redesign #rl-sub-left > div > div.b-message-list-wrapper > div.mainDelimiter.footerDelimiter {
        display: none !important;
      }
      html.ady-redesign #rl-sub-left > div > div.b-message-list-wrapper > div.b-footer.thm-message-list-bottom-toolbar {
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        height: 54px !important;
        min-height: 54px !important;
        bottom: 0 !important;
        padding: 6px 12px !important;
        box-sizing: border-box !important;
        border-top: 1px solid var(--ady-line) !important;
        border-radius: 0 !important;
        background: var(--ady-paper-strong) !important;
      }
      html.ady-redesign #rl-sub-left .b-footer.thm-message-list-bottom-toolbar .e-quota { display:none !important; }
      html.ady-redesign #rl-sub-left .b-message-list-wrapper > .b-content > .pane {
        display: none !important;
      }
      html.ady-redesign #rl-sub-left .b-message-list-wrapper > .b-content > .content.g-scrollbox {
        right: 0 !important;
        scrollbar-width: thin !important;
      }
      html.ady-redesign #rl-sub-left .e-pagenator {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 4px !important;
        margin: 0 !important;
      }
      html.ady-redesign:not(.ady-show-pager) #rl-sub-left .b-footer.thm-message-list-bottom-toolbar > .pull-right {
        display: none !important;
      }
      html.ady-redesign .ady-list-status {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        font-size: 12px;
        color: var(--ady-muted);
        user-select: none;
        transition: opacity 180ms ease;
      }
      html.ady-redesign.ady-show-pager .ady-list-status {
        display: none !important;
      }
      html.ady-redesign .ady-list-spinner {
        width: 12px;
        height: 12px;
        border: 2px solid var(--ady-line-strong);
        border-top-color: var(--ady-navy);
        border-radius: 50%;
        animation: adySpin .7s linear infinite;
      }
      html.ady-redesign .ady-list-pager-btn {
        padding: 3px 9px;
        border: 1px solid var(--ady-line-strong);
        border-radius: 999px;
        background: transparent;
        color: var(--ady-ink-soft);
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        transition: border-color 140ms ease, background 140ms ease, color 140ms ease;
      }
      html.ady-redesign .ady-list-pager-btn:hover {
        border-color: var(--ady-navy);
        background: var(--ady-blue-soft);
        color: var(--ady-navy);
      }
      html.ady-redesign #rl-sub-left .e-pagenator .e-page,
      html.ady-redesign #rl-sub-left .e-pagenator .ady-page-arrow {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        min-width: 30px !important;
        height: 30px !important;
        padding: 0 8px !important;
        box-sizing: border-box !important;
        border: 1px solid transparent !important;
        border-radius: 8px !important;
        background: transparent !important;
        color: var(--ady-ink-soft) !important;
        font: 500 13px/1 'Inter', sans-serif !important;
        text-decoration: none !important;
        cursor: pointer !important;
      }
      html.ady-redesign #rl-sub-left .e-pagenator .e-page:hover,
      html.ady-redesign #rl-sub-left .e-pagenator .ady-page-arrow:hover {
        border-color: var(--ady-line-strong) !important;
        background: var(--ady-blue-soft) !important;
        color: var(--ady-navy) !important;
      }
      html.ady-redesign #rl-sub-left .e-pagenator .e-page.current,
      html.ady-redesign #rl-sub-left .e-pagenator .e-page.active,
      html.ady-redesign #rl-sub-left .e-pagenator [aria-current="page"] {
        border-color: transparent !important;
        background: transparent !important;
        color: var(--ady-navy-deep) !important;
        box-shadow: none !important;
        outline: none !important;
        font-weight: 700 !important;
      }
      html.ady-redesign #rl-sub-left .e-pagenator .e-page.current:focus,
      html.ady-redesign #rl-sub-left .e-pagenator .e-page.current:focus-visible,
      html.ady-redesign #rl-sub-left .e-pagenator .e-page.active:focus,
      html.ady-redesign #rl-sub-left .e-pagenator .e-page.active:focus-visible {
        border-color: transparent !important;
        box-shadow: none !important;
        outline: none !important;
      }
      html.ady-redesign #rl-sub-left .e-pagenator .e-page.current .e-page-number,
      html.ady-redesign #rl-sub-left .e-pagenator .e-page.active .e-page-number,
      html.ady-redesign #rl-sub-left .e-pagenator [aria-current="page"] .e-page-number {
        border: 0 !important;
        border-bottom: 0 !important;
        box-shadow: none !important;
        text-decoration: none !important;
      }
      html.ady-redesign #rl-sub-left .e-pagenator .e-page.custom {
        min-width: 20px !important;
        padding: 0 3px !important;
        cursor: default !important;
      }
      html.ady-redesign #rl-sub-left .b-message-list-wrapper > .b-content { bottom: 46px !important; }
      html.ady-redesign .ady-recipient-menu {
        position: fixed !important;
        z-index: 2147482500 !important;
        display: none;
        width: 280px;
        max-height: 360px;
        overflow: auto;
        padding: 6px;
        border: 1px solid var(--ady-line-strong);
        border-radius: 12px;
        background: var(--ady-paper-strong);
        box-shadow: 0 14px 36px rgba(15, 23, 42, .18);
      }
      html.ady-redesign .ady-recipient-menu.is-open { display: block !important; }
      html.ady-redesign .ady-recipient-item {
        display: flex;
        flex-direction: column;
        width: 100%;
        gap: 2px;
        padding: 9px 10px;
        border: 0;
        border-radius: 8px;
        background: transparent;
        color: var(--ady-ink);
        text-align: left;
        cursor: pointer;
        box-sizing: border-box;
      }
      html.ady-redesign .ady-recipient-item:hover,
      html.ady-redesign .ady-recipient-item:focus-visible { background: var(--ady-blue-soft); outline: none; }
      html.ady-redesign .ady-recipient-name { font-size: 13px; font-weight: 600; line-height: 18px; }
      html.ady-redesign .ady-recipient-address { color: var(--ady-muted); font-size: 11px; line-height: 15px; }
      html.ady-redesign .ui-autocomplete { display: none !important; }
      html.ady-redesign .ady-recipient-section {
        padding: 7px 10px 4px;
        color: var(--ady-muted);
        font-size: 10px;
        font-weight: 700;
        letter-spacing: .08em;
        text-transform: uppercase;
      }
      html.ady-redesign .ady-recipient-section-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      html.ady-redesign .ady-recipient-edit {
        padding: 3px 7px;
        border: 0;
        border-radius: 6px;
        background: transparent;
        color: var(--ady-navy);
        font: 600 10px/16px 'Inter', sans-serif;
        letter-spacing: 0;
        text-transform: none;
        cursor: pointer;
      }
      html.ady-redesign .ady-recipient-edit:hover,
      html.ady-redesign .ady-recipient-edit:focus-visible {
        background: var(--ady-blue-soft);
        outline: none;
      }
      html.ady-redesign .ady-recipient-editor-backdrop {
        position: fixed;
        z-index: 2147482900;
        inset: 0;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 24px;
        box-sizing: border-box;
        background: rgba(15, 23, 42, .38);
      }
      html.ady-redesign .ady-recipient-editor-backdrop.is-open {
        display: flex !important;
      }
      html.ady-redesign .ady-recipient-editor {
        display: flex;
        flex-direction: column;
        width: min(640px, calc(100vw - 48px));
        max-height: min(760px, calc(100vh - 48px));
        overflow: hidden;
        border: 1px solid var(--ady-line-strong);
        border-radius: 14px;
        background: var(--ady-paper-strong);
        color: var(--ady-ink);
        box-shadow: 0 24px 70px rgba(15, 23, 42, .28);
      }
      html.ady-redesign .ady-recipient-editor-header,
      html.ady-redesign .ady-recipient-editor-footer {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 14px 16px;
        flex: 0 0 auto;
      }
      html.ady-redesign .ady-recipient-editor-header {
        justify-content: space-between;
        border-bottom: 1px solid var(--ady-line);
      }
      html.ady-redesign .ady-recipient-editor-footer {
        justify-content: flex-end;
        border-top: 1px solid var(--ady-line);
      }
      html.ady-redesign .ady-recipient-editor-title {
        margin: 0;
        font: 700 16px/22px 'Inter', sans-serif;
      }
      html.ady-redesign .ady-recipient-editor-close {
        width: 32px;
        height: 32px;
        padding: 0;
        border: 0;
        border-radius: 8px;
        background: transparent;
        color: var(--ady-muted);
        font-size: 22px;
        line-height: 32px;
        cursor: pointer;
      }
      html.ady-redesign .ady-recipient-editor-close:hover {
        background: var(--ady-blue-soft);
        color: var(--ady-ink);
      }
      html.ady-redesign .ady-recipient-editor-body {
        overflow: auto;
        padding: 16px;
      }
      html.ady-redesign .ady-recipient-editor-help {
        margin: 0 0 14px;
        color: var(--ady-muted);
        font: 400 12px/18px 'Inter', sans-serif;
      }
      html.ady-redesign .ady-recipient-search {
        position: relative;
        margin: 0 0 12px;
      }
      html.ady-redesign .ady-recipient-search svg {
        position: absolute;
        top: 50%;
        left: 10px;
        width: 15px;
        height: 15px;
        transform: translateY(-50%);
        fill: none;
        stroke: var(--ady-muted);
        stroke-width: 1.8;
        stroke-linecap: round;
        stroke-linejoin: round;
        pointer-events: none;
      }
      html.ady-redesign .ady-recipient-search input {
        width: 100%;
        height: 36px;
        padding: 7px 34px 7px 34px;
        border: 1px solid var(--ady-line-strong);
        border-radius: 9px;
        box-sizing: border-box;
        background: var(--ady-paper-strong);
        color: var(--ady-ink);
        font: 400 12px/20px 'Inter', sans-serif;
        outline: none;
      }
      html.ady-redesign .ady-recipient-search input:focus {
        border-color: var(--ady-navy);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--ady-navy) 14%, transparent);
      }
      html.ady-redesign .ady-recipient-search-clear {
        position: absolute;
        top: 50%;
        right: 6px;
        display: none;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        padding: 0;
        border: 0;
        border-radius: 6px;
        transform: translateY(-50%);
        background: transparent;
        color: var(--ady-muted);
        font: 500 18px/1 'Inter', sans-serif;
        cursor: pointer;
      }
      html.ady-redesign .ady-recipient-search.has-value .ady-recipient-search-clear {
        display: inline-flex;
      }
      html.ady-redesign .ady-recipient-search-clear:hover {
        background: color-mix(in srgb, var(--ady-ink) 8%, var(--ady-paper-strong));
        color: var(--ady-ink);
      }
      html.ady-contact-scan .b-contacts-content .e-contact-foreach {
        visibility: hidden !important;
      }
      html.ady-redesign .ady-recipient-manual-form {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr) auto;
        gap: 8px;
        margin-bottom: 8px;
      }
      html.ady-redesign .ady-recipient-manual-form input {
        min-width: 0;
        height: 36px;
        padding: 7px 9px;
        border: 1px solid var(--ady-line-strong);
        border-radius: 8px;
        box-sizing: border-box;
        background: var(--ady-paper-strong);
        color: var(--ady-ink);
        font: 400 12px/20px 'Inter', sans-serif;
        outline: none;
      }
      html.ady-redesign .ady-recipient-manual-form input:focus {
        border-color: var(--ady-navy);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--ady-navy) 16%, transparent);
      }
      html.ady-redesign .ady-recipient-editor-button {
        min-height: 34px;
        padding: 7px 12px;
        border: 1px solid var(--ady-line-strong);
        border-radius: 8px;
        background: var(--ady-paper-strong);
        color: var(--ady-ink);
        font: 600 12px/18px 'Inter', sans-serif;
        cursor: pointer;
      }
      html.ady-redesign .ady-recipient-editor-button:hover {
        background: var(--ady-blue-soft);
      }
      html.ady-redesign .ady-recipient-editor-button.primary {
        border-color: var(--ady-navy);
        background: var(--ady-navy);
        color: #fff;
      }
      html.ady-redesign .ady-recipient-editor-button.primary:hover {
        filter: brightness(.96);
      }
      html.ady-redesign .ady-recipient-editor-error {
        min-height: 16px;
        margin: 0 0 6px;
        color: #b42318;
        font: 500 11px/16px 'Inter', sans-serif;
      }
      html.ady-redesign .ady-recipient-editor-group {
        margin-top: 16px;
      }
      html.ady-redesign .ady-recipient-editor-group-title {
        margin: 0 0 6px;
        color: var(--ady-muted);
        font: 700 10px/16px 'Inter', sans-serif;
        letter-spacing: .08em;
        text-transform: uppercase;
      }
      html.ady-redesign .ady-recipient-editor-list {
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      html.ady-redesign .ady-recipient-editor-row {
        display: grid;
        grid-template-columns: 20px minmax(0, 1fr);
        gap: 8px;
        align-items: start;
        padding: 8px 9px;
        border-radius: 8px;
        cursor: pointer;
        transition: background 120ms ease, box-shadow 120ms ease, opacity 120ms ease;
      }
      html.ady-redesign .ady-recipient-editor-row.is-pinned {
        grid-template-columns: 20px 22px minmax(0, 1fr) auto;
        align-items: center;
        cursor: default;
      }
      html.ady-redesign .ady-recipient-editor-row:hover {
        background: var(--ady-blue-soft);
      }
      html.ady-redesign .ady-recipient-editor-row.is-dragging {
        opacity: .45;
      }
      html.ady-redesign .ady-recipient-editor-row.is-pinned {
        position: relative;
      }
      html.ady-redesign .ady-recipient-editor-row.is-drop-before::before,
      html.ady-redesign .ady-recipient-editor-row.is-drop-after::after {
        content: "";
        position: absolute;
        z-index: 2;
        left: 0;
        right: 0;
        height: 2px;
        border: 0;
        border-radius: 0;
        background: var(--ady-navy);
        pointer-events: none;
      }
      html.ady-redesign .ady-recipient-editor-row.is-drop-before::before {
        top: -2px;
      }
      html.ady-redesign .ady-recipient-editor-row.is-drop-after::after {
        bottom: -2px;
      }
      html.ady-redesign .ady-recipient-editor-row input {
        margin: 3px 0 0;
      }
      html.ady-redesign .ady-recipient-editor-row.is-pinned input {
        margin: 0;
      }
      html.ady-redesign .ady-recipient-drag-handle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 22px;
        height: 28px;
        border-radius: 6px;
        color: var(--ady-muted);
        font-size: 17px;
        line-height: 1;
        cursor: grab;
        user-select: none;
      }
      html.ady-redesign .ady-recipient-drag-handle:hover {
        background: color-mix(in srgb, var(--ady-navy) 8%, transparent);
        color: var(--ady-ink);
      }
      html.ady-redesign .ady-recipient-drag-handle:active {
        cursor: grabbing;
      }
      html.ady-redesign .ady-recipient-move-controls {
        display: flex;
        align-items: center;
        gap: 3px;
      }
      html.ady-redesign .ady-recipient-move,
      html.ady-redesign .ady-recipient-contact-edit,
      html.ady-redesign .ady-recipient-contact-save,
      html.ady-redesign .ady-recipient-contact-cancel {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 27px;
        height: 27px;
        padding: 0;
        border: 1px solid var(--ady-line);
        border-radius: 7px;
        background: var(--ady-paper-strong);
        color: var(--ady-muted);
        font: 600 14px/1 'Inter', sans-serif;
        cursor: pointer;
      }
      html.ady-redesign .ady-recipient-move:hover:not(:disabled),
      html.ady-redesign .ady-recipient-contact-edit:hover,
      html.ady-redesign .ady-recipient-contact-save:hover,
      html.ady-redesign .ady-recipient-contact-cancel:hover,
      html.ady-redesign .ady-recipient-move:focus-visible:not(:disabled),
      html.ady-redesign .ady-recipient-contact-edit:focus-visible,
      html.ady-redesign .ady-recipient-contact-save:focus-visible,
      html.ady-redesign .ady-recipient-contact-cancel:focus-visible {
        border-color: color-mix(in srgb, var(--ady-ink) 22%, var(--ady-line-strong));
        background: color-mix(in srgb, var(--ady-ink) 8%, var(--ady-paper-strong));
        color: var(--ady-ink);
        outline: none;
        box-shadow: 0 0 0 1px color-mix(in srgb, var(--ady-ink) 5%, transparent);
      }
      html.ady-redesign .ady-recipient-move:disabled {
        opacity: .28;
        cursor: default;
      }
      html.ady-redesign .ady-recipient-contact-edit svg,
      html.ady-redesign .ady-recipient-contact-save svg,
      html.ady-redesign .ady-recipient-contact-cancel svg {
        width: 14px;
        height: 14px;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.8;
        stroke-linecap: round;
        stroke-linejoin: round;
        pointer-events: none;
      }
      html.ady-redesign .ady-recipient-editor-row.is-editing {
        background: color-mix(in srgb, var(--ady-blue-soft) 65%, transparent);
      }
      html.ady-redesign .ady-recipient-inline-fields {
        display: grid;
        grid-template-columns: minmax(120px, .9fr) minmax(180px, 1.1fr);
        gap: 6px;
        min-width: 0;
      }
      html.ady-redesign .ady-recipient-inline-fields input {
        width: 100%;
        min-width: 0;
        height: 30px;
        margin: 0;
        padding: 5px 7px;
        border: 1px solid var(--ady-line-strong);
        border-radius: 7px;
        box-sizing: border-box;
        background: var(--ady-paper-strong);
        color: var(--ady-ink);
        font: 400 11px/18px 'Inter', sans-serif;
        outline: none;
      }
      html.ady-redesign .ady-recipient-inline-fields input:focus {
        border-color: var(--ady-navy);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--ady-navy) 14%, transparent);
      }
      @media (max-width: 720px) {
        html.ady-redesign .ady-recipient-inline-fields {
          grid-template-columns: 1fr;
        }
      }
      html.ady-redesign .ady-recipient-editor-row-main {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        min-width: 0;
        overflow: hidden;
      }
      html.ady-redesign .ady-recipient-editor-row-main::before,
      html.ady-redesign .ady-recipient-editor-row-main::after {
        display: none !important;
        content: none !important;
      }
      html.ady-redesign .ady-recipient-editor-row-name {
        display: block;
        width: 100%;
        overflow: hidden;
        color: var(--ady-ink);
        font: 600 12px/17px 'Inter', sans-serif;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      html.ady-redesign .ady-recipient-editor-row-address {
        display: block;
        width: 100%;
        overflow: hidden;
        color: var(--ady-muted);
        font: 400 11px/16px 'Inter', sans-serif;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      html.ady-redesign .ady-recipient-editor-empty {
        padding: 6px 9px;
        color: var(--ady-muted);
        font: 400 11px/16px 'Inter', sans-serif;
      }
      @media (max-width: 720px) {
        html.ady-redesign .ady-recipient-manual-form {
          grid-template-columns: 1fr;
        }
      }
      html.ady-redesign #rl-sub-left .btn-group.dropdown ul .e-link.menuitem {
        display: flex !important;
        align-items: center !important;
        gap: 6px !important;
        min-height: 36px !important;
        padding: 7px 12px !important;
        box-sizing: border-box !important;
        white-space: nowrap !important;
      }
      html.ady-redesign #rl-sub-left .btn-group.dropdown ul .ady-menu-icon {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        flex: 0 0 20px !important;
        width: 20px !important;
        height: 20px !important;
        margin: 0 !important;
        font-size: 0 !important;
        line-height: 0 !important;
      }
      html.ady-redesign #rl-sub-left .btn-group.dropdown ul .ady-menu-icon::before,
      html.ady-redesign #rl-sub-left .btn-group.dropdown ul .ady-menu-icon::after {
        display: none !important;
        content: none !important;
      }
      html.ady-redesign #rl-sub-left .btn-group.dropdown ul .ady-menu-icon .ady-inline-icon {
        display: block !important;
        width: 16px !important;
        height: 16px !important;
        fill: none !important;
        stroke: currentColor !important;
        stroke-width: 1.85 !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }
      html.ady-redesign #rl-sub-left > div > div.toolbar .btn svg.ady-inline-icon,
      html.ady-redesign #rl-sub-left .messageList > .toolbar .btn svg.ady-inline-icon {
        fill: none !important;
        stroke: currentColor !important;
        stroke-width: 1.85 !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }
      html.ady-redesign #rl-sub-left .buttonMore svg.ady-inline-icon circle {
        fill: currentColor !important;
      }
      /* Open message: its action menu is separate from the message-list menu. */
      html.ady-redesign ul[aria-labelledby="more-view-dropdown-id"] .e-link.menuitem {
        display: flex !important;
        align-items: center !important;
        gap: 6px !important;
        min-height: 36px !important;
        padding: 7px 12px !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign ul[aria-labelledby="more-view-dropdown-id"] .ady-menu-icon {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        flex: 0 0 20px !important;
        width: 20px !important;
        height: 20px !important;
        margin: 0 !important;
        font-size: 0 !important;
        line-height: 0 !important;
        background: transparent !important;
        background-image: none !important;
      }
      html.ady-redesign ul[aria-labelledby="more-view-dropdown-id"] .ady-menu-icon::before,
      html.ady-redesign ul[aria-labelledby="more-view-dropdown-id"] .ady-menu-icon::after {
        display: none !important;
        content: none !important;
      }
      html.ady-redesign ul[aria-labelledby="more-view-dropdown-id"] .ady-menu-icon .ady-inline-icon {
        display: block !important;
        width: 18px !important;
        height: 18px !important;
      }
      html.ady-redesign #rl-sub-left .buttonReload.ady-no-tooltip::before,
      html.ady-redesign #rl-sub-left .buttonReload.ady-no-tooltip::after {
        content: none !important;
        display: none !important;
      }
      html.ady-redesign.ady-auto-refreshing .opentip { display: none !important; }
      html.ady-redesign #rl-sub-left .b-message-list-wrapper > .b-content > .content {
        padding: 10px 16px 10px 10px !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem {
        width: 100% !important;
        height: 76px !important;
        margin: 0 !important;
        box-sizing: border-box !important;
        overflow: hidden !important;
        border: 0 !important;
        border-radius: 8px !important;
        background: var(--ady-paper) !important;
        color: var(--ady-ink) !important;
        box-shadow: none !important;
        transition: background 160ms ease, box-shadow 160ms ease, transform 120ms ease !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem + .messageListItem {
        margin-top: 0 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem > .sidebarParent,
      html.ady-redesign #rl-sub-left .messageListItem > .wrapper {
        position: relative !important;
        height: 76px !important;
        background: transparent !important;
        box-shadow: none !important;
      }
      /* Subject-first message list without changing RainLoop DOM order. */
      html.ady-redesign #rl-sub-left .messageListItem > .wrapper {
        display: grid !important;
        grid-template-columns: 30px minmax(0, 1fr) auto auto 31px !important;
        grid-template-rows: 21px 21px !important;
        align-content: start !important;
        align-items: center !important;
        padding: 8px 0 0 !important;
        box-sizing: border-box !important;
        transform: none !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .checkedParent {
        grid-column: 1 !important;
        grid-row: 1 / 3 !important;
        position: static !important;
        float: none !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 30px !important;
        height: 42px !important;
        margin: 0 !important;
        padding: 0 !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .subjectParent {
        grid-column: 2 !important;
        grid-row: 1 !important;
        position: static !important;
        float: none !important;
        min-width: 0 !important;
        width: auto !important;
        height: 21px !important;
        margin: 0 !important;
        overflow: hidden !important;
        white-space: nowrap !important;
        text-overflow: ellipsis !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .senderParent {
        grid-column: 2 / 5 !important;
        grid-row: 2 !important;
        position: static !important;
        float: none !important;
        min-width: 0 !important;
        width: auto !important;
        height: 21px !important;
        margin: 0 !important;
        overflow: hidden !important;
        white-space: nowrap !important;
        text-overflow: ellipsis !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .dateParent {
        grid-column: 3 !important;
        grid-row: 1 !important;
        position: static !important;
        float: none !important;
        width: auto !important;
        height: 21px !important;
        margin: 0 5px !important;
        white-space: nowrap !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .threadsParent {
        grid-column: 4 !important;
        grid-row: 1 !important;
        position: static !important;
        float: none !important;
        height: 21px !important;
        margin: 0 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .flagParent {
        grid-column: 5 !important;
        grid-row: 1 !important;
        position: static !important;
        float: none !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 31px !important;
        height: 21px !important;
        margin: 0 !important;
        padding: 0 !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .attachmentParent {
        grid-column: 5 !important;
        grid-row: 2 !important;
        position: static !important;
        float: none !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 31px !important;
        height: 21px !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow: visible !important;
        box-sizing: border-box !important;
      }
      /* The subject is now the heading; sender/address is supporting text. */
      html.ady-redesign #rl-sub-left .messageListItem .subject,
      html.ady-redesign #rl-sub-left .messageListItem .subject-prefix,
      html.ady-redesign #rl-sub-left .messageListItem .subject-suffix {
        color: var(--ady-ink) !important;
        font-weight: 400 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .sender {
        color: var(--ady-muted) !important;
        font-weight: 400 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem.unseen .subject,
      html.ady-redesign #rl-sub-left .messageListItem.unseen .subject-prefix,
      html.ady-redesign #rl-sub-left .messageListItem.unseen .subject-suffix {
        font-weight: 700 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem.unseen .sender {
        color: var(--ady-ink-soft) !important;
        font-weight: 500 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem.selected .subject,
      html.ady-redesign #rl-sub-left .messageListItem.selected:not(.unseen) .subject-prefix,
      html.ady-redesign #rl-sub-left .messageListItem.selected:not(.unseen) .subject-suffix,
      html.ady-redesign #rl-sub-left .messageListItem.focused:not(.unseen) .subject,
      html.ady-redesign #rl-sub-left .messageListItem.focused:not(.unseen) .subject-prefix,
      html.ady-redesign #rl-sub-left .messageListItem.focused:not(.unseen) .subject-suffix {
        font-weight: 400 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem.selected .sender,
      html.ady-redesign #rl-sub-left .messageListItem.focused .sender {
        color: var(--ady-muted) !important;
        font-weight: 400 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem > .sidebarParent::before {
        display: none !important;
        content: none !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .delimiter {
        border-color: var(--ady-line) !important;
        background: var(--ady-line) !important;
      }

      /* Neutral read mail: subject is primary, sender is secondary. */
      html.ady-redesign #rl-sub-left .messageListItem .sender {
        color: var(--ady-muted) !important;
        font-weight: 400 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .subject,
      html.ady-redesign #rl-sub-left .messageListItem .subject-prefix,
      html.ady-redesign #rl-sub-left .messageListItem .subject-suffix {
        color: var(--ady-ink) !important;
        font-weight: 400 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .date {
        color: var(--ady-muted) !important;
      }

      /* Hover only for neutral rows. */
      html.ady-redesign #rl-sub-left .messageListItem:not(.unseen):not(.selected):not(.focused):hover {
        background: color-mix(in srgb, var(--ady-navy) 4%, var(--ady-paper-strong)) !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem:hover {
        transform: none !important;
      }

      /* Unread: clean dot indicator (parity with dark theme, no blue card or thick bar). */
      html.ady-redesign #rl-sub-left .messageListItem {
        position: relative !important;
        padding-left: 18px !important;
      }
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem.unseen {
        background: var(--ady-paper) !important;
        background-image: none !important;
        box-shadow: none !important;
        border-bottom: 1px solid var(--ady-line) !important;
      }
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem.unseen::before {
        content: '' !important;
        position: absolute !important;
        left: 5px !important;
        top: 50% !important;
        transform: translateY(-50%) !important;
        width: 6px !important;
        height: 6px !important;
        border-radius: 50% !important;
        background: #2563EB !important;
        pointer-events: none !important;
        z-index: 2 !important;
      }
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem.unseen > .sidebarParent,
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem.unseen > .wrapper {
        background: transparent !important;
        box-shadow: none !important;
      }
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem.unseen .sender,
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem.unseen .subject,
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem.unseen .subject-prefix,
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem.unseen .subject-suffix {
        color: #0F172A !important;
        font-weight: 700 !important;
      }
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem.unseen .date {
        color: #1D4ED8 !important;
        font-weight: 600 !important;
      }
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem:not(.unseen):not(.selected) .subject,
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem:not(.unseen):not(.selected) .subject-prefix,
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem:not(.unseen):not(.selected) .subject-suffix {
        color: #334155 !important;
        font-weight: 400 !important;
      }
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem:not(.unseen) .sender,
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem:not(.unseen) .date {
        color: #4B5563 !important;
        font-weight: 400 !important;
      }

      /* Open/selected: soft blue tint, no heavy stripe. */
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem.selected,
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem.focused {
        background: rgba(37, 99, 235, .08) !important;
        background-image: none !important;
        box-shadow: none !important;
        border-bottom-color: rgba(37, 99, 235, .18) !important;
      }
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem.selected .sender,
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem.selected .date,
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem.focused .sender,
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem.focused .date {
        color: #4B5563 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem.selected > .sidebarParent,
      html.ady-redesign #rl-sub-left .messageListItem.selected > .wrapper,
      html.ady-redesign #rl-sub-left .messageListItem.focused > .sidebarParent,
      html.ady-redesign #rl-sub-left .messageListItem.focused > .wrapper {
        background: transparent !important;
        box-shadow: none !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem.selected .sender,
      html.ady-redesign #rl-sub-left .messageListItem.focused .sender {
        color: var(--ady-muted) !important;
        font-weight: 400 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem.selected .subject,
      html.ady-redesign #rl-sub-left .messageListItem.selected .subject-prefix,
      html.ady-redesign #rl-sub-left .messageListItem.selected:not(.unseen) .subject-suffix,
      html.ady-redesign #rl-sub-left .messageListItem.focused:not(.unseen) .subject,
      html.ady-redesign #rl-sub-left .messageListItem.focused:not(.unseen) .subject-prefix,
      html.ady-redesign #rl-sub-left .messageListItem.focused:not(.unseen) .subject-suffix {
        color: var(--ady-ink) !important;
        font-weight: 400 !important;
      }

      html.ady-redesign #rl-sub-left .b-footer {
        height: 44px !important;
        padding: 7px 12px !important;
        border: 0 !important;
        border-top: 1px solid var(--ady-line) !important;
        background: var(--ady-panel) !important;
      }

      html.ady-redesign #rl-sub-right { transition: left 180ms ease !important; }
      html.ady-redesign #rl-sub-right .messageView > .top-toolbar {
        right: 0 !important;
        left: 0 !important;
        height: 58px !important;
        padding: 12px 18px !important;
        border: 0 !important;
        border-bottom: 1px solid var(--ady-line) !important;
        background: var(--ady-paper-strong) !important;
        box-shadow: none !important;
      }
      html.ady-redesign #rl-sub-right .messageView > .top-toolbar .btn,
      html.ady-redesign #rl-sub-left .btn {
        border-color: var(--ady-line-strong) !important;
        border-radius: 4px !important;
        background: var(--ady-paper-strong) !important;
        box-shadow: none !important;
        color: var(--ady-ink-soft) !important;
        text-shadow: none !important;
        transition: all 180ms ease !important;
      }
      html.ady-redesign #rl-sub-right .messageView > .top-toolbar .btn-success,
      html.ady-redesign #rl-sub-right .messageView > .top-toolbar .buttonReply {
        border-color: var(--ady-navy) !important;
        background: var(--ady-navy) !important;
        color: var(--ady-paper-strong) !important;
      }
      html.ady-redesign #rl-sub-right .b-message-view-wrapper {
        top: 58px !important;
        right: 0 !important;
        bottom: 0 !important;
        left: 0 !important;
        width: auto !important;
        height: auto !important;
        border: 0 !important;
        border-radius: 0 !important;
        background: var(--ady-paper-strong) !important;
        box-shadow: none !important;
      }
      html.ady-redesign #rl-sub-right .b-message-view-wrapper .messageItem {
        max-width: none !important;
        width: 100% !important;
        margin: 0 !important;
      }
      html.ady-redesign #rl-sub-right .b-message-view-wrapper .messageItem > .pane {
        display: none !important;
      }
      html.ady-redesign #rl-sub-right .b-message-view-wrapper .messageItem > .content.g-scrollbox {
        right: 0 !important;
        overflow-y: auto !important;
        scrollbar-width: thin !important;
      }
      html.ady-redesign #rl-sub-right .b-message-view-backdrop,
      html.ady-redesign #rl-sub-right .b-message-view-iframe { background: var(--ady-paper-strong) !important; }
      html.ady-redesign #rl-sub-right .messageHeader {
        border-color: var(--ady-line) !important;
        background: var(--ady-paper-strong) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign #rl-sub-right .message-fixed-button-toolbar[style*="display: none"] {
        display: none !important;
      }
      html.ady-redesign #rl-sub-right .message-fixed-button-toolbar:not([style*="display: none"]) {
        border-color: var(--ady-line) !important;
        background: color-mix(in srgb, var(--ady-paper-strong) 94%, transparent) !important;
      }
      html.ady-redesign #rl-sub-right .b-message-view-wrapper {
        z-index: 101 !important;
      }
      html.ady-redesign #rl-sub-right .messageItem .buttonUp,
      html.ady-redesign #rl-sub-right .messageItem .buttonFull,
      html.ady-redesign #rl-sub-right .messageItem .buttonUnFull {
        z-index: 120 !important;
        opacity: .78 !important;
        pointer-events: auto !important;
      }
      html.ady-redesign #rl-sub-right .messageItem .buttonUp:hover,
      html.ady-redesign #rl-sub-right .messageItem .buttonFull:hover,
      html.ady-redesign #rl-sub-right .messageItem .buttonUnFull:hover {
        opacity: 1 !important;
      }
      
      /* Attachment Grid */
      html.ady-redesign .attachmentsPlace .attachmentList,
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments .attachmentList {
        display: grid !important;
        grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)) !important;
        gap: 8px !important;
        margin: 0 !important;
        padding: 8px !important;
        list-style: none !important;
      }

      /* Compose: keep the editor and attachments on one page. */
      html.ady-redesign .b-compose .ady-compose-mode-switch {
        display: none !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .button-delete {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        visibility: visible !important;
        width: 36px !important;
        height: 34px !important;
        margin-left: 8px !important;
        padding: 0 !important;
        border-radius: 7px !important;
        box-sizing: border-box !important;
        cursor: pointer !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .button-delete.disabled {
        visibility: visible !important;
        opacity: .58 !important;
        pointer-events: auto !important;
        cursor: pointer !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .button-delete .ady-inline-icon {
        width: 17px !important;
        height: 17px !important;
        color: currentColor !important;
      }
      html.ady-redesign .b-compose .textAreaParent {
        display: block !important;
      }
      html.ady-redesign .b-compose.ady-compose-has-attachments .textAreaParent {
        height: var(--ady-compose-editor-height, 200px) !important;
        min-height: 200px !important;
      }
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments {
        display: none !important;
        position: relative !important;
        width: auto !important;
        height: auto !important;
        min-height: 0 !important;
        max-height: min(190px, 28vh) !important;
        margin: 0 !important;
        padding: 6px 10px 10px !important;
        overflow-x: hidden !important;
        overflow-y: auto !important;
        border: 0 !important;
        border-top: 1px solid var(--ady-line) !important;
        background: var(--ady-paper-strong) !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments.ady-has-attachments,
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments:has(.attachmentItem) {
        display: block !important;
      }
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments > .content,
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments > .content > .content-wrapper {
        position: static !important;
        inset: auto !important;
        width: auto !important;
        height: auto !important;
        min-height: 0 !important;
        max-height: none !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow: visible !important;
      }
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments .nano-pane,
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments .no-attachments-desc {
        display: none !important;
      }
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments .attachmentItem {
        min-width: 0 !important;
        margin: 0 !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments .attachmentNameParent {
        min-width: 0 !important;
      }

      /* Use RainLoop's real upload drop target as a full-compose overlay. */
      html.ady-redesign .b-compose .b-attachment-place.ady-compose-drop-overlay {
        display: none !important;
        position: absolute !important;
        z-index: 2147482000 !important;
        inset: 7px !important;
        width: auto !important;
        height: auto !important;
        min-height: 0 !important;
        margin: 0 !important;
        padding: 24px !important;
        box-sizing: border-box !important;
        align-items: center !important;
        justify-content: center !important;
        flex-direction: column !important;
        gap: 9px !important;
        border: 2px dashed color-mix(in srgb, var(--ady-navy) 72%, var(--ady-line-strong)) !important;
        border-radius: 12px !important;
        background: color-mix(in srgb, var(--ady-paper-strong) 88%, var(--ady-blue-soft)) !important;
        color: var(--ady-ink) !important;
        box-shadow: 0 16px 48px rgba(15, 23, 42, .18) !important;
        text-align: center !important;
        line-height: normal !important;
        pointer-events: none !important;
      }
      html.ady-redesign .b-compose.ady-file-dragging .b-attachment-place.ady-compose-drop-overlay {
        display: flex !important;
        pointer-events: auto !important;
      }
      html.ady-redesign .b-compose .ady-compose-drop-overlay.dragAndDropOver {
        border-color: var(--ady-navy) !important;
        background: color-mix(in srgb, var(--ady-blue-soft) 82%, var(--ady-paper-strong)) !important;
      }
      html.ady-redesign .b-compose .ady-compose-drop-title {
        color: var(--ady-ink) !important;
        font: 700 18px/24px 'Inter', sans-serif !important;
        pointer-events: none !important;
      }
      html.ady-redesign .attachmentItem {
        border-radius: 8px !important;
        border: 1px solid var(--ady-line) !important;
        background: var(--ady-paper) !important;
        transition: border-color 180ms ease, box-shadow 180ms ease, transform 120ms ease !important;
      }
      html.ady-redesign .attachmentItem:hover {
        border-color: var(--ady-navy) !important;
        box-shadow: 0 4px 12px rgba(0,0,0,0.08) !important;
        transform: translateY(-1px) !important;
      }
      html.ady-redesign .ady-attachments-footer {
        display: flex !important;
        align-items: center !important;
        justify-content: flex-start !important;
        gap: 10px !important;
        padding: 2px 13px 12px !important;
      }
      html.ady-redesign .ady-attachments-footer .ady-download-all {
        order: -1 !important;
      }
      html.ady-redesign .ady-download-all {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 7px !important;
        min-height: 36px !important;
        padding: 0 14px !important;
        border: 1px solid var(--ady-line-strong) !important;
        border-radius: 9px !important;
        background: var(--ady-paper-strong) !important;
        color: var(--ady-ink-soft) !important;
        box-shadow: 0 1px 3px rgba(15, 23, 42, .08) !important;
        font: 600 13px/1 'Inter', sans-serif !important;
        cursor: pointer !important;
      }
      html.ady-redesign .ady-download-all:hover {
        border-color: var(--ady-navy) !important;
        background: var(--ady-blue-soft) !important;
        color: var(--ady-navy) !important;
      }
      html.ady-redesign .ady-download-all:disabled {
        cursor: wait !important;
        opacity: .65 !important;
      }
      html.ady-redesign .ady-download-all svg {
        width: 16px !important;
        height: 16px !important;
        fill: none !important;
        stroke: currentColor !important;
        stroke-width: 2 !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }
      html.ady-redesign .ady-download-status {
        color: var(--ady-muted) !important;
        font-size: 12px !important;
      }

      html.ady-redesign #rl-sub-right .attachmentItem.ady-decorated .attachmentIconParent .iconMain,
      html.ady-redesign #rl-sub-right .attachmentItem.ady-decorated .attachmentIconParent .iconBG,
      html.ady-redesign #rl-sub-right .attachmentItem.ady-decorated .attachmentIconParent .iconPreview,
      html.ady-redesign #rl-sub-right .attachmentItem.ady-decorated .attachmentIconParent .attachmentIcon,
      html.ady-redesign #rl-sub-right .attachmentItem.ady-decorated .attachmentIconParent .attachmentIconText {
        display: none !important;
      }
      html.ady-redesign #rl-sub-right .attachmentItem.ady-decorated .attachmentIconParent.hasPreview:hover .iconPreview,
      html.ady-redesign #rl-sub-right .attachmentItem.ady-decorated .attachmentIconParent.hasPreplay:hover .iconPreview {
        display: none !important;
        background: transparent !important;
      }

      /* In compose keep RainLoop upload progress, but replace the static file icon. */
      html.ady-redesign .b-compose .attachmentItem.ady-decorated .attachmentIconParent .iconMain,
      html.ady-redesign .b-compose .attachmentItem.ady-decorated .attachmentIconParent .attachmentIcon,
      html.ady-redesign .b-compose .attachmentItem.ady-decorated .attachmentIconParent .attachmentIconText {
        display: none !important;
      }
      html.ady-redesign .b-compose .attachmentItem.ady-decorated .attachmentIconParent {
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
      }

      /* File Type Icons */
      [class^="ady-ftype-"] {
        display: inline-block;
        width: 20px;
        height: 24px;
        background-size: contain;
        background-repeat: no-repeat;
        vertical-align: middle;
        flex-shrink: 0;
      }
      .ady-ftype-pdf { background-image: ${getSvgIcon('%23E53935', '<text x="8" y="14" fill="white" font-size="6" font-family="sans-serif" font-weight="bold" text-anchor="middle">PDF</text>')}; }
      .ady-ftype-doc { background-image: ${getSvgIcon('%231E88E5', '<text x="8" y="14" fill="white" font-size="8" font-family="sans-serif" font-weight="bold" text-anchor="middle">W</text>')}; }
      .ady-ftype-xls { background-image: ${getSvgIcon('%2343A047', '<rect x="4" y="8" width="8" height="8" fill="none" stroke="white" stroke-width="1.5"/><line x1="8" y1="8" x2="8" y2="16" stroke="white" stroke-width="1.5"/><line x1="4" y1="12" x2="12" y2="12" stroke="white" stroke-width="1.5"/>')}; }
      .ady-ftype-ppt { background-image: ${getSvgIcon('%23FB8C00', '<rect x="3" y="9" width="10" height="6" fill="none" stroke="white" stroke-width="1.5"/>')}; }
      .ady-ftype-zip { background-image: ${getSvgIcon('%236D4C41', '<path d="M8 5V15M6 7H10M6 9H10M6 11H10M7 13H9V15H7Z" stroke="white" fill="none" stroke-width="1.5"/>')}; }
      .ady-ftype-img { background-image: ${getSvgIcon('%238E24AA', '<circle cx="6" cy="9" r="1.5" fill="white"/><path d="M2 16L6 11L9 14L11 12L14 16Z" fill="white"/>')}; }
      .ady-ftype-vid { background-image: ${getSvgIcon('%23D81B60', '<polygon points="6,8 11,12 6,16" fill="white"/>')}; }
      .ady-ftype-aud { background-image: ${getSvgIcon('%23F9A825', '<path d="M6 15C5 15 4 14 4 13C4 12 5 11 6 11C7.1 11 8 11.9 8 13V8H11V10H9V13C9 14.1 8.1 15 7 15Z" fill="white"/>')}; }
      .ady-ftype-code { background-image: ${getSvgIcon('%2337474F', '<path d="M6 9L3 12L6 15M10 9L13 12L10 15" fill="none" stroke="white" stroke-width="1.5"/>')}; }
      .ady-ftype-txt { background-image: ${getSvgIcon('%2378909C', '<line x1="4" y1="9" x2="12" y2="9" stroke="white" stroke-width="1.5"/><line x1="4" y1="12" x2="12" y2="12" stroke="white" stroke-width="1.5"/><line x1="4" y1="15" x2="8" y2="15" stroke="white" stroke-width="1.5"/>')}; }
      .ady-ftype-eml { background-image: ${getSvgIcon('%231565C0', '<path d="M3 9L8 13L13 9V15H3V9Z" fill="white"/><path d="M3 7H13V8L8 12L3 8V7Z" fill="white"/>')}; }
      .ady-ftype-unknown { background-image: ${getSvgIcon('%239E9E9E', '<circle cx="8" cy="12" r="1.5" fill="white"/><circle cx="5" cy="12" r="1.5" fill="white"/><circle cx="11" cy="12" r="1.5" fill="white"/>')}; }

      html.ady-redesign[data-ady-density="compact"] #rl-sub-left .messageListItem,
      html.ady-redesign[data-ady-density="compact"] #rl-sub-left .messageListItem > .sidebarParent,
      html.ady-redesign[data-ady-density="compact"] #rl-sub-left .messageListItem > .wrapper { height: 58px !important; }
      html.ady-redesign[data-ady-density="spacious"] #rl-sub-left .messageListItem,
      html.ady-redesign[data-ady-density="spacious"] #rl-sub-left .messageListItem > .sidebarParent,
      html.ady-redesign[data-ady-density="spacious"] #rl-sub-left .messageListItem > .wrapper { height: 94px !important; }

      html.ady-redesign.ady-focus #rl-left,
      html.ady-redesign.ady-focus #rl-sub-left,
      html.ady-redesign.ady-focus #ady-folder-resizer,
      html.ady-redesign.ady-focus #ady-list-resizer { display: none !important; }
      html.ady-redesign:has(#rl-sub-right .messageView.message-focused) #ady-folder-resizer,
      html.ady-redesign:has(#rl-sub-right .messageView.message-focused) #ady-list-resizer,
      html.ady-redesign:has(.b-compose:not(.hide)) #ady-folder-resizer,
      html.ady-redesign:has(.b-compose:not(.hide)) #ady-list-resizer,
      html.ady-redesign:has(.ady-storage-backdrop.is-open) #ady-folder-resizer,
      html.ady-redesign:has(.ady-storage-backdrop.is-open) #ady-list-resizer {
        display: none !important;
        pointer-events: none !important;
      }
      html.ady-redesign.ady-focus #rl-right,
      html.ady-redesign.ady-focus #rl-sub-right { left: 0 !important; }

      #ady-folder-resizer,
      #ady-list-resizer {
        position: absolute;
        z-index: 20000;
        top: 0;
        bottom: 0;
        width: 7px;
        margin-left: -3px;
        cursor: col-resize;
        touch-action: none;
        background: transparent;
        transition: left 180ms ease;
      }
      #ady-folder-resizer.ady-dragging,
      #ady-list-resizer.ady-dragging {
        transition: none;
      }
      #ady-folder-resizer::after,
      #ady-list-resizer::after {
        content: "";
        position: absolute;
        top: 0;
        bottom: 0;
        left: 3px;
        width: 1px;
        background: transparent;
        transition: width 180ms ease, background 180ms ease;
      }
      /* Hide RainLoop native sidebar resize handle (conflicts with #ady-folder-resizer) */
      html.ady-redesign #rl-left > .ui-resizable-handle,
      html.ady-redesign #rl-sub-left > .ui-resizable-handle {
        display: none !important;
        pointer-events: none !important;
      }
      /* Keep sidebar, main pane, and #ady-folder-resizer pixel-locked via CSS variable
         so RainLoop's inline width writes without !important cannot desync them */
      @media (min-width: 769px) {
        html.ady-redesign:not(.ady-settings-redesign) #rl-left {
          left: 0 !important;
          right: auto !important;
          width: var(--ady-folder-width, 236px) !important;
        }
        html.ady-redesign:not(.ady-settings-redesign):not(.ady-focus) #rl-right {
          left: var(--ady-folder-width, 236px) !important;
          right: 0 !important;
        }
        html.ady-redesign:not(.ady-settings-redesign) #ady-folder-resizer {
          left: var(--ady-folder-width, 236px) !important;
        }
      }
      #ady-folder-resizer:hover::after,
      #ady-list-resizer:hover::after {
        width: 2px;
        background: var(--ady-line-strong, #424348);
        box-shadow: none;
      }
      #ady-folder-resizer.ady-dragging::after,
      #ady-list-resizer.ady-dragging::after {
        width: 2px;
        background: var(--ady-muted, #8C8E94);
        box-shadow: none;
      }

      html.ady-resizing,
      html.ady-resizing * { cursor: col-resize !important; user-select: none !important; }
    }

    @media (prefers-reduced-motion: reduce) {
      html.ady-redesign *, html.ady-redesign *::before, html.ady-redesign *::after {
        transition-duration: .01ms !important;
        animation-duration: .01ms !important;
      }
    }
  `;

  style.textContent += `

    /* Sidebar design tokens. Only the Mail UI receives these styles. */
    html:not(.ady-redesign) #rl-left .ady-sidebar-services,
    html:not(.ady-redesign) #rl-left .ady-sidebar-create-folder {
      display: none !important;
    }

    @media (min-width: 320px) {
      html.ady-redesign #rl-left {
        --ady-side-text: #CBD5E1;
        --ady-side-muted: #AEBBD0;
        --ady-side-icon: 18px;
        --ady-side-row: 40px;
        --ady-side-type: 13px;
        --ady-side-leading: 18px;
        --ady-side-radius: 8px;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
      }

      /* Main action: equal inset and a predictable icon–label group. */
      html.ady-redesign #rl-left .b-toolbar {
        height: 72px !important;
        padding: 12px !important;
      }
      html.ady-redesign #rl-left .b-toolbar .buttonCompose {
        display: flex !important;
        float: none !important;
        align-items: center !important;
        justify-content: center !important;
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;
        height: 40px !important;
        min-height: 40px !important;
        margin: 0 !important;
        padding: 0 8px !important;
        gap: 8px !important;
        box-sizing: border-box !important;
        overflow: hidden !important;
        white-space: nowrap !important;
        border: 0 !important;
        border-radius: var(--ady-side-radius) !important;
        background: #D13F3F !important;
        box-shadow: none !important;
        color: #FFFFFF !important;
        text-shadow: none !important;
        font: 600 14px/20px 'Inter', sans-serif !important;
        letter-spacing: 0 !important;
      }
      html.ady-redesign #rl-left .b-toolbar .buttonCompose:hover {
        background: #BF3636 !important;
        transform: none !important;
        box-shadow: 0 3px 12px rgba(209,63,63,.20) !important;
      }
      html.ady-redesign #rl-left .b-toolbar .buttonComposeText,
      html.ady-redesign #rl-left .b-toolbar .buttonComposeText .i18n {
        display: inline-block !important;
        flex: 0 1 auto !important;
        min-width: 0 !important;
        max-width: 100% !important;
        height: auto !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        vertical-align: middle !important;
        white-space: nowrap !important;
        font: 600 14px/20px 'Inter', sans-serif !important;
        letter-spacing: 0 !important;
        text-indent: 0 !important;
      }
      html.ady-redesign #rl-left .b-toolbar .buttonCompose .ady-toolbar-icon,
      html.ady-redesign #rl-left .b-toolbar .buttonCompose .ady-toolbar-icon svg {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        flex: 0 0 18px !important;
        width: 18px !important;
        height: 18px !important;
        margin: 0 !important;
      }
      html.ady-redesign #rl-left .b-toolbar .buttonContacts,
      html.ady-redesign.ady-collapsed #rl-left .b-toolbar .buttonContacts {
        display: none !important;
      }
      html.ady-redesign #rl-left .buttonCompose:focus-visible,
      html.ady-redesign #rl-left .ady-sidebar-service:focus-visible,
      html.ady-redesign #rl-left .ady-sidebar-create-folder:focus-visible {
        outline: 2px solid #93C5FD !important;
        outline-offset: -2px !important;
      }

      /* One baseline and one typography scale for native folders and proxies. */
      html.ady-redesign #rl-left .b-folders .e-link {
        height: var(--ady-side-row) !important;
        min-height: var(--ady-side-row) !important;
        padding: 0 10px !important;
        box-sizing: border-box !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
        border-radius: var(--ady-side-radius) !important;
        font: 500 var(--ady-side-type)/40px 'Inter', sans-serif !important;
        letter-spacing: 0 !important;
      }
      html.ady-redesign #rl-left .b-folders .e-link .name {
        font: inherit !important;
        letter-spacing: 0 !important;
        vertical-align: middle !important;
      }
      html.ady-redesign #rl-left .b-folders .e-link.selected,
      html.ady-redesign #rl-left .b-folders .e-link.selected .name {
        font-weight: 600 !important;
      }
      html.ady-redesign #rl-left .b-folders .e-link.print-count,
      html.ady-redesign #rl-left .b-folders .e-link.print-count .name {
        font-weight: 600 !important;
      }
      html.ady-redesign #rl-left .b-folders .e-item {
        margin-top: 2px !important;
        margin-bottom: 2px !important;
      }
      /* Do not render phantom counters for folders with no unread messages. */
      html.ady-redesign #rl-left .b-folders .badge.count:empty {
        display: none !important;
      }
      html.ady-redesign #rl-left .b-folders .badge.count {
        float: right !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        min-width: 20px !important;
        height: 20px !important;
        margin-top: 10px !important;
        padding: 0 5px !important;
        box-sizing: border-box !important;
        border-radius: 999px !important;
        font: 600 11px/20px 'Inter', sans-serif !important;
        font-variant-numeric: tabular-nums !important;
      }
      html.ady-redesign #rl-left .ady-folder-icon {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: var(--ady-side-icon) !important;
        height: var(--ady-side-icon) !important;
        margin-right: 10px !important;
        vertical-align: middle !important;
      }
      html.ady-redesign #rl-left .ady-folder-icon svg,
      html.ady-redesign #rl-left .ady-toolbar-icon svg,
      html.ady-redesign #rl-left .ady-sidebar-service-icon svg,
      html.ady-redesign #rl-left .ady-sidebar-create-folder svg {
        display: block !important;
        width: var(--ady-side-icon) !important;
        height: var(--ady-side-icon) !important;
        fill: none !important;
        stroke: currentColor !important;
        stroke-width: 1.8 !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }
      html.ady-redesign #rl-left .b-list-delimiter {
        margin: 14px 10px 10px !important;
        border-color: rgba(255,255,255,.13) !important;
      }

      /* Keep RainLoop's own folder tree and scroll host intact. */
      html.ady-redesign #rl-left .b-content.opacity-on-panel-disabled {
        top: 72px !important;
        bottom: 150px !important;
      }
      html.ady-redesign.ady-has-quota #rl-left .b-content.opacity-on-panel-disabled {
        bottom: 316px !important;
      }
      html.ady-redesign #rl-left .content-wrapper {
        padding: 4px 10px 4px !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign #rl-left .ady-sidebar-create-folder {
        margin-top: 2px !important;
        color: var(--ady-side-muted) !important;
      }

      /* Service actions use the same dimensions, font and icon alignment. */
      html.ady-redesign #rl-left > .ady-sidebar-services {
        position: absolute !important;
        z-index: 25 !important;
        right: 0 !important;
        bottom: 220px !important;
        left: 0 !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: center !important;
        gap: 0 !important;
        height: 96px !important;
        padding: 8px 10px !important;
        box-sizing: border-box !important;
        border-top: 1px solid rgba(255,255,255,.13) !important;
        background: #0F172A !important;
      }
      html.ady-redesign #rl-left .ady-sidebar-service,
      html.ady-redesign #rl-left .ady-sidebar-create-folder {
        display: flex !important;
        align-items: center !important;
        justify-content: flex-start !important;
        width: 100% !important;
        min-width: 0 !important;
        height: var(--ady-side-row) !important;
        min-height: var(--ady-side-row) !important;
        gap: 10px !important;
        padding: 0 10px !important;
        box-sizing: border-box !important;
        border: 0 !important;
        border-radius: var(--ady-side-radius) !important;
        background: transparent !important;
        color: var(--ady-side-text) !important;
        font: 500 var(--ady-side-type)/var(--ady-side-leading) 'Inter', sans-serif !important;
        letter-spacing: 0 !important;
        text-align: left !important;
        cursor: pointer !important;
      }
      html.ady-redesign #rl-left .ady-sidebar-service:hover,
      html.ady-redesign #rl-left .ady-sidebar-create-folder:hover {
        background: rgba(255,255,255,.08) !important;
        color: #FFF !important;
      }
      html.ady-redesign #rl-left .ady-sidebar-service-icon {
        display: inline-flex !important;
        flex: 0 0 var(--ady-side-icon) !important;
        width: var(--ady-side-icon) !important;
        height: var(--ady-side-icon) !important;
        align-items: center !important;
        justify-content: center !important;
      }
      html.ady-redesign #rl-left .ady-sidebar-service-text,
      html.ady-redesign #rl-left .ady-sidebar-create-folder > span {
        min-width: 0 !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
        font: inherit !important;
      }
      html.ady-redesign #rl-left .b-footer .btn[data-bind*="createFolder"],
      html.ady-redesign #rl-left .b-footer .btn[data-bind*="configureFolders"] {
        display: none !important;
      }
      html.ady-redesign #rl-left .b-footer {
        display: flex !important;
        align-items: center !important;
        justify-content: flex-end !important;
        height: 50px !important;
        padding: 7px 12px !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign #rl-left .b-footer .buttonResize {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 36px !important;
        min-width: 36px !important;
        height: 36px !important;
        padding: 0 !important;
        border-radius: var(--ady-side-radius) !important;
      }
      html.ady-redesign #rl-left .b-footer .buttonResize svg {
        width: var(--ady-side-icon) !important;
        height: var(--ady-side-icon) !important;
      }

      /* Storage metrics: the small text remains legible and never clips. */
      /* When IMAP QUOTA is unavailable, do not reserve an empty row. */
      html.ady-redesign:not(.ady-has-quota) #rl-left > .ady-sidebar-services {
        bottom: 54px !important;
      }
      html.ady-redesign #rl-left > .ady-quota-panel {
        bottom: 54px !important;
        height: 166px !important;
        padding: 12px !important;
        overflow: hidden !important;
        background: #0F172A !important;
        font-family: 'Inter', sans-serif !important;
      }
      html.ady-redesign #rl-left .ady-quota-header {
        margin-bottom: 7px !important;
        font: 600 12px/16px 'Inter', sans-serif !important;
      }
      html.ady-redesign #rl-left .ady-quota-value {
        font: 600 12px/16px 'Inter', sans-serif !important;
        font-variant-numeric: tabular-nums !important;
      }
      html.ady-redesign #rl-left .ady-quota-track {
        height: 6px !important;
        margin-bottom: 7px !important;
      }
      html.ady-redesign #rl-left .ady-quota-detail {
        display: flex !important;
        flex-direction: column !important;
        align-items: flex-start !important;
        justify-content: flex-start !important;
        gap: 1px !important;
        white-space: normal !important;
        color: var(--ady-side-muted) !important;
        font: 400 11px/15px 'Inter', sans-serif !important;
      }
      html.ady-redesign #rl-left .ady-quota-used,
      html.ady-redesign #rl-left .ady-quota-free {
        display: block !important;
        width: 100% !important;
        max-width: 100% !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
        font: inherit !important;
        font-variant-numeric: tabular-nums !important;
      }

      /* Compact rail retains one action/icon per row and the native folder hierarchy. */
      html.ady-redesign.ady-collapsed #rl-left .b-toolbar {
        height: 64px !important;
        padding: 10px 8px !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .b-toolbar .buttonCompose {
        width: 40px !important;
        min-width: 40px !important;
        height: 40px !important;
        min-height: 40px !important;
        padding: 0 !important;
        gap: 0 !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .buttonComposeText {
        display: none !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .b-content.opacity-on-panel-disabled {
        top: 64px !important;
        bottom: 150px !important;
      }
      html.ady-redesign.ady-collapsed.ady-has-quota #rl-left .b-content.opacity-on-panel-disabled {
        bottom: 202px !important;
      }
      html.ady-redesign.ady-collapsed #rl-left > .ady-quota-panel {
        bottom: 54px !important;
        height: 52px !important;
        padding: 5px 8px !important;
      }
      html.ady-redesign.ady-collapsed #rl-left > .ady-sidebar-services {
        bottom: 106px !important;
        padding: 8px !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .ady-sidebar-service {
        justify-content: center !important;
        width: 40px !important;
        min-width: 40px !important;
        height: 40px !important;
        padding: 0 !important;
        gap: 0 !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .ady-sidebar-service-text,
      html.ady-redesign.ady-collapsed #rl-left .ady-sidebar-create-folder > span {
        display: none !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .ady-sidebar-create-folder {
        justify-content: center !important;
        width: 40px !important;
        min-width: 40px !important;
        height: 40px !important;
        padding: 0 !important;
        gap: 0 !important;
      }

      /* Storage Cleaner modal (Step 3b) */
      html.ady-redesign #rl-left > .ady-quota-panel {
        cursor: pointer !important;
        transition: border-color .15s ease, background .15s ease, transform .12s ease !important;
      }
      html.ady-redesign #rl-left > .ady-quota-panel:hover {
        filter: brightness(1.08);
      }
      html.ady-redesign .ady-storage-backdrop {
        position: fixed;
        z-index: 2147482920;
        inset: 0;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 20px;
        box-sizing: border-box;
        background: rgba(15, 23, 42, .46);
      }
      html.ady-redesign .ady-storage-backdrop.is-open {
        display: flex !important;
      }
      html.ady-redesign .ady-storage-modal {
        display: flex;
        flex-direction: column;
        width: min(1040px, calc(100vw - 40px));
        height: min(760px, calc(100vh - 40px));
        overflow: hidden;
        border: 1px solid var(--ady-line-strong);
        border-radius: 14px;
        background: var(--ady-paper-strong);
        color: var(--ady-ink);
        box-shadow: 0 24px 70px rgba(15, 23, 42, .34);
        font-family: inherit;
      }
      html.ady-redesign .ady-storage-header,
      html.ady-redesign .ady-storage-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 14px 18px;
        flex: 0 0 auto;
        border-bottom: 1px solid var(--ady-line);
      }
      html.ady-redesign .ady-storage-footer {
        border-bottom: none;
        border-top: 1px solid var(--ady-line);
      }
      html.ady-redesign .ady-storage-title {
        margin: 0;
        font-size: 16px;
        font-weight: 700;
        color: var(--ady-ink);
      }
      html.ady-redesign .ady-storage-subtitle {
        margin: 2px 0 0;
        font-size: 12px;
        color: var(--ady-muted);
      }
      html.ady-redesign .ady-storage-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        padding: 10px 18px;
        border-bottom: 1px solid var(--ady-line);
        flex: 0 0 auto;
      }
      html.ady-redesign .ady-storage-chip {
        padding: 4px 10px;
        border: 1px solid var(--ady-line-strong);
        border-radius: 999px;
        background: transparent;
        color: var(--ady-ink);
        font-size: 12px;
        cursor: pointer;
      }
      html.ady-redesign .ady-storage-chip.is-active {
        border-color: var(--ady-navy);
        background: var(--ady-blue-soft);
        color: var(--ady-navy);
        font-weight: 600;
      }
      html.ady-redesign .ady-storage-controls {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        padding: 10px 18px;
        border-bottom: 1px solid var(--ady-line);
        flex: 0 0 auto;
      }
      html.ady-redesign .ady-storage-controls select,
      html.ady-redesign .ady-storage-controls input[type="search"] {
        height: 32px;
        padding: 0 10px;
        border: 1px solid var(--ady-line-strong);
        border-radius: 8px;
        background: var(--ady-paper);
        color: var(--ady-ink);
        font-size: 12px;
      }
      html.ady-redesign .ady-storage-controls input[type="search"] {
        flex: 1 1 200px;
        min-width: 160px;
      }
      html.ady-redesign .ady-storage-progress {
        padding: 6px 18px;
        font-size: 12px;
        color: var(--ady-muted);
        border-bottom: 1px solid var(--ady-line);
        flex: 0 0 auto;
      }
      html.ady-redesign .ady-storage-progress[hidden] {
        display: none !important;
      }
      html.ady-redesign .ady-storage-table-wrap {
        flex: 1 1 auto;
        overflow: auto;
        min-height: 0;
      }
      html.ady-redesign .ady-storage-table {
        width: 100%;
        min-width: 100%;
        table-layout: fixed;
        border-collapse: collapse;
        font-size: 12.5px;
      }
      html.ady-redesign .ady-storage-table.is-col-resized {
        width: auto;
        min-width: 0 !important;
      }
      html.ady-redesign .ady-storage-table thead th {
        position: sticky;
        top: 0;
        z-index: 2;
        box-sizing: border-box !important;
        padding: 8px 10px;
        text-align: left;
        font-weight: 600;
        background: var(--ady-paper-strong);
        border-bottom: 1px solid var(--ady-line-strong);
        border-right: 1px solid var(--ady-line);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        user-select: none;
      }
      html.ady-redesign .ady-storage-table thead th:last-child {
        border-right: 0;
      }
      html.ady-redesign .ady-storage-col-resizer {
        position: absolute;
        top: 0;
        right: 0;
        width: 7px;
        height: 100%;
        cursor: col-resize;
        touch-action: none;
        z-index: 3;
      }
      html.ady-redesign .ady-storage-col-resizer::after {
        display: none;
        content: none;
      }
      html.ady-redesign .ady-storage-table tbody td {
        box-sizing: border-box !important;
        padding: 8px 10px;
        border-bottom: 1px solid var(--ady-line);
        border-right: 1px solid var(--ady-line);
        vertical-align: top;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      html.ady-redesign .ady-storage-table tbody td:last-child {
        border-right: 0;
      }
      html.ady-redesign .ady-storage-table th:first-child,
      html.ady-redesign .ady-storage-table td:first-child {
        padding-left: 18px !important;
        padding-right: 6px !important;
        text-align: center !important;
        vertical-align: middle !important;
      }
      html.ady-redesign .ady-storage-table th:first-child input[type="checkbox"],
      html.ady-redesign .ady-storage-table td:first-child input[type="checkbox"] {
        margin: 0 !important;
        vertical-align: middle !important;
      }
      html.ady-redesign .ady-storage-table th:last-child,
      html.ady-redesign .ady-storage-table td:last-child {
        padding-right: 18px !important;
      }
      html.ady-redesign .ady-storage-table tbody tr:hover {
        background: var(--ady-blue-soft);
      }
      html.ady-redesign .ady-storage-size {
        font-weight: 600;
        white-space: nowrap;
        text-align: right;
      }
      html.ady-redesign .ady-storage-btn {
        height: 32px;
        padding: 0 12px;
        border: 1px solid var(--ady-line-strong);
        border-radius: 8px;
        background: transparent;
        color: var(--ady-ink);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
      }
      html.ady-redesign .ady-storage-btn[hidden] {
        display: none !important;
      }
      html.ady-redesign .ady-storage-btn:disabled {
        opacity: .45;
        cursor: not-allowed;
      }
      html.ady-redesign .ady-storage-btn.is-primary {
        border-color: #2563EB;
        background: #2563EB;
        color: #FFFFFF;
      }
      html.ady-redesign .ady-storage-btn.is-primary:hover:not(:disabled) {
        border-color: #1D4ED8;
        background: #1D4ED8;
      }
      html.ady-redesign .ady-storage-btn.is-danger {
        border-color: #dc2626;
        color: #dc2626;
      }
      html.ady-redesign .ady-storage-att-list {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 6px;
      }
      html.ady-redesign .ady-storage-att-pill {
        padding: 2px 8px;
        border-radius: 6px;
        background: var(--ady-paper);
        border: 1px solid var(--ady-line);
        font-size: 11px;
        color: var(--ady-muted);
      }
      html.ady-redesign .ady-storage-empty {
        padding: 36px 18px;
        text-align: center;
        color: var(--ady-muted);
        font-size: 13px;
      }

      /* Smooth UI motion */
      @keyframes adySpin {
        to { transform: rotate(360deg); }
      }
      @keyframes adyItemIn {
        from { opacity: 0; transform: translateY(6px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes adyModalIn {
        from { opacity: 0; transform: translateY(8px) scale(.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      @keyframes adyMenuIn {
        from { opacity: 0; transform: translateY(-4px); }
        to { opacity: 1; transform: translateY(0); }
      }
      html.ady-redesign #rl-sub-left .messageListItem {
        animation: adyItemIn 180ms cubic-bezier(.22, 1, .36, 1) both;
        transition: background 140ms ease, border-color 140ms ease, box-shadow 140ms ease !important;
      }
      html.ady-redesign.ady-list-refreshing #rl-sub-left .messageListItem {
        animation: none !important;
      }
      /* Prevent browser scroll-anchoring from double-shifting scrollTop when Knockout replaces rows or date headers re-render */
      html.ady-redesign #rl-sub-left .b-message-list-wrapper > .b-content > .content.g-scrollbox,
      html.ady-redesign #rl-sub-left .b-message-list-wrapper .messageListPlace {
        overflow-anchor: none !important;
      }
      html.ady-redesign .ady-storage-backdrop.is-open .ady-storage-modal,
      html.ady-redesign .ady-recipient-editor-backdrop.is-open .ady-recipient-editor {
        animation: adyModalIn 180ms cubic-bezier(.22, 1, .36, 1) both;
      }
      html.ady-redesign #rl-sub-left .dropdown.open > .dropdown-menu,
      html.ady-redesign #rl-sub-right .dropdown.open > .dropdown-menu {
        animation: adyMenuIn 140ms cubic-bezier(.22, 1, .36, 1) both;
      }
      html.ady-redesign #rl-left .e-link,
      html.ady-redesign #rl-sub-left .btn,
      html.ady-redesign .ady-storage-btn,
      html.ady-redesign .ady-storage-chip {
        transition: background 140ms ease, border-color 140ms ease, color 140ms ease, transform 120ms ease !important;
      }
      html.ady-redesign #rl-sub-left .btn:active:not(.disabled),
      html.ady-redesign .ady-storage-btn:active:not(:disabled) {
        transform: scale(.97);
      }
      /* Mail.ru-inspired Compose Redesign (v3.2.8) */
      html.ady-redesign .b-compose {
        position: fixed !important;
        top: 50% !important;
        left: 50% !important;
        right: auto !important;
        bottom: auto !important;
        width: min(820px, calc(100vw - 48px)) !important;
        height: min(680px, calc(100vh - 56px)) !important;
        max-height: calc(100vh - 56px) !important;
        margin: 0 !important;
        transform: translate(-50%, -50%) !important;
        display: flex !important;
        flex-direction: column !important;
        border: 1px solid var(--ady-line-strong) !important;
        border-radius: 14px !important;
        background: var(--ady-paper-strong) !important;
        color: var(--ady-ink) !important;
        box-shadow: 0 24px 64px rgba(15, 23, 42, .24) !important;
        overflow: hidden !important;
      }
      html.ady-redesign .b-compose > .modal-body {
        order: 1 !important;
        flex: 1 1 auto !important;
        min-height: 0 !important;
      }
      html.ady-redesign .b-compose > .modal-header.b-header-toolbar {
        order: 2 !important;
        flex: 0 0 auto !important;
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
        background: var(--ady-paper-strong) !important;
        color: var(--ady-ink) !important;
        border-top: 1px solid var(--ady-line) !important;
        border-bottom: 0 !important;
        box-shadow: none !important;
        padding: 10px 14px !important;
      }
      html.ady-redesign .b-compose.ady-compose-expanded {
        width: calc(100vw - 32px) !important;
        height: calc(100vh - 32px) !important;
        max-height: calc(100vh - 32px) !important;
      }
      html.ady-redesign .b-compose .b-header .g-ui-table > .e-row:first-child {
        display: none !important;
      }
      html.ady-redesign .b-compose .b-header .g-ui-table .e-cell.e-label,
      html.ady-redesign .b-compose .b-header .g-ui-table .e-cell.e-label label,
      html.ady-redesign .b-compose .b-header .g-ui-table .e-cell.e-label .i18n {
        white-space: nowrap !important;
      }
      html.ady-redesign .b-compose .b-header .g-ui-table .e-cell.e-label {
        width: 1% !important;
        padding-right: 12px !important;
      }
      html.ady-redesign .b-compose .b-header .g-ui-table .e-cell.e-value:has(> input[data-bind*="subject"]) {
        display: flex !important;
        align-items: center !important;
        gap: 12px !important;
        border-bottom: 1px solid var(--ady-line) !important;
      }
      html.ady-redesign .b-compose .b-header .g-ui-table .e-cell.e-value:has(> input[data-bind*="subject"]):focus-within {
        border-bottom-color: var(--ady-navy) !important;
      }
      html.ady-redesign .b-compose .b-header .g-ui-table .e-cell.e-value > input[data-bind*="subject"] {
        flex: 1 1 0% !important;
        min-width: 80px !important;
        width: 0 !important;
        height: 32px !important;
        line-height: 32px !important;
        margin: 0 !important;
        padding-top: 0 !important;
        padding-bottom: 0 !important;
        box-sizing: border-box !important;
        border-bottom: 0 !important;
      }
      html.ady-redesign .ady-compose-subject-links {
        flex: 0 0 auto !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 10px !important;
        margin-left: 8px !important;
        white-space: nowrap !important;
      }
      html.ady-redesign:not(:has(.b-compose:not(.hide))) .cke_float {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }
      html.ady-redesign .ady-compose-subject-link {
        padding: 0 !important;
        border: 0 !important;
        background: transparent !important;
        color: var(--ady-muted) !important;
        font-size: 12.5px !important;
        font-weight: 500 !important;
        line-height: 1 !important;
        cursor: pointer !important;
        transition: color 130ms ease !important;
      }
      html.ady-redesign .ady-compose-subject-link:hover,
      html.ady-redesign .ady-compose-subject-link.is-active {
        color: var(--ady-navy) !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .close-custom,
      html.ady-redesign .b-compose .b-header-toolbar .minimize-custom,
      html.ady-redesign .ady-compose-expand-btn {
        position: absolute !important;
        top: 10px !important;
        z-index: 20 !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 28px !important;
        height: 28px !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        border-radius: 7px !important;
        background: transparent !important;
        color: var(--ady-ink-soft) !important;
        opacity: .75 !important;
        cursor: pointer !important;
        text-decoration: none !important;
        transition: background 140ms ease, color 140ms ease, opacity 140ms ease !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .close-custom { right: 12px !important; font-size: 0 !important; }
      html.ady-redesign .ady-compose-expand-btn { right: 44px !important; }
      html.ady-redesign .b-compose .b-header-toolbar .minimize-custom { right: 76px !important; }
      html.ady-redesign .b-compose .b-header-toolbar .minimize-custom::before { content: none !important; display: none !important; }
      html.ady-redesign .b-compose .b-header-toolbar .close-custom svg,
      html.ady-redesign .b-compose .b-header-toolbar .minimize-custom svg,
      html.ady-redesign .ady-compose-expand-btn svg {
        width: 16px !important;
        height: 16px !important;
        stroke: currentColor !important;
        stroke-width: 1.9 !important;
        fill: none !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .minimize-custom svg {
        transform: translateY(4px) !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .close-custom:hover,
      html.ady-redesign .b-compose .b-header-toolbar .minimize-custom:hover,
      html.ady-redesign .ady-compose-expand-btn:hover {
        background: var(--ady-panel) !important;
        color: var(--ady-ink) !important;
        opacity: 1 !important;
      }
      /* Hide old Contacts & More dropdown next to "От" */
      html.ady-redesign .b-compose .b-header .btn-group:has(> a[data-bind*="contactsCommand"]),
      html.ady-redesign .b-compose .b-header .btn-group:has(> a.buttonMore) {
        display: none !important;
      }
      /* Right-side Lucide toggle buttons in bottom compose bar */
      html.ady-redesign .ady-compose-option-toggles {
        display: inline-flex !important;
        align-items: center !important;
        gap: 6px !important;
        margin-left: auto !important;
      }
      html.ady-redesign .ady-compose-opt-btn {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 34px !important;
        height: 34px !important;
        padding: 0 !important;
        border: 1px solid transparent !important;
        border-radius: 8px !important;
        background: transparent !important;
        color: var(--ady-muted) !important;
        cursor: pointer !important;
        transition: background 140ms ease, border-color 140ms ease, color 140ms ease, transform 120ms ease !important;
      }
      html.ady-redesign .ady-compose-opt-btn svg {
        width: 17px !important;
        height: 17px !important;
        stroke: currentColor !important;
        stroke-width: 1.9 !important;
        fill: none !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }
      html.ady-redesign .ady-compose-opt-btn:hover {
        background: var(--ady-panel) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign .ady-compose-opt-btn.is-active {
        background: var(--ady-blue-soft) !important;
        border-color: color-mix(in srgb, var(--ady-navy) 28%, transparent) !important;
        color: var(--ady-navy) !important;
      }
      html.ady-redesign .ady-compose-opt-btn:active {
        transform: scale(.95) !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .button-send,
      html.ady-redesign .b-compose .b-header-toolbar .button-save,
      html.ady-redesign .b-compose .b-header-toolbar .button-delete {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 7px !important;
        height: 36px !important;
        min-height: 36px !important;
        margin: 0 !important;
        border-radius: 9px !important;
        font-size: 13px !important;
        font-weight: 600 !important;
        line-height: 1 !important;
        box-sizing: border-box !important;
        text-shadow: none !important;
        box-shadow: none !important;
        vertical-align: middle !important;
        transition: background 140ms ease, border-color 140ms ease, color 140ms ease, transform 120ms ease !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .button-send {
        background: #2563EB !important;
        border: 1px solid #2563EB !important;
        color: #FFFFFF !important;
        padding: 0 18px !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .button-send:hover:not(.disabled) {
        background: #1D4ED8 !important;
        border-color: #1D4ED8 !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .button-send:active:not(.disabled),
      html.ady-redesign .b-compose .b-header-toolbar .button-save:active:not(.disabled),
      html.ady-redesign .b-compose .b-header-toolbar .button-delete:active:not(.disabled) {
        transform: scale(.97) !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .button-save {
        background: var(--ady-panel) !important;
        border: 1px solid var(--ady-line-strong) !important;
        color: var(--ady-ink) !important;
        padding: 0 18px !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .button-save:hover:not(.disabled) {
        border-color: var(--ady-navy) !important;
        background: var(--ady-blue-soft) !important;
        color: var(--ady-navy) !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .button-delete {
        width: auto !important;
        min-width: 0 !important;
        padding: 0 14px !important;
        background: var(--ady-panel) !important;
        border: 1px solid var(--ady-line-strong) !important;
        color: var(--ady-ink-soft) !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .button-delete::after {
        content: "Отменить" !important;
        font-size: 13px !important;
        font-weight: 600 !important;
        line-height: 1 !important;
        color: inherit !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .button-send i,
      html.ady-redesign .b-compose .b-header-toolbar .button-save i,
      html.ady-redesign .b-compose .b-header-toolbar .button-delete i {
        display: none !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .button-send svg,
      html.ady-redesign .b-compose .b-header-toolbar .button-save svg,
      html.ady-redesign .b-compose .b-header-toolbar .button-delete svg,
      html.ady-redesign .b-compose .b-header-toolbar .button-delete svg *,
      html.ady-redesign .b-compose .b-header-toolbar a.button-delete.btn i.icon-trash > svg.ady-inline-icon,
      html.ady-redesign .b-compose .b-header-toolbar a.button-delete.btn i.icon-trash > svg.ady-inline-icon *,
      html.ady-redesign .b-compose .b-header-toolbar .button-delete .ady-inline-icon {
        width: 16px !important;
        height: 16px !important;
        color: currentColor !important;
        stroke: currentColor !important;
        stroke-width: 1.9 !important;
        fill: none !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .button-delete.disabled {
        color: var(--ady-ink) !important;
        border-color: var(--ady-line-strong) !important;
        background: var(--ady-panel) !important;
        opacity: 1 !important;
        pointer-events: auto !important;
        cursor: pointer !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .button-delete:hover {
        background: #FEE2E2 !important;
        border-color: #FCA5A5 !important;
        color: #DC2626 !important;
        opacity: 1 !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .saving-info,
      html.ady-redesign .b-compose .b-header-toolbar .saved-info,
      html.ady-redesign .b-compose .b-header-toolbar .close-custom,
      html.ady-redesign .b-compose .b-header-toolbar .minimize-custom,
      html.ady-redesign .b-compose .b-header-toolbar .e-close,
      html.ady-redesign .b-compose .b-header-toolbar .close,
      html.ady-redesign .b-compose .b-header-toolbar .icon-minus,
      html.ady-redesign .b-compose .b-header-toolbar .icon-remove {
        color: var(--ady-ink-soft) !important;
        text-shadow: none !important;
        opacity: .75 !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .minimize-custom svg {
        transform: translateY(4px) !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .close-custom:hover,
      html.ady-redesign .b-compose .b-header-toolbar .minimize-custom:hover,
      html.ady-redesign .b-compose .b-header-toolbar .close:hover,
      html.ady-redesign .b-compose .b-header-toolbar .e-close:hover {
        color: var(--ady-ink) !important;
        opacity: 1 !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .minimize-custom {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 26px !important;
        height: 26px !important;
        border: 0 !important;
        border-radius: 6px !important;
        background: transparent !important;
        text-decoration: none !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .minimize-custom::before {
        content: "−" !important;
        font-size: 20px !important;
        font-weight: 500 !important;
        line-height: 1 !important;
        color: currentColor !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .minimize-custom:hover,
      html.ady-redesign .b-compose .b-header-toolbar .close-custom:hover {
        background: var(--ady-panel) !important;
      }
      /* Modern Mail.ru-style recipient chips (inputosaurus) */
      html.ady-redesign .b-compose .b-header ul.inputosaurus-container {
        display: flex !important;
        flex-wrap: wrap !important;
        align-items: center !important;
        gap: 5px !important;
        border: 0 !important;
        border-bottom: 1px solid var(--ady-line) !important;
        border-radius: 0 !important;
        background: transparent !important;
        box-shadow: none !important;
        padding: 4px 2px 6px !important;
      }
      html.ady-redesign .b-compose .b-header ul.inputosaurus-container:focus-within {
        border-bottom-color: var(--ady-navy) !important;
      }
      html.ady-redesign .b-compose .b-header ul.inputosaurus-container > li.inputosaurus-input input {
        border: 0 !important;
        box-shadow: none !important;
        background: transparent !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign .b-compose .b-header ul.inputosaurus-container > li:not(.inputosaurus-input):not(.inputosaurus-input-hidden) {
        display: inline-flex !important;
        align-items: center !important;
        gap: 5px !important;
        height: 26px !important;
        margin: 0 !important;
        padding: 0 6px 0 11px !important;
        border: 1px solid color-mix(in srgb, var(--ady-navy) 22%, transparent) !important;
        border-radius: 999px !important;
        background: var(--ady-blue-soft) !important;
        color: var(--ady-ink) !important;
        font-size: 12.5px !important;
        line-height: 1 !important;
        box-shadow: none !important;
        transition: border-color 120ms ease, background 120ms ease !important;
      }
      html.ady-redesign .b-compose .b-header ul.inputosaurus-container > li:not(.inputosaurus-input):not(.inputosaurus-input-hidden):hover {
        border-color: var(--ady-navy) !important;
      }
      html.ady-redesign .b-compose .b-header ul.inputosaurus-container > li:not(.inputosaurus-input) a {
        order: 1 !important;
        position: static !important;
        top: auto !important;
        right: auto !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        flex: 0 0 16px !important;
        width: 16px !important;
        height: 16px !important;
        margin: 0 0 0 2px !important;
        border-radius: 50% !important;
        color: var(--ady-muted) !important;
        text-decoration: none !important;
        font-size: 13px !important;
        line-height: 1 !important;
      }
      html.ady-redesign .b-compose .b-header ul.inputosaurus-container > li:not(.inputosaurus-input) a:hover {
        background: rgba(220, 38, 38, .14) !important;
        color: #DC2626 !important;
      }
      /* Mail.ru-style left-aligned "Прикрепить файл" button */
      html.ady-redesign .b-compose .b-header .pull-right:has(i.icon-attachment),
      html.ady-redesign .b-compose .b-header .pull-right:has(i.ady-paperclip-icon) {
        float: none !important;
        clear: both !important;
        display: flex !important;
        justify-content: flex-start !important;
        align-items: center !important;
        width: 100% !important;
        margin: 4px 0 0 !important;
      }
      html.ady-redesign .b-compose .b-header .btn-group.pull-right:has(> a > i.icon-attachment),
      html.ady-redesign .b-compose .b-header .btn-group.pull-right:has(> a > i.ady-paperclip-icon) {
        float: none !important;
        width: auto !important;
        display: inline-flex !important;
        margin: 0 !important;
      }
      html.ady-redesign .b-compose .b-header a.btn:has(> i.icon-attachment) > sup,
      html.ady-redesign .b-compose .b-header a.btn:has(> i.ady-paperclip-icon) > sup {
        display: none !important;
      }
      html.ady-redesign .b-compose .b-header a.btn:has(> i.icon-attachment),
      html.ady-redesign .b-compose .b-header a.btn:has(> i.ady-paperclip-icon) {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 6px !important;
        height: 32px !important;
        padding: 0 12px !important;
        border: 1px solid var(--ady-line-strong) !important;
        border-radius: 8px !important;
        background: var(--ady-paper) !important;
        color: var(--ady-ink-soft) !important;
        box-shadow: none !important;
        text-shadow: none !important;
        cursor: pointer !important;
        transition: border-color 140ms ease, background 140ms ease, color 140ms ease !important;
      }
      html.ady-redesign .b-compose .b-header a.btn i.ady-paperclip-icon {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 15px !important;
        height: 15px !important;
        margin: 0 !important;
        background: transparent !important;
        background-image: none !important;
      }
      html.ady-redesign .b-compose .b-header a.btn i.ady-paperclip-icon svg {
        width: 15px !important;
        height: 15px !important;
        stroke: currentColor !important;
        stroke-width: 1.9 !important;
        fill: none !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }
      html.ady-redesign .b-compose .b-header a.btn:has(> i.icon-attachment)::after,
      html.ady-redesign .b-compose .b-header a.btn:has(> i.ady-paperclip-icon)::after {
        content: "Прикрепить файл" !important;
        font-size: 12.5px !important;
        font-weight: 600 !important;
        line-height: 1 !important;
        color: inherit !important;
        white-space: nowrap !important;
      }
      html.ady-redesign .b-compose .b-header a.btn:has(> i.icon-attachment):hover,
      html.ady-redesign .b-compose .b-header a.btn:has(> i.ady-paperclip-icon):hover {
        border-color: var(--ady-navy) !important;
        background: var(--ady-blue-soft) !important;
        color: var(--ady-navy) !important;
      }
      /* Clean Mail.ru-style header rows */
      html.ady-redesign .b-compose .b-header {
        background: var(--ady-paper-strong) !important;
        border-bottom: 1px solid var(--ady-line) !important;
        padding: 10px 116px 10px 16px !important;
      }
      html.ady-redesign .b-compose .b-header input[type="text"],
      html.ady-redesign .b-compose .b-header .input-block-level,
      html.ady-redesign .b-compose .b-header .recipients-input {
        background: transparent !important;
        border: 0 !important;
        border-bottom: 1px solid var(--ady-line) !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        color: var(--ady-ink) !important;
        padding-left: 4px !important;
        padding-right: 4px !important;
      }
      html.ady-redesign .b-compose .b-header input[type="text"]:focus,
      html.ady-redesign .b-compose .b-header .input-block-level:focus {
        border-bottom-color: var(--ady-navy) !important;
        box-shadow: none !important;
      }
      html.ady-redesign .b-compose .b-header a.g-ui-link,
      html.ady-redesign .b-compose .b-header .e-link {
        color: var(--ady-muted) !important;
        text-decoration: none !important;
        font-size: 12px !important;
      }
      html.ady-redesign .b-compose .b-header a.g-ui-link:hover,
      html.ady-redesign .b-compose .b-header .e-link:hover {
        color: var(--ady-navy) !important;
      }
      /* Mail.ru-style square attachment cards */
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments {
        background: var(--ady-paper) !important;
        padding: 10px 16px !important;
        max-height: min(210px, 32vh) !important;
      }
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments .attachmentList {
        display: flex !important;
        flex-wrap: wrap !important;
        gap: 10px !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments .attachmentItem {
        position: relative !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        width: 98px !important;
        min-width: 98px !important;
        max-width: 98px !important;
        height: 98px !important;
        margin: 0 !important;
        padding: 8px 6px 6px !important;
        border: 1px solid var(--ady-line-strong) !important;
        border-radius: 10px !important;
        background: var(--ady-paper-strong) !important;
        box-sizing: border-box !important;
        overflow: hidden !important;
        transition: border-color 140ms ease, transform 120ms ease !important;
      }
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments .attachmentItem:hover {
        border-color: var(--ady-navy) !important;
      }
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments .attachmentNameParent {
        order: -1 !important;
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 0 6px !important;
        padding: 0 22px 0 0 !important;
        background: transparent !important;
        font-size: 11px !important;
        line-height: 1.25 !important;
        font-weight: 500 !important;
        color: var(--ady-ink) !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments .attachmentNameParent > div {
        background: transparent !important;
        color: inherit !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
      }
      html.ady-redesign .b-compose .attachmentItem[draggable="true"] {
        cursor: grab !important;
      }
      html.ady-redesign .b-compose .attachmentItem.ady-dragging {
        opacity: 0.45 !important;
        cursor: grabbing !important;
      }
      html.ady-redesign .b-compose .attachmentItem.ady-drag-over {
        border-color: #3B82F6 !important;
        box-shadow: -3px 0 0 #3B82F6 !important;
      }
      html.ady-redesign .b-compose .attachmentItem.ady-decorated .attachmentIconParent {
        width: 42px !important;
        height: 48px !important;
        margin: 0 auto !important;
      }
      html.ady-redesign .b-compose .attachmentItem.ady-decorated .attachmentIconParent [class^="ady-ftype-"] {
        width: 34px !important;
        height: 42px !important;
      }
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments .attachmentItem .remove-attachment,
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments .attachmentItem .e-remove,
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments .attachmentItem .close,
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments .attachmentItem .icon-remove {
        position: absolute !important;
        top: 4px !important;
        right: 4px !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 20px !important;
        height: 20px !important;
        border-radius: 50% !important;
        background: rgba(15, 23, 42, .62) !important;
        color: #FFFFFF !important;
        opacity: .9 !important;
        cursor: pointer !important;
        text-shadow: none !important;
        z-index: 3 !important;
      }
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments .attachmentItem .close:hover,
      html.ady-redesign .b-compose .attachmentAreaParent.ady-compose-inline-attachments .attachmentItem .icon-remove:hover {
        background: #DC2626 !important;
        opacity: 1 !important;
      }
      html.ady-redesign .ady-compose-attach-summary {
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
        margin-top: 8px !important;
        font-size: 12px !important;
        color: var(--ady-muted) !important;
      }
      html.ady-redesign .ady-compose-attach-clear {
        padding: 0 !important;
        border: 0 !important;
        background: transparent !important;
        color: var(--ady-muted) !important;
        font-size: 12px !important;
        text-decoration: underline !important;
        cursor: pointer !important;
      }
      html.ady-redesign .ady-compose-attach-clear:hover {
        color: #DC2626 !important;
      }
      /* Clean CKEditor toolbar (both inline inside .b-compose and floating cke_float in body) */
      html.ady-redesign .b-compose .cke_top,
      html.ady-redesign .cke_float .cke_top {
        background: var(--ady-paper) !important;
        border: 0 !important;
        border-bottom: 1px solid var(--ady-line) !important;
        box-shadow: none !important;
        padding: 6px 12px !important;
      }
      html.ady-redesign .cke_float {
        border: 1px solid var(--ady-line-strong) !important;
        border-radius: 10px !important;
        box-shadow: 0 10px 28px rgba(15, 23, 42, .14) !important;
        overflow: hidden !important;
      }
      html.ady-redesign .b-compose .cke_toolgroup,
      html.ady-redesign .cke_float .cke_toolgroup {
        border: 0 !important;
        background: transparent !important;
        box-shadow: none !important;
        margin: 0 4px 0 0 !important;
        padding: 0 4px 0 0 !important;
        border-right: 1px solid var(--ady-line) !important;
        border-radius: 0 !important;
      }
      html.ady-redesign .b-compose .cke_toolgroup:last-child,
      html.ady-redesign .cke_float .cke_toolgroup:last-child {
        border-right: 0 !important;
      }
      html.ady-redesign .b-compose .cke_combo_button,
      html.ady-redesign .cke_float .cke_combo_button {
        border: 1px solid transparent !important;
        border-radius: 6px !important;
        background: transparent !important;
        box-shadow: none !important;
      }
      html.ady-redesign .b-compose .cke_combo_button:hover,
      html.ady-redesign .cke_float .cke_combo_button:hover {
        background: var(--ady-blue-soft) !important;
        border-color: transparent !important;
      }
      html.ady-redesign .b-compose a.cke_button,
      html.ady-redesign .cke_float a.cke_button {
        border: 1px solid transparent !important;
        border-radius: 6px !important;
        box-sizing: border-box !important;
        transition: background 120ms ease !important;
      }
      html.ady-redesign .b-compose a.cke_button:hover,
      html.ady-redesign .b-compose a.cke_button_on,
      html.ady-redesign .cke_float a.cke_button:hover,
      html.ady-redesign .cke_float a.cke_button_on {
        background: var(--ady-blue-soft) !important;
        border: 1px solid transparent !important;
        box-shadow: none !important;
      }

      /* Modern centered confirmation dialog (.b-ask-content) */
      html.ady-redesign .modal.b-ask-content {
        position: fixed !important;
        top: 50% !important;
        left: 50% !important;
        right: auto !important;
        bottom: auto !important;
        width: min(390px, calc(100vw - 32px)) !important;
        margin: 0 !important;
        transform: translate(-50%, -50%) !important;
        border: 1px solid var(--ady-line-strong) !important;
        border-radius: 14px !important;
        background: var(--ady-paper-strong) !important;
        color: var(--ady-ink) !important;
        box-shadow: 0 24px 64px rgba(15, 23, 42, .26) !important;
        overflow: hidden !important;
      }
      html.ady-redesign .modal.b-ask-content .modal-body {
        padding: 24px 22px 20px !important;
        text-align: center !important;
        font-size: 14.5px !important;
        line-height: 1.45 !important;
        font-weight: 500 !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign .modal.b-ask-content .modal-body br {
        display: none !important;
      }
      html.ady-redesign .modal.b-ask-content .modal-footer {
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 10px !important;
        padding: 14px 22px 16px !important;
        border-top: 1px solid var(--ady-line) !important;
        background: var(--ady-paper) !important;
        box-shadow: none !important;
        text-align: center !important;
      }
      html.ady-redesign .modal.b-ask-content .modal-footer .btn {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 6px !important;
        height: 36px !important;
        min-width: 96px !important;
        margin: 0 !important;
        padding: 0 18px !important;
        border-radius: 9px !important;
        font-size: 13px !important;
        font-weight: 600 !important;
        line-height: 1 !important;
        text-shadow: none !important;
        box-shadow: none !important;
        outline: none !important;
        cursor: pointer !important;
        transition: background 140ms ease, border-color 140ms ease, color 140ms ease, transform 120ms ease !important;
      }
      html.ady-redesign .modal.b-ask-content .modal-footer .btn:active {
        transform: scale(.97) !important;
      }
      html.ady-redesign .modal.b-ask-content .modal-footer .btn.buttonYes {
        border: 1px solid #2563EB !important;
        background: #2563EB !important;
        color: #FFFFFF !important;
      }
      html.ady-redesign .modal.b-ask-content .modal-footer .btn.buttonYes:hover {
        border-color: #1D4ED8 !important;
        background: #1D4ED8 !important;
      }
      html.ady-redesign .modal.b-ask-content .modal-footer .btn.buttonYes:focus-visible {
        box-shadow: 0 0 0 3px rgba(37, 99, 235, .28) !important;
      }
      html.ady-redesign .modal.b-ask-content .modal-footer .btn.buttonNo {
        border: 1px solid var(--ady-line-strong) !important;
        background: var(--ady-paper-strong) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign .modal.b-ask-content .modal-footer .btn.buttonNo:hover {
        border-color: var(--ady-navy) !important;
        background: var(--ady-blue-soft) !important;
        color: var(--ady-navy) !important;
      }
      html.ady-redesign .modal.b-ask-content .modal-footer .btn i {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 15px !important;
        height: 15px !important;
        margin: 0 !important;
        background: transparent !important;
        background-image: none !important;
      }
      html.ady-redesign .modal.b-ask-content .modal-footer .btn svg {
        width: 15px !important;
        height: 15px !important;
        stroke: currentColor !important;
        stroke-width: 2.1 !important;
        fill: none !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }

      /* Modern account system dropdown (#rl-right .RL-SystemDropDown .g-ui-menu) */
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu.dropdown-menu {
        min-width: 260px !important;
        max-width: 310px !important;
        margin: 8px 0 0 !important;
        padding: 6px !important;
        border: 1px solid var(--ady-line, #E2E8F0) !important;
        border-radius: 14px !important;
        background: var(--ady-paper-strong, #FFFFFF) !important;
        box-shadow: 0 18px 42px rgba(15, 23, 42, .14), 0 3px 10px rgba(15, 23, 42, .06) !important;
        overflow: hidden !important;
        transform-origin: top right !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SystemDropDown .g-ui-menu.dropdown-menu {
        background: var(--ady-paper-strong) !important;
        border-color: var(--ady-line-strong) !important;
        box-shadow: 0 18px 42px rgba(0, 0, 0, .48), 0 3px 10px rgba(0, 0, 0, .28) !important;
      }
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu > li.divider {
        height: 1px !important;
        margin: 6px 8px !important;
        padding: 0 !important;
        background: var(--ady-line, #E2E8F0) !important;
        border: 0 !important;
        overflow: hidden !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SystemDropDown .g-ui-menu > li.divider {
        background: var(--ady-line) !important;
      }
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.e-link.menuitem {
        display: flex !important;
        align-items: center !important;
        gap: 10px !important;
        margin: 1px 0 !important;
        padding: 9px 11px !important;
        border-radius: 9px !important;
        background: transparent !important;
        background-image: none !important;
        color: var(--ady-ink, #0F172A) !important;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
        font-size: 13px !important;
        font-weight: 500 !important;
        line-height: 1.3 !important;
        text-decoration: none !important;
        text-shadow: none !important;
        transition: background 140ms ease, color 140ms ease !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.e-link.menuitem {
        color: #E2E8F0 !important;
      }
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.e-link.menuitem:hover,
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.e-link.menuitem:focus {
        background: rgba(15, 23, 42, .055) !important;
        background-image: none !important;
        color: var(--ady-ink, #0F172A) !important;
        outline: none !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.e-link.menuitem:hover,
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.e-link.menuitem:focus {
        background: rgba(255, 255, 255, .08) !important;
        color: #F8FAFC !important;
      }
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.e-link.menuitem i {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 18px !important;
        height: 18px !important;
        flex: 0 0 18px !important;
        margin: 0 !important;
        color: var(--ady-ink-soft, #64748B) !important;
        background: transparent !important;
        background-image: none !important;
        opacity: 1 !important;
        transition: color 140ms ease, background 140ms ease !important;
      }
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.e-link.menuitem i.icon-user {
        display: none !important;
      }
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.e-link.menuitem i svg.ady-inline-icon {
        width: 16px !important;
        height: 16px !important;
        stroke: currentColor !important;
        stroke-width: 1.9 !important;
        fill: none !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }
      /* Account header row */
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.account-item {
        padding: 10px 11px !important;
        border-radius: 10px !important;
        background: rgba(37, 99, 235, .055) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.account-item {
        background: rgba(255, 255, 255, .07) !important;
      }
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.account-item:hover,
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.account-item:focus {
        background: rgba(37, 99, 235, .1) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.account-item:hover,
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.account-item:focus {
        background: rgba(255, 255, 255, .11) !important;
      }
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.account-item > i.icon-ok {
        width: 30px !important;
        height: 30px !important;
        flex: 0 0 30px !important;
        border-radius: 50% !important;
        background: #DBEAFE !important;
        color: #2563EB !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.account-item > i.icon-ok {
        background: rgba(59, 130, 246, .25) !important;
        color: #93C5FD !important;
      }
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.account-item > i.icon-ok svg.ady-inline-icon {
        width: 16px !important;
        height: 16px !important;
        stroke-width: 2 !important;
      }
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.account-item .email-title {
        flex: 1 1 auto !important;
        min-width: 0 !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
        font-size: 13px !important;
        font-weight: 600 !important;
        color: var(--ady-ink, #0F172A) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.account-item .email-title {
        color: #F8FAFC !important;
      }
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.account-item.current::after {
        content: '' !important;
        width: 16px !important;
        height: 16px !important;
        flex: 0 0 16px !important;
        background-color: #2563EB !important;
        -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E") center / contain no-repeat !important;
        mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E") center / contain no-repeat !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a.account-item.current::after {
        background-color: #60A5FA !important;
      }
      /* Logout subtle danger accent */
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a[data-bind*="logoutClick"]:hover,
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a[data-bind*="logoutClick"]:focus {
        background: #FEF2F2 !important;
        color: #DC2626 !important;
      }
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a[data-bind*="logoutClick"]:hover i,
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a[data-bind*="logoutClick"]:focus i {
        color: #DC2626 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a[data-bind*="logoutClick"]:hover,
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a[data-bind*="logoutClick"]:focus {
        background: rgba(239, 68, 68, .16) !important;
        color: #FCA5A5 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a[data-bind*="logoutClick"]:hover i,
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SystemDropDown .g-ui-menu > li.e-item > a[data-bind*="logoutClick"]:focus i {
        color: #FCA5A5 !important;
      }
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu .ady-notify-pill {
        margin-left: auto !important;
        padding: 2px 7px !important;
        border-radius: 999px !important;
        font-size: 11px !important;
        font-weight: 600 !important;
        line-height: 1.3 !important;
        background: rgba(100, 116, 139, .14) !important;
        color: var(--ady-ink-soft, #64748B) !important;
      }
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu .ady-notify-pill.is-on {
        background: rgba(37, 99, 235, .14) !important;
        color: #1D4ED8 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SystemDropDown .g-ui-menu .ady-notify-pill.is-on {
        background: rgba(59, 130, 246, .25) !important;
        color: #93C5FD !important;
      }
      /* Segmented theme switcher in account menu */
      html.ady-redesign #rl-right .RL-SystemDropDown .g-ui-menu li.ady-theme-switcher-item {
        padding: 4px 4px 2px !important;
        list-style: none !important;
      }
      html.ady-redesign .ady-theme-seg {
        display: grid !important;
        grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
        gap: 3px !important;
        padding: 3px !important;
        border-radius: 10px !important;
        background: rgba(15, 23, 42, .06) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-theme-seg {
        background: rgba(255, 255, 255, .07) !important;
      }
      html.ady-redesign .ady-theme-seg-btn {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 5px !important;
        height: 30px !important;
        padding: 0 8px !important;
        border: 0 !important;
        border-radius: 7px !important;
        background: transparent !important;
        color: var(--ady-ink-soft, #64748B) !important;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
        font-size: 11.5px !important;
        font-weight: 600 !important;
        cursor: pointer !important;
        transition: background 140ms ease, color 140ms ease, box-shadow 140ms ease !important;
      }
      html.ady-redesign .ady-theme-seg-btn:hover {
        color: var(--ady-ink, #0F172A) !important;
      }
      html.ady-redesign .ady-theme-seg-btn.is-active {
        background: var(--ady-paper-strong, #FFFFFF) !important;
        color: var(--ady-ink, #0F172A) !important;
        box-shadow: 0 1px 3px rgba(15, 23, 42, .12) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-theme-seg-btn.is-active {
        background: rgba(255, 255, 255, .12) !important;
        color: var(--ady-ink) !important;
        box-shadow: 0 1px 3px rgba(0, 0, 0, .35) !important;
      }
      html.ady-redesign .ady-theme-seg-btn svg {
        width: 14px !important;
        height: 14px !important;
        stroke: currentColor !important;
        stroke-width: 1.9 !important;
        fill: none !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
        flex: 0 0 14px !important;
      }

      /* ===== Comprehensive dark theme surface overrides (Approach A: soft light paper body) ===== */
      html.ady-redesign[data-ady-theme="dark"] #rl-left {
        background: var(--ady-navy-deep) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageList {
        background: var(--ady-paper) !important;
        border-right-color: var(--ady-line) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left > div > div.toolbar,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageList > .b-toolbar,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageView > .top-toolbar,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageView .b-message-view-header,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right > .b-view-content-wrapper {
        background: var(--ady-paper) !important;
        border-color: var(--ady-line) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left input.inputSearch,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .b-search input {
        background: var(--ady-panel) !important;
        border-color: var(--ady-line-strong) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .second-toolbar,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .b-search {
        background: var(--ady-paper) !important;
        border-color: var(--ady-line) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .mainDelimiter,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .b-message-list-wrapper > .mainDelimiter,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .b-toolbar + .mainDelimiter {
        background: var(--ady-line) !important;
        border-color: var(--ady-line) !important;
        border-top-color: var(--ady-line) !important;
        border-bottom-color: var(--ady-line) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .buttonMoreSearch {
        background: var(--ady-panel) !important;
        border-color: var(--ady-line-strong) !important;
        color: var(--ady-muted) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .buttonMoreSearch .caret {
        border-top-color: var(--ady-muted) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-left .b-toolbar {
        height: 58px !important;
        padding: 0 12px !important;
        background: var(--ady-navy-deep) !important;
        border-bottom: 1px solid var(--ady-line) !important;
        border-radius: 0 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-left .b-footer {
        background: var(--ady-navy-deep) !important;
        border-top: 1px solid var(--ady-line) !important;
        border-radius: 0 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left > div > div.b-message-list-wrapper > div.b-footer.thm-message-list-bottom-toolbar {
        background: var(--ady-paper) !important;
        border-top: 1px solid var(--ady-line) !important;
        border-radius: 0 !important;
        color: var(--ady-muted) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left input.inputSearch::placeholder {
        color: var(--ady-muted) !important;
      }
      /* Unified top bar background + clean folder icon stroke */
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageList > .toolbar,
      html.ady-redesign[data-ady-theme="dark"] #rl-right > .RL-SystemDropDown,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .top-toolbar {
        background: var(--ady-paper) !important;
        border-bottom-color: var(--ady-line) !important;
      }
      html.ady-redesign #rl-sub-left .buttonMove svg,
      html.ady-redesign #rl-sub-left .buttonMove svg * {
        fill: none !important;
        stroke: currentColor !important;
        stroke-width: 1.85 !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }
      /* Rethought Unread vs Selected distinction (Gmail / Apple Mail / Fastmail pattern) */
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem {
        position: relative !important;
        background: var(--ady-paper) !important;
        border: 0 !important;
        border-bottom: 1px solid var(--ady-line) !important;
        border-radius: 0 !important;
        box-shadow: none !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem > .sidebarParent,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem > .wrapper {
        background: transparent !important;
        border: 0 !important;
        box-shadow: none !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem:hover {
        background: rgba(148, 163, 184, .06) !important;
      }
      /* Unread: crisp 6px blue dot cleanly left of checkbox, NO overlap */
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem {
        padding-left: 18px !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem.unseen::before {
        content: '' !important;
        position: absolute !important;
        left: 5px !important;
        top: 50% !important;
        transform: translateY(-50%) !important;
        width: 6px !important;
        height: 6px !important;
        border-radius: 50% !important;
        background: #3B82F6 !important;
        box-shadow: 0 0 6px rgba(59, 130, 246, .55) !important;
        pointer-events: none !important;
        z-index: 2 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem.unseen .sender,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem.unseen .subject,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem.unseen .subject-prefix,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem.unseen .subject-suffix {
        color: #F8FAFC !important;
        font-weight: 700 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem.unseen .date {
        color: #60A5FA !important;
        font-weight: 600 !important;
      }
      /* Read & unselected: calm muted hierarchy */
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem:not(.unseen):not(.selected) .sender,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem:not(.unseen):not(.selected) .subject,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem:not(.unseen):not(.selected) .subject-prefix,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem:not(.unseen):not(.selected) .subject-suffix {
        color: #CBD5E1 !important;
        font-weight: 400 !important;
      }
      /* Selected / active: soft tinted surface highlight, no heavy stripe */
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem.selected,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem.selected:hover {
        background: rgba(96, 165, 250, .14) !important;
        border-bottom-color: rgba(96, 165, 250, .24) !important;
        box-shadow: none !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem.selected > .sidebarParent,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem.selected > .wrapper {
        background: transparent !important;
        border: 0 !important;
        box-shadow: none !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem .sender,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem .subject,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem .subject-prefix,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem .subject-suffix {
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem .date,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem .preview,
      html.ady-redesign[data-ady-theme="dark"] .ady-list-status {
        color: var(--ady-muted) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left > div > div.toolbar .btn,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageView > .top-toolbar .btn {
        background: transparent !important;
        color: var(--ady-ink-soft) !important;
        border-color: transparent !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left > div > div.toolbar .btn:hover,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageView > .top-toolbar .btn:hover {
        background: rgba(255, 255, 255, .08) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .accountPlace {
        background: var(--ady-paper-strong) !important;
        border-color: var(--ady-line-strong) !important;
        color: var(--ady-ink-soft) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .accountPlace:hover {
        background: var(--ady-panel) !important;
        border-color: var(--ady-navy) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageView,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .b-message-view-wrapper,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .b-footer {
        background: var(--ady-paper) !important;
        border-color: var(--ady-line) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .message-fixed-button-toolbar {
        background: rgba(22, 27, 38, .92) !important;
        border-color: var(--ady-line) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .message-fixed-button-toolbar .btn {
        color: var(--ady-ink-soft) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .message-fixed-button-toolbar .btn:hover {
        background: rgba(255, 255, 255, .08) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .message-fixed-button-toolbar .caret {
        border-top-color: var(--ady-ink-soft) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right ul[aria-labelledby="more-view-dropdown-id"] div {
        background: transparent !important;
      }
      /* Modern Edit Draft button (.buttonEdit) */
      html.ady-redesign #rl-sub-right a.btn.buttonEdit,
      html.ady-redesign #rl-sub-right a.btn.btn-success.buttonEdit {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 34px !important;
        height: 32px !important;
        padding: 0 !important;
        border: 1px solid #2563EB !important;
        border-radius: 8px !important;
        background: #2563EB !important;
        background-image: none !important;
        color: #FFFFFF !important;
        box-shadow: 0 2px 6px rgba(37, 99, 235, .28) !important;
        text-shadow: none !important;
        transition: background 140ms ease, border-color 140ms ease !important;
      }
      html.ady-redesign #rl-sub-right a.btn.buttonEdit:hover,
      html.ady-redesign #rl-sub-right a.btn.btn-success.buttonEdit:hover {
        background: #1D4ED8 !important;
        border-color: #1D4ED8 !important;
      }
      html.ady-redesign #rl-sub-right a.btn.buttonEdit i {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 15px !important;
        height: 15px !important;
        margin: 0 !important;
        background: transparent !important;
        background-image: none !important;
      }
      html.ady-redesign #rl-sub-right a.btn.buttonEdit svg {
        width: 15px !important;
        height: 15px !important;
        stroke: currentColor !important;
        stroke-width: 2 !important;
        fill: none !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageView .subject,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageView .sender,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageView .emails,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageView .infoParent {
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageItemHeader {
        background: var(--ady-paper-strong) !important;
        border-color: var(--ady-line) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageItemHeader .informationFull {
        background: var(--ady-panel) !important;
        border-color: var(--ady-line-strong) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageItemHeader img.fromPic {
        background: var(--ady-panel) !important;
        border-color: var(--ady-line-strong) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageItemHeader button.close,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageItemHeader button.close.command {
        color: var(--ady-ink-soft) !important;
        text-shadow: none !important;
        opacity: .85 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageItemHeader button.close:hover {
        color: var(--ady-ink) !important;
        opacity: 1 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .attachmentsPlace {
        background: var(--ady-paper-strong) !important;
        border-color: var(--ady-line) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .attachmentsPlace .attachmentItem {
        background: var(--ady-panel) !important;
        border: 1px solid var(--ady-line-strong) !important;
        border-radius: 10px !important;
        color: var(--ady-ink) !important;
        overflow: hidden !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .attachmentsPlace .attachmentNameParent {
        background: transparent !important;
        border: 0 !important;
        border-radius: 0 !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .attachmentsPlace .attachmentName {
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .attachmentsPlace .attachmentSize {
        color: var(--ady-muted) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-left .b-footer .buttonResize {
        border-color: var(--ady-line-strong) !important;
        color: var(--ady-ink-soft) !important;
      }
      /* Modern close button on open message header */
      html.ady-redesign #rl-sub-right .messageItemHeader button.close,
      html.ady-redesign #rl-sub-right .messageItemHeader button.close.command {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 30px !important;
        height: 30px !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        border-radius: 8px !important;
        background: transparent !important;
        color: var(--ady-muted, #64748B) !important;
        font-size: 0 !important;
        line-height: 1 !important;
        text-shadow: none !important;
        opacity: 1 !important;
        transition: background 140ms ease, color 140ms ease !important;
      }
      html.ady-redesign #rl-sub-right .messageItemHeader button.close:hover {
        background: rgba(15, 23, 42, .07) !important;
        color: var(--ady-ink, #0F172A) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageItemHeader button.close:hover {
        background: rgba(148, 163, 184, .18) !important;
        color: var(--ady-ink, #F1F5F9) !important;
      }
      html.ady-redesign #rl-sub-right .messageItemHeader button.close svg {
        width: 16px !important;
        height: 16px !important;
        stroke: currentColor !important;
        stroke-width: 2 !important;
        fill: none !important;
        stroke-linecap: round !important;
      }
      /* ===== Mail.ru-inspired unified reader pane (#rl-sub-right .messageView) ===== */
      html.ady-redesign #rl-sub-right .b-message-view-wrapper {
        background: var(--ady-paper-strong) !important;
      }
      html.ady-redesign #rl-sub-right .messageItemHeader {
        padding: 20px 28px 16px !important;
        margin: 0 !important;
        border: 0 !important;
        border-bottom: 1px solid var(--ady-line) !important;
        border-radius: 0 !important;
        background: var(--ady-paper-strong) !important;
        box-shadow: none !important;
      }
      html.ady-redesign #rl-sub-right .messageItemHeader .subjectParent {
        display: flex !important;
        align-items: center !important;
        gap: 10px !important;
        margin: 0 0 16px !important;
        padding: 0 !important;
        line-height: 1.3 !important;
      }
      html.ady-redesign #rl-sub-right .messageItemHeader .subjectParent .subject {
        flex: 1 1 auto !important;
        min-width: 0 !important;
        font-size: 19px !important;
        font-weight: 700 !important;
        letter-spacing: -0.015em !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign #rl-sub-right .messageItemHeader .subjectParent button.close {
        order: 10 !important;
        flex: 0 0 32px !important;
        width: 32px !important;
        height: 32px !important;
        margin: 0 0 0 auto !important;
      }
      html.ady-redesign #rl-sub-right .messageItemHeader .infoParent,
      html.ady-redesign #rl-sub-right .messageItemHeader .flagParent {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 28px !important;
        height: 28px !important;
        flex: 0 0 28px !important;
        border-radius: 8px !important;
        cursor: pointer !important;
        transition: background 140ms ease, color 140ms ease !important;
      }
      html.ady-redesign #rl-sub-right .messageItemHeader .infoParent:hover,
      html.ady-redesign #rl-sub-right .messageItemHeader .flagParent:hover {
        background: rgba(148, 163, 184, .14) !important;
      }
      html.ady-redesign #rl-sub-right .messageItemHeader .infoParent i,
      html.ady-redesign #rl-sub-right .messageItemHeader .flagParent i {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 17px !important;
        height: 17px !important;
        padding: 0 !important;
        margin: 0 !important;
        background: transparent !important;
        background-image: none !important;
        color: var(--ady-muted) !important;
      }
      html.ady-redesign #rl-sub-right .messageItemHeader .infoParent svg,
      html.ady-redesign #rl-sub-right .messageItemHeader .flagParent svg {
        width: 17px !important;
        height: 17px !important;
        fill: none !important;
        stroke: currentColor !important;
        stroke-width: 1.85 !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }
      html.ady-redesign #rl-sub-right .messageItemHeader .flagParent i.flagOn {
        color: #F59E0B !important;
      }
      html.ady-redesign #rl-sub-right .messageItemHeader .flagParent i.flagOn svg {
        fill: #F59E0B !important;
        stroke: #F59E0B !important;
      }
      html.ady-redesign #rl-sub-right .messageItemHeader .informationShort a {
        text-decoration: none !important;
        color: var(--ady-navy) !important;
        font-weight: 500 !important;
      }
      html.ady-redesign #rl-sub-right .messageItemHeader .informationShort a:hover {
        text-decoration: underline !important;
      }
      html.ady-redesign #rl-sub-right .messageItemHeader .date.moment {
        color: var(--ady-muted) !important;
        font-size: 12.5px !important;
      }
      html.ady-redesign #rl-sub-right .message-fixed-button-toolbar[style*="display: none"],
      html.ady-redesign #rl-sub-right .message-fixed-button-toolbar[style*="display:none"] {
        display: none !important;
      }
      html.ady-redesign #rl-sub-right .message-fixed-button-toolbar:not([style*="display: none"]):not([style*="display:none"]) {
        position: absolute !important;
        top: 66px !important;
        right: 28px !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 8px !important;
        padding: 0 !important;
        margin: 0 !important;
        border: 0 !important;
        border-radius: 10px !important;
        background: transparent !important;
        box-shadow: none !important;
        z-index: 5 !important;
      }
      html.ady-redesign #rl-sub-right .message-fixed-button-toolbar nobr,
      html.ady-redesign #rl-sub-right .message-fixed-button-toolbar .btn-group {
        display: inline-flex !important;
        align-items: center !important;
        gap: 8px !important;
        margin: 0 !important;
        padding: 0 !important;
        float: none !important;
        white-space: nowrap !important;
      }
      html.ady-redesign #rl-sub-right .message-fixed-button-toolbar .btn-group[style*="display: none"],
      html.ady-redesign #rl-sub-right .message-fixed-button-toolbar .btn[style*="display: none"] {
        display: none !important;
      }
      html.ady-redesign #rl-sub-right .message-fixed-button-toolbar .btn:not(.buttonEdit):not([style*="display: none"]) {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 34px !important;
        height: 32px !important;
        padding: 0 !important;
        margin: 0 !important;
        border: 1px solid var(--ady-line) !important;
        border-radius: 8px !important;
        background: var(--ady-panel) !important;
        color: var(--ady-ink-soft) !important;
        box-shadow: none !important;
        float: none !important;
        transition: background 140ms ease, color 140ms ease, border-color 140ms ease !important;
      }
      html.ady-redesign #rl-sub-right .message-fixed-button-toolbar .dropdown-menu {
        margin-top: 8px !important;
        right: 0 !important;
        left: auto !important;
      }
      html.ady-redesign #rl-sub-right .message-fixed-button-toolbar .btn:not(.buttonEdit):hover {
        background: var(--ady-line) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign #rl-sub-right .message-fixed-button-toolbar .btn.disabled {
        opacity: .42 !important;
      }
      html.ady-redesign #rl-sub-right .message-fixed-button-toolbar .btn i {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 16px !important;
        height: 16px !important;
        margin: 0 !important;
        background: transparent !important;
        background-image: none !important;
      }
      html.ady-redesign #rl-sub-right .message-fixed-button-toolbar .btn svg {
        width: 16px !important;
        height: 16px !important;
        fill: none !important;
        stroke: currentColor !important;
        stroke-width: 1.85 !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }
      html.ady-redesign #rl-sub-right .message-fixed-button-toolbar .buttonMore .caret {
        display: none !important;
      }
      html.ady-redesign #rl-sub-right .attachmentsPlace {
        width: auto !important;
        max-width: none !important;
        margin: 0 !important;
        padding: 14px 28px !important;
        border: 0 !important;
        border-bottom: 1px solid var(--ady-line) !important;
        border-radius: 0 !important;
        background: var(--ady-paper-strong) !important;
        box-shadow: none !important;
      }
      html.ady-redesign #rl-sub-right .attachmentsPlace .attachmentItem {
        border-radius: 10px !important;
        overflow: hidden !important;
        transition: border-color 140ms ease, background 140ms ease !important;
      }
      html.ady-redesign #rl-sub-right .attachmentsPlace .attachmentNameParent {
        border: 0 !important;
        border-radius: 0 !important;
        background: transparent !important;
      }
      /* Seamless spacious reading body (light & dark) */
      html.ady-redesign #rl-sub-right .messageView .bodyParent:not(.ady-empty-body),
      html.ady-redesign #rl-sub-right .messageView .b-text-part:not(.ady-empty-body) {
        background: var(--ady-paper-strong) !important;
        color: var(--ady-ink) !important;
        border: 0 !important;
        border-radius: 0 !important;
        padding: 22px 28px !important;
        margin: 0 !important;
        box-shadow: none !important;
        font-size: 14.5px !important;
        line-height: 1.65 !important;
      }
      /* Clean readable plain-text emails in both themes (no white monospace box) */
      html.ady-redesign #rl-sub-right .messageView .b-text-part.plain pre {
        background: transparent !important;
        color: inherit !important;
        border: 0 !important;
        padding: 0 !important;
        margin: 0 !important;
        font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif !important;
        font-size: 14.5px !important;
        line-height: 1.65 !important;
        white-space: pre-wrap !important;
        word-break: break-word !important;
      }
      /* Dark reading surface by default in dark theme (adaptive inline colors via JS) */
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageView .bodyParent:not(.ady-empty-body),
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageView .b-text-part:not(.ady-empty-body) {
        background: var(--ady-paper-strong) !important;
        color: var(--ady-ink) !important;
        border: 1px solid var(--ady-line) !important;
        border-radius: 10px !important;
        padding: 22px 26px !important;
        max-width: 860px !important;
        margin: 20px auto !important;
        box-shadow: none !important;
      }
      html.ady-redesign[data-ady-theme="dark"]:not(.ady-reader-force-light) #rl-sub-right .messageView [data-x-div-type="html"],
      html.ady-redesign[data-ady-theme="dark"]:not(.ady-reader-force-light) #rl-sub-right .messageView [data-x-div-type="body"],
      html.ady-redesign[data-ady-theme="dark"]:not(.ady-reader-force-light) #rl-sub-right .messageView [data-html-editor-font-wrapper="true"] {
        background: transparent !important;
        color: inherit !important;
      }
      html.ady-redesign[data-ady-theme="dark"]:not(.ady-reader-force-light) #rl-sub-right .messageView .b-text-part a {
        color: #60A5FA !important;
      }
      html.ady-redesign[data-ady-theme="dark"]:not(.ady-reader-force-light) #rl-sub-right .messageView .b-text-part blockquote {
        border-left: 2px solid #4B5563 !important;
        color: #A1A1AA !important;
      }
      html.ady-redesign[data-ady-theme="dark"]:not(.ady-reader-force-light) #rl-sub-right .messageView iframe {
        background: var(--ady-paper-strong) !important;
        border-radius: 10px !important;
        color-scheme: dark !important;
      }
      /* Optional original light paper sheet in dark theme (toggled from reader toolbar) */
      html.ady-redesign[data-ady-theme="dark"].ady-reader-force-light #rl-sub-right .messageView .bodyParent:not(.ady-empty-body),
      html.ady-redesign[data-ady-theme="dark"].ady-reader-force-light #rl-sub-right .messageView .b-text-part:not(.ady-empty-body) {
        background: #F1F5F9 !important;
        color: #0F172A !important;
      }
      html.ady-redesign[data-ady-theme="dark"].ady-reader-force-light #rl-sub-right .messageView [data-x-div-type="html"],
      html.ady-redesign[data-ady-theme="dark"].ady-reader-force-light #rl-sub-right .messageView [data-x-div-type="body"],
      html.ady-redesign[data-ady-theme="dark"].ady-reader-force-light #rl-sub-right .messageView [data-html-editor-font-wrapper="true"] {
        background: transparent !important;
      }
      html.ady-redesign[data-ady-theme="dark"].ady-reader-force-light #rl-sub-right .messageView .b-text-part a {
        color: #1D4ED8 !important;
      }
      html.ady-redesign[data-ady-theme="dark"].ady-reader-force-light #rl-sub-right .messageView .b-text-part blockquote {
        border-left-color: #CBD5E1 !important;
        color: #475569 !important;
      }
      html.ady-redesign[data-ady-theme="dark"].ady-reader-force-light #rl-sub-right .messageView iframe {
        background: #F1F5F9 !important;
        border-radius: 10px !important;
        color-scheme: light !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageView .bodyParent.ady-empty-body,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageView .b-text-part.ady-empty-body,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .messageView .b-text-part:empty {
        display: none !important;
      }
      /* Clean Gmail/Mail.ru-style quote expander pill */
      html.ady-redesign #rl-sub-right .messageView .rlBlockquoteSwitcher {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 32px !important;
        height: 18px !important;
        padding: 0 !important;
        margin: 10px 0 8px !important;
        border: 0 !important;
        border-radius: 999px !important;
        background: #E5E7EB !important;
        color: #475569 !important;
        cursor: pointer !important;
        vertical-align: middle !important;
        transition: background-color 0.15s ease, color 0.15s ease !important;
      }
      html.ady-redesign #rl-sub-right .messageView .rlBlockquoteSwitcher:hover {
        background: #D1D5DB !important;
        color: #1E293B !important;
      }
      html.ady-redesign[data-ady-theme="dark"]:not(.ady-reader-force-light) #rl-sub-right .messageView .rlBlockquoteSwitcher {
        background: #323336 !important;
        color: #B8BBC2 !important;
      }
      html.ady-redesign[data-ady-theme="dark"]:not(.ady-reader-force-light) #rl-sub-right .messageView .rlBlockquoteSwitcher:hover {
        background: #424348 !important;
        color: #F3F4F6 !important;
      }
      html.ady-redesign #rl-sub-right .messageView .rlBlockquoteSwitcher svg {
        width: 16px !important;
        height: 16px !important;
        display: block !important;
        pointer-events: none !important;
      }
      html.ady-redesign #rl-sub-right .messageView .rlBlockquoteSwitcher i {
        display: none !important;
      }
      /* Generic RainLoop dropdown menus */
      html.ady-redesign[data-ady-theme="dark"] .dropdown-menu,
      html.ady-redesign[data-ady-theme="dark"] .g-ui-menu {
        background: var(--ady-paper-strong) !important;
        border: 1px solid var(--ady-line-strong) !important;
        box-shadow: 0 16px 40px rgba(0, 0, 0, .48) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .dropdown-menu li,
      html.ady-redesign[data-ady-theme="dark"] .g-ui-menu li {
        background: transparent !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .dropdown-menu li > a,
      html.ady-redesign[data-ady-theme="dark"] .dropdown-menu li.e-item > a.e-link.menuitem,
      html.ady-redesign[data-ady-theme="dark"] .g-ui-menu li.e-item > a.e-link.menuitem {
        background: transparent !important;
        background-image: none !important;
        color: var(--ady-ink-soft) !important;
        text-shadow: none !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .dropdown-menu li > a:hover,
      html.ady-redesign[data-ady-theme="dark"] .dropdown-menu li > a:focus,
      html.ady-redesign[data-ady-theme="dark"] .dropdown-menu li.e-item > a.e-link.menuitem:hover,
      html.ady-redesign[data-ady-theme="dark"] .g-ui-menu li.e-item > a.e-link.menuitem:hover {
        background: rgba(255, 255, 255, .08) !important;
        background-image: none !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .dropdown-menu li.disabled > a,
      html.ady-redesign[data-ady-theme="dark"] .dropdown-menu li > a.disabled,
      html.ady-redesign[data-ady-theme="dark"] .g-ui-menu li.disabled > a.e-link.menuitem,
      html.ady-redesign[data-ady-theme="dark"] .g-ui-menu li > a.e-link.menuitem.disabled {
        color: rgba(148, 163, 184, .42) !important;
        background: transparent !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .dropdown-menu .divider,
      html.ady-redesign[data-ady-theme="dark"] .g-ui-menu .divider {
        height: 1px !important;
        margin: 5px 8px !important;
        background: var(--ady-line-strong) !important;
        border: 0 !important;
        border-top: 0 !important;
        border-bottom: 0 !important;
        overflow: hidden !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .dropdown-menu li > a i,
      html.ady-redesign[data-ady-theme="dark"] .g-ui-menu li > a i {
        color: inherit !important;
      }
      /* Compose modal & CKEditor chrome in dark mode */
      html.ady-redesign[data-ady-theme="dark"] .b-compose,
      html.ady-redesign[data-ady-theme="dark"] .b-compose > .modal-body,
      html.ady-redesign[data-ady-theme="dark"] .b-compose > .modal-header.b-header-toolbar,
      html.ady-redesign[data-ady-theme="dark"] .b-compose .b-header {
        background: var(--ady-paper-strong) !important;
        border-color: var(--ady-line) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .b-compose input[type="text"],
      html.ady-redesign[data-ady-theme="dark"] .b-compose .inputosaurus-container {
        background: var(--ady-paper-strong) !important;
        border-color: var(--ady-line) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .b-compose .b-header-toolbar .button-save,
      html.ady-redesign[data-ady-theme="dark"] .b-compose .b-header-toolbar .button-delete {
        background: var(--ady-panel) !important;
        border-color: var(--ady-line-strong) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .b-compose .cke_top,
      html.ady-redesign[data-ady-theme="dark"] .cke_float .cke_top {
        background: var(--ady-panel) !important;
        border-color: var(--ady-line) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .b-compose .cke_editable,
      html.ady-redesign[data-ady-theme="dark"] .b-compose iframe.cke_wysiwyg_frame {
        background: #EEF1F6 !important;
        color: #0F172A !important;
      }
      /* Confirmation modal & storage cleaner dark mode */
      html.ady-redesign[data-ady-theme="dark"] .modal,
      html.ady-redesign[data-ady-theme="dark"] .modal .modal-header,
      html.ady-redesign[data-ady-theme="dark"] .modal .modal-body,
      html.ady-redesign[data-ady-theme="dark"] .modal.b-ask-content,
      html.ady-redesign[data-ady-theme="dark"] .ady-storage-modal {
        background: var(--ady-paper-strong) !important;
        border-color: var(--ady-line-strong) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .modal .modal-header .close {
        color: var(--ady-ink-soft) !important;
        text-shadow: none !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .modal .modal-footer {
        background: var(--ady-paper) !important;
        border-color: var(--ady-line) !important;
        color: var(--ady-ink) !important;
        box-shadow: none !important;
      }

      /* Modern advanced search modal (.modal.b-advanced-search-content) */
      html.ady-redesign .modal.b-advanced-search-content {
        position: fixed !important;
        top: 50% !important;
        left: 50% !important;
        right: auto !important;
        bottom: auto !important;
        transform: translate(-50%, -50%) !important;
        width: min(620px, calc(100vw - 32px)) !important;
        max-width: calc(100vw - 32px) !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 1px solid var(--ady-line-strong, #CBD5E1) !important;
        border-radius: 16px !important;
        background: var(--ady-paper-strong, #FFFFFF) !important;
        color: var(--ady-ink, #0F172A) !important;
        box-shadow: 0 24px 64px rgba(15, 23, 42, .22), 0 4px 16px rgba(15, 23, 42, .08) !important;
        overflow: hidden !important;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .modal.b-advanced-search-content {
        box-shadow: 0 24px 64px rgba(0, 0, 0, .55) !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .modal-header {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        padding: 16px 20px !important;
        border-bottom: 1px solid var(--ady-line, #E5E7EB) !important;
        background: var(--ady-paper-strong, #FFFFFF) !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .modal-header h3 {
        margin: 0 !important;
        font-size: 16px !important;
        font-weight: 700 !important;
        line-height: 1.3 !important;
        color: var(--ady-ink, #0F172A) !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .modal-header .close {
        order: 2 !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 30px !important;
        height: 30px !important;
        margin: 0 !important;
        padding: 0 !important;
        border-radius: 8px !important;
        font-size: 20px !important;
        line-height: 1 !important;
        color: var(--ady-muted, #64748B) !important;
        text-shadow: none !important;
        opacity: 1 !important;
        transition: background 140ms ease, color 140ms ease !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .modal-header .close:hover {
        background: rgba(148, 163, 184, .16) !important;
        color: var(--ady-ink, #0F172A) !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .modal-body {
        padding: 20px !important;
        max-height: calc(100vh - 180px) !important;
        overflow-y: auto !important;
        background: var(--ady-paper-strong, #FFFFFF) !important;
        color: var(--ady-ink, #0F172A) !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .modal-body > br {
        display: none !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .form-horizontal {
        margin: 0 !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .form-horizontal > .row::before,
      html.ady-redesign .modal.b-advanced-search-content .form-horizontal > .row::after {
        display: none !important;
        content: none !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .form-horizontal > .row {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        align-items: start !important;
        gap: 16px 24px !important;
        margin: 0 !important;
      }
      @media (max-width: 580px) {
        html.ady-redesign .modal.b-advanced-search-content .form-horizontal > .row {
          grid-template-columns: 1fr !important;
        }
      }
      html.ady-redesign .modal.b-advanced-search-content .form-horizontal .span4 {
        width: auto !important;
        float: none !important;
        margin: 0 !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 12px !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .control-group {
        margin: 0 !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 5px !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .control-label {
        float: none !important;
        width: auto !important;
        padding: 0 !important;
        margin: 0 !important;
        text-align: left !important;
        font-size: 12px !important;
        font-weight: 600 !important;
        color: var(--ady-ink-soft, #475569) !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .control-label:empty {
        display: none !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .controls {
        margin: 0 !important;
      }
      html.ady-redesign .modal.b-advanced-search-content input.uiInput,
      html.ady-redesign .modal.b-advanced-search-content .e-select,
      html.ady-redesign .modal.b-advanced-search-content .e-select select {
        width: 100% !important;
        height: 36px !important;
        margin: 0 !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign .modal.b-advanced-search-content input.uiInput,
      html.ady-redesign .modal.b-advanced-search-content .e-select select {
        padding: 0 11px !important;
        border: 1px solid var(--ady-line-strong, #CBD5E1) !important;
        border-radius: 9px !important;
        background: var(--ady-panel, #F8FAFC) !important;
        color: var(--ady-ink, #0F172A) !important;
        font-size: 13px !important;
        box-shadow: none !important;
        outline: none !important;
        transition: border-color 140ms ease, box-shadow 140ms ease !important;
      }
      html.ady-redesign .modal.b-advanced-search-content input.uiInput:focus,
      html.ady-redesign .modal.b-advanced-search-content .e-select select:focus {
        border-color: var(--ady-navy, #2563EB) !important;
        box-shadow: 0 0 0 3px rgba(59, 130, 246, .18) !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .e-checkbox {
        display: inline-flex !important;
        align-items: center !important;
        gap: 8px !important;
        color: var(--ady-ink, #0F172A) !important;
        font-size: 13px !important;
        cursor: pointer !important;
        margin: 2px 0 !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .e-checkbox .i18n,
      html.ady-redesign .modal.b-advanced-search-content .e-checkbox span {
        color: var(--ady-ink, #0F172A) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .modal.b-advanced-search-content .e-checkbox .sub-checkbox.unchecked {
        border-color: var(--ady-line-strong, #475569) !important;
        background: var(--ady-panel) !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .modal-footer {
        display: flex !important;
        align-items: center !important;
        justify-content: flex-end !important;
        gap: 8px !important;
        padding: 13px 20px !important;
        border-top: 1px solid var(--ady-line, #E5E7EB) !important;
        background: var(--ady-paper, #F8FAFC) !important;
        box-shadow: none !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .modal-footer .btn {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 7px !important;
        height: 36px !important;
        padding: 0 18px !important;
        border: 1px solid #2563EB !important;
        border-radius: 9px !important;
        background: #2563EB !important;
        background-image: none !important;
        color: #FFFFFF !important;
        font-size: 13px !important;
        font-weight: 600 !important;
        text-shadow: none !important;
        box-shadow: 0 2px 8px rgba(37, 99, 235, .28) !important;
        cursor: pointer !important;
        transition: background 140ms ease, transform 120ms ease !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .modal-footer .btn:hover {
        background: #1D4ED8 !important;
        border-color: #1D4ED8 !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .modal-footer .btn i {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 15px !important;
        height: 15px !important;
        margin: 0 !important;
        background: transparent !important;
        background-image: none !important;
      }
      html.ady-redesign .modal.b-advanced-search-content .modal-footer .btn svg {
        width: 15px !important;
        height: 15px !important;
        stroke: currentColor !important;
        stroke-width: 2.1 !important;
        fill: none !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .modal.b-ask-content .modal-footer,
      html.ady-redesign[data-ady-theme="dark"] .ady-storage-head,
      html.ady-redesign[data-ady-theme="dark"] .ady-storage-footer {
        background: var(--ady-paper) !important;
        border-color: var(--ady-line) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-storage-table th,
      html.ady-redesign[data-ady-theme="dark"] .ady-storage-table td {
        border-color: var(--ady-line) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-storage-table tbody tr:hover {
        background: rgba(255, 255, 255, .04) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .ady-list-scroll::-webkit-scrollbar-thumb,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right::-webkit-scrollbar-thumb {
        background: rgba(148, 163, 184, .28) !important;
      }

      /* Hotkeys cheat-sheet modal (?) */
      html.ady-redesign .ady-hotkeys-backdrop {
        position: fixed !important;
        inset: 0 !important;
        z-index: 25000 !important;
        display: none !important;
        align-items: center !important;
        justify-content: center !important;
        padding: 20px !important;
        background: rgba(15, 23, 42, .42) !important;
        backdrop-filter: blur(4px) !important;
      }
      html.ady-redesign .ady-hotkeys-backdrop.is-open {
        display: flex !important;
      }
      html.ady-redesign .ady-hotkeys-modal {
        width: min(580px, calc(100vw - 32px)) !important;
        max-height: calc(100vh - 48px) !important;
        display: flex !important;
        flex-direction: column !important;
        border: 1px solid var(--ady-line, #E2E8F0) !important;
        border-radius: 16px !important;
        background: var(--ady-paper-strong, #FFFFFF) !important;
        color: var(--ady-ink, #0F172A) !important;
        box-shadow: 0 24px 64px rgba(15, 23, 42, .22), 0 4px 16px rgba(15, 23, 42, .08) !important;
        overflow: hidden !important;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
        animation: adyModalIn 180ms cubic-bezier(.16, 1, .3, 1) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-hotkeys-modal {
        background: #1E2433 !important;
        border-color: rgba(148, 163, 184, .2) !important;
        color: #E2E8F0 !important;
        box-shadow: 0 24px 64px rgba(0, 0, 0, .55) !important;
      }
      html.ady-redesign .ady-hotkeys-head {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 12px !important;
        padding: 16px 20px !important;
        border-bottom: 1px solid var(--ady-line, #E2E8F0) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-hotkeys-head {
        border-bottom-color: rgba(148, 163, 184, .18) !important;
      }
      html.ady-redesign .ady-hotkeys-title {
        margin: 0 !important;
        font-size: 16px !important;
        font-weight: 700 !important;
        color: inherit !important;
      }
      html.ady-redesign .ady-hotkeys-sub {
        margin: 2px 0 0 !important;
        font-size: 12px !important;
        color: var(--ady-ink-soft, #64748B) !important;
      }
      html.ady-redesign .ady-hotkeys-close {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 30px !important;
        height: 30px !important;
        padding: 0 !important;
        border: 0 !important;
        border-radius: 8px !important;
        background: transparent !important;
        color: var(--ady-ink-soft, #64748B) !important;
        cursor: pointer !important;
        transition: background 140ms ease, color 140ms ease !important;
      }
      html.ady-redesign .ady-hotkeys-close:hover {
        background: rgba(15, 23, 42, .07) !important;
        color: var(--ady-ink, #0F172A) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-hotkeys-close:hover {
        background: rgba(255, 255, 255, .1) !important;
        color: #F8FAFC !important;
      }
      html.ady-redesign .ady-hotkeys-close svg {
        width: 16px !important;
        height: 16px !important;
        stroke: currentColor !important;
        stroke-width: 2 !important;
        fill: none !important;
        stroke-linecap: round !important;
      }
      html.ady-redesign .ady-hotkeys-body {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 18px 24px !important;
        padding: 18px 20px 20px !important;
        overflow-y: auto !important;
      }
      @media (max-width: 560px) {
        html.ady-redesign .ady-hotkeys-body {
          grid-template-columns: 1fr !important;
        }
      }
      html.ady-redesign .ady-hotkeys-group-title {
        margin: 0 0 8px !important;
        font-size: 11px !important;
        font-weight: 700 !important;
        letter-spacing: .06em !important;
        text-transform: uppercase !important;
        color: var(--ady-ink-soft, #64748B) !important;
      }
      html.ady-redesign .ady-hotkeys-list {
        display: flex !important;
        flex-direction: column !important;
        gap: 6px !important;
      }
      html.ady-redesign .ady-hotkeys-row {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 10px !important;
        padding: 4px 0 !important;
        font-size: 13px !important;
        line-height: 1.3 !important;
      }
      html.ady-redesign .ady-hotkeys-keys {
        display: inline-flex !important;
        align-items: center !important;
        gap: 4px !important;
        flex: 0 0 auto !important;
      }
      html.ady-redesign .ady-hotkeys-keys kbd {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        min-width: 24px !important;
        height: 22px !important;
        padding: 0 6px !important;
        border: 1px solid var(--ady-line-strong, #CBD5E1) !important;
        border-bottom-width: 2px !important;
        border-radius: 6px !important;
        background: var(--ady-paper, #F8FAFC) !important;
        color: var(--ady-ink, #0F172A) !important;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace !important;
        font-size: 11px !important;
        font-weight: 600 !important;
        line-height: 1 !important;
        box-shadow: none !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-hotkeys-keys kbd {
        background: #0F172A !important;
        border-color: rgba(148, 163, 184, .32) !important;
        color: #E2E8F0 !important;
      }

      /* Compose templates modal */
      html.ady-redesign .ady-tpl-backdrop {
        position: fixed !important;
        inset: 0 !important;
        z-index: 26000 !important;
        display: none;
        align-items: center !important;
        justify-content: center !important;
        padding: 20px !important;
        background: rgba(15, 23, 42, .46) !important;
        backdrop-filter: blur(4px) !important;
      }
      html.ady-redesign .ady-tpl-backdrop.is-open {
        display: flex !important;
      }
      html.ady-redesign .ady-tpl-modal {
        width: min(760px, calc(100vw - 32px)) !important;
        height: min(560px, calc(100vh - 48px)) !important;
        display: flex !important;
        flex-direction: column !important;
        border: 1px solid var(--ady-line, #E2E8F0) !important;
        border-radius: 16px !important;
        background: var(--ady-paper-strong, #FFFFFF) !important;
        color: var(--ady-ink, #0F172A) !important;
        box-shadow: 0 24px 64px rgba(15, 23, 42, .24), 0 4px 16px rgba(15, 23, 42, .08) !important;
        overflow: hidden !important;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
        animation: adyModalIn 180ms cubic-bezier(.16, 1, .3, 1) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-tpl-modal {
        background: #1E2433 !important;
        border-color: rgba(148, 163, 184, .2) !important;
        color: #E2E8F0 !important;
      }
      html.ady-redesign .ady-tpl-head {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 12px !important;
        padding: 14px 18px !important;
        border-bottom: 1px solid var(--ady-line, #E2E8F0) !important;
        flex: 0 0 auto !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-tpl-head {
        border-bottom-color: rgba(148, 163, 184, .18) !important;
      }
      html.ady-redesign .ady-tpl-title {
        margin: 0 !important;
        font-size: 15px !important;
        font-weight: 700 !important;
        color: inherit !important;
      }
      html.ady-redesign .ady-tpl-close {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 30px !important;
        height: 30px !important;
        padding: 0 !important;
        border: 0 !important;
        border-radius: 8px !important;
        background: transparent !important;
        color: var(--ady-ink-soft, #64748B) !important;
        cursor: pointer !important;
      }
      html.ady-redesign .ady-tpl-close:hover {
        background: rgba(15, 23, 42, .07) !important;
        color: var(--ady-ink, #0F172A) !important;
      }
      html.ady-redesign .ady-tpl-close svg {
        width: 16px !important;
        height: 16px !important;
        stroke: currentColor !important;
        stroke-width: 2 !important;
        fill: none !important;
        stroke-linecap: round !important;
      }
      html.ady-redesign .ady-tpl-body {
        display: grid !important;
        grid-template-columns: 230px minmax(0, 1fr) !important;
        flex: 1 1 auto !important;
        min-height: 0 !important;
      }
      html.ady-redesign .ady-tpl-side {
        display: flex !important;
        flex-direction: column !important;
        gap: 8px !important;
        padding: 12px !important;
        border-right: 1px solid var(--ady-line, #E2E8F0) !important;
        background: var(--ady-paper, #F8FAFC) !important;
        min-height: 0 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-tpl-side {
        background: var(--ady-navy-deep) !important;
        border-right-color: var(--ady-line) !important;
      }
      html.ady-redesign .ady-tpl-search {
        width: 100% !important;
        height: 34px !important;
        padding: 0 10px !important;
        border: 1px solid var(--ady-line-strong, #CBD5E1) !important;
        border-radius: 8px !important;
        background: var(--ady-paper-strong, #FFFFFF) !important;
        color: var(--ady-ink, #0F172A) !important;
        font-size: 12.5px !important;
        box-sizing: border-box !important;
        margin: 0 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-tpl-search,
      html.ady-redesign[data-ady-theme="dark"] .ady-tpl-input,
      html.ady-redesign[data-ady-theme="dark"] .ady-tpl-textarea {
        background: #0F172A !important;
        border-color: rgba(148, 163, 184, .28) !important;
        color: #E2E8F0 !important;
      }
      html.ady-redesign .ady-tpl-list {
        flex: 1 1 auto !important;
        overflow-y: auto !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 4px !important;
        min-height: 0 !important;
      }
      html.ady-redesign .ady-tpl-item {
        display: flex !important;
        flex-direction: column !important;
        gap: 2px !important;
        width: 100% !important;
        padding: 8px 10px !important;
        border: 0 !important;
        border-radius: 8px !important;
        background: transparent !important;
        color: var(--ady-ink, #0F172A) !important;
        text-align: left !important;
        cursor: pointer !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-tpl-item {
        color: #E2E8F0 !important;
      }
      html.ady-redesign .ady-tpl-item:hover {
        background: rgba(15, 23, 42, .06) !important;
      }
      html.ady-redesign .ady-tpl-item.is-active {
        background: rgba(37, 99, 235, .12) !important;
        color: #1D4ED8 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-tpl-item.is-active {
        background: rgba(59, 130, 246, .22) !important;
        color: #93C5FD !important;
      }
      html.ady-redesign .ady-tpl-item-name {
        font-size: 13px !important;
        font-weight: 600 !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
      }
      html.ady-redesign .ady-tpl-item-sub {
        font-size: 11px !important;
        color: var(--ady-ink-soft, #64748B) !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
      }
      html.ady-redesign .ady-tpl-new-btn {
        height: 34px !important;
        border: 1px dashed var(--ady-line-strong, #CBD5E1) !important;
        border-radius: 8px !important;
        background: transparent !important;
        color: var(--ady-navy, #1D4ED8) !important;
        font-size: 12.5px !important;
        font-weight: 600 !important;
        cursor: pointer !important;
      }
      html.ady-redesign .ady-tpl-new-btn:hover {
        background: rgba(37, 99, 235, .06) !important;
        border-color: var(--ady-navy, #1D4ED8) !important;
      }
      html.ady-redesign .ady-tpl-editor {
        display: flex !important;
        flex-direction: column !important;
        gap: 10px !important;
        padding: 14px 18px !important;
        min-height: 0 !important;
      }
      html.ady-redesign .ady-tpl-field {
        display: flex !important;
        flex-direction: column !important;
        gap: 4px !important;
      }
      html.ady-redesign .ady-tpl-field.grow {
        flex: 1 1 auto !important;
        min-height: 0 !important;
      }
      html.ady-redesign .ady-tpl-label {
        font-size: 11.5px !important;
        font-weight: 600 !important;
        color: var(--ady-ink-soft, #64748B) !important;
      }
      html.ady-redesign .ady-tpl-input {
        width: 100% !important;
        height: 34px !important;
        padding: 0 10px !important;
        border: 1px solid var(--ady-line-strong, #CBD5E1) !important;
        border-radius: 8px !important;
        background: var(--ady-paper-strong, #FFFFFF) !important;
        color: var(--ady-ink, #0F172A) !important;
        font-size: 13px !important;
        box-sizing: border-box !important;
        margin: 0 !important;
      }
      html.ady-redesign .ady-tpl-textarea {
        width: 100% !important;
        flex: 1 1 auto !important;
        min-height: 120px !important;
        padding: 10px !important;
        border: 1px solid var(--ady-line-strong, #CBD5E1) !important;
        border-radius: 8px !important;
        background: var(--ady-paper-strong, #FFFFFF) !important;
        color: var(--ady-ink, #0F172A) !important;
        font-family: inherit !important;
        font-size: 13px !important;
        line-height: 1.45 !important;
        resize: none !important;
        box-sizing: border-box !important;
        margin: 0 !important;
      }
      html.ady-redesign .ady-tpl-actions {
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
        flex-wrap: wrap !important;
        padding-top: 4px !important;
      }
      html.ady-redesign .ady-tpl-btn {
        height: 34px !important;
        padding: 0 13px !important;
        border: 1px solid var(--ady-line-strong, #CBD5E1) !important;
        border-radius: 8px !important;
        background: var(--ady-paper-strong, #FFFFFF) !important;
        color: var(--ady-ink, #0F172A) !important;
        font-size: 12.5px !important;
        font-weight: 600 !important;
        cursor: pointer !important;
        transition: background 140ms ease, border-color 140ms ease !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-tpl-btn {
        background: #0F172A !important;
        border-color: rgba(148, 163, 184, .28) !important;
        color: #E2E8F0 !important;
      }
      html.ady-redesign .ady-tpl-btn:hover {
        background: rgba(15, 23, 42, .05) !important;
      }
      html.ady-redesign .ady-tpl-btn.primary {
        background: #2563EB !important;
        border-color: #2563EB !important;
        color: #FFFFFF !important;
      }
      html.ady-redesign .ady-tpl-btn.primary:hover {
        background: #1D4ED8 !important;
      }
      html.ady-redesign .ady-tpl-btn.danger {
        margin-left: auto !important;
        color: #DC2626 !important;
        border-color: rgba(220, 38, 38, .35) !important;
      }
      html.ady-redesign .ady-tpl-btn.danger:hover {
        background: #FEF2F2 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-tpl-btn.danger {
        color: #F87171 !important;
        border-color: rgba(248, 113, 113, .38) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-tpl-btn.danger:hover {
        background: rgba(248, 113, 113, .12) !important;
      }
      html.ady-redesign .ady-tpl-empty {
        padding: 18px 8px !important;
        font-size: 12.5px !important;
        color: var(--ady-ink-soft, #64748B) !important;
        text-align: center !important;
      }

      /* Floating bulk actions bar (#rl-sub-left) */
      html.ady-redesign .ady-bulk-bar {
        position: fixed !important;
        bottom: 18px !important;
        left: 50% !important;
        transform: translate(-50%, 16px) !important;
        z-index: 22000 !important;
        display: flex !important;
        align-items: center !important;
        gap: 6px !important;
        padding: 7px 10px !important;
        border: 1px solid rgba(15, 23, 42, .14) !important;
        border-radius: 14px !important;
        background: rgba(15, 23, 42, .94) !important;
        color: #F8FAFC !important;
        box-shadow: 0 18px 42px rgba(15, 23, 42, .28), 0 4px 12px rgba(15, 23, 42, .16) !important;
        backdrop-filter: blur(10px) !important;
        opacity: 0 !important;
        pointer-events: none !important;
        transition: opacity 160ms ease, transform 180ms cubic-bezier(.16, 1, .3, 1) !important;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
      }
      html.ady-redesign .ady-bulk-bar.is-open {
        opacity: 1 !important;
        pointer-events: auto !important;
        transform: translate(-50%, 0) !important;
      }
      html.ady-redesign:has(.b-compose:not(.hide)) .ady-bulk-bar,
      html.ady-redesign:has(.ady-storage-backdrop.is-open) .ady-bulk-bar {
        opacity: 0 !important;
        pointer-events: none !important;
      }
      html.ady-redesign .ady-bulk-count {
        display: inline-flex !important;
        align-items: center !important;
        height: 28px !important;
        padding: 0 10px !important;
        margin-right: 4px !important;
        border-radius: 8px !important;
        background: rgba(59, 130, 246, .24) !important;
        color: #BFDBFE !important;
        font-size: 12.5px !important;
        font-weight: 700 !important;
        white-space: nowrap !important;
      }
      html.ady-redesign .ady-bulk-btn {
        display: inline-flex !important;
        align-items: center !important;
        gap: 6px !important;
        height: 30px !important;
        padding: 0 10px !important;
        border: 0 !important;
        border-radius: 8px !important;
        background: transparent !important;
        color: #E2E8F0 !important;
        font-size: 12.5px !important;
        font-weight: 500 !important;
        white-space: nowrap !important;
        cursor: pointer !important;
        transition: background 140ms ease, color 140ms ease !important;
      }
      html.ady-redesign .ady-bulk-btn:hover {
        background: rgba(255, 255, 255, .12) !important;
        color: #FFFFFF !important;
      }
      html.ady-redesign .ady-bulk-btn.danger:hover {
        background: rgba(239, 68, 68, .25) !important;
        color: #FCA5A5 !important;
      }
      html.ady-redesign .ady-bulk-btn[hidden] {
        display: none !important;
      }
      html.ady-redesign .ady-bulk-btn svg {
        width: 15px !important;
        height: 15px !important;
        stroke: currentColor !important;
        stroke-width: 1.9 !important;
        fill: none !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
      }
      html.ady-redesign .ady-bulk-sep {
        width: 1px !important;
        height: 18px !important;
        margin: 0 2px !important;
        background: rgba(148, 163, 184, .28) !important;
      }

      /* ===== Theme Audit v3.6.8: contrast, CKEditor, contacts, settings parity ===== */
      /* Sidebar unread badge readable in dark mode */
      html.ady-redesign[data-ady-theme="dark"] #rl-left .badge,
      html.ady-redesign[data-ady-theme="dark"] #rl-left .b-folders .badge.count {
        background: #2563EB !important;
        color: #FFFFFF !important;
      }
      /* Empty state placeholders (light & dark) */
      html.ady-redesign #rl-sub-left .listDragOver span,
      html.ady-redesign #rl-sub-left .listEmptyList span,
      html.ady-redesign #rl-sub-right .b-message-view-content-empty span,
      html.ady-redesign #rl-sub-right > .b-view-content-wrapper > div > div > span.i18n,
      html.ady-redesign .b-contacts .b-view-content-wrapper .content-wrapper > div > span.i18n,
      html.ady-redesign #rl-sub-right .content-wrapper > div > span.i18n {
        color: #6B7280 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .listDragOver span,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .listEmptyList span,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .b-message-view-content-empty span,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right > .b-view-content-wrapper > div > div > span.i18n,
      html.ady-redesign[data-ady-theme="dark"] .b-contacts .b-view-content-wrapper .content-wrapper > div > span.i18n,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .content-wrapper > div > span.i18n {
        color: #94A3B8 !important;
      }
      /* Attachment file size contrast */
      html.ady-redesign .attachmentsPlace .attachmentSize {
        color: #6B7280 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .attachmentsPlace .attachmentSize {
        color: #94A3B8 !important;
      }
      /* Important mark (!) contrast */
      html.ady-redesign #rl-sub-left .messageListItem.important b.importantMark {
        color: #DC2626 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem.important b.importantMark {
        color: #F87171 !important;
      }
      /* Reader header icons & toolbar contrast in light mode */
      html.ady-redesign[data-ady-theme="light"] #rl-sub-right .messageItemHeader .infoParent i,
      html.ady-redesign[data-ady-theme="light"] #rl-sub-right .messageItemHeader .flagParent i:not(.flagOn) {
        color: #4B5563 !important;
        opacity: 1 !important;
      }
      html.ady-redesign[data-ady-theme="light"] #rl-sub-right .message-fixed-button-toolbar .btn:not(.buttonEdit):not(.disabled):not([style*="display: none"]) {
        color: #4B5563 !important;
        opacity: 1 !important;
      }
      html.ady-redesign[data-ady-theme="light"] #rl-sub-right .message-fixed-button-toolbar .btn.disabled {
        color: #4B5563 !important;
        opacity: .48 !important;
      }
      /* Hide legacy floating RainLoop scroll-up & fullscreen sprite buttons */
      html.ady-redesign #rl-sub-right .messageItem .buttonUp,
      html.ady-redesign #rl-sub-right .messageItem .buttonFull,
      html.ady-redesign #rl-sub-right .messageItem .buttonUnFull {
        display: none !important;
      }
      /* CKEditor toolbar & autocomplete input in dark compose */
      html.ady-redesign[data-ady-theme="dark"] .b-compose .cke_combo_text,
      html.ady-redesign[data-ady-theme="dark"] .b-compose .cke_combo_inlinelabel,
      html.ady-redesign[data-ady-theme="dark"] .b-compose .cke_button_label,
      html.ady-redesign[data-ady-theme="dark"] .cke_float .cke_combo_text,
      html.ady-redesign[data-ady-theme="dark"] .cke_float .cke_button_label {
        color: #CBD5E1 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .b-compose .cke_combo_arrow,
      html.ady-redesign[data-ady-theme="dark"] .cke_float .cke_combo_arrow {
        border-top-color: #CBD5E1 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .b-compose .cke_button_icon,
      html.ady-redesign[data-ady-theme="dark"] .cke_float .cke_button_icon {
        filter: invert(.85) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .b-compose input.ui-autocomplete-input,
      html.ady-redesign[data-ady-theme="dark"] .b-compose li.inputosaurus-input,
      html.ady-redesign[data-ady-theme="dark"] .b-compose .inputosaurus-container li.inputosaurus-input {
        background: transparent !important;
        border-color: transparent !important;
        color: var(--ady-ink) !important;
        box-shadow: none !important;
      }
      /* Fix CKEditor button height, hover shift & highlight clipping (light & dark) */
      html.ady-redesign .b-compose a.cke_button,
      html.ady-redesign .cke_float a.cke_button {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        height: 28px !important;
        min-width: 28px !important;
        padding: 0 5px !important;
        margin: 0 1px !important;
        border: 1px solid transparent !important;
        border-radius: 6px !important;
        box-sizing: border-box !important;
        gap: 3px !important;
        float: left !important;
        vertical-align: middle !important;
        box-shadow: none !important;
        transition: background 120ms ease, border-color 120ms ease !important;
      }
      html.ady-redesign .b-compose a.cke_button .cke_button_icon,
      html.ady-redesign .cke_float a.cke_button .cke_button_icon {
        float: none !important;
        margin: 0 !important;
        width: 16px !important;
        height: 16px !important;
        flex: 0 0 16px !important;
      }
      html.ady-redesign .b-compose a.cke_button .cke_button_arrow,
      html.ady-redesign .cke_float a.cke_button .cke_button_arrow {
        margin: 0 !important;
        vertical-align: middle !important;
      }
      html.ady-redesign .b-compose a.cke_button_off:hover,
      html.ady-redesign .b-compose a.cke_button_on,
      html.ady-redesign .cke_float a.cke_button_off:hover,
      html.ady-redesign .cke_float a.cke_button_on {
        padding: 0 5px !important;
        margin: 0 1px !important;
        border: 1px solid var(--ady-line-strong) !important;
        background: rgba(148, 163, 184, .18) !important;
        box-shadow: none !important;
      }
      /* Fix .modal-header Send/Save button text centering (no left gap from hidden <i> / gap) */
      html.ady-redesign .b-compose .b-header-toolbar .button-send,
      html.ady-redesign .b-compose .b-header-toolbar .button-save,
      html.ady-redesign .b-compose .b-header-toolbar .button-delete {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 0 !important;
        padding: 0 16px !important;
        min-width: 0 !important;
        text-align: center !important;
      }
      html.ady-redesign .b-compose .b-header-toolbar .button-send .btn-text,
      html.ady-redesign .b-compose .b-header-toolbar .button-save .btn-text,
      html.ady-redesign .b-compose .b-header-toolbar .button-delete .btn-text {
        margin: 0 !important;
        padding: 0 !important;
        text-indent: 0 !important;
      }
      /* Contacts pane & pager contrast (light & dark) */
      html.ady-redesign .e-pagenator .e-page-number {
        color: #4B5563 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .e-pagenator .e-page-number {
        color: #CBD5E1 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .e-contact-item {
        background: var(--ady-paper) !important;
        border-bottom-color: var(--ady-line) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .e-contact-item .listName {
        color: #E2E8F0 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .e-contact-item .listEmail {
        color: var(--ady-muted) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .footer-pager,
      html.ady-redesign[data-ady-theme="dark"] .b-contacts-view,
      html.ady-redesign[data-ady-theme="dark"] .b-contacts .b-content,
      html.ady-redesign[data-ady-theme="dark"] .b-contacts .b-toolbar,
      html.ady-redesign[data-ady-theme="dark"] .b-contacts .b-footer {
        background: var(--ady-paper) !important;
        border-color: var(--ady-line) !important;
        color: var(--ady-ink) !important;
      }
      /* ===== Modern Address Book Modal (.b-contacts-content) ===== */
      html.ady-redesign .modal.b-contacts-content {
        width: min(980px, 94vw) !important;
        height: min(680px, 86vh) !important;
        left: 50% !important;
        margin-left: 0 !important;
        transform: translateX(-50%) !important;
        border-radius: 14px !important;
        overflow: hidden !important;
        border: 1px solid var(--ady-line-strong) !important;
        background: var(--ady-paper-strong) !important;
        color: var(--ady-ink) !important;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.45) !important;
      }
      html.ady-redesign .modal.b-contacts-content .modal-header.b-header-toolbar {
        height: 56px !important;
        min-height: 56px !important;
        padding: 0 16px !important;
        margin: 0 !important;
        display: flex !important;
        align-items: center !important;
        flex-direction: row-reverse !important;
        justify-content: space-between !important;
        background: var(--ady-paper) !important;
        border-bottom: 1px solid var(--ady-line) !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign .modal.b-contacts-content .modal-header .close {
        float: none !important;
        margin: 0 !important;
        padding: 0 !important;
        width: 32px !important;
        height: 32px !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        border-radius: 8px !important;
        color: var(--ady-ink-soft) !important;
        opacity: 1 !important;
        text-shadow: none !important;
        background: transparent !important;
      }
      html.ady-redesign .modal.b-contacts-content .modal-header .close:hover {
        background: color-mix(in srgb, var(--ady-ink) 10%, transparent) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign .modal.b-contacts-content .modal-header .btn-toolbar {
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
        margin: 0 !important;
        width: auto !important;
      }
      html.ady-redesign .modal.b-contacts-content .modal-header .btn-group {
        margin: 0 !important;
        display: inline-flex !important;
        align-items: center !important;
      }
      html.ady-redesign .modal.b-contacts-content .modal-header .btn {
        height: 34px !important;
        min-height: 34px !important;
        padding: 0 12px !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 6px !important;
        border-radius: 8px !important;
        background: var(--ady-panel) !important;
        border: 1px solid var(--ady-line-strong) !important;
        color: var(--ady-ink) !important;
        text-shadow: none !important;
        box-shadow: none !important;
        background-image: none !important;
        font-size: 13px !important;
        font-weight: 500 !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign .modal.b-contacts-content .modal-header .btn:hover:not(.disabled):not(.command-disabled) {
        background: color-mix(in srgb, var(--ady-ink) 10%, var(--ady-panel)) !important;
        border-color: var(--ady-line-strong) !important;
      }
      html.ady-redesign .modal.b-contacts-content .modal-header .btn.button-create-contact {
        background: #2563EB !important;
        background-image: none !important;
        border-color: #2563EB !important;
        color: #FFFFFF !important;
        padding: 0 14px !important;
      }
      html.ady-redesign .modal.b-contacts-content .modal-header .btn.button-create-contact:hover {
        background: #1D4ED8 !important;
        border-color: #1D4ED8 !important;
      }
      /* Hide RainLoop icon font glyphs when Lucide SVG is injected inside classic modal */
      html.ady-redesign .modal.b-contacts-content .modal-header .btn i[data-ady-contacts-icon]::before {
        content: none !important;
        display: none !important;
      }
      html.ady-redesign .modal.b-contacts-content .modal-header .btn i[data-ady-contacts-icon] {
        background-image: none !important;
        width: 16px !important;
        height: 16px !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        margin: 0 !important;
      }
      html.ady-redesign .modal.b-contacts-content .modal-header .btn.button-new-message,
      html.ady-redesign .modal.b-contacts-content .modal-header .btn.button-delete,
      html.ady-redesign .modal.b-contacts-content .modal-header .btn.buttonMore {
        width: 34px !important;
        padding: 0 !important;
      }
      html.ady-redesign .modal.b-contacts-content .modal-header .btn.disabled,
      html.ady-redesign .modal.b-contacts-content .modal-header .btn.command-disabled {
        opacity: 0.45 !important;
      }
      html.ady-redesign .modal.b-contacts-content .modal-header .btn svg {
        width: 16px !important;
        height: 16px !important;
        stroke: currentColor !important;
        fill: none !important;
        stroke-width: 1.85 !important;
      }
      html.ady-redesign .modal.b-contacts-content .modal-body {
        height: calc(100% - 56px) !important;
        max-height: none !important;
        padding: 0 !important;
        margin: 0 !important;
        background: var(--ady-paper-strong) !important;
        position: relative !important;
        overflow: hidden !important;
      }
      html.ady-redesign .modal.b-contacts-content .b-list-toolbar {
        position: absolute !important;
        top: 0 !important;
        left: 0 !important;
        width: 320px !important;
        height: 52px !important;
        padding: 10px 12px !important;
        box-sizing: border-box !important;
        display: flex !important;
        align-items: center !important;
        background: var(--ady-paper) !important;
        border-right: 1px solid var(--ady-line) !important;
        border-bottom: 1px solid var(--ady-line) !important;
      }
      html.ady-redesign .modal.b-contacts-content .b-list-toolbar input.e-search {
        width: 100% !important;
        height: 32px !important;
        margin: 0 !important;
        padding: 0 10px !important;
        box-sizing: border-box !important;
        border-radius: 8px !important;
        background: var(--ady-panel) !important;
        border: 1px solid var(--ady-line-strong) !important;
        color: var(--ady-ink) !important;
        box-shadow: none !important;
        font-size: 13px !important;
      }
      html.ady-redesign .modal.b-contacts-content .b-list-toolbar input.e-search::placeholder {
        color: var(--ady-muted) !important;
      }
      html.ady-redesign .modal.b-contacts-content .b-list-toolbar input.e-search:focus {
        border-color: #3B82F6 !important;
        outline: none !important;
      }
      html.ady-redesign .modal.b-contacts-content .b-list-content {
        position: absolute !important;
        top: 52px !important;
        bottom: 48px !important;
        left: 0 !important;
        width: 320px !important;
        height: auto !important;
        background: var(--ady-paper) !important;
        border-right: 1px solid var(--ady-line) !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign .modal.b-contacts-content .e-contact-item {
        background: transparent !important;
        border-bottom: 1px solid var(--ady-line) !important;
        color: var(--ady-ink) !important;
        transition: background-color 0.12s ease !important;
      }
      html.ady-redesign .modal.b-contacts-content .e-contact-item:hover {
        background: color-mix(in srgb, var(--ady-ink) 6%, transparent) !important;
      }
      html.ady-redesign .modal.b-contacts-content .e-contact-item.selected,
      html.ady-redesign .modal.b-contacts-content .e-contact-item.focused {
        background: var(--ady-blue-soft) !important;
      }
      html.ady-redesign .modal.b-contacts-content .e-contact-item .wrapper {
        padding-right: 12px !important;
      }
      html.ady-redesign .modal.b-contacts-content .e-contact-item .sidebarParent {
        display: none !important;
      }
      html.ady-redesign .modal.b-contacts-content .b-list-footer-toolbar {
        position: absolute !important;
        bottom: 0 !important;
        left: 0 !important;
        width: 320px !important;
        height: 48px !important;
        padding: 0 10px !important;
        box-sizing: border-box !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        background: var(--ady-paper) !important;
        border-right: 1px solid var(--ady-line) !important;
        border-top: 1px solid var(--ady-line) !important;
      }
      html.ady-redesign .modal.b-contacts-content .b-list-footer-toolbar .footer-pager {
        float: none !important;
        margin: 0 !important;
        padding: 0 !important;
        width: auto !important;
        height: auto !important;
        background: transparent !important;
        border: 0 !important;
      }
      html.ady-redesign .modal.b-contacts-content .e-pagenator {
        display: flex !important;
        align-items: center !important;
        gap: 4px !important;
      }
      html.ady-redesign .modal.b-contacts-content .e-pagenator .e-page {
        min-width: 26px !important;
        height: 26px !important;
        padding: 0 6px !important;
        border-radius: 6px !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        border: 0 !important;
        background: transparent !important;
        text-decoration: none !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign .modal.b-contacts-content .e-pagenator .e-page:hover {
        background: color-mix(in srgb, var(--ady-ink) 8%, transparent) !important;
      }
      html.ady-redesign .modal.b-contacts-content .e-pagenator .e-page.current {
        background: var(--ady-blue-soft) !important;
      }
      html.ady-redesign .modal.b-contacts-content .e-pagenator .e-page.current .e-page-number {
        color: var(--ady-navy) !important;
        font-weight: 600 !important;
      }
      html.ady-redesign .modal.b-contacts-content .b-view-content-toolbar {
        position: absolute !important;
        top: 0 !important;
        left: 320px !important;
        right: 0 !important;
        width: auto !important;
        height: 52px !important;
        margin: 0 !important;
        padding: 0 16px !important;
        box-sizing: border-box !important;
        display: flex !important;
        align-items: center !important;
        justify-content: flex-end !important;
        gap: 8px !important;
        background: var(--ady-paper-strong) !important;
        border-bottom: 1px solid var(--ady-line) !important;
      }
      html.ady-redesign .modal.b-contacts-content .b-view-content-toolbar .btn {
        height: 32px !important;
        padding: 0 12px !important;
        border-radius: 8px !important;
        background: var(--ady-panel) !important;
        border: 1px solid var(--ady-line-strong) !important;
        color: var(--ady-ink) !important;
        background-image: none !important;
        text-shadow: none !important;
        box-shadow: none !important;
      }
      html.ady-redesign .modal.b-contacts-content .b-view-content {
        position: absolute !important;
        top: 52px !important;
        bottom: 0 !important;
        left: 320px !important;
        right: 0 !important;
        width: auto !important;
        height: auto !important;
        background: var(--ady-paper-strong) !important;
        color: var(--ady-ink) !important;
        border: 0 !important;
      }
      html.ady-redesign .modal.b-contacts-content .b-view-content .content-wrapper {
        padding: 24px !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign .modal.b-contacts-content .b-view-content input[type="text"],
      html.ady-redesign .modal.b-contacts-content .b-view-content input[type="email"],
      html.ady-redesign .modal.b-contacts-content .b-view-content textarea,
      html.ady-redesign .modal.b-contacts-content .b-view-content select {
        background: var(--ady-panel) !important;
        border: 1px solid var(--ady-line-strong) !important;
        color: var(--ady-ink) !important;
        border-radius: 8px !important;
        box-shadow: none !important;
      }
      html.ady-redesign .modal.b-contacts-content .b-view-content .content-wrapper > div > span.i18n {
        color: var(--ady-muted) !important;
        font-size: 15px !important;
      }
      /* Settings pane dark mode surface parity */
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SettingsPane .b-content,
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SettingsPane .b-content-wrapper {
        background: var(--ady-paper-strong) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SettingsPane .b-settings-content legend,
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SettingsPane label,
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SettingsPane .control-label,
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SettingsPane .settings-section-title,
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SettingsPane h3,
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SettingsPane h4 {
        color: var(--ady-ink) !important;
        border-color: var(--ady-line) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SettingsPane select,
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SettingsPane input[type="text"],
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SettingsPane input[type="password"],
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SettingsPane textarea {
        background: var(--ady-panel) !important;
        border-color: var(--ady-line-strong) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SettingsPane .btn.button-back,
      html.ady-redesign[data-ady-theme="dark"] #top-system-dropdown-id {
        background: var(--ady-panel) !important;
        border-color: var(--ady-line-strong) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .RL-SettingsPane .btn-toolbar {
        background: var(--ady-paper) !important;
        border-bottom-color: var(--ady-line) !important;
      }

      /* ===== v3.9.0 Neutral graphite 2-level dark theme (Mail.ru style) ===== */
      html.ady-redesign #rl-left {
        border-right: 1px solid var(--ady-line) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-left {
        background: var(--ady-navy-deep) !important;
        border-right: 1px solid var(--ady-line) !important;
      }
      html.ady-redesign #rl-left .b-toolbar,
      html.ady-redesign[data-ady-theme="dark"] #rl-left .b-toolbar {
        height: 58px !important;
        min-height: 58px !important;
        padding: 0 12px !important;
        display: flex !important;
        align-items: center !important;
        border-bottom: 0 !important;
        border-radius: 0 !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .b-toolbar,
      html.ady-redesign.ady-collapsed[data-ady-theme="dark"] #rl-left .b-toolbar {
        height: 58px !important;
        min-height: 58px !important;
        padding: 0 8px !important;
        justify-content: center !important;
      }
      html.ady-redesign.ady-collapsed #rl-left .b-toolbar .buttonCompose,
      html.ady-redesign.ady-collapsed[data-ady-theme="dark"] #rl-left .b-toolbar .buttonCompose {
        width: 40px !important;
        min-width: 40px !important;
        height: 40px !important;
        min-height: 40px !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      html.ady-redesign #rl-left .b-list-delimiter,
      html.ady-redesign[data-ady-theme="dark"] #rl-left .b-list-delimiter {
        border: 0 !important;
        background: transparent !important;
        height: 0 !important;
        margin: 6px 0 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-left .b-toolbar {
        background: var(--ady-navy-deep) !important;
      }
      html.ady-redesign #rl-left .b-toolbar .buttonCompose,
      html.ady-redesign[data-ady-theme="dark"] #rl-left .b-toolbar .buttonCompose {
        margin: 0 !important;
        height: 40px !important;
        min-height: 40px !important;
      }
      html.ady-redesign #rl-left > .ady-sidebar-services,
      html.ady-redesign #rl-left > .ady-quota-panel,
      html.ady-redesign[data-ady-theme="dark"] #rl-left > .ady-sidebar-services,
      html.ady-redesign[data-ady-theme="dark"] #rl-left > .ady-quota-panel {
        background: transparent !important;
        border-top: 0 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-left .e-link.selected {
        background: rgba(255, 255, 255, 0.12) !important;
        box-shadow: inset 3px 0 0 #3B82F6 !important;
      }
      html.ady-redesign #rl-left .b-footer,
      html.ady-redesign[data-ady-theme="dark"] #rl-left .b-footer {
        height: 54px !important;
        min-height: 54px !important;
        padding: 9px 12px !important;
        border-top: 0 !important;
        border-radius: 0 !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-left .b-footer {
        background: var(--ady-navy-deep) !important;
      }
      html.ady-redesign #rl-left .b-footer .buttonResize,
      html.ady-redesign[data-ady-theme="dark"] #rl-left .b-footer .buttonResize {
        border-radius: 8px !important;
        background: transparent !important;
        border: 1px solid var(--ady-line-strong) !important;
        box-shadow: none !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left {
        background: var(--ady-paper) !important;
        border-right: 1px solid var(--ady-line) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left > div > div.toolbar,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .second-toolbar,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .b-search,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageList,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .b-message-list-wrapper,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .b-content.nano,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .b-footer,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left > div > div.b-message-list-wrapper > div.b-footer.thm-message-list-bottom-toolbar {
        background: var(--ady-paper) !important;
        border-color: var(--ady-line) !important;
        border-radius: 0 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .second-toolbar {
        height: 54px !important;
        min-height: 54px !important;
        max-height: 54px !important;
        padding: 10px 12px !important;
        box-sizing: border-box !important;
        overflow: hidden !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left input.inputSearch {
        background: var(--ady-panel) !important;
        border-color: var(--ady-line-strong) !important;
        border-radius: 8px 0 0 8px !important;
        box-shadow: none !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .buttonMoreSearch {
        background: var(--ady-panel) !important;
        border-color: var(--ady-line-strong) !important;
        border-radius: 0 8px 8px 0 !important;
        border-left: 0 !important;
        box-shadow: none !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left > div > div.toolbar .btn {
        border-radius: 8px !important;
        box-shadow: none !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-right .b-message-view-wrapper {
        background: var(--ady-paper) !important;
        border-color: var(--ady-line) !important;
        border-radius: 0 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .accountPlace {
        background: var(--ady-panel) !important;
        border-color: var(--ady-line-strong) !important;
        border-radius: 8px !important;
        box-shadow: none !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-right .system-dropdown {
        background: var(--ady-panel) !important;
        border-color: var(--ady-line-strong) !important;
        border-radius: 8px !important;
        box-shadow: none !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #top-system-dropdown-id .caret {
        border-top-color: var(--ady-ink-soft) !important;
        border-bottom-color: var(--ady-ink-soft) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #top-system-dropdown-id:hover .caret,
      html.ady-redesign[data-ady-theme="dark"] #top-system-dropdown-id:focus .caret,
      html.ady-redesign[data-ady-theme="dark"] .open > #top-system-dropdown-id .caret {
        border-top-color: var(--ady-ink) !important;
        border-bottom-color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem .checkboxMessage {
        color: #6B7078 !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem:hover .checkboxMessage {
        color: #A0A5AE !important;
      }

      /* ===== v4.4.0 Mail.ru single top search bar + contextual bulk action bar ===== */
      html.ady-redesign #rl-sub-left,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left,
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left {
        left: 0 !important;
        right: 0 !important;
        width: auto !important;
        border-right: 0 !important;
        z-index: 2 !important;
      }
      html.ady-redesign #rl-right > .RL-SystemDropDown,
      html.ady-redesign #rl-right > div.rl-view-model.RL-SystemDropDown,
      html.ady-redesign #rl-right > div.rl-view-model.RL-SystemDropDown > .b-system-drop-down > .btn-toolbar,
      html.ady-redesign #rl-right > div.rl-view-model.RL-SystemDropDown > div > div.btn-toolbar,
      html.ady-redesign #rl-right > div.rl-view-model.RL-SystemDropDown > div > div.b-toolbar,
      html.ady-redesign[data-ady-theme="dark"] #rl-right > div.rl-view-model.RL-SystemDropDown,
      html.ady-redesign[data-ady-theme="dark"] #rl-right > div.rl-view-model.RL-SystemDropDown > .b-system-drop-down > .btn-toolbar,
      html.ady-redesign[data-ady-theme="dark"] #rl-right > div.rl-view-model.RL-SystemDropDown > div > div.btn-toolbar,
      html.ady-redesign[data-ady-theme="dark"] #rl-right > div.rl-view-model.RL-SystemDropDown > div > div.b-toolbar {
        background: transparent !important;
        border-bottom-color: transparent !important;
        pointer-events: none !important;
        z-index: 140 !important;
      }
      html.ady-redesign #rl-right > .RL-SystemDropDown .pull-right,
      html.ady-redesign #rl-right > .RL-SystemDropDown .accountPlace,
      html.ady-redesign #rl-right > .RL-SystemDropDown .system-dropdown,
      html.ady-redesign #rl-right > .RL-SystemDropDown .g-ui-menu {
        pointer-events: auto !important;
      }
      html.ady-redesign #rl-sub-right {
        left: 0 !important;
        right: 0 !important;
        width: auto !important;
        opacity: 0 !important;
        visibility: hidden !important;
        pointer-events: none !important;
        z-index: 0 !important;
        transition: opacity 140ms ease !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right {
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
        z-index: 25 !important;
      }
      html.ady-redesign #ady-list-resizer {
        display: none !important;
        pointer-events: none !important;
      }
      /* Hide old redundant toolbar row (#rl-sub-left > div > div.toolbar); auto-refresh is active */
      html.ady-redesign #rl-sub-left > div > div.toolbar,
      html.ady-redesign #rl-sub-left .messageList > .toolbar {
        height: 0 !important;
        min-height: 0 !important;
        padding: 0 !important;
        margin: 0 !important;
        border: 0 !important;
        overflow: hidden !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }
      /* Keep native hidden buttons clickable by proxy JS even when toolbar visually hidden */
      html.ady-redesign #rl-sub-left .b-message-list-wrapper {
        top: 0 !important;
      }
      /* Hide leftover RainLoop toolbarDelimiter (1px line at y:49 above second-toolbar border) */
      html.ady-redesign #rl-sub-left .mainDelimiter.toolbarDelimiter,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .mainDelimiter.toolbarDelimiter {
        display: none !important;
      }
      /* Row 1 (58px): full-width stretched search bar sharing top row with email pill & profile */
      html.ady-redesign #rl-sub-left .second-toolbar,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .second-toolbar {
        position: relative !important;
        height: 58px !important;
        min-height: 58px !important;
        max-height: 58px !important;
        padding: 0 318px 0 16px !important;
        display: flex !important;
        align-items: center !important;
        background: var(--ady-paper) !important;
        border-bottom: 1px solid var(--ady-line) !important;
        box-sizing: border-box !important;
        overflow: visible !important;
        z-index: 15 !important;
      }
      /* Hide checkbox inside top search row — it lives cleanly inside .ady-bulk-bar below */
      html.ady-redesign #rl-sub-left .second-toolbar .checkboxCkeckAll {
        display: none !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar .form-inline {
        flex: 1 1 auto !important;
        width: 100% !important;
        max-width: none !important;
        margin: 0 !important;
        padding: 0 !important;
        display: flex !important;
        align-items: center !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar .form-inline > .input-append {
        display: flex !important;
        align-items: center !important;
        width: 100% !important;
        max-width: none !important;
        margin: 0 !important;
        float: none !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar .close-input-wrp {
        flex: 1 1 auto !important;
        width: auto !important;
        position: relative !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar input.inputSearch {
        width: 100% !important;
        max-width: none !important;
        height: 36px !important;
        padding: 0 32px 0 14px !important;
        border-radius: 8px 0 0 8px !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar .buttonMoreSearch {
        flex: 0 0 32px !important;
        height: 36px !important;
        margin-left: 0 !important;
        border-radius: 0 8px 8px 0 !important;
        box-sizing: border-box !important;
      }
      /* Row 2 (46px): Mail.ru "Выделить все" / contextual bulk action bar */
      html.ady-redesign .ady-bulk-bar {
        display: flex !important;
        align-items: center !important;
        gap: 6px !important;
        height: 46px !important;
        padding: 0 16px !important;
        background: var(--ady-paper) !important;
        border-bottom: 1px solid var(--ady-line) !important;
        box-sizing: border-box !important;
        z-index: 12 !important;
      }
      html.ady-redesign.ady-mail-message-open .ady-bulk-bar {
        display: none !important;
      }
      html.ady-redesign .ady-bulk-btn {
        display: inline-flex !important;
        align-items: center !important;
        gap: 6px !important;
        height: 32px !important;
        padding: 0 10px !important;
        border: 0 !important;
        border-radius: 8px !important;
        background: transparent !important;
        color: var(--ady-ink-soft) !important;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
        font-size: 13px !important;
        font-weight: 500 !important;
        line-height: 1 !important;
        white-space: nowrap !important;
        cursor: pointer !important;
        transition: background 120ms ease, color 120ms ease !important;
      }
      html.ady-redesign .ady-bulk-btn:hover {
        background: rgba(255, 255, 255, .08) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="light"] .ady-bulk-btn:hover {
        background: rgba(15, 23, 42, .06) !important;
      }
      html.ady-redesign .ady-bulk-btn.is-icon-only {
        width: 32px !important;
        padding: 0 !important;
        justify-content: center !important;
      }
      html.ady-redesign .ady-bulk-btn svg {
        width: 16px !important;
        height: 16px !important;
        stroke: currentColor !important;
        stroke-width: 1.85 !important;
        fill: none !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
        flex: 0 0 16px !important;
      }
      html.ady-redesign .ady-bulk-count {
        font-size: 13px !important;
        font-weight: 700 !important;
        color: var(--ady-ink) !important;
        font-variant-numeric: tabular-nums !important;
        margin-right: 2px !important;
      }
      html.ady-redesign:not(.ady-has-checked-messages) .ady-bulk-bar .ady-when-checked,
      html.ady-redesign.ady-has-checked-messages .ady-bulk-bar .ady-when-idle {
        display: none !important;
      }
      /* Shift list scroll area directly below top search bar (58px) + bulk bar (46px) = 104px */
      html.ady-redesign #rl-sub-left .b-content.nano {
        top: 104px !important;
      }
      html.ady-redesign #rl-sub-left .b-message-list-wrapper > .ady-bulk-bar {
        position: absolute !important;
        top: 58px !important;
        bottom: auto !important;
        left: 0 !important;
        right: 0 !important;
        z-index: 160 !important;
        overflow: visible !important;
        transform: none !important;
        opacity: 1 !important;
        pointer-events: auto !important;
        border: 0 !important;
        border-bottom: 1px solid var(--ady-line) !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        backdrop-filter: none !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-left .b-message-list-wrapper > .ady-bulk-bar,
      html.ady-redesign:has(.b-compose:not(.hide)) #rl-sub-left .b-message-list-wrapper > .ady-bulk-bar,
      html.ady-redesign:has(.ady-storage-backdrop.is-open) #rl-sub-left .b-message-list-wrapper > .ady-bulk-bar {
        opacity: 0 !important;
        pointer-events: none !important;
      }
      /* Edge-to-edge Mail.ru message list (no card margins or leftover padding in either theme) */
      html.ady-redesign #rl-sub-left .content.g-scrollbox,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .content.g-scrollbox,
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .content.g-scrollbox {
        padding: 0 !important;
      }
      /* Single-row Mail.ru message items with date group headers via ::before */
      html.ady-redesign #rl-sub-left .messageListItem,
      html.ady-redesign #rl-sub-left .messageListItem + .messageListItem,
      html.ady-redesign #rl-sub-left .messageListItem.unseen,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem.unseen,
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem,
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem + .messageListItem,
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem.unseen {
        position: relative !important;
        height: auto !important;
        max-height: none !important;
        min-height: 48px !important;
        overflow: visible !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        border-bottom: 1px solid var(--ady-line) !important;
        border-radius: 0 !important;
        background: transparent !important;
        box-shadow: none !important;
        box-sizing: border-box !important;
        transform: none !important;
        animation: none !important;
        transition: background 120ms ease !important;
      }
      /* Zero layout transitions inside rows so toggling read/unread never shifts or wobbles */
      html.ady-redesign #rl-sub-left .messageListItem > .wrapper,
      html.ady-redesign #rl-sub-left .messageListItem .checkedParent,
      html.ady-redesign #rl-sub-left .messageListItem .senderParent,
      html.ady-redesign #rl-sub-left .messageListItem .subjectParent,
      html.ady-redesign #rl-sub-left .messageListItem .dateParent {
        transition: none !important;
        transform: none !important;
      }
      /* Disable legacy duplicate unseen::before dot in light & dark themes (we use .wrapper::before) */
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .messageListItem.unseen:not([data-ady-date-group])::before,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem.unseen:not([data-ady-date-group])::before {
        display: none !important;
        content: none !important;
      }
      /* Hide hidden single-message thread badges (do not override KO inline display:none) */
      html.ady-redesign #rl-sub-left .messageListItem .threadsParent[style*="display: none"],
      html.ady-redesign #rl-sub-left .messageListItem .threadsParent[style*="display:none"] {
        display: none !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem.unseen:not([data-ady-date-group])::before {
        display: none !important;
        content: none !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem[data-ady-date-group],
      html.ady-redesign #rl-sub-left .messageListItem.unseen[data-ady-date-group] {
        margin-top: 0 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem[data-ady-date-group]::before,
      html.ady-redesign #rl-sub-left .messageListItem.unseen[data-ady-date-group]::before,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem.unseen[data-ady-date-group]::before {
        content: attr(data-ady-date-group) !important;
        position: static !important;
        left: auto !important;
        top: auto !important;
        right: auto !important;
        bottom: auto !important;
        display: block !important;
        width: auto !important;
        height: auto !important;
        border: 0 !important;
        border-radius: 0 !important;
        transform: none !important;
        box-shadow: none !important;
        padding: 14px 20px 6px 36px !important;
        font-size: 12px !important;
        font-weight: 700 !important;
        letter-spacing: 0.01em !important;
        color: var(--ady-muted) !important;
        background: var(--ady-paper) !important;
        border-bottom: 1px solid var(--ady-line) !important;
        pointer-events: none !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem:hover {
        background: rgba(15, 23, 42, .035) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem:hover {
        background: rgba(255, 255, 255, .045) !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem.checked {
        background: rgba(59, 130, 246, .08) !important;
      }
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .messageListItem.checked {
        background: rgba(59, 130, 246, .13) !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem > .sidebarParent {
        display: none !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem > .wrapper,
      html.ady-redesign[data-ady-density="spacious"] #rl-sub-left .messageListItem > .wrapper,
      html.ady-redesign[data-ady-density="compact"] #rl-sub-left .messageListItem > .wrapper {
        display: grid !important;
        grid-template-columns: 44px 250px auto minmax(0, 1fr) 28px 28px 150px !important;
        grid-template-rows: 48px !important;
        align-items: center !important;
        align-content: center !important;
        column-gap: 10px !important;
        height: 48px !important;
        min-height: 48px !important;
        padding: 0 20px 0 36px !important;
        box-sizing: border-box !important;
      }
      /* Mail.ru clickable read/unread dot (left of avatar; hit zone 0..32px handled via delegation) */
      html.ady-redesign #rl-sub-left .messageListItem > .wrapper::before {
        content: '' !important;
        position: absolute !important;
        left: 16px !important;
        top: 50% !important;
        width: 8px !important;
        height: 8px !important;
        border-radius: 50% !important;
        background: transparent !important;
        opacity: 0 !important;
        transform: translateY(-50%) scale(1) !important;
        transition: opacity 120ms ease, background 120ms ease, transform 120ms ease !important;
        pointer-events: none !important;
        z-index: 3 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem.unseen > .wrapper::before {
        background: #3B82F6 !important;
        opacity: 1 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem:not(.unseen):hover > .wrapper::before {
        background: var(--ady-muted, #8C8E94) !important;
        opacity: 0.72 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem.unseen[data-ady-dot-hover="1"] > .wrapper::before {
        background: #60A5FA !important;
        opacity: 1 !important;
        transform: translateY(-50%) scale(1.2) !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem:not(.unseen)[data-ady-dot-hover="1"] > .wrapper::before {
        background: var(--ady-ink-soft, #B8BBC2) !important;
        opacity: 1 !important;
        transform: translateY(-50%) scale(1.2) !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem[data-ady-dot-hover="1"] > .wrapper {
        cursor: pointer !important;
      }
      html.ady-redesign #ady-read-dot-tip {
        position: fixed !important;
        z-index: 25000 !important;
        padding: 6px 10px !important;
        border-radius: 6px !important;
        background: #2C2C2E !important;
        color: #E7E8EA !important;
        border: 1px solid #424348 !important;
        box-shadow: 0 8px 20px rgba(0, 0, 0, .4) !important;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
        font-size: 12px !important;
        font-weight: 500 !important;
        line-height: 1.2 !important;
        white-space: nowrap !important;
        pointer-events: none !important;
        opacity: 0 !important;
        transition: opacity 100ms ease !important;
      }
      html.ady-redesign[data-ady-theme="light"] #ady-read-dot-tip {
        background: #1E293B !important;
        color: #F8FAFC !important;
        border-color: rgba(255, 255, 255, .1) !important;
      }
      html.ady-redesign #ady-read-dot-tip.is-visible {
        opacity: 1 !important;
      }
      /* Avatar <-> checkbox slot */
      html.ady-redesign #rl-sub-left .messageListItem .checkedParent {
        grid-column: 1 !important;
        grid-row: 1 !important;
        position: relative !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 44px !important;
        height: 48px !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .checkedParent::before {
        content: attr(data-ady-avatar) !important;
        position: absolute !important;
        left: 50% !important;
        top: 50% !important;
        width: 32px !important;
        height: 32px !important;
        transform: translate(-50%, -50%) !important;
        border-radius: 50% !important;
        background: var(--ady-avatar-bg, #3B82F6) !important;
        color: #FFFFFF !important;
        font-size: 13px !important;
        font-weight: 700 !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        line-height: 1 !important;
        pointer-events: none !important;
        transition: opacity 120ms ease, transform 120ms ease !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .checkedParent .checkboxMessage {
        position: relative !important;
        z-index: 2 !important;
        opacity: 0 !important;
        transition: opacity 120ms ease !important;
        margin: 0 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem:hover .checkedParent::before,
      html.ady-redesign #rl-sub-left .messageListItem.checked .checkedParent::before,
      html.ady-redesign.ady-has-checked-messages #rl-sub-left .messageListItem .checkedParent::before {
        opacity: 0 !important;
        transform: translate(-50%, -50%) scale(0.82) !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem:hover .checkedParent .checkboxMessage,
      html.ady-redesign #rl-sub-left .messageListItem.checked .checkedParent .checkboxMessage,
      html.ady-redesign.ady-has-checked-messages #rl-sub-left .messageListItem .checkedParent .checkboxMessage {
        opacity: 1 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .senderParent {
        grid-column: 2 !important;
        grid-row: 1 !important;
        position: static !important;
        height: auto !important;
        line-height: 1.3 !important;
        overflow: hidden !important;
        white-space: nowrap !important;
        text-overflow: ellipsis !important;
        font-size: 13.5px !important;
        color: var(--ady-ink-soft) !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .senderParent .sender {
        color: var(--ady-ink-soft) !important;
        font-weight: 400 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem.unseen .senderParent .sender {
        color: var(--ady-ink) !important;
        font-weight: 600 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .threadsParent {
        grid-column: 3 !important;
        grid-row: 1 !important;
        position: static !important;
        height: auto !important;
        margin: 0 !important;
        align-items: center !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .threadsParent:not([style*="display: none"]):not([style*="display:none"]) {
        display: inline-flex !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .subjectParent {
        grid-column: 4 !important;
        grid-row: 1 !important;
        position: static !important;
        height: auto !important;
        line-height: 1.3 !important;
        overflow: hidden !important;
        white-space: nowrap !important;
        text-overflow: ellipsis !important;
        font-size: 13.5px !important;
        display: flex !important;
        align-items: baseline !important;
        min-width: 0 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .subjectParent .subject {
        flex: 0 1 auto !important;
        min-width: 0 !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .subjectParent .subject-prefix {
        flex: 0 0 auto !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .subjectParent .ady-msg-snippet {
        flex: 1 1 0 !important;
        min-width: 0 !important;
        margin-left: 8px !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
        font-size: 13.5px !important;
        font-weight: 400 !important;
        color: var(--ady-muted) !important;
        pointer-events: none !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem.unseen .subjectParent .subject,
      html.ady-redesign #rl-sub-left .messageListItem.unseen .subjectParent .subject-prefix {
        color: var(--ady-ink) !important;
        font-weight: 700 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem:not(.unseen) .subjectParent .subject {
        color: var(--ady-ink-soft) !important;
        font-weight: 400 !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .attachmentParent {
        grid-column: 5 !important;
        grid-row: 1 !important;
        position: static !important;
        width: 28px !important;
        height: 28px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .flagParent {
        grid-column: 6 !important;
        grid-row: 1 !important;
        position: static !important;
        width: 28px !important;
        height: 28px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .dateParent {
        grid-column: 7 !important;
        grid-row: 1 !important;
        position: static !important;
        height: auto !important;
        margin: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        justify-self: end !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        text-align: right !important;
        white-space: nowrap !important;
        font-size: 12.5px !important;
        font-variant-numeric: tabular-nums !important;
        color: var(--ady-muted) !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem.unseen .dateParent {
        color: var(--ady-ink) !important;
        font-weight: 600 !important;
      }
      @media (max-width: 1100px) {
        html.ady-redesign #rl-sub-left .messageListItem > .wrapper {
          grid-template-columns: 40px minmax(110px, 160px) auto minmax(0, 1fr) 24px 24px 124px !important;
          padding: 0 12px 0 36px !important;
          column-gap: 8px !important;
        }
      }
      /* ===== v4.3.1 Mail.ru-style opened email reader (top bar + left-aligned header + collapsed details) ===== */
      html.ady-redesign.ady-mail-message-open #rl-sub-right .message-fixed-button-toolbar {
        display: none !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .b-message-view-wrapper {
        top: 58px !important;
        bottom: 46px !important;
        background: var(--ady-paper) !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageView > .top-toolbar {
        display: none !important;
      }
      html.ady-redesign .ady-reader-bar {
        display: none !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .ady-reader-bar {
        position: absolute !important;
        left: 0 !important;
        right: 0 !important;
        top: 0 !important;
        z-index: 120 !important;
        display: flex !important;
        align-items: center !important;
        gap: 4px !important;
        height: 58px !important;
        padding: 0 318px 0 20px !important;
        background: var(--ady-paper) !important;
        border-bottom: 1px solid var(--ady-line) !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign .ady-reader-bar-btn {
        display: inline-flex !important;
        align-items: center !important;
        gap: 6px !important;
        height: 34px !important;
        padding: 0 10px !important;
        border: 0 !important;
        border-radius: 8px !important;
        background: transparent !important;
        color: var(--ady-ink-soft) !important;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
        font-size: 13px !important;
        font-weight: 500 !important;
        line-height: 1 !important;
        white-space: nowrap !important;
        cursor: pointer !important;
        transition: background 120ms ease, color 120ms ease !important;
      }
      html.ady-redesign .ady-reader-bar-btn:hover {
        background: rgba(255, 255, 255, .08) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="light"] .ady-reader-bar-btn:hover {
        background: rgba(15, 23, 42, .06) !important;
      }
      html.ady-redesign .ady-reader-bar-btn.is-icon-only {
        width: 34px !important;
        padding: 0 !important;
        justify-content: center !important;
      }
      html.ady-redesign .ady-reader-bar-btn svg {
        width: 16px !important;
        height: 16px !important;
        stroke: currentColor !important;
        stroke-width: 1.85 !important;
        fill: none !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
        flex: 0 0 16px !important;
      }
      html.ady-redesign .ady-reader-bar-sep {
        width: 1px !important;
        height: 18px !important;
        margin: 0 6px !important;
        background: var(--ady-line-strong) !important;
        flex: 0 0 1px !important;
      }
      html.ady-redesign .ady-reader-bar-spacer {
        flex: 1 1 auto !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader {
        max-width: none !important;
        margin: 0 !important;
        padding: 20px 28px 16px !important;
        background: var(--ady-paper) !important;
        border: 0 !important;
        border-bottom: 1px solid var(--ady-line) !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader .subjectParent {
        display: flex !important;
        align-items: center !important;
        gap: 10px !important;
        height: auto !important;
        min-height: 28px !important;
        max-height: none !important;
        overflow: visible !important;
        margin: 0 0 14px !important;
        padding: 0 !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader .subjectParent button.close {
        display: none !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader .subjectParent .subject {
        order: 0 !important;
        flex: 1 1 auto !important;
        min-width: 0 !important;
        height: auto !important;
        max-height: none !important;
        overflow: visible !important;
        font-size: 20px !important;
        font-weight: 700 !important;
        line-height: 1.3 !important;
        letter-spacing: -0.015em !important;
        color: var(--ady-ink) !important;
        white-space: normal !important;
        overflow-wrap: anywhere !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader .subjectParent .infoParent {
        order: 8 !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader .subjectParent .flagParent {
        order: 9 !important;
      }
      /* Sender row with ONE circular colored avatar only on the From row (Mail.ru style) */
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader .informationShort {
        position: relative !important;
        padding-left: 48px !important;
        min-height: 18px !important;
        display: flex !important;
        flex-wrap: wrap !important;
        align-items: baseline !important;
        gap: 2px 8px !important;
        border: 0 !important;
        background: transparent !important;
        color: var(--ady-muted) !important;
        font-size: 12.5px !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader .informationShort[data-ady-reader-avatar] {
        min-height: 22px !important;
        align-items: center !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader .informationShort::before {
        display: none !important;
        content: none !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader .informationShort[data-ady-reader-avatar]::before {
        content: attr(data-ady-reader-avatar) !important;
        position: absolute !important;
        left: 0 !important;
        top: 4px !important;
        width: 36px !important;
        height: 36px !important;
        border-radius: 50% !important;
        background: var(--ady-reader-avatar-bg, #3B82F6) !important;
        color: #FFFFFF !important;
        font-size: 14px !important;
        font-weight: 700 !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        line-height: 1 !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader .informationShort[data-ady-reader-avatar] > span {
        display: flex !important;
        flex-wrap: wrap !important;
        align-items: baseline !important;
        gap: 0 8px !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader .informationShort[style*="display: none"],
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader .informationShort[style*="display:none"] {
        display: none !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader .informationShort .from,
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader .informationShort .from a {
        color: var(--ady-ink) !important;
        font-weight: 600 !important;
        font-size: 14px !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader .informationShort .date {
        color: var(--ady-muted) !important;
        font-size: 12.5px !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 0 !important;
      }
      /* Modern unsaved draft confirmation dialog */
      html.ady-redesign .ady-draft-confirm-backdrop {
        display: none;
        position: fixed;
        inset: 0;
        z-index: 12200;
        background: rgba(0, 0, 0, 0.54);
        align-items: center;
        justify-content: center;
        padding: 16px;
      }
      html.ady-redesign .ady-draft-confirm-backdrop.is-open {
        display: flex;
      }
      html.ady-redesign .ady-draft-confirm-modal {
        width: 100%;
        max-width: 420px;
        border-radius: 14px;
        background: var(--ady-paper-strong);
        color: var(--ady-ink);
        border: 1px solid var(--ady-line-strong);
        box-shadow: 0 22px 60px rgba(0, 0, 0, 0.48);
        padding: 20px 22px;
        box-sizing: border-box;
      }
      html.ady-redesign .ady-draft-confirm-title {
        font-size: 16px;
        font-weight: 600;
        margin: 0 0 8px;
        color: var(--ady-ink);
      }
      html.ady-redesign .ady-draft-confirm-text {
        font-size: 13.5px;
        line-height: 1.5;
        color: var(--ady-ink-soft);
        margin: 0 0 18px;
      }
      html.ady-redesign .ady-draft-confirm-actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
      }
      /* Collapse bulky От/Кому/Дата table by default; toggle via (i) button */
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader:not([data-ady-show-details="1"]) .informationFull {
        display: none !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader[data-ady-show-details="1"] .informationFull {
        display: block !important;
        margin-top: 12px !important;
        padding: 10px 14px !important;
        border-radius: 10px !important;
        background: rgba(255, 255, 255, .04) !important;
        border: 1px solid var(--ady-line) !important;
        box-shadow: none !important;
      }
      html.ady-redesign[data-ady-theme="light"].ady-mail-message-open #rl-sub-right .messageItemHeader[data-ady-show-details="1"] .informationFull {
        background: rgba(15, 23, 42, .03) !important;
      }
      /* Left-aligned header full-width; collapsible on scroll like Mail.ru */
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageItemHeader {
        max-width: none !important;
        margin: 0 !important;
        padding: 18px 28px 14px !important;
        background: var(--ady-paper) !important;
        border: 0 !important;
        border-bottom: 1px solid var(--ady-line) !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        box-sizing: border-box !important;
        max-height: 420px !important;
        opacity: 1 !important;
        overflow: hidden !important;
        transition: max-height 180ms ease, padding 180ms ease, opacity 140ms ease, border-color 140ms ease !important;
      }
      html.ady-redesign.ady-mail-message-open.ady-reader-scrolled #rl-sub-right .messageItemHeader {
        max-height: 0 !important;
        padding-top: 0 !important;
        padding-bottom: 0 !important;
        opacity: 0 !important;
        border-bottom-color: transparent !important;
        pointer-events: none !important;
      }
      /* Centered Mail.ru-style email body */
      html.ady-redesign.ady-mail-message-open #rl-sub-right .b-message-view-content-wrapper {
        max-width: 920px !important;
        margin: 0 auto !important;
        padding: 0 24px 64px !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign[data-ady-theme="dark"].ady-mail-message-open #rl-sub-right .messageItem .bodyParent:not(.ady-empty-body),
      html.ady-redesign[data-ady-theme="dark"].ady-mail-message-open #rl-sub-right .messageItem .b-text-part:not(.ady-empty-body) {
        max-width: 860px !important;
        margin: 22px auto !important;
      }
      html.ady-redesign[data-ady-theme="light"].ady-mail-message-open #rl-sub-right .messageItem .bodyParent:not(.ady-empty-body),
      html.ady-redesign[data-ady-theme="light"].ady-mail-message-open #rl-sub-right .messageItem .b-text-part:not(.ady-empty-body) {
        max-width: 860px !important;
        margin: 22px auto !important;
      }
      /* Compact bottom quick-action bar (Mail.ru style) */
      html.ady-redesign .ady-reader-bottom-bar {
        display: none !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .ady-reader-bottom-bar {
        position: absolute !important;
        left: 0 !important;
        right: 0 !important;
        bottom: 0 !important;
        z-index: 18 !important;
        display: flex !important;
        align-items: center !important;
        gap: 6px !important;
        height: 46px !important;
        padding: 0 24px !important;
        background: var(--ady-paper) !important;
        border-top: 1px solid var(--ady-line) !important;
        box-sizing: border-box !important;
      }
      /* Reader "···" dropdown menu */
      html.ady-redesign .ady-reader-more-wrap {
        position: relative !important;
        display: inline-flex !important;
      }
      html.ady-redesign .ady-reader-more-menu {
        position: absolute !important;
        top: calc(100% + 6px) !important;
        left: 0 !important;
        min-width: 210px !important;
        padding: 6px !important;
        border-radius: 10px !important;
        border: 1px solid var(--ady-line-strong) !important;
        background: var(--ady-paper-strong) !important;
        box-shadow: 0 12px 32px rgba(0, 0, 0, .42) !important;
        display: none !important;
        flex-direction: column !important;
        gap: 2px !important;
        z-index: 60 !important;
      }
      html.ady-redesign .ady-reader-more-menu.is-open {
        display: flex !important;
      }
      html.ady-redesign .ady-reader-more-item {
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
        height: 32px !important;
        padding: 0 10px !important;
        border: 0 !important;
        border-radius: 7px !important;
        background: transparent !important;
        color: var(--ady-ink-soft) !important;
        font-size: 13px !important;
        text-align: left !important;
        cursor: pointer !important;
        white-space: nowrap !important;
      }
      html.ady-redesign .ady-reader-more-item:hover {
        background: rgba(255, 255, 255, .08) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign[data-ady-theme="light"] .ady-reader-more-item:hover {
        background: rgba(15, 23, 42, .06) !important;
      }

      /* ===== v4.5.0 UX batch: copy chips, hide reply/fwd arrows, modern attachment icons, Б+В loader, ask modal, forward attachments order ===== */
      /* 1.5 Hide legacy reply/forward arrows next to sender name */
      html.ady-redesign #rl-sub-left .messageListItem .replyFlag,
      html.ady-redesign #rl-sub-left .messageListItem .forwardFlag {
        display: none !important;
      }
      /* 1.3 Modern Lucide attachment icons inside message list */
      html.ady-redesign #rl-sub-left .messageListItem .attachmentParent .attachment i {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 16px !important;
        height: 16px !important;
        font-size: 0 !important;
        line-height: 0 !important;
        background: none !important;
        background-image: none !important;
        color: var(--ady-muted) !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .attachmentParent .attachment i::before,
      html.ady-redesign #rl-sub-left .messageListItem .attachmentParent .attachment i::after {
        display: none !important;
        content: none !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .attachmentParent .attachment i svg {
        width: 15px !important;
        height: 15px !important;
        stroke: currentColor !important;
        stroke-width: 1.85 !important;
        fill: none !important;
        stroke-linecap: round !important;
        stroke-linejoin: round !important;
        display: block !important;
      }
      /* 1.4 Loading indicator Б: sleek 2px animated indeterminate bar under search bar */
      html.ady-redesign #rl-sub-left .line-loading,
      html.ady-redesign #rl-sub-left .line-loading.e-strip-animation {
        position: absolute !important;
        top: 56px !important;
        left: 0 !important;
        right: 0 !important;
        height: 2px !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        background: rgba(59, 130, 246, .16) !important;
        background-image: linear-gradient(90deg, transparent 0%, #3B82F6 35%, #60A5FA 50%, #3B82F6 65%, transparent 100%) !important;
        background-size: 200% 100% !important;
        animation: adyTopProgress 1.15s ease-in-out infinite !important;
        z-index: 35 !important;
        pointer-events: none !important;
      }
      @keyframes adyTopProgress {
        0% { background-position: 200% 0; }
        100% { background-position: -200% 0; }
      }
      /* 1.4 Loading indicator В: skeleton rows during folder switch / search */
      html.ady-redesign .ady-list-skeleton {
        position: absolute !important;
        top: 104px !important;
        left: 0 !important;
        right: 0 !important;
        bottom: 54px !important;
        z-index: 18 !important;
        background: var(--ady-paper) !important;
        pointer-events: none !important;
        display: none !important;
        flex-direction: column !important;
        overflow: hidden !important;
      }
      html.ady-redesign .ady-list-skeleton.is-visible {
        display: flex !important;
      }
      html.ady-redesign .ady-skel-row {
        display: grid !important;
        grid-template-columns: 32px 210px 1fr 72px !important;
        align-items: center !important;
        column-gap: 14px !important;
        height: 49px !important;
        padding: 0 20px 0 36px !important;
        border-bottom: 1px solid var(--ady-line) !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign .ady-skel-dot,
      html.ady-redesign .ady-skel-bar {
        background: linear-gradient(90deg, rgba(148, 163, 184, .12) 25%, rgba(148, 163, 184, .24) 50%, rgba(148, 163, 184, .12) 75%) !important;
        background-size: 200% 100% !important;
        animation: adySkelShimmer 1.3s ease-in-out infinite !important;
      }
      html.ady-redesign .ady-skel-dot {
        width: 32px !important;
        height: 32px !important;
        border-radius: 50% !important;
      }
      html.ady-redesign .ady-skel-bar {
        height: 11px !important;
        border-radius: 6px !important;
      }
      @keyframes adySkelShimmer {
        0% { background-position: 200% 0; }
        100% { background-position: -200% 0; }
      }
      /* 1.1 Click-to-copy recipient chips in To / Cc (Option A) */
      html.ady-redesign .ady-rcpt-list {
        display: inline-flex !important;
        flex-wrap: wrap !important;
        align-items: center !important;
        gap: 4px !important;
        vertical-align: middle !important;
      }
      html.ady-redesign .ady-rcpt-copy,
      html.ady-redesign .ady-rcpt-copy-all {
        display: inline-flex !important;
        align-items: center !important;
        gap: 4px !important;
        padding: 2px 7px !important;
        border: 1px solid transparent !important;
        border-radius: 6px !important;
        background: transparent !important;
        color: inherit !important;
        font-family: inherit !important;
        font-size: inherit !important;
        line-height: 1.35 !important;
        cursor: pointer !important;
        transition: background 120ms ease, border-color 120ms ease, color 120ms ease !important;
      }
      html.ady-redesign .ady-rcpt-copy:hover {
        background: rgba(59, 130, 246, .1) !important;
        border-color: rgba(59, 130, 246, .28) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign .ady-rcpt-copy-all {
        border-color: var(--ady-line-strong) !important;
        color: var(--ady-muted) !important;
        font-size: 11.5px !important;
        font-weight: 500 !important;
        padding: 2px 8px !important;
        margin-left: 2px !important;
      }
      html.ady-redesign .ady-rcpt-copy-all:hover {
        background: rgba(59, 130, 246, .1) !important;
        border-color: rgba(59, 130, 246, .35) !important;
        color: var(--ady-ink) !important;
      }
      html.ady-redesign .ady-rcpt-copy.is-copied,
      html.ady-redesign .ady-rcpt-copy-all.is-copied {
        background: rgba(34, 197, 94, .14) !important;
        border-color: rgba(34, 197, 94, .4) !important;
        color: #16A34A !important;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-rcpt-copy.is-copied,
      html.ady-redesign[data-ady-theme="dark"] .ady-rcpt-copy-all.is-copied {
        color: #4ADE80 !important;
      }
      html.ady-redesign .ady-rcpt-copy.is-copied::after {
        content: '✓' !important;
        font-size: 11px !important;
        font-weight: 700 !important;
      }
      /* 1.7 Modern confirmation modal (RainLoop ask popup) */
      html.ady-redesign .modal.b-ask-popup,
      html.ady-redesign .modal.ask-popup,
      html.ady-redesign .modal.b-confirm-popup,
      html.ady-redesign .modal:has([data-bind*="yesClick"]) {
        border: 1px solid var(--ady-line-strong) !important;
        border-radius: 14px !important;
        background: var(--ady-paper-strong) !important;
        color: var(--ady-ink) !important;
        box-shadow: 0 24px 60px rgba(0, 0, 0, .28), 0 6px 18px rgba(0, 0, 0, .14) !important;
        overflow: hidden !important;
      }
      html.ady-redesign .modal.b-ask-popup .modal-body,
      html.ady-redesign .modal.ask-popup .modal-body,
      html.ady-redesign .modal.b-confirm-popup .modal-body,
      html.ady-redesign .modal:has([data-bind*="yesClick"]) .modal-body {
        padding: 24px 24px 20px !important;
        background: transparent !important;
        color: var(--ady-ink) !important;
        text-align: center !important;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
      }
      html.ady-redesign .modal.b-ask-popup .modal-body .desc,
      html.ady-redesign .modal.ask-popup .modal-body .desc,
      html.ady-redesign .modal:has([data-bind*="yesClick"]) .modal-body p {
        font-size: 15px !important;
        font-weight: 600 !important;
        line-height: 1.45 !important;
        color: var(--ady-ink) !important;
        margin: 0 0 18px !important;
      }
      html.ady-redesign .modal.b-ask-popup .btn,
      html.ady-redesign .modal.ask-popup .btn,
      html.ady-redesign .modal:has([data-bind*="yesClick"]) .btn {
        height: 36px !important;
        min-width: 96px !important;
        padding: 0 18px !important;
        border-radius: 9px !important;
        font-size: 13.5px !important;
        font-weight: 600 !important;
        text-shadow: none !important;
        box-shadow: none !important;
        background-image: none !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        margin: 0 5px !important;
        cursor: pointer !important;
      }
      html.ady-redesign .modal.b-ask-popup .btn i,
      html.ady-redesign .modal.ask-popup .btn i,
      html.ady-redesign .modal:has([data-bind*="yesClick"]) .btn i {
        display: none !important;
      }
      html.ady-redesign .modal.b-ask-popup .btn.btn-primary,
      html.ady-redesign .modal.ask-popup .btn.btn-primary,
      html.ady-redesign .modal:has([data-bind*="yesClick"]) .btn[data-bind*="yesClick"] {
        background: #DC2626 !important;
        border: 1px solid #DC2626 !important;
        color: #FFFFFF !important;
      }
      html.ady-redesign .modal.b-ask-popup .btn.btn-primary:hover,
      html.ady-redesign .modal.ask-popup .btn.btn-primary:hover,
      html.ady-redesign .modal:has([data-bind*="yesClick"]) .btn[data-bind*="yesClick"]:hover {
        background: #B91C1C !important;
        border-color: #B91C1C !important;
      }
      html.ady-redesign .modal.b-ask-popup .btn:not(.btn-primary),
      html.ady-redesign .modal.ask-popup .btn:not(.btn-primary),
      html.ady-redesign .modal:has([data-bind*="yesClick"]) .btn:not([data-bind*="yesClick"]) {
        background: transparent !important;
        border: 1px solid var(--ady-line-strong) !important;
        color: var(--ady-ink-soft) !important;
      }
      html.ady-redesign .modal.b-ask-popup .btn:not(.btn-primary):hover,
      html.ady-redesign .modal.ask-popup .btn:not(.btn-primary):hover,
      html.ady-redesign .modal:has([data-bind*="yesClick"]) .btn:not([data-bind*="yesClick"]):hover {
        background: rgba(148, 163, 184, .12) !important;
        color: var(--ady-ink) !important;
      }
      /* 1.8 Keep attachments visible directly under header when forwarding / composing long emails */
      html.ady-redesign .b-compose .modal-body > div {
        display: flex !important;
        flex-direction: column !important;
      }
      html.ady-redesign .b-compose .modal-body > div > .b-header {
        order: 1 !important;
        flex: 0 0 auto !important;
      }
      html.ady-redesign .b-compose .modal-body > div > .attachmentAreaParent {
        order: 2 !important;
        flex: 0 0 auto !important;
        max-height: 120px !important;
        overflow-y: auto !important;
      }
      html.ady-redesign .b-compose .modal-body > div > .textAreaParent {
        order: 3 !important;
        flex: 1 1 auto !important;
        min-height: 240px !important;
      }
      html.ady-redesign .b-compose .b-header .ady-subject-tools {
        padding-right: 10px !important;
      }

      @media (prefers-reduced-motion: reduce) {
        html.ady-redesign #rl-sub-left .messageListItem,
        html.ady-redesign .ady-storage-modal,
        html.ady-redesign .ady-recipient-editor,
        html.ady-redesign .dropdown-menu,
        html.ady-redesign .ady-list-spinner {
          animation: none !important;
          transition: none !important;
        }
      }

      /* ---------- Local Archive (IndexedDB) ---------- */
      html:not(.ady-redesign) .ady-mode-switch,
      html:not(.ady-redesign) .ady-local-overlay,
      html:not(.ady-redesign) .ady-local-settings-backdrop,
      html:not(.ady-redesign) .ady-local-toast,
      html:not(.ady-redesign) .ady-quota-local {
        display: none !important;
      }

      html.ady-redesign .ady-mode-switch {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        padding: 2px;
        margin-left: 8px;
        border-radius: 8px;
        background: rgba(127, 127, 127, 0.14);
        border: 1px solid var(--ady-line, rgba(127, 127, 127, 0.22));
        flex: 0 0 auto;
        height: 30px;
        box-sizing: border-box;
      }
      html.ady-redesign .ady-mode-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        height: 24px;
        padding: 0 10px;
        border: 0;
        border-radius: 6px;
        background: transparent;
        color: var(--ady-muted, #8e96a3);
        font-size: 12px;
        font-weight: 500;
        line-height: 1;
        cursor: pointer;
        white-space: nowrap;
        transition: background 0.14s ease, color 0.14s ease;
      }
      html.ady-redesign .ady-mode-btn:hover {
        color: var(--ady-ink, #1f2430);
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-mode-btn:hover {
        color: #f1f3f5;
      }
      html.ady-redesign .ady-mode-btn.is-active {
        background: var(--ady-paper-strong, #ffffff);
        color: var(--ady-ink, #1f2430);
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-mode-btn.is-active {
        background: #333436;
        color: #f1f3f5;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
      }
      html.ady-redesign .ady-mode-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #ef4444;
        flex: 0 0 auto;
      }
      html.ady-redesign .ady-mode-warn {
        display: inline-flex;
        color: #f59e0b;
      }
      html.ady-redesign .ady-mode-warn svg {
        width: 13px;
        height: 13px;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.9;
      }

      /* Quota panel second row: Local Archive */
      html.ady-redesign #rl-left .ady-quota-panel .ady-quota-local {
        margin-top: 8px;
        padding-top: 8px;
        border-top: 1px solid rgba(127, 127, 127, 0.2);
        cursor: pointer;
        border-radius: 4px;
      }
      html.ady-redesign #rl-left .ady-quota-panel .ady-quota-local:hover .ady-quota-local-label,
      html.ady-redesign[data-ady-theme="dark"] #rl-left .ady-quota-panel .ady-quota-local:hover .ady-quota-local-label {
        color: #E2E8F0;
      }
      html.ady-redesign #rl-left .ady-quota-local-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        margin-bottom: 6px;
        white-space: nowrap;
        font: 600 12px/16px 'Inter', sans-serif;
        color: #E2E8F0;
      }
      html.ady-redesign #rl-left .ady-quota-local-value {
        font: 600 12px/16px 'Inter', sans-serif;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        color: #CBD5E1;
      }
      html.ady-redesign #rl-left .ady-quota-local-track {
        display: block;
        width: 100%;
        height: 6px;
        margin-bottom: 6px;
        border-radius: 999px;
        background: rgba(226, 232, 240, 0.18);
        overflow: hidden;
      }
      html.ady-redesign #rl-left .ady-quota-local-fill {
        display: block;
        height: 100%;
        width: 0%;
        background: #3B82F6;
        border-radius: inherit;
        transition: width 0.2s ease, background 0.2s ease;
      }
      html.ady-redesign #rl-left .ady-quota-local-detail {
        display: block;
        width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: var(--ady-side-muted, #94A3B8);
        font: 400 11px/15px 'Inter', sans-serif;
      }
      html.ady-redesign #rl-left .ady-quota-local[data-level="warning"] .ady-quota-local-fill {
        background: #f59e0b;
      }
      html.ady-redesign #rl-left .ady-quota-local[data-level="warning"] .ady-quota-local-value {
        color: #f59e0b;
      }
      html.ady-redesign #rl-left .ady-quota-local[data-level="critical"] .ady-quota-local-fill {
        background: #f87171;
      }
      html.ady-redesign #rl-left .ady-quota-local[data-level="critical"] .ady-quota-local-value {
        color: #f87171;
      }
      html.ady-redesign.ady-collapsed #rl-left .ady-quota-local {
        display: none !important;
      }

      /* Local Mode Overlay */
      html.ady-redesign .ady-local-overlay {
        display: none;
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        top: 52px;
        z-index: 44;
        background: var(--ady-paper-strong, #ffffff);
        color: var(--ady-ink, #1f2430);
        flex-direction: column;
        overflow: hidden;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-local-overlay {
        background: #1f1f20;
        color: #e6e7e9;
      }
      html.ady-redesign.ady-local-mode .ady-local-overlay {
        display: flex;
      }
      html.ady-redesign.ady-local-mode #rl-sub-left .messageListPlace,
      html.ady-redesign.ady-local-mode #rl-sub-left .bottom-toolbar,
      html.ady-redesign.ady-local-mode #rl-sub-right {
        visibility: hidden !important;
        pointer-events: none !important;
      }

      html.ady-redesign .ady-local-warn-bar {
        display: none;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 8px 16px;
        background: rgba(245, 158, 11, 0.14);
        border-bottom: 1px solid rgba(245, 158, 11, 0.35);
        color: #b45309;
        font-size: 12.5px;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-local-warn-bar {
        background: rgba(245, 158, 11, 0.16);
        color: #fcd34d;
      }
      html.ady-redesign .ady-local-warn-bar.is-visible {
        display: flex;
      }
      html.ady-redesign .ady-local-warn-btn {
        border: 1px solid currentColor;
        background: transparent;
        color: inherit;
        border-radius: 6px;
        padding: 3px 10px;
        font-size: 12px;
        cursor: pointer;
        white-space: nowrap;
      }

      html.ady-redesign .ady-local-toolbar {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 8px 16px;
        border-bottom: 1px solid rgba(127, 127, 127, 0.18);
        flex: 0 0 auto;
        flex-wrap: wrap;
      }
      html.ady-redesign .ady-local-chip {
        height: 26px;
        padding: 0 11px;
        border-radius: 999px;
        border: 1px solid rgba(127, 127, 127, 0.28);
        background: transparent;
        color: var(--ady-muted, #6b7280);
        font-size: 12px;
        cursor: pointer;
        white-space: nowrap;
        transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
      }
      html.ady-redesign .ady-local-chip:hover {
        color: var(--ady-ink, #1f2430);
        border-color: rgba(127, 127, 127, 0.48);
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-local-chip:hover {
        color: #f1f3f5;
      }
      html.ady-redesign .ady-local-chip.is-active {
        background: rgba(127, 127, 127, 0.2);
        border-color: rgba(127, 127, 127, 0.45);
        color: var(--ady-ink, #1f2430);
        font-weight: 500;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-local-chip.is-active {
        color: #f5f6f8;
        background: #333436;
      }
      html.ady-redesign .ady-local-toolbar-spacer {
        flex: 1 1 auto;
      }
      html.ady-redesign .ady-local-stats {
        font-size: 12px;
        color: var(--ady-muted, #8e96a3);
        white-space: nowrap;
      }
      html.ady-redesign .ady-local-gear-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        height: 26px;
        padding: 0 9px;
        border-radius: 6px;
        border: 1px solid rgba(127, 127, 127, 0.28);
        background: transparent;
        color: inherit;
        font-size: 12px;
        cursor: pointer;
      }
      html.ady-redesign .ady-local-gear-btn:hover {
        background: rgba(127, 127, 127, 0.14);
      }
      html.ady-redesign .ady-local-gear-btn svg {
        width: 14px;
        height: 14px;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.85;
      }

      html.ady-redesign .ady-local-list {
        flex: 1 1 auto;
        overflow-y: auto;
        min-height: 0;
      }
      html.ady-redesign .ady-local-empty {
        padding: 48px 24px;
        text-align: center;
        color: var(--ady-muted, #8e96a3);
        font-size: 13.5px;
      }
      html.ady-redesign .ady-local-row {
        display: flex;
        align-items: center;
        gap: 12px;
        height: 50px;
        padding: 0 18px;
        border-bottom: 1px solid rgba(127, 127, 127, 0.14);
        cursor: pointer;
        box-sizing: border-box;
        transition: background 0.1s ease;
      }
      html.ady-redesign .ady-local-row:hover {
        background: rgba(127, 127, 127, 0.08);
      }
      html.ady-redesign .ady-local-pin-icon {
        width: 16px;
        height: 16px;
        flex: 0 0 16px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: var(--ady-muted, #8e96a3);
        opacity: 0.4;
      }
      html.ady-redesign .ady-local-pin-icon.is-pinned {
        opacity: 1;
        color: #f59e0b;
      }
      html.ady-redesign .ady-local-pin-icon svg {
        width: 14px;
        height: 14px;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.85;
      }
      html.ady-redesign .ady-local-sender {
        flex: 0 0 190px;
        max-width: 190px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 13.5px;
        font-weight: 500;
      }
      html.ady-redesign .ady-local-subj-wrap {
        flex: 1 1 0;
        min-width: 0;
        display: flex;
        align-items: baseline;
        gap: 8px;
        overflow: hidden;
      }
      html.ady-redesign .ady-local-subject {
        flex: 0 1 auto;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 13.5px;
      }
      html.ady-redesign .ady-local-snippet {
        flex: 1 1 0;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 13px;
        color: var(--ady-muted, #8e96a3);
      }
      html.ady-redesign .ady-local-badge {
        flex: 0 0 auto;
        padding: 2px 7px;
        border-radius: 999px;
        font-size: 11px;
        background: rgba(239, 68, 68, 0.14);
        color: #ef4444;
        white-space: nowrap;
      }
      html.ady-redesign .ady-local-att-icon {
        flex: 0 0 auto;
        display: inline-flex;
        align-items: center;
        color: var(--ady-muted, #8e96a3);
      }
      html.ady-redesign .ady-local-att-icon.is-saved {
        color: #10b981;
      }
      html.ady-redesign .ady-local-att-icon svg {
        width: 15px;
        height: 15px;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.85;
      }
      html.ady-redesign .ady-local-date {
        flex: 0 0 88px;
        text-align: right;
        font-size: 12px;
        color: var(--ady-muted, #8e96a3);
        white-space: nowrap;
      }

      /* Local Reader */
      html.ady-redesign .ady-local-reader {
        display: none;
        position: absolute;
        inset: 0;
        z-index: 46;
        background: var(--ady-paper-strong, #ffffff);
        flex-direction: column;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-local-reader {
        background: #1f1f20;
      }
      html.ady-redesign .ady-local-reader.is-open {
        display: flex;
      }
      html.ady-redesign .ady-local-reader-bar {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 8px 16px;
        border-bottom: 1px solid rgba(127, 127, 127, 0.18);
        flex: 0 0 auto;
      }
      html.ady-redesign .ady-local-reader-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 30px;
        padding: 0 10px;
        border: 0;
        border-radius: 6px;
        background: transparent;
        color: inherit;
        font-size: 12.5px;
        cursor: pointer;
      }
      html.ady-redesign .ady-local-reader-btn:hover {
        background: rgba(127, 127, 127, 0.14);
      }
      html.ady-redesign .ady-local-reader-btn.is-pinned {
        color: #f59e0b;
      }
      html.ady-redesign .ady-local-reader-btn.is-danger {
        color: #ef4444;
      }
      html.ady-redesign .ady-local-reader-btn svg {
        width: 15px;
        height: 15px;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.85;
      }
      html.ady-redesign .ady-local-reader-scroll {
        flex: 1 1 auto;
        overflow-y: auto;
        padding: 20px 28px 36px;
      }
      html.ady-redesign .ady-local-reader-card {
        max-width: 920px;
        margin: 0 auto;
      }
      html.ady-redesign .ady-local-reader-title {
        font-size: 20px;
        font-weight: 600;
        margin: 0 0 10px;
        line-height: 1.3;
      }
      html.ady-redesign .ady-local-reader-meta {
        font-size: 12.5px;
        color: var(--ady-muted, #8e96a3);
        margin-bottom: 14px;
        line-height: 1.6;
      }
      html.ady-redesign .ady-local-reader-atts {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin: 0 0 16px;
      }
      html.ady-redesign .ady-local-att-card {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 11px;
        border-radius: 8px;
        border: 1px solid rgba(127, 127, 127, 0.28);
        background: rgba(127, 127, 127, 0.08);
        color: inherit;
        font-size: 12px;
        cursor: pointer;
      }
      html.ady-redesign .ady-local-att-card:hover {
        background: rgba(127, 127, 127, 0.16);
      }
      html.ady-redesign .ady-local-att-card.is-missing {
        opacity: 0.6;
        cursor: default;
      }
      html.ady-redesign .ady-local-reader-frame {
        width: 100%;
        min-height: 460px;
        border: 1px solid rgba(127, 127, 127, 0.18);
        border-radius: 8px;
        background: var(--ady-paper-strong, #ffffff);
      }
      html.ady-redesign .ady-local-reader-plain {
        white-space: pre-wrap;
        word-break: break-word;
        font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
        font-size: 14.5px;
        line-height: 1.65;
        color: var(--ady-ink);
        margin: 0;
      }

      /* Settings Modal */
      html.ady-redesign .ady-local-settings-backdrop {
        display: none;
        position: fixed;
        inset: 0;
        z-index: 12000;
        background: rgba(0, 0, 0, 0.52);
        align-items: center;
        justify-content: center;
        padding: 16px;
      }
      html.ady-redesign .ady-local-settings-backdrop.is-open {
        display: flex;
      }
      html.ady-redesign .ady-local-settings-modal {
        width: 100%;
        max-width: 480px;
        border-radius: 14px;
        background: var(--ady-paper-strong, #ffffff);
        color: var(--ady-ink, #1f2430);
        border: 1px solid rgba(127, 127, 127, 0.25);
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
        overflow: hidden;
      }
      html.ady-redesign[data-ady-theme="dark"] .ady-local-settings-modal {
        background: #232426;
        color: #f1f3f5;
      }
      html.ady-redesign .ady-local-settings-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 18px;
        border-bottom: 1px solid rgba(127, 127, 127, 0.18);
        font-size: 15px;
        font-weight: 600;
      }
      html.ady-redesign .ady-local-settings-body {
        padding: 16px 18px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        font-size: 13px;
      }
      html.ady-redesign .ady-local-setting-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      html.ady-redesign .ady-local-setting-row input[type="number"] {
        width: 72px;
        padding: 4px 8px;
        border-radius: 6px;
        border: 1px solid rgba(127, 127, 127, 0.35);
        background: transparent;
        color: inherit;
        text-align: right;
      }
      html.ady-redesign .ady-local-settings-meter {
        padding: 10px 12px;
        border-radius: 8px;
        background: rgba(127, 127, 127, 0.1);
        font-size: 12px;
        line-height: 1.45;
      }
      html.ady-redesign .ady-local-settings-footer {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        padding: 12px 18px 16px;
        border-top: 1px solid rgba(127, 127, 127, 0.18);
      }
      html.ady-redesign .ady-local-btn {
        height: 32px;
        padding: 0 12px;
        border-radius: 8px;
        border: 1px solid rgba(127, 127, 127, 0.32);
        background: transparent;
        color: inherit;
        font-size: 12.5px;
        cursor: pointer;
      }
      html.ady-redesign .ady-local-btn:hover {
        background: rgba(127, 127, 127, 0.14);
      }
      html.ady-redesign .ady-local-btn.is-danger {
        color: #ef4444;
        border-color: rgba(239, 68, 68, 0.4);
      }
      html.ady-redesign .ady-local-btn.is-primary {
        background: #2563eb;
        border-color: #2563eb;
        color: #ffffff;
      }

      /* Online reader pin button & toast */
      html.ady-redesign .ady-reader-bar-btn.is-ady-pinned {
        color: #f59e0b !important;
      }
      html.ady-redesign .ady-local-toast {
        position: fixed;
        right: 20px;
        bottom: 20px;
        z-index: 12500;
        padding: 9px 14px;
        border-radius: 8px;
        background: #232426;
        color: #f1f3f5;
        font-size: 12.5px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
        opacity: 0;
        pointer-events: none;
        transform: translateY(8px);
        transition: opacity 0.18s ease, transform 0.18s ease;
      }
      html.ady-redesign .ady-local-toast.is-open {
        opacity: 1;
        transform: translateY(0);
      }

      /* ===== Modern Native Address Book Modal (v4.7.0) ===== */
      html.ady-redesign .ady-ab-backdrop {
        display: none;
        position: fixed;
        inset: 0;
        z-index: 11800;
        background: rgba(0, 0, 0, 0.56);
        align-items: center;
        justify-content: center;
        padding: 18px;
        box-sizing: border-box;
      }
      html.ady-redesign .ady-ab-backdrop.is-open {
        display: flex;
      }
      html.ady-redesign .ady-ab-modal {
        width: min(1060px, 95vw);
        height: min(720px, 88vh);
        background: var(--ady-paper-strong);
        color: var(--ady-ink);
        border: 1px solid var(--ady-line-strong);
        border-radius: 14px;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.5);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
      }
      html.ady-redesign .ady-ab-header {
        height: 56px;
        min-height: 56px;
        padding: 0 16px;
        display: flex;
        align-items: center;
        gap: 10px;
        background: var(--ady-paper);
        border-bottom: 1px solid var(--ady-line);
        box-sizing: border-box;
      }
      html.ady-redesign .ady-ab-title {
        font-size: 15px;
        font-weight: 600;
        color: var(--ady-ink);
        display: inline-flex;
        align-items: center;
        gap: 8px;
        margin-right: 4px;
        white-space: nowrap;
      }
      html.ady-redesign .ady-ab-title svg {
        width: 18px;
        height: 18px;
        stroke: var(--ady-navy);
        fill: none;
        stroke-width: 1.85;
      }
      html.ady-redesign .ady-ab-spacer {
        flex: 1 1 auto;
      }
      html.ady-redesign .ady-ab-btn {
        height: 32px;
        padding: 0 11px;
        border-radius: 8px;
        border: 1px solid var(--ady-line-strong);
        background: var(--ady-panel);
        color: var(--ady-ink);
        font-size: 12.5px;
        font-weight: 500;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 0.14s ease, border-color 0.14s ease, opacity 0.14s ease;
      }
      html.ady-redesign .ady-ab-btn:hover {
        background: color-mix(in srgb, var(--ady-ink) 10%, var(--ady-panel));
      }
      html.ady-redesign .ady-ab-btn.is-primary {
        background: #2563EB;
        border-color: #2563EB;
        color: #FFFFFF;
      }
      html.ady-redesign .ady-ab-btn.is-primary:hover {
        background: #1D4ED8;
        border-color: #1D4ED8;
      }
      html.ady-redesign .ady-ab-btn.is-danger {
        color: #F87171;
        border-color: rgba(248, 113, 113, 0.35);
        background: rgba(248, 113, 113, 0.08);
      }
      html.ady-redesign .ady-ab-btn.is-danger:hover {
        background: rgba(248, 113, 113, 0.18);
      }
      html.ady-redesign .ady-ab-btn.is-active {
        background: var(--ady-blue-soft);
        border-color: rgba(96, 165, 250, 0.45);
        color: var(--ady-navy);
      }
      html.ady-redesign .ady-ab-btn.is-icon {
        width: 32px;
        padding: 0;
      }
      html.ady-redesign .ady-ab-btn svg {
        width: 15px;
        height: 15px;
        stroke: currentColor;
        fill: none;
        stroke-width: 1.85;
        flex-shrink: 0;
      }
      html.ady-redesign .ady-ab-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 18px;
        height: 18px;
        padding: 0 5px;
        border-radius: 999px;
        background: rgba(245, 158, 11, 0.2);
        color: #FBBF24;
        font-size: 11px;
        font-weight: 600;
      }
      html.ady-redesign .ady-ab-body {
        flex: 1 1 auto;
        min-height: 0;
        display: grid;
        grid-template-columns: 360px 1fr;
      }
      html.ady-redesign .ady-ab-left {
        display: flex;
        flex-direction: column;
        min-height: 0;
        background: var(--ady-paper);
        border-right: 1px solid var(--ady-line);
      }
      html.ady-redesign .ady-ab-search-wrap {
        padding: 10px 12px 8px;
        position: relative;
      }
      html.ady-redesign .ady-ab-search-wrap svg {
        position: absolute;
        left: 22px;
        top: 50%;
        transform: translateY(-38%);
        width: 15px;
        height: 15px;
        stroke: var(--ady-muted);
        fill: none;
        stroke-width: 1.85;
        pointer-events: none;
      }
      html.ady-redesign .ady-ab-search {
        width: 100%;
        height: 34px;
        padding: 0 12px 0 34px;
        box-sizing: border-box;
        border-radius: 8px;
        border: 1px solid var(--ady-line-strong);
        background: var(--ady-panel);
        color: var(--ady-ink);
        font-size: 13px;
        outline: none;
      }
      html.ady-redesign .ady-ab-search:focus {
        border-color: #3B82F6;
      }
      html.ady-redesign .ady-ab-chips {
        padding: 0 12px 8px;
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        border-bottom: 1px solid var(--ady-line);
      }
      html.ady-redesign .ady-ab-chip {
        height: 24px;
        padding: 0 9px;
        border-radius: 999px;
        border: 1px solid var(--ady-line-strong);
        background: transparent;
        color: var(--ady-ink-soft);
        font-size: 11.5px;
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 0.12s ease, color 0.12s ease;
      }
      html.ady-redesign .ady-ab-chip:hover {
        background: color-mix(in srgb, var(--ady-ink) 8%, transparent);
        color: var(--ady-ink);
      }
      html.ady-redesign .ady-ab-chip.is-active {
        background: var(--ady-blue-soft);
        border-color: rgba(96, 165, 250, 0.45);
        color: var(--ady-navy);
        font-weight: 600;
      }
      html.ady-redesign .ady-ab-list {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        padding: 4px 0;
      }
      html.ady-redesign .ady-ab-row {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 12px;
        cursor: pointer;
        border-left: 2px solid transparent;
        transition: background-color 0.1s ease;
        position: relative;
      }
      html.ady-redesign .ady-ab-row:hover {
        background: color-mix(in srgb, var(--ady-ink) 6%, transparent);
      }
      html.ady-redesign .ady-ab-row.is-selected {
        background: var(--ady-blue-soft);
        border-left-color: #3B82F6;
      }
      html.ady-redesign .ady-ab-avatar {
        width: 34px;
        height: 34px;
        min-width: 34px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: #FFFFFF;
        font-size: 12.5px;
        font-weight: 600;
        letter-spacing: 0.02em;
        user-select: none;
      }
      html.ady-redesign .ady-ab-avatar.is-lg {
        width: 52px;
        height: 52px;
        min-width: 52px;
        font-size: 19px;
      }
      html.ady-redesign .ady-ab-row-meta {
        flex: 1 1 auto;
        min-width: 0;
      }
      html.ady-redesign .ady-ab-row-name {
        font-size: 13px;
        font-weight: 500;
        color: var(--ady-ink);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        display: flex;
        align-items: center;
        gap: 5px;
      }
      html.ady-redesign .ady-ab-row-email {
        font-size: 12px;
        color: var(--ady-muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      html.ady-redesign .ady-ab-row-actions {
        display: none;
        align-items: center;
        gap: 2px;
        flex-shrink: 0;
      }
      html.ady-redesign .ady-ab-row:hover .ady-ab-row-actions,
      html.ady-redesign .ady-ab-row.is-selected .ady-ab-row-actions {
        display: inline-flex;
      }
      html.ady-redesign .ady-ab-icon-btn {
        width: 26px;
        height: 26px;
        border-radius: 6px;
        border: 0;
        background: transparent;
        color: var(--ady-ink-soft);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        padding: 0;
      }
      html.ady-redesign .ady-ab-icon-btn:hover {
        background: color-mix(in srgb, var(--ady-ink) 12%, transparent);
        color: var(--ady-ink);
      }
      html.ady-redesign .ady-ab-icon-btn.is-pinned {
        color: #F59E0B;
      }
      html.ady-redesign .ady-ab-icon-btn svg {
        width: 14px;
        height: 14px;
        stroke: currentColor;
        fill: none;
        stroke-width: 1.85;
      }
      html.ady-redesign .ady-ab-left-footer {
        height: 36px;
        min-height: 36px;
        padding: 0 12px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-top: 1px solid var(--ady-line);
        font-size: 11.5px;
        color: var(--ady-muted);
      }
      html.ady-redesign .ady-ab-right {
        min-height: 0;
        overflow-y: auto;
        padding: 22px 26px;
        background: var(--ady-paper-strong);
        box-sizing: border-box;
      }
      html.ady-redesign .ady-ab-empty {
        height: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        color: var(--ady-muted);
        font-size: 14px;
        text-align: center;
      }
      html.ady-redesign .ady-ab-detail-head {
        display: flex;
        align-items: center;
        gap: 14px;
        margin-bottom: 18px;
      }
      html.ady-redesign .ady-ab-detail-title {
        font-size: 19px;
        font-weight: 600;
        color: var(--ady-ink);
        line-height: 1.25;
      }
      html.ady-redesign .ady-ab-detail-email {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin-top: 3px;
        font-size: 13px;
        color: var(--ady-navy);
        cursor: pointer;
        border: 0;
        background: transparent;
        padding: 0;
      }
      html.ady-redesign .ady-ab-detail-email:hover {
        text-decoration: underline;
      }
      html.ady-redesign .ady-ab-detail-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 20px;
      }
      html.ady-redesign .ady-ab-section {
        margin-top: 20px;
        padding-top: 16px;
        border-top: 1px solid var(--ady-line);
      }
      html.ady-redesign .ady-ab-section-title {
        font-size: 12px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--ady-muted);
        margin-bottom: 10px;
      }
      html.ady-redesign .ady-ab-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      html.ady-redesign .ady-ab-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      html.ady-redesign .ady-ab-field.is-full {
        grid-column: 1 / -1;
      }
      html.ady-redesign .ady-ab-field label {
        font-size: 12px;
        color: var(--ady-ink-soft);
      }
      html.ady-redesign .ady-ab-input,
      html.ady-redesign .ady-ab-textarea {
        width: 100%;
        box-sizing: border-box;
        border-radius: 8px;
        border: 1px solid var(--ady-line-strong);
        background: var(--ady-panel);
        color: var(--ady-ink);
        padding: 7px 10px;
        font-size: 13px;
        font-family: inherit;
        outline: none;
      }
      html.ady-redesign .ady-ab-input:focus,
      html.ady-redesign .ady-ab-textarea:focus {
        border-color: #3B82F6;
      }
      html.ady-redesign .ady-ab-tags {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      html.ady-redesign .ady-ab-tag {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        height: 24px;
        padding: 0 8px;
        border-radius: 999px;
        background: var(--ady-blue-soft);
        color: var(--ady-navy);
        font-size: 12px;
      }
      html.ady-redesign .ady-ab-tag button {
        border: 0;
        background: transparent;
        color: inherit;
        cursor: pointer;
        padding: 0;
        font-size: 14px;
        line-height: 1;
        opacity: 0.75;
      }
      html.ady-redesign .ady-ab-tag button:hover {
        opacity: 1;
      }
      html.ady-redesign .ady-ab-history-row {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid var(--ady-line);
        margin-bottom: 6px;
        cursor: pointer;
        background: var(--ady-paper);
      }
      html.ady-redesign .ady-ab-history-row:hover {
        background: color-mix(in srgb, var(--ady-ink) 6%, var(--ady-paper));
      }
      html.ady-redesign .ady-ab-history-subj {
        flex: 1 1 auto;
        min-width: 0;
        font-size: 13px;
        color: var(--ady-ink);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      html.ady-redesign .ady-ab-history-date {
        font-size: 11.5px;
        color: var(--ady-muted);
        white-space: nowrap;
      }
      html.ady-redesign .ady-ab-cleanup-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 9px 12px;
        border-radius: 8px;
        border: 1px solid var(--ady-line);
        background: var(--ady-paper);
        margin-bottom: 6px;
      }
      html.ady-redesign .ady-ab-more-wrap {
        position: relative;
      }
      html.ady-redesign .ady-ab-more-menu {
        display: none;
        position: absolute;
        right: 0;
        top: calc(100% + 6px);
        min-width: 210px;
        background: var(--ady-paper-strong);
        border: 1px solid var(--ady-line-strong);
        border-radius: 10px;
        box-shadow: 0 16px 38px rgba(0, 0, 0, 0.45);
        padding: 5px;
        z-index: 12000;
      }
      html.ady-redesign .ady-ab-more-menu.is-open {
        display: block;
      }
      html.ady-redesign .ady-ab-more-menu button {
        width: 100%;
        text-align: left;
        background: transparent;
        border: 0;
        color: var(--ady-ink);
        padding: 8px 10px;
        border-radius: 7px;
        font-size: 12.5px;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      html.ady-redesign .ady-ab-more-menu button:hover {
        background: color-mix(in srgb, var(--ady-ink) 8%, transparent);
      }
    }

    /* ===== Responsive Mobile Layout (<= 768px) over Desktop RainLoop ===== */
    html.ady-redesign .ady-mobile-menu-btn,
    html.ady-redesign .ady-mobile-drawer-backdrop {
      display: none !important;
    }
    @media (max-width: 768px) {
      html.ady-redesign body {
        overflow: hidden !important;
        height: 100dvh !important;
      }
      html.ady-redesign #rl-app,
      html.ady-redesign #rl-center {
        height: 100dvh !important;
        max-height: 100dvh !important;
      }
      html.ady-redesign #ady-folder-resizer,
      html.ady-redesign #ady-list-resizer {
        display: none !important;
      }
      html.ady-redesign #rl-right,
      html.ady-redesign #rl-sub-left {
        left: 0 !important;
        right: 0 !important;
        width: 100% !important;
        max-width: 100vw !important;
      }
      /* Off-canvas drawer sidebar */
      html.ady-redesign #rl-left {
        position: fixed !important;
        top: 0 !important;
        bottom: 0 !important;
        left: 0 !important;
        width: min(296px, 84vw) !important;
        max-width: 84vw !important;
        z-index: 1050 !important;
        transform: translateX(-100%) !important;
        transition: transform 180ms ease !important;
        box-shadow: 0 0 40px rgba(0, 0, 0, 0.45) !important;
        padding-top: env(safe-area-inset-top, 0px) !important;
        padding-bottom: env(safe-area-inset-bottom, 0px) !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign.ady-mobile-drawer-open #rl-center {
        z-index: 1050 !important;
      }
      html.ady-redesign.ady-mobile-drawer-open #rl-left {
        transform: translateX(0) !important;
      }
      html.ady-redesign.ady-mobile-drawer-open .ady-mobile-drawer-backdrop {
        display: block !important;
        position: fixed !important;
        inset: 0 !important;
        z-index: 1040 !important;
        background: rgba(0, 0, 0, 0.5) !important;
      }
      /* Keep folders bright/clickable inside mobile drawer even when rl-left-panel-disabled is set */
      html.ady-redesign #rl-left .b-content.opacity-on-panel-disabled {
        opacity: 1 !important;
        pointer-events: auto !important;
        bottom: 274px !important;
      }
      html.ady-redesign #rl-left .b-content.show-on-panel-disabled {
        display: none !important;
      }
      html.ady-redesign #rl-left .b-footer {
        display: none !important;
      }
      html.ady-redesign #rl-left > .ady-sidebar-services {
        bottom: 184px !important;
      }
      html.ady-redesign #rl-left > .ady-quota-panel {
        bottom: 12px !important;
      }
      /* Clean single-row top bar: [hamburger] [full-width search] [user dropdown] */
      html.ady-redesign #rl-right .accountPlace,
      html.ady-redesign .accountPlace.pull-right {
        display: none !important;
      }
      html.ady-redesign .b-system-drop-down .system-dropdown {
        position: fixed !important;
        top: 11px !important;
        right: 10px !important;
        left: auto !important;
        width: auto !important;
        z-index: 900 !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar,
      html.ady-redesign[data-ady-theme="dark"] #rl-sub-left .second-toolbar,
      html.ady-redesign[data-ady-theme="light"] #rl-sub-left .second-toolbar {
        padding: 0 72px 0 8px !important;
        gap: 8px !important;
        min-height: 52px !important;
        align-items: center !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar .form-inline {
        flex: 1 1 auto !important;
        min-width: 0 !important;
        width: auto !important;
        margin: 0 !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar .inputSearch {
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100% !important;
        min-height: 38px !important;
        font-size: 14px !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign .ady-mobile-menu-btn {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 40px !important;
        height: 40px !important;
        min-width: 40px !important;
        padding: 0 !important;
        margin: 0 6px 0 0 !important;
        border: 0 !important;
        border-radius: 10px !important;
        background: transparent !important;
        color: var(--ady-ink) !important;
        cursor: pointer !important;
        flex: 0 0 auto !important;
      }
      html.ady-redesign .ady-mobile-menu-btn:active {
        background: color-mix(in srgb, var(--ady-ink) 12%, transparent) !important;
      }
      html.ady-redesign #rl-sub-left .b-toolbar,
      html.ady-redesign #rl-sub-left .second-toolbar {
        padding-left: 10px !important;
        padding-right: 10px !important;
        min-height: 48px !important;
      }
      html.ady-redesign #rl-sub-left .second-toolbar .inputSearch {
        min-height: 38px !important;
        font-size: 14px !important;
      }
      /* Compact 2-row touch message cards */
      html.ady-redesign #rl-sub-left .messageListItem > .wrapper,
      html.ady-redesign[data-ady-density="spacious"] #rl-sub-left .messageListItem > .wrapper,
      html.ady-redesign[data-ady-density="compact"] #rl-sub-left .messageListItem > .wrapper {
        display: grid !important;
        grid-template-columns: 42px minmax(0, 1fr) auto !important;
        grid-template-rows: auto auto !important;
        align-items: center !important;
        align-content: center !important;
        column-gap: 10px !important;
        row-gap: 3px !important;
        height: auto !important;
        min-height: 68px !important;
        padding: 10px 14px 10px 28px !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem > .wrapper::before {
        left: 11px !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .checkedParent {
        grid-column: 1 !important;
        grid-row: 1 / 3 !important;
        align-self: center !important;
        width: 40px !important;
        height: 40px !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .senderParent {
        grid-column: 2 !important;
        grid-row: 1 !important;
        font-size: 14px !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .dateParent {
        grid-column: 3 !important;
        grid-row: 1 !important;
        max-width: 140px !important;
        font-size: 12px !important;
        justify-self: end !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .threadsParent {
        display: none !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .subjectParent {
        grid-column: 2 !important;
        grid-row: 2 !important;
        font-size: 13px !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .attachmentParent {
        grid-column: 3 !important;
        grid-row: 2 !important;
        justify-self: end !important;
        width: 24px !important;
        height: 24px !important;
      }
      html.ady-redesign #rl-sub-left .messageListItem .flagParent {
        display: none !important;
      }
      /* Fullscreen reader on mobile */
      html.ady-redesign.ady-mail-message-open #rl-sub-right {
        position: fixed !important;
        inset: 0 !important;
        width: 100vw !important;
        height: 100dvh !important;
        z-index: 950 !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .ady-reader-bar {
        display: flex !important;
        align-items: center !important;
        padding: 6px 8px !important;
        min-height: 50px !important;
        overflow-x: auto !important;
        overflow-y: hidden !important;
        scrollbar-width: none !important;
        gap: 4px !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .ady-reader-bar::-webkit-scrollbar {
        display: none !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .ady-reader-bar .ady-reader-bar-btn {
        flex: 0 0 38px !important;
        width: 38px !important;
        min-width: 38px !important;
        height: 38px !important;
        padding: 0 !important;
        justify-content: center !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .ady-reader-bar .ady-reader-bar-btn > span {
        display: none !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .subjectParent .subject,
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageSubject {
        font-size: 17px !important;
        line-height: 1.3 !important;
        overflow-wrap: anywhere !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .informationShort,
      html.ady-redesign.ady-mail-message-open #rl-sub-right .informationShort > div,
      html.ady-redesign.ady-mail-message-open #rl-sub-right .informationShort .recipients {
        text-align: left !important;
        justify-content: flex-start !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .attachmentsPlace .attachmentItem {
        width: 100% !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .b-message-view-wrapper {
        top: 52px !important;
        bottom: env(safe-area-inset-bottom, 0px) !important;
      }
      html.ady-redesign.ady-mail-message-open #rl-sub-right .messageView {
        padding-left: 12px !important;
        padding-right: 12px !important;
      }
      /* Fullscreen compose on mobile */
      html.ady-redesign .b-compose,
      html.ady-redesign .b-compose.ady-compose-expanded,
      html.ady-redesign .modal.b-compose {
        position: fixed !important;
        inset: 0 !important;
        top: 0 !important;
        left: 0 !important;
        right: 0 !important;
        bottom: 0 !important;
        width: 100vw !important;
        max-width: 100vw !important;
        height: 100dvh !important;
        max-height: 100dvh !important;
        margin: 0 !important;
        transform: none !important;
        border-radius: 0 !important;
        border: 0 !important;
      }
      html.ady-redesign .b-compose .minimize-custom,
      html.ady-redesign .b-compose .ady-compose-expand-btn {
        display: none !important;
      }
      html.ady-redesign .b-compose .modal-header.b-header-toolbar {
        display: flex !important;
        flex-wrap: nowrap !important;
        align-items: center !important;
        gap: 6px !important;
        padding: 8px 10px !important;
        overflow-x: auto !important;
        scrollbar-width: none !important;
      }
      html.ady-redesign .b-compose .modal-header.b-header-toolbar::-webkit-scrollbar {
        display: none !important;
      }
      html.ady-redesign .b-compose .modal-header.b-header-toolbar .button-send,
      html.ady-redesign .b-compose .modal-header.b-header-toolbar .button-save,
      html.ady-redesign .b-compose .modal-header.b-header-toolbar .button-delete {
        flex: 0 0 auto !important;
        width: auto !important;
        min-width: max-content !important;
        height: 38px !important;
        padding: 0 12px !important;
        font-size: 13px !important;
        white-space: nowrap !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
      }
      html.ady-redesign .b-compose .modal-header.b-header-toolbar .saved-time,
      html.ady-redesign .b-compose .modal-header.b-header-toolbar .ady-compose-opt-btn {
        flex: 0 0 auto !important;
      }
      html.ady-redesign .b-compose .e-table .e-cell.e-label {
        width: 58px !important;
        min-width: 58px !important;
      }
      html.ady-redesign .b-compose .e-cell.e-value .pull-right {
        font-size: 12px !important;
        white-space: nowrap !important;
      }
      html.ady-redesign .b-compose .e-cell.e-value .pull-right .i18n:last-child {
        display: none !important;
      }
      /* Responsive modals */
      html.ady-redesign .ady-ab-modal,
      html.ady-redesign .ady-local-overlay,
      html.ady-redesign .ady-draft-confirm-modal {
        width: 96vw !important;
        max-width: 96vw !important;
        max-height: 92dvh !important;
      }
      html.ady-redesign .ady-ab-body {
        grid-template-columns: 1fr !important;
      }
    }

    /* ===== v4.9.0 Full Settings Redesign (scoped to html.ady-settings-redesign) ===== */
    html.ady-settings-redesign {
      --ady-bg: #19191a;
      --ady-paper: #212123;
      --ady-paper-strong: #272729;
      --ady-surface: #2f3033;
      --ady-ink: #e7e8ea;
      --ady-ink-soft: #b8bbc2;
      --ady-muted: #8c8e94;
      --ady-line: rgba(255, 255, 255, 0.08);
      --ady-line-strong: rgba(255, 255, 255, 0.14);
      --ady-accent: #3b82f6;
      --ady-accent-bg: rgba(59, 130, 246, 0.16);
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    }
    html.ady-settings-redesign[data-ady-theme="light"] {
      --ady-bg: #f1f5f9;
      --ady-paper: #ffffff;
      --ady-paper-strong: #ffffff;
      --ady-surface: #f8fafc;
      --ady-ink: #0f172a;
      --ady-ink-soft: #334155;
      --ady-muted: #64748b;
      --ady-line: #e2e8f0;
      --ady-line-strong: #cbd5e1;
      --ady-accent: #2563eb;
      --ady-accent-bg: rgba(37, 99, 235, 0.1);
    }
    html.ady-settings-redesign body {
      background: var(--ady-bg) !important;
      color: var(--ady-ink) !important;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    }
    html.ady-settings-redesign #rl-left {
      width: 248px !important;
      background: var(--ady-paper) !important;
      border-right: 1px solid var(--ady-line) !important;
      box-sizing: border-box !important;
    }
    html.ady-settings-redesign #rl-left .ui-resizable-handle,
    html.ady-settings-redesign #rl-right .ui-resizable-handle,
    html.ady-settings-redesign .opentip-container {
      display: none !important;
      opacity: 0 !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }
    html.ady-settings-redesign #rl-right {
      left: 248px !important;
      background: var(--ady-bg) !important;
      color: var(--ady-ink) !important;
    }
    html.ady-settings-redesign .b-settins-left,
    html.ady-settings-redesign .b-settins-left > .b-content,
    html.ady-settings-redesign .b-settins-left .thm-settings-menu {
      background: var(--ady-paper) !important;
      box-shadow: none !important;
      border: 0 !important;
      display: flex !important;
      flex-direction: column !important;
      height: 100% !important;
      box-sizing: border-box !important;
    }
    html.ady-settings-redesign #rl-left .buttonResize {
      display: none !important;
    }
    html.ady-settings-redesign #rl-right .b-toolbar .button-back {
      display: inline-flex !important;
      align-items: center !important;
      gap: 7px !important;
      background: var(--ady-surface) !important;
      color: var(--ady-ink) !important;
      border: 1px solid var(--ady-line-strong) !important;
      border-radius: 9px !important;
      padding: 6px 13px !important;
      font-size: 13px !important;
      font-weight: 500 !important;
      text-shadow: none !important;
      box-shadow: none !important;
      cursor: pointer !important;
    }
    html.ady-settings-redesign #rl-right .b-toolbar .button-back:hover {
      border-color: var(--ady-accent) !important;
      background: var(--ady-accent-bg) !important;
      color: var(--ady-ink) !important;
    }
    html.ady-settings-redesign #rl-right .b-system-drop-down {
      display: flex !important;
      align-items: center !important;
      gap: 8px !important;
    }
    html.ady-settings-redesign #rl-right .b-toolbar .accountPlace,
    html.ady-settings-redesign #rl-right .b-system-drop-down .label,
    html.ady-settings-redesign #rl-right .b-system-drop-down .account-name,
    html.ady-settings-redesign #rl-right .b-system-drop-down .g-ui-user-select-none {
      background: transparent !important;
      background-color: transparent !important;
      color: var(--ady-ink-soft) !important;
      font-size: 13px !important;
      font-weight: 500 !important;
      text-shadow: none !important;
      box-shadow: none !important;
      border: 0 !important;
      padding: 0 6px !important;
      line-height: 32px !important;
    }
    html.ady-settings-redesign #rl-right .b-system-drop-down .system-dropdown i.icon-user,
    html.ady-settings-redesign #rl-right #top-system-dropdown-id i.icon-user {
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      width: 16px !important;
      height: 16px !important;
      color: var(--ady-ink) !important;
      vertical-align: middle !important;
    }
    html.ady-settings-redesign #rl-right .b-system-drop-down .system-dropdown i.icon-user svg,
    html.ady-settings-redesign #rl-right #top-system-dropdown-id i.icon-user svg {
      display: block !important;
      width: 16px !important;
      height: 16px !important;
    }
    html.ady-settings-redesign #rl-right .b-system-drop-down .system-dropdown {
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 4px !important;
      min-width: 36px !important;
      width: auto !important;
      height: 32px !important;
      padding: 0 10px !important;
      border-radius: 9px !important;
      background: var(--ady-surface) !important;
      border: 1px solid var(--ady-line-strong) !important;
      color: var(--ady-ink) !important;
      box-shadow: none !important;
    }
    html.ady-settings-redesign #rl-right .b-system-drop-down .system-dropdown:hover {
      border-color: var(--ady-accent) !important;
      background: var(--ady-accent-bg) !important;
    }
    html.ady-settings-redesign #rl-right .b-system-drop-down .system-dropdown i.icon-user::before {
      content: none !important;
    }
    html.ady-settings-redesign #rl-right .b-system-drop-down .system-dropdown .caret {
      border-top-color: var(--ady-ink-soft) !important;
      margin-top: 0 !important;
    }
    html.ady-settings-redesign #rl-right .b-settings > .b-content,
    html.ady-settings-redesign #rl-right .b-content.nano,
    html.ady-settings-redesign #rl-right .content-wrapper,
    html.ady-settings-redesign #rl-right .rl-settings-view-model {
      background: var(--ady-bg) !important;
      color: var(--ady-ink) !important;
      border: 0 !important;
      box-shadow: none !important;
      border-radius: 0 !important;
    }
    html.ady-settings-redesign #rl-right .b-toolbar .b-toolbar,
    html.ady-settings-redesign #rl-right .b-system-drop-down .b-toolbar {
      background: transparent !important;
      border: 0 !important;
      padding: 0 !important;
    }
    html.ady-settings-redesign .ady-settings-back-btn {
      display: flex !important;
      align-items: center !important;
      gap: 9px !important;
      width: calc(100% - 24px) !important;
      margin: 14px 12px 10px !important;
      padding: 9px 12px !important;
      border-radius: 10px !important;
      border: 1px solid var(--ady-line-strong) !important;
      background: var(--ady-surface) !important;
      color: var(--ady-ink) !important;
      font-size: 13.5px !important;
      font-weight: 600 !important;
      cursor: pointer !important;
      text-decoration: none !important;
      box-sizing: border-box !important;
      transition: background 120ms ease, border-color 120ms ease !important;
    }
    html.ady-settings-redesign .ady-settings-back-btn:hover {
      border-color: var(--ady-accent) !important;
      background: var(--ady-accent-bg) !important;
    }
    html.ady-settings-redesign .b-settins-left .b-settings-menu {
      display: flex !important;
      flex-direction: column !important;
      padding: 6px 10px 16px !important;
      gap: 2px !important;
      border: 0 !important;
      background: transparent !important;
      flex: 1 1 auto !important;
      overflow-y: auto !important;
    }
    /* Logical visual grouping via CSS order (preserves Knockout bindings) */
    html.ady-settings-redesign .b-settins-left .b-settings-menu > .ady-settings-group-lbl {
      font-size: 11px !important;
      font-weight: 700 !important;
      letter-spacing: 0.06em !important;
      text-transform: uppercase !important;
      color: var(--ady-muted) !important;
      padding: 12px 12px 5px !important;
      pointer-events: none !important;
      user-select: none !important;
    }
    html.ady-settings-redesign .b-settins-left .b-settings-menu > .ady-settings-group-lbl[data-g="core"] { order: 0 !important; padding-top: 4px !important; }
    html.ady-settings-redesign .b-settins-left a.e-item[href$="/settings/general"] { order: 1 !important; }
    html.ady-settings-redesign .b-settins-left a.e-item[href$="/settings/themes"] { order: 2 !important; }
    html.ady-settings-redesign .b-settins-left a.e-item[href$="/settings/folders"] { order: 3 !important; }
    html.ady-settings-redesign .b-settins-left .b-settings-menu > .ady-settings-group-lbl[data-g="mail"] { order: 10 !important; }
    html.ady-settings-redesign .b-settins-left a.e-item[href$="/settings/contacts"] { order: 11 !important; }
    html.ady-settings-redesign .b-settins-left a.e-item[href$="/settings/accounts"] { order: 12 !important; }
    html.ady-settings-redesign .b-settins-left .b-settings-menu > .ady-settings-group-lbl[data-g="sec"] { order: 20 !important; }
    html.ady-settings-redesign .b-settins-left a.e-item[href$="/settings/security"] { order: 21 !important; }
    html.ady-settings-redesign .b-settins-left a.e-item[href$="/settings/change-password"] { order: 22 !important; }
    html.ady-settings-redesign #rl-left .b-settins-left a.e-item[href$="/settings/themes"] {
      display: none !important;
    }
    html.ady-settings-redesign #rl-left .b-settins-left .b-settings-menu a.e-item,
    html.ady-settings-redesign #rl-left .b-settins-left .b-settings-menu a.e-item:link,
    html.ady-settings-redesign #rl-left .b-settins-left .b-settings-menu a.e-item:visited,
    html.ady-settings-redesign #rl-left .b-settins-left .b-settings-menu a.e-item:focus,
    html.ady-settings-redesign #rl-left .b-settins-left .b-settings-menu a.e-item:active {
      display: flex !important;
      align-items: center !important;
      gap: 10px !important;
      width: 100% !important;
      padding: 9px 12px !important;
      margin: 0 !important;
      border-radius: 9px !important;
      border: 0 !important;
      background: transparent !important;
      background-image: none !important;
      color: var(--ady-ink-soft) !important;
      font-size: 13.5px !important;
      font-weight: 500 !important;
      line-height: 1.3 !important;
      text-decoration: none !important;
      text-shadow: none !important;
      box-shadow: none !important;
      outline: none !important;
      box-sizing: border-box !important;
      transition: background 120ms ease, color 120ms ease !important;
    }
    html.ady-settings-redesign #rl-left .b-settins-left .b-settings-menu a.e-item .e-link,
    html.ady-settings-redesign #rl-left .b-settins-left .b-settings-menu a.e-item span {
      display: inline !important;
      color: inherit !important;
      background: transparent !important;
      background-image: none !important;
      text-shadow: none !important;
      box-shadow: none !important;
      border: 0 !important;
      padding: 0 !important;
      margin: 0 !important;
    }
    html.ady-settings-redesign #rl-left .b-settins-left .b-settings-menu a.e-item:hover {
      background: color-mix(in srgb, var(--ady-ink) 7%, transparent) !important;
      color: var(--ady-ink) !important;
    }
    html.ady-settings-redesign #rl-left .b-settins-left .b-settings-menu a.e-item.selected {
      background: var(--ady-accent-bg) !important;
      color: var(--ady-ink) !important;
      font-weight: 600 !important;
    }
    html.ady-settings-redesign #rl-left .b-settins-left .b-settings-menu a.e-item[href$="/settings/themes"],
    html.ady-settings-redesign #rl-left .b-settins-left .b-settings-menu a.e-item[href*="/themes"] {
      display: none !important;
    }
    html.ady-settings-redesign .b-settins-left a.e-item .ady-settings-ico {
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      width: 18px !important;
      height: 18px !important;
      flex: 0 0 18px !important;
      color: inherit !important;
    }
    html.ady-settings-redesign .ady-settings-theme-toggle {
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      width: calc(100% - 24px) !important;
      margin: auto 12px 14px !important;
      padding: 9px 12px !important;
      border-radius: 9px !important;
      border: 1px solid var(--ady-line) !important;
      background: var(--ady-surface) !important;
      color: var(--ady-ink-soft) !important;
      font-size: 12.5px !important;
      font-weight: 500 !important;
      cursor: pointer !important;
      box-sizing: border-box !important;
      flex: 0 0 auto !important;
    }
    html.ady-settings-redesign .ady-settings-theme-toggle:hover {
      color: var(--ady-ink) !important;
      border-color: var(--ady-line-strong) !important;
    }
    /* Top toolbar */
    html.ady-settings-redesign #rl-right .b-toolbar {
      background: var(--ady-paper) !important;
      border-bottom: 1px solid var(--ady-line) !important;
      box-shadow: none !important;
      padding: 8px 20px !important;
    }
    html.ady-settings-redesign #rl-right .b-toolbar .btn,
    html.ady-settings-redesign #rl-right .b-toolbar .dropdown-toggle {
      background: var(--ady-surface) !important;
      color: var(--ady-ink) !important;
      border: 1px solid var(--ady-line-strong) !important;
      border-radius: 8px !important;
      text-shadow: none !important;
      box-shadow: none !important;
    }
    html.ady-settings-redesign #rl-right .dropdown-menu {
      background: var(--ady-paper-strong) !important;
      border: 1px solid var(--ady-line-strong) !important;
      border-radius: 10px !important;
      box-shadow: 0 16px 38px rgba(0, 0, 0, 0.4) !important;
    }
    html.ady-settings-redesign #rl-right .dropdown-menu > li > a {
      color: var(--ady-ink) !important;
    }
    html.ady-settings-redesign #rl-right .dropdown-menu > li > a:hover {
      background: var(--ady-accent-bg) !important;
      color: var(--ady-accent) !important;
    }
    /* Content cards & typography */
    html.ady-settings-redesign #rl-right .b-settings-content {
      background: transparent !important;
      color: var(--ady-ink) !important;
      padding: 24px 32px 48px !important;
      max-width: 860px !important;
      margin: 0 auto !important;
      box-sizing: border-box !important;
    }
    html.ady-settings-redesign #rl-right .b-settings-content .form-horizontal {
      background: var(--ady-paper-strong) !important;
      border: 1px solid var(--ady-line) !important;
      border-radius: 14px !important;
      padding: 20px 24px !important;
      margin: 0 0 18px !important;
      box-sizing: border-box !important;
    }
    html.ady-settings-redesign #rl-right .b-settings-content .legend,
    html.ady-settings-redesign #rl-right .b-settings-content legend {
      display: block !important;
      width: 100% !important;
      box-sizing: border-box !important;
      font-size: 16px !important;
      font-weight: 650 !important;
      color: var(--ady-ink) !important;
      border-bottom: 1px solid var(--ady-line) !important;
      padding: 0 0 12px !important;
      margin: 0 0 16px !important;
      line-height: 1.3 !important;
    }
    html.ady-settings-redesign #rl-right .b-settings-content .control-label,
    html.ady-settings-redesign #rl-right .b-settings-content label,
    html.ady-settings-redesign #rl-right .b-settings-content .i18n {
      color: var(--ady-ink-soft) !important;
    }
    html.ady-settings-redesign #rl-right .b-settings-content input[type="text"],
    html.ady-settings-redesign #rl-right .b-settings-content input[type="password"],
    html.ady-settings-redesign #rl-right .b-settings-content input[type="email"],
    html.ady-settings-redesign #rl-right .b-settings-content input[type="url"],
    html.ady-settings-redesign #rl-right .b-settings-content select,
    html.ady-settings-redesign #rl-right .b-settings-content textarea {
      background: var(--ady-surface) !important;
      color: var(--ady-ink) !important;
      border: 1px solid var(--ady-line-strong) !important;
      border-radius: 8px !important;
      padding: 7px 10px !important;
      box-shadow: none !important;
      font-size: 13.5px !important;
      outline: none !important;
      transition: border-color 120ms ease, box-shadow 120ms ease !important;
    }
    html.ady-settings-redesign #rl-right .b-settings-content input:focus,
    html.ady-settings-redesign #rl-right .b-settings-content select:focus,
    html.ady-settings-redesign #rl-right .b-settings-content textarea:focus {
      border-color: var(--ady-accent) !important;
      box-shadow: 0 0 0 3px var(--ady-accent-bg) !important;
    }
    html.ady-settings-redesign #rl-right .b-settings-content .btn,
    html.ady-settings-redesign #rl-right .b-settings-content button.btn {
      background: var(--ady-surface) !important;
      background-image: none !important;
      color: var(--ady-ink) !important;
      border: 1px solid var(--ady-line-strong) !important;
      border-radius: 9px !important;
      padding: 7px 14px !important;
      font-size: 13px !important;
      font-weight: 500 !important;
      text-shadow: none !important;
      box-shadow: none !important;
      cursor: pointer !important;
    }
    html.ady-settings-redesign #rl-right .b-settings-content .btn:hover,
    html.ady-settings-redesign #rl-right .b-settings-content .btn:focus,
    html.ady-settings-redesign #rl-right .b-settings-content .btn:active {
      border-color: var(--ady-accent) !important;
      color: var(--ady-ink) !important;
      text-decoration: none !important;
      outline: none !important;
    }
    html.ady-settings-redesign #rl-right .b-settings-content .btn-primary,
    html.ady-settings-redesign #rl-right .b-settings-content .button-save,
    html.ady-settings-redesign #rl-right .b-settings-content .button-create-folder,
    html.ady-settings-redesign #rl-right .b-settings-content .button-change-password {
      background: #2563eb !important;
      border-color: #2563eb !important;
      color: #ffffff !important;
    }
    html.ady-settings-redesign #rl-right .b-settings-content .btn-primary:hover,
    html.ady-settings-redesign #rl-right .b-settings-content .button-create-folder:hover,
    html.ady-settings-redesign #rl-right .b-settings-content .button-change-password:hover {
      background: #1d4ed8 !important;
      border-color: #1d4ed8 !important;
    }
    /* Folders table */
    html.ady-settings-redesign #rl-right .b-settings-folders table {
      background: transparent !important;
      border-color: var(--ady-line) !important;
    }
    html.ady-settings-redesign #rl-right .b-settings-folders table tr {
      border-bottom: 1px solid var(--ady-line) !important;
    }
    html.ady-settings-redesign #rl-right .b-settings-folders table tr:hover {
      background: color-mix(in srgb, var(--ady-ink) 4%, transparent) !important;
    }
    html.ady-settings-redesign #rl-right .b-settings-folders table td,
    html.ady-settings-redesign #rl-right .b-settings-folders table th {
      color: var(--ady-ink) !important;
      border-color: var(--ady-line) !important;
      padding: 9px 10px !important;
    }
    /* Themes grid */
    html.ady-settings-redesign #rl-right .b-settings-themes .e-item,
    html.ady-settings-redesign #rl-right .b-settings-themes .e-theme,
    html.ady-settings-redesign #rl-right .b-settings-themes .b-themes-list > * {
      background: var(--ady-surface) !important;
      color: var(--ady-ink) !important;
      border: 1px solid var(--ady-line-strong) !important;
      border-radius: 10px !important;
      overflow: hidden !important;
      box-shadow: none !important;
      transition: transform 120ms ease, border-color 120ms ease, background 120ms ease !important;
    }
    html.ady-settings-redesign #rl-right .b-settings-themes .e-item .e-name {
      color: var(--ady-ink) !important;
      background: transparent !important;
    }
    html.ady-settings-redesign #rl-right .b-settings-themes .e-item:hover,
    html.ady-settings-redesign #rl-right .b-settings-themes .e-theme:hover {
      border-color: var(--ady-accent) !important;
      transform: translateY(-1px) !important;
    }
    html.ady-settings-redesign #rl-right .b-settings-themes .e-item.selected {
      background: var(--ady-accent-bg) !important;
      border-color: var(--ady-accent) !important;
    }
    /* Settings modals (2FA, Create Folder, Identity, etc.) */
    html.ady-settings-redesign .modal {
      background: var(--ady-paper-strong) !important;
      color: var(--ady-ink) !important;
      border: 1px solid var(--ady-line-strong) !important;
      border-radius: 14px !important;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.5) !important;
      overflow: hidden !important;
    }
    html.ady-settings-redesign .modal .modal-header,
    html.ady-settings-redesign .modal .modal-body {
      background: var(--ady-paper-strong) !important;
      color: var(--ady-ink) !important;
    }
    html.ady-settings-redesign .modal .modal-header {
      border-bottom: 1px solid var(--ady-line) !important;
    }
    html.ady-settings-redesign .modal .modal-header h3,
    html.ady-settings-redesign .modal .modal-header .i18n,
    html.ady-settings-redesign .modal .modal-body label,
    html.ady-settings-redesign .modal .modal-body .control-label,
    html.ady-settings-redesign .modal .modal-body .i18n,
    html.ady-settings-redesign .modal .modal-body p,
    html.ady-settings-redesign .modal .modal-body div {
      color: var(--ady-ink-soft) !important;
    }
    html.ady-settings-redesign .modal .modal-header h3,
    html.ady-settings-redesign .modal .modal-header .i18n {
      color: var(--ady-ink) !important;
    }
    html.ady-settings-redesign .modal .modal-header .close {
      color: var(--ady-muted) !important;
      opacity: 1 !important;
      text-shadow: none !important;
    }
    html.ady-settings-redesign .modal .modal-header .close:hover {
      color: var(--ady-ink) !important;
    }
    html.ady-settings-redesign .modal pre,
    html.ady-settings-redesign .modal code {
      background: var(--ady-surface) !important;
      color: var(--ady-ink) !important;
      border: 1px solid var(--ady-line-strong) !important;
      border-radius: 8px !important;
    }
    /* Keep QR code scannable on white pad */
    html.ady-settings-redesign .b-two-factor-content img {
      background: #ffffff !important;
      padding: 8px !important;
      border-radius: 10px !important;
    }
    html.ady-settings-redesign .modal .modal-footer {
      background: var(--ady-paper) !important;
      border-top: 1px solid var(--ady-line) !important;
      box-shadow: none !important;
    }
    html.ady-settings-redesign .modal .btn,
    html.ady-settings-redesign .modal a.btn,
    html.ady-settings-redesign .modal button.btn {
      background: var(--ady-surface) !important;
      background-image: none !important;
      color: var(--ady-ink) !important;
      border: 1px solid var(--ady-line-strong) !important;
      border-radius: 8px !important;
      text-shadow: none !important;
      box-shadow: none !important;
    }
    html.ady-settings-redesign .modal .btn-danger {
      background: #dc2626 !important;
      border-color: #dc2626 !important;
      color: #ffffff !important;
    }
    html.ady-settings-redesign .modal .btn-success,
    html.ady-settings-redesign .modal .btn-primary {
      background: #2563eb !important;
      border-color: #2563eb !important;
      color: #ffffff !important;
    }
    html.ady-settings-redesign .modal input,
    html.ady-settings-redesign .modal select,
    html.ady-settings-redesign .modal textarea {
      background: var(--ady-surface) !important;
      color: var(--ady-ink) !important;
      border: 1px solid var(--ady-line-strong) !important;
      border-radius: 8px !important;
      box-shadow: none !important;
    }
    /* Clean full-width sidebar pills */
    html.ady-settings-redesign .b-settins-left a.e-item {
      width: 100% !important;
      box-sizing: border-box !important;
    }

    /* ===== v4.10.0/4.10.4 Modern Splash Screen & 503 Recovery ===== */
    html:not(.rl-started) #rl-loading {
      opacity: 0 !important;
      pointer-events: none !important;
      visibility: hidden !important;
    }
    html.rl-started #ady-splash-overlay {
      display: none !important;
    }
    #ady-splash-inner {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 14px;
      max-width: 380px;
      padding: 24px;
    }
    #ady-splash-logo {
      width: 56px;
      height: 56px;
      border-radius: 16px;
      background: #2563eb;
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 12px 30px rgba(37, 99, 235, 0.35);
    }
    #ady-splash-title {
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.02em;
    }
    #ady-splash-spinner {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      border: 3px solid rgba(59, 130, 246, 0.22);
      border-top-color: #3b82f6;
      animation: ady-splash-spin 0.8s linear infinite;
    }
    @keyframes ady-splash-spin {
      to { transform: rotate(360deg); }
    }
    #ady-splash-status {
      font-size: 13.5px;
      line-height: 1.45;
      color: #9ca3af;
    }
    html[data-ady-theme="light"] #ady-splash-status {
      color: #64748b;
    }
    #ady-splash-retry {
      display: none;
      margin-top: 4px;
      padding: 9px 18px;
      border-radius: 9px;
      border: 0;
      background: #2563eb;
      color: #ffffff;
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
    }
    #ady-splash-retry:hover {
      background: #1d4ed8;
    }

    /* ===== v4.10.1/4.10.7 Login & Pre-Login Mandatory 2FA Screen Cleanup ===== */
    html:not(.rl-user-auth) body,
    html:not(.rl-user-auth) #rl-bg {
      background: #19191a !important;
      background-image: none !important;
      color: #e7e8ea !important;
    }
    html[data-ady-theme="light"]:not(.rl-user-auth) body,
    html[data-ady-theme="light"]:not(.rl-user-auth) #rl-bg {
      background: #f1f5f9 !important;
      color: #0f172a !important;
    }
    html:not(.rl-user-auth) #rl-left {
      display: none !important;
    }
    html:not(.rl-user-auth) #rl-right {
      left: 0 !important;
      width: 100% !important;
    }
    html:not(.rl-user-auth) .b-two-factor-content {
      background: #232325 !important;
      color: #e7e8ea !important;
      border: 1px solid rgba(255, 255, 255, 0.12) !important;
      border-radius: 16px !important;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55) !important;
      overflow: hidden !important;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    }
    html:not(.rl-user-auth) .b-two-factor-content .modal-header,
    html:not(.rl-user-auth) .b-two-factor-content .modal-body {
      background: #232325 !important;
      color: #e7e8ea !important;
    }
    html:not(.rl-user-auth) .b-two-factor-content .modal-header {
      border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
      padding: 16px 22px !important;
    }
    html:not(.rl-user-auth) .b-two-factor-content .modal-header h3 {
      color: #e7e8ea !important;
      font-size: 18px !important;
      font-weight: 650 !important;
      margin: 0 !important;
    }
    html:not(.rl-user-auth) .b-two-factor-content .modal-body label,
    html:not(.rl-user-auth) .b-two-factor-content .modal-body .control-label,
    html:not(.rl-user-auth) .b-two-factor-content .modal-body .i18n,
    html:not(.rl-user-auth) .b-two-factor-content .modal-body p,
    html:not(.rl-user-auth) .b-two-factor-content .modal-body div {
      color: #b8bbc2 !important;
    }
    html:not(.rl-user-auth) .b-two-factor-content .modal-body strong,
    html:not(.rl-user-auth) .b-two-factor-content .modal-body .controls > div {
      color: #e7e8ea !important;
    }
    html:not(.rl-user-auth) .b-two-factor-content .modal-body blockquote {
      border-left-color: rgba(255, 255, 255, 0.16) !important;
    }
    html:not(.rl-user-auth) .b-two-factor-content a,
    html:not(.rl-user-auth) .b-two-factor-content .g-ui-link {
      color: #60a5fa !important;
    }
    html:not(.rl-user-auth) .b-two-factor-content pre,
    html:not(.rl-user-auth) .b-two-factor-content code {
      background: #2f3033 !important;
      color: #e7e8ea !important;
      border: 1px solid rgba(255, 255, 255, 0.14) !important;
      border-radius: 8px !important;
    }
    html:not(.rl-user-auth) .b-two-factor-content img {
      background: #ffffff !important;
      padding: 8px !important;
      border-radius: 10px !important;
    }
    html:not(.rl-user-auth) .b-two-factor-content .modal-footer {
      background: #1d1d1f !important;
      border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
      box-shadow: none !important;
      padding: 14px 22px !important;
    }
    html:not(.rl-user-auth) .b-two-factor-content .btn,
    html:not(.rl-user-auth) .b-two-factor-content a.btn,
    html:not(.rl-user-auth) .b-two-factor-content button.btn {
      background: #2f3033 !important;
      background-image: none !important;
      color: #e7e8ea !important;
      border: 1px solid rgba(255, 255, 255, 0.14) !important;
      border-radius: 9px !important;
      padding: 7px 14px !important;
      text-shadow: none !important;
      box-shadow: none !important;
    }
    html:not(.rl-user-auth) .b-two-factor-content .btn-danger {
      background: #dc2626 !important;
      border-color: #dc2626 !important;
      color: #ffffff !important;
    }
    html:not(.rl-user-auth) .b-two-factor-content .btn-primary,
    html:not(.rl-user-auth) .b-two-factor-content .btn-success {
      background: #2563eb !important;
      border-color: #2563eb !important;
      color: #ffffff !important;
    }
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-two-factor-content,
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-two-factor-content .modal-header,
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-two-factor-content .modal-body {
      background: #ffffff !important;
      color: #0f172a !important;
      border-color: #e2e8f0 !important;
    }
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-two-factor-content .modal-header h3,
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-two-factor-content .modal-body strong {
      color: #0f172a !important;
    }
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-two-factor-content .modal-body label,
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-two-factor-content .modal-body .i18n,
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-two-factor-content .modal-body p {
      color: #334155 !important;
    }
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-two-factor-content .modal-footer {
      background: #f8fafc !important;
      border-top-color: #e2e8f0 !important;
    }
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-two-factor-content .btn:not(.btn-danger):not(.btn-primary):not(.btn-success) {
      background: #f1f5f9 !important;
      color: #0f172a !important;
      border-color: #cbd5e1 !important;
    }
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-two-factor-content a,
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-two-factor-content .g-ui-link {
      color: #2563eb !important;
    }
    html:not(.rl-user-auth) body {
      background: #141416 !important;
      background-image: radial-gradient(circle at 50% 42%, rgba(37, 99, 235, 0.11), transparent 50%) !important;
    }
    html[data-ady-theme="light"]:not(.rl-user-auth) body {
      background: #f1f5f9 !important;
      background-image: radial-gradient(circle at 50% 42%, rgba(37, 99, 235, 0.08), transparent 50%) !important;
    }
    html:not(.rl-user-auth) .b-login-content {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    }
    html:not(.rl-user-auth) .b-login-content .loginFormWrapper {
      background: transparent !important;
      padding: 0 16px !important;
      box-sizing: border-box !important;
    }
    html:not(.rl-user-auth) .b-login-content form.loginForm {
      display: flex !important;
      flex-direction: column !important;
      width: 368px !important;
      max-width: calc(100vw - 32px) !important;
      margin: 0 auto !important;
      padding: 34px 28px 28px !important;
      background: #1f2023 !important;
      border: 1px solid rgba(255, 255, 255, 0.09) !important;
      border-radius: 18px !important;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.50) !important;
      box-sizing: border-box !important;
      text-align: left !important;
    }
    html:not(.rl-user-auth) .b-login-content form.loginForm::before {
      content: "AdygMail";
      order: 0;
      display: block;
      text-align: center;
      font-size: 21px;
      font-weight: 700;
      letter-spacing: -0.02em;
      line-height: 1.25;
      color: #f3f4f6;
      padding-top: 66px;
      margin: 0 0 22px 0;
      background-image: url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2252%22%20height%3D%2252%22%20viewBox%3D%220%200%2052%2052%22%3E%3Crect%20width%3D%2252%22%20height%3D%2252%22%20rx%3D%2214%22%20fill%3D%22%232563eb%22%2F%3E%3Crect%20x%3D%2214%22%20y%3D%2218%22%20width%3D%2224%22%20height%3D%2216%22%20rx%3D%223%22%20fill%3D%22none%22%20stroke%3D%22%23ffffff%22%20stroke-width%3D%222.2%22%20stroke-linejoin%3D%22round%22%2F%3E%3Cpath%20d%3D%22M15%2019.5l11%208%2011-8%22%20fill%3D%22none%22%20stroke%3D%22%23ffffff%22%20stroke-width%3D%222.2%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E");
      background-repeat: no-repeat;
      background-position: center top;
      background-size: 52px 52px;
    }
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-login-content form.loginForm::before {
      color: #0f172a;
    }
    html:not(.rl-user-auth) .b-login-content form.loginForm > .controls {
      order: 1;
      margin: 0 0 14px 0 !important;
      padding: 0 !important;
      text-align: left !important;
    }
    html:not(.rl-user-auth) .b-login-content form.loginForm > .controls.clearfix {
      order: 2;
      margin: 2px 0 18px 0 !important;
    }
    html:not(.rl-user-auth) .b-login-content form.loginForm > .controls.controls-submit-wrp,
    html:not(.rl-user-auth) .b-login-content form.loginForm > .controls.controls-submit-wrp.display-none {
      order: 3;
      display: block !important;
      margin: 0 !important;
    }
    html:not(.rl-user-auth) .b-login-content .input-append {
      position: relative !important;
      display: block !important;
      width: 100% !important;
      margin: 0 !important;
      font-size: 0 !important;
      line-height: 0 !important;
      white-space: nowrap !important;
    }
    html:not(.rl-user-auth) .b-login-content input[type="text"],
    html:not(.rl-user-auth) .b-login-content input[type="email"],
    html:not(.rl-user-auth) .b-login-content input[type="password"] {
      display: block !important;
      width: 100% !important;
      height: 44px !important;
      margin: 0 !important;
      padding: 0 44px 0 14px !important;
      background: #2b2c30 !important;
      color: #f1f2f4 !important;
      border: 1px solid rgba(255, 255, 255, 0.12) !important;
      border-radius: 10px !important;
      box-shadow: none !important;
      outline: none !important;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
      font-size: 14px !important;
      line-height: 44px !important;
      box-sizing: border-box !important;
      transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease !important;
    }
    html:not(.rl-user-auth) .b-login-content input::placeholder {
      color: #828691 !important;
      opacity: 1 !important;
    }
    html:not(.rl-user-auth) .b-login-content input:focus {
      border-color: #3b82f6 !important;
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.22) !important;
      background: #303237 !important;
    }
    html:not(.rl-user-auth) .b-login-content .input-append > .add-on {
      position: absolute !important;
      right: 10px !important;
      top: 50% !important;
      transform: translateY(-50%) !important;
      width: 24px !important;
      height: 24px !important;
      padding: 0 !important;
      margin: 0 !important;
      background: transparent !important;
      border: 0 !important;
      box-shadow: none !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      color: #9ca3af !important;
      text-shadow: none !important;
      line-height: 1 !important;
      font-size: 14px !important;
      pointer-events: none !important;
      z-index: 2 !important;
    }
    html:not(.rl-user-auth) .b-login-content form.loginForm .input-append > .add-on > i,
    html:not(.rl-user-auth) .b-login-content .thm-login .input-append > .add-on > i {
      color: #9ca3af !important;
      font-size: 15px !important;
      line-height: 1 !important;
      margin: 0 !important;
      padding: 0 !important;
      width: auto !important;
      height: auto !important;
      display: inline-block !important;
      opacity: 1 !important;
    }
    /* Hide the tiny overlapping blue arrow button inside password field; full-width Войти button handles submit */
    html:not(.rl-user-auth) .b-login-content form.loginForm .input-append > .add-on > button.btn-submit-icon-wrp {
      display: none !important;
    }
    /* Hide obsolete MobileVersion link and phone icon completely */
    html:not(.rl-user-auth) .b-login-content .e-mobile-switcher,
    html:not(.rl-user-auth) .b-login-content .thm-mobile-switcher,
    html:not(.rl-user-auth) .b-login-content a[href*="MobileVersion"],
    html:not(.rl-user-auth) .b-login-content .mobile-version {
      display: none !important;
    }
    /* Modern custom checkbox for Запомнить меня */
    html:not(.rl-user-auth) .b-login-content .signMeLabel {
      display: flex !important;
      align-items: center !important;
      margin: 0 !important;
      padding: 0 !important;
      float: none !important;
    }
    html:not(.rl-user-auth) .b-login-content .e-checkbox {
      display: inline-flex !important;
      align-items: center !important;
      gap: 9px !important;
      margin: 0 !important;
      padding: 2px 0 !important;
      font-size: 0 !important;
      line-height: 1 !important;
      color: #c2c5cc !important;
      cursor: pointer !important;
      user-select: none !important;
    }
    html:not(.rl-user-auth) .b-login-content .e-checkbox .sub-label {
      font-size: 13px !important;
      font-weight: 500 !important;
      line-height: 18px !important;
      color: #c2c5cc !important;
    }
    html:not(.rl-user-auth) .b-login-content .e-checkbox i.e-checkbox-icon {
      display: inline-block !important;
      flex: 0 0 18px !important;
      width: 18px !important;
      height: 18px !important;
      margin: 0 !important;
      padding: 0 !important;
      border-radius: 5px !important;
      border: 1.5px solid rgba(255, 255, 255, 0.28) !important;
      background-color: #2b2c30 !important;
      background-repeat: no-repeat !important;
      background-position: center !important;
      background-size: 12px 12px !important;
      box-sizing: border-box !important;
      transition: background-color 0.12s ease, border-color 0.12s ease !important;
    }
    html:not(.rl-user-auth) .b-login-content .e-checkbox i.e-checkbox-icon::before {
      content: "" !important;
      display: none !important;
    }
    html:not(.rl-user-auth) .b-login-content .e-checkbox i.e-checkbox-icon.icon-checkbox-checked {
      background-color: #2563eb !important;
      border-color: #2563eb !important;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23ffffff' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='20 6 9 17 4 12'/%3E%3C/svg%3E") !important;
    }
    /* High-specificity full-width primary Войти button */
    html:not(.rl-user-auth) .b-login-content .thm-login .controls .btn.buttonLogin,
    html:not(.rl-user-auth) .b-login-content form.loginForm .controls-submit-wrp button.buttonLogin {
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      width: 100% !important;
      height: 44px !important;
      padding: 0 16px !important;
      margin: 0 !important;
      background: #2563eb !important;
      background-color: #2563eb !important;
      background-image: none !important;
      border: 0 !important;
      border-radius: 10px !important;
      color: #ffffff !important;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
      font-size: 14px !important;
      font-weight: 600 !important;
      line-height: 1 !important;
      letter-spacing: 0 !important;
      text-transform: none !important;
      text-shadow: none !important;
      box-shadow: 0 4px 14px rgba(37, 99, 235, 0.34) !important;
      cursor: pointer !important;
      transition: background-color 0.15s ease, transform 0.08s ease !important;
    }
    html:not(.rl-user-auth) .b-login-content .thm-login .controls .btn.buttonLogin span {
      color: #ffffff !important;
      text-transform: none !important;
    }
    html:not(.rl-user-auth) .b-login-content .thm-login .controls .btn.buttonLogin:hover,
    html:not(.rl-user-auth) .b-login-content form.loginForm .controls-submit-wrp button.buttonLogin:hover {
      background: #1d4ed8 !important;
      background-color: #1d4ed8 !important;
    }
    html:not(.rl-user-auth) .b-login-content .thm-login .controls .btn.buttonLogin:active {
      transform: translateY(1px) !important;
    }
    html:not(.rl-user-auth) .b-login-content a {
      color: #60a5fa !important;
    }
    /* Light theme parity */
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-login-content form.loginForm {
      background: #ffffff !important;
      border-color: #e2e8f0 !important;
      box-shadow: 0 20px 56px rgba(15, 23, 42, 0.10) !important;
    }
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-login-content input[type="text"],
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-login-content input[type="email"],
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-login-content input[type="password"] {
      background: #f8fafc !important;
      color: #0f172a !important;
      border-color: #cbd5e1 !important;
    }
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-login-content input::placeholder {
      color: #94a3b8 !important;
    }
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-login-content input:focus {
      background: #ffffff !important;
      border-color: #2563eb !important;
    }
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-login-content form.loginForm .input-append > .add-on > i,
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-login-content .thm-login .input-append > .add-on > i {
      color: #64748b !important;
      opacity: 1 !important;
    }
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-login-content .e-checkbox .sub-label {
      color: #475569 !important;
    }
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-login-content .e-checkbox i.e-checkbox-icon {
      background-color: #f8fafc !important;
      border-color: #cbd5e1 !important;
    }
    html[data-ady-theme="light"]:not(.rl-user-auth) .b-login-content .e-checkbox i.e-checkbox-icon.icon-checkbox-checked {
      background-color: #2563eb !important;
      border-color: #2563eb !important;
    }
  `;
  document.documentElement.appendChild(style);

  function rememberOriginal(element) {
    if (element && !originals.has(element)) originals.set(element, element.getAttribute('style'));
  }

  function setImportant(element, property, value) {
    if (!element) return;
    element.style.setProperty(property, value, 'important');
  }

  function restoreOriginals() {
    for (const [element, original] of originals) {
      if (!element.isConnected) continue;
      if (original === null) element.removeAttribute('style');
      else element.setAttribute('style', original);
    }
  }

  function clamp(value, min, max) {
    return Math.round(Math.min(Math.max(value, min), Math.max(min, max)));
  }

  function applyLayout(persist = false) {
    if (!isRedesignRuntimeActive()) return;
    if (window.innerWidth < 320 || !center || !left || !right || !subLeft || !subRight) return;
    const total = center.getBoundingClientRect().width;
    if (!Number.isFinite(total) || total < 400) return;
    const clampedFolder = clamp(state.folderWidth, MIN_FOLDER, Math.min(340, total - MIN_LIST - MIN_READER));
    const clampedList = clamp(state.listWidth, MIN_LIST, total - clampedFolder - MIN_READER);
    if (persist) {
      state.folderWidth = clampedFolder;
      state.listWidth = clampedList;
    }

    const effectiveFolderWidth = state.collapsed ? 56 : clampedFolder;
    document.documentElement.style.setProperty('--ady-folder-width', `${effectiveFolderWidth}px`);

    setImportant(left, 'left', '0px');
    setImportant(left, 'right', 'auto');
    setImportant(left, 'width', `${effectiveFolderWidth}px`);
    setImportant(right, 'left', state.focus ? '0px' : `${effectiveFolderWidth}px`);
    setImportant(right, 'right', '0px');
    // v4.0.0 Mail.ru-style full-width list + fullscreen reader overlay
    setImportant(subLeft, 'left', '0px');
    setImportant(subLeft, 'right', '0px');
    setImportant(subLeft, 'width', 'auto');
    setImportant(subRight, 'left', '0px');
    setImportant(subRight, 'right', '0px');
    setImportant(subRight, 'width', 'auto');

    const messageFullscreen = Boolean(document.querySelector('#rl-sub-right .messageView.message-focused'));
    const hideResizers = state.focus || messageFullscreen;
    if (folderHandle) {
      folderHandle.style.left = `${effectiveFolderWidth}px`;
      folderHandle.style.display = (state.collapsed || hideResizers) ? 'none' : 'block';
      folderHandle.style.pointerEvents = hideResizers ? 'none' : '';
    }
    if (listHandle) {
      listHandle.style.display = 'none';
      listHandle.style.pointerEvents = 'none';
    }

    if (persist) {
      GM_setValue(KEYS.folderWidth, state.folderWidth);
      GM_setValue(KEYS.listWidth, state.listWidth);
    }
  }

  // Keep the footer actions semantic: RainLoop uses data-bind="click: createFolder"
  // and "click: configureFolders", not positional button indexes.
  function updateFolderFooterIcons() {
    if (!isRedesignRuntimeActive()) return;

    document.querySelectorAll('#rl-left .b-footer .btn').forEach((button) => {
      const binding = button.getAttribute('data-bind') || '';
      let iconName = '';
      let actionTitle = '';

      if (button.classList.contains('buttonResize') || /leftPanelDisabled/.test(binding)) {
        iconName = state.collapsed ? 'panelLeftOpen' : 'panelLeftClose';
        actionTitle = state.collapsed ? 'Развернуть боковую панель' : 'Свернуть боковую панель';
      } else if (/\bcreateFolder\b/.test(binding)) {
        iconName = 'folderAdd';
        actionTitle = 'Создать папку';
      } else if (/\bconfigureFolders\b/.test(binding)) {
        iconName = 'settings';
        actionTitle = 'Настроить папки';
      } else {
        return;
      }

      const icon = button.querySelector('i');
      if (!icon) return;
      if (icon.dataset.adyActionIcon !== iconName || !icon.querySelector('svg.ady-inline-icon')) {
        icon.innerHTML = getActionIcon(iconName);
        icon.dataset.adyActionIcon = iconName;
      }
      icon.classList.add('ady-icon-replaced');
      icon.style.setProperty('background-image', 'none', 'important');
      icon.style.setProperty('background', 'transparent', 'important');
      button.title = actionTitle;
      button.setAttribute('aria-label', actionTitle);
    });
  }

  // RainLoop publishes IMAP QUOTA as [usedKiB, limitKiB]. Do not estimate
  // mailbox capacity or retain values across account switches.
  let quotaData = null;
  let quotaAccount = '';
  let quotaWaitForAccount = false;
  let quotaHookInstalled = false;

  function activeQuotaAccount() {
    const current = document.querySelector('#rl-right .g-ui-menu .account-item.current .email-title');
    const displayed = current?.textContent || document.querySelector('.accountPlace')?.textContent || '';
    return displayed.match(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/)?.[0]?.toLowerCase() || '';
  }

  function synchronizeQuotaAccount() {
    const account = activeQuotaAccount();
    if (!account) return;
    if (quotaAccount && quotaAccount !== account) {
      quotaData = null;
      quotaWaitForAccount = true;
    }
    quotaAccount = account;
  }

  function formatQuotaBytes(value) {
    if (!Number.isFinite(value) || value < 0) return '';
    const units = ['Б', 'КБ', 'МБ', 'ГБ', 'ТБ'];
    let size = value;
    let unit = 0;
    while (size >= 1024 && unit < units.length - 1) {
      size /= 1024;
      unit += 1;
    }
    return new Intl.NumberFormat('ru-RU', {
      maximumFractionDigits: unit === 0 ? 0 : (size < 10 ? 2 : 1)
    }).format(size) + ' ' + units[unit];
  }

  const infiniteListState = {
    folderKey: '',
    baseLimit: 30,
    extraLimit: 0,
    maxLimit: 2000,
    lastTotal: 0,
    lastCount: 0,
    savedScrollTop: null,
    savedAnchor: null,
    pending: false
  };

  function getRowAnchorKey(row) {
    if (!row) return '';
    try {
      const page = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
      const d = page?.ko?.dataFor ? page.ko.dataFor(row) : null;
      if (d) {
        const hash = typeof d.hash === 'function' ? d.hash() : d.hash;
        if (hash) return `h:${hash}`;
        const uid = typeof d.uid === 'function' ? d.uid() : d.uid;
        if (uid) return `u:${uid}`;
      }
    } catch (_) { /* ignore */ }
    return '';
  }

  function captureScrollAnchor(scroller) {
    const sc = scroller || getMessageListScrollTarget();
    if (!sc || sc.scrollTop <= 0) return null;
    const scRect = sc.getBoundingClientRect();
    const rows = sc.querySelectorAll('.messageListItem');
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const rr = r.getBoundingClientRect();
      if (rr.bottom > scRect.top + 2) {
        const key = getRowAnchorKey(r);
        if (key) {
          return { key, offset: rr.top - scRect.top, fallbackY: sc.scrollTop };
        }
        break;
      }
    }
    return { key: '', offset: 0, fallbackY: sc.scrollTop };
  }

  function restoreScrollAnchor(sc, anchor) {
    if (!sc || !anchor) return false;
    if (anchor.key) {
      const scRect = sc.getBoundingClientRect();
      const rows = sc.querySelectorAll('.messageListItem');
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        if (getRowAnchorKey(r) === anchor.key) {
          const rr = r.getBoundingClientRect();
          const delta = (rr.top - scRect.top) - anchor.offset;
          if (Math.abs(delta) > 1) {
            const maxScroll = Math.max(0, sc.scrollHeight - sc.clientHeight);
            sc.scrollTop = Math.min(maxScroll, Math.max(0, sc.scrollTop + delta));
          }
          return true;
        }
      }
    }
    const maxScroll = Math.max(0, sc.scrollHeight - sc.clientHeight);
    const targetY = Math.min(anchor.fallbackY, maxScroll);
    if (sc.scrollTop < Math.max(0, targetY - 120)) {
      sc.scrollTop = targetY;
      return true;
    }
    return false;
  }

  function updateListFooterStatus() {
    if (!isRedesignRuntimeActive()) return;
    const footer = document.querySelector('#rl-sub-left .b-footer.thm-message-list-bottom-toolbar');
    if (!footer) return;
    let status = footer.querySelector(':scope > .ady-list-status');
    if (!status) {
      status = document.createElement('div');
      status.className = 'ady-list-status';
      footer.appendChild(status);
    }
    if (infiniteListState.pending) {
      status.innerHTML = '<span class="ady-list-spinner" aria-hidden="true"></span><span>Загрузка ещё писем…</span>';
      return;
    }
    const domCount = document.querySelectorAll('#rl-sub-left .messageListItem').length;
    const shown = infiniteListState.lastCount || domCount;
    const total = infiniteListState.lastTotal;
    if (total > 0 && shown >= total) {
      status.textContent = `Показаны все ${total}`;
      return;
    }
    if (shown >= infiniteListState.maxLimit && total > shown) {
      status.innerHTML = `<span>Показано ${shown} из ${total}</span><button type="button" class="ady-list-pager-btn">Показать страницы</button>`;
      status.querySelector('.ady-list-pager-btn')?.addEventListener('click', () => {
        document.documentElement.classList.add('ady-show-pager');
      }, { once: true });
      return;
    }
    status.textContent = total > 0 ? `Показано ${shown} из ${total}` : (shown > 0 ? `Показано ${shown}` : '');
  }

  function installQuotaHook() {
    if (quotaHookInstalled) return;
    const page = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    if (typeof page?.rl?.addHook !== 'function') return;
    page.rl.addHook('ajax-default-response', (action, data) => {
      if (action === 'Message' && data?.Result) {
        try { cacheSnippetFromMessageResult(data.Result); } catch (_) { /* ignore */ }
        try { handleLocalArchiveMessageResponse(data.Result); } catch (_) { /* ignore */ }
        return;
      }
      if (action === 'MessageList' && data?.Result) {
        try { handleLocalArchiveMessageListResponse(data.Result); } catch (_) { /* ignore */ }
        infiniteListState.lastTotal = Number(data.Result.MessageCount ?? 0);
        infiniteListState.lastCount = Array.isArray(data.Result['@Collection']) ? data.Result['@Collection'].length : 0;
        const restoreAnchor = infiniteListState.savedAnchor;
        const restoreY = infiniteListState.savedScrollTop;
        const wasPending = infiniteListState.pending;
        infiniteListState.pending = false;
        infiniteListState.savedScrollTop = null;
        infiniteListState.savedAnchor = null;
        if (restoreAnchor || restoreY !== null) {
          const anchor = restoreAnchor || { key: '', offset: 0, fallbackY: restoreY };
          const restoreScroll = (isFollowup) => {
            const fresh = getMessageListScrollTarget();
            if (!fresh) return;
            // Re-apply date group headers BEFORE measuring so row offsets already include headers.
            try { normalizeMessageListLayout(); } catch (_) { /* ignore */ }
            const userScrollingNow = Date.now() - adyLastUserScrollAt < 180;
            if (isFollowup && userScrollingNow) return;
            if (userScrollingNow && fresh.scrollTop >= 40) return;
            restoreScrollAnchor(fresh, anchor);
          };
          requestAnimationFrame(() => restoreScroll(false));
          window.setTimeout(() => restoreScroll(true), 80);
          window.setTimeout(() => {
            restoreScroll(true);
            document.documentElement.classList.remove('ady-list-refreshing');
          }, 220);
        } else {
          document.documentElement.classList.remove('ady-list-refreshing');
        }
        if (wasPending) {
          window.setTimeout(() => { infiniteScrollBusy = false; }, 220);
        }
        requestAnimationFrame(updateListFooterStatus);
        return;
      }
      if (action !== 'Quota') return;
      synchronizeQuotaAccount();
      const result = data?.Result;
      const usedKiB = Number(result?.[0]);
      const limitKiB = Number(result?.[1]);
      if (Array.isArray(result) && Number.isFinite(usedKiB) && usedKiB >= 0 &&
          Number.isFinite(limitKiB) && limitKiB > 0) {
        quotaData = { used: usedKiB * 1024, limit: limitKiB * 1024 };
      } else {
        quotaData = null;
      }
      quotaWaitForAccount = false;
      requestAnimationFrame(updateQuotaPanel);
    });
    page.rl.addHook('ajax-default-request', (action, params) => {
      if (params && typeof params === 'object') {
        if (params.Token) storageApiState.token = String(params.Token);
        if (params.XToken) storageApiState.xToken = String(params.XToken);
        if (action === 'MessageDelete' || action === 'MessageMove') {
          const scroller = getMessageListScrollTarget();
          if (scroller && scroller.scrollTop > 0) {
            infiniteListState.savedScrollTop = scroller.scrollTop;
            infiniteListState.savedAnchor = captureScrollAnchor(scroller);
            document.documentElement.classList.add('ady-list-refreshing');
          }
        }
        if (action === 'MessageList') {
          const key = `${params.Folder || ''}|${params.Search || ''}|${params.UseThreads || 0}|${params.Offset || 0}`;
          if (key !== infiniteListState.folderKey) {
            infiniteListState.folderKey = key;
            infiniteListState.extraLimit = 0;
            infiniteListState.baseLimit = Math.max(10, Number(params.Limit) || 30);
            infiniteListState.pending = false;
            infiniteListState.savedScrollTop = null;
            infiniteListState.savedAnchor = null;
            resetSnippetQueueForFolder();
            document.documentElement.classList.remove('ady-list-refreshing');
          }
          if (infiniteListState.extraLimit > 0) {
            params.Limit = Math.min(infiniteListState.maxLimit, infiniteListState.baseLimit + infiniteListState.extraLimit);
          }
        }
      }
    });
    quotaHookInstalled = true;
  }

  const storageApiState = {
    token: '',
    xToken: '',
    xTokenSource: 'none',
    ajaxUrl: '',
    lastHeaders: [],
    lastBodyKeys: [],
    xhrHookInstalled: false,
    folders: [],
    trashFolder: 'Trash'
  };

  function captureAjaxUrlAndToken(url, bodyText) {
    if (url && typeof url === 'string' && /\?\/Ajax\//i.test(url)) {
      storageApiState.ajaxUrl = url;
    }
    if (!bodyText || typeof bodyText !== 'string') return;
    try {
      if (bodyText.trim().startsWith('{')) {
        const parsed = JSON.parse(bodyText);
        if (parsed && typeof parsed === 'object') {
          storageApiState.lastBodyKeys = Object.keys(parsed);
        }
        if (parsed?.XToken) {
          storageApiState.xToken = String(parsed.XToken);
          storageApiState.xTokenSource = 'xhr-json';
        }
        if (parsed?.Token) storageApiState.token = String(parsed.Token);
        return;
      }
    } catch (_) {}
    try {
      const sp = new URLSearchParams(bodyText);
      storageApiState.lastBodyKeys = [...new Set([...sp.keys()])];
      const xt = sp.get('XToken') || sp.get('xtoken');
      const t = sp.get('Token') || sp.get('token');
      if (xt) {
        storageApiState.xToken = String(xt);
        storageApiState.xTokenSource = 'xhr-form';
      }
      if (t) storageApiState.token = String(t);
    } catch (_) {}
  }

  function installStorageXhrHook() {
    if (storageApiState.xhrHookInstalled) return;
    const page = getRainLoopPage();
    const XHR = page?.XMLHttpRequest;
    if (!XHR?.prototype?.open || !XHR?.prototype?.send) return;
    const origOpen = XHR.prototype.open;
    const origSetHeader = XHR.prototype.setRequestHeader;
    const origSend = XHR.prototype.send;
    XHR.prototype.open = function(method, url) {
      this.__adyUrl = typeof url === 'string' ? url : '';
      this.__adyHeaders = [];
      return origOpen.apply(this, arguments);
    };
    if (origSetHeader) {
      XHR.prototype.setRequestHeader = function(name, value) {
        try {
          if (typeof name === 'string') {
            this.__adyHeaders = this.__adyHeaders || [];
            this.__adyHeaders.push(name);
            if (/^x-?token$/i.test(name) && value) {
              storageApiState.xToken = String(value);
              storageApiState.xTokenSource = `xhr-hdr:${name}`;
            }
          }
        } catch (_) {}
        return origSetHeader.apply(this, arguments);
      };
    }
    XHR.prototype.send = function(body) {
      try {
        if (typeof this.__adyUrl === 'string' && /\?\/Ajax\//i.test(this.__adyUrl)) {
          storageApiState.ajaxUrl = this.__adyUrl;
          if (Array.isArray(this.__adyHeaders) && this.__adyHeaders.length) {
            storageApiState.lastHeaders = this.__adyHeaders;
          }
          if (typeof body === 'string') {
            captureAjaxUrlAndToken(this.__adyUrl, body);
          } else if (body instanceof FormData) {
            storageApiState.lastBodyKeys = [...new Set([...body.keys()])];
            const xt = body.get('XToken');
            const t = body.get('Token');
            if (xt) {
              storageApiState.xToken = String(xt);
              storageApiState.xTokenSource = 'xhr-formdata';
            }
            if (t) storageApiState.token = String(t);
          }
        }
      } catch (_) {}
      return origSend.apply(this, arguments);
    };
    storageApiState.xhrHookInstalled = true;
  }

  installStorageXhrHook();

  function getRainLoopPage() {
    return typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
  }

  function getRainLoopAuthToken() {
    const page = getRainLoopPage();
    if (!storageApiState.xToken) {
      try {
        const candidates = [
          page?.rl?.settings?.get?.('XToken'),
          page?.rl?.settings?.get?.('xToken'),
          page?.rl?.settings?.get?.('Token'),
          page?.rl?.settings?.get?.('token'),
          page?.rl?.settings?.app?.('XToken'),
          page?.rl?.settings?.app?.('Token'),
          page?.rl?.settings?.app?.('token'),
          page?.rl?.app?.xToken,
          page?.rl?.app?.token
        ];
        const found = candidates.find((v) => typeof v === 'string' && v.trim().length > 0);
        if (found) storageApiState.xToken = found.trim();
      } catch (_) {}
    }
    if (!storageApiState.xToken) {
      try {
        const raw = document.cookie || '';
        const m = raw.match(/(?:^|;\s*)(?:XToken|xtoken|rl_token)=([^;]+)/);
        if (m?.[1]) storageApiState.xToken = decodeURIComponent(m[1]);
      } catch (_) {}
    }
    if (!storageApiState.token) {
      try {
        const fromSettings = page?.rl?.settings?.get?.('AuthToken') || page?.rl?.settings?.get?.('Token') || '';
        if (fromSettings) storageApiState.token = String(fromSettings);
      } catch (_) {}
    }
    return { token: storageApiState.token, xToken: storageApiState.xToken };
  }

  function getRainLoopAjaxUrl(xToken) {
    if (storageApiState.ajaxUrl) return storageApiState.ajaxUrl;
    const page = getRainLoopPage();
    try {
      const entries = page?.performance?.getEntriesByType?.('resource') || [];
      for (let i = entries.length - 1; i >= 0; i -= 1) {
        const name = String(entries[i]?.name || '');
        if (/\?\/Ajax\//i.test(name)) {
          storageApiState.ajaxUrl = name;
          return name;
        }
      }
    } catch (_) {}
    try {
      const fromApp =
        page?.rl?.settings?.get?.('AjaxUrl') ||
        page?.rl?.app?.ajaxUrl ||
        '';
      if (fromApp) return String(fromApp);
    } catch (_) {}
    const q = xToken ? `&q[]=/${encodeURIComponent(xToken)}/` : '&q[]=/0/';
    return `/?/Ajax/${q}`;
  }

  async function rlApiRequest(action, params = {}, signal) {
    const body = new URLSearchParams();
    body.set('Action', action);
    const { token, xToken } = getRainLoopAuthToken();
    if (xToken && params.XToken === undefined) {
      body.set('XToken', xToken);
    }
    if (token && token !== xToken && params.Token === undefined) {
      body.set('Token', token);
    }
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        body.set(key, String(value));
      }
    });

    const candidates = [getRainLoopAjaxUrl(xToken), '/?/Ajax/'];
    const tried = new Set();
    let lastError = null;

    for (const url of candidates) {
      if (!url || tried.has(url)) continue;
      tried.add(url);
      const res = await fetch(url, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'X-Requested-With': 'XMLHttpRequest'
        },
        body: body.toString(),
        signal
      });
      const text = await res.text();
      if (!res.ok) {
        lastError = new Error(`HTTP ${res.status} при запросе ${action} (${url})`);
        continue;
      }
      let json;
      try {
        json = JSON.parse(text);
      } catch (_) {
        const snippet = text.replace(/\s+/g, ' ').trim().slice(0, 120);
        lastError = new Error(`Ответ не JSON для ${action} (${url}, HTTP ${res.status}): ${snippet || '(пусто)'}`);
        continue;
      }
      if (json && json.Result === false) {
        if (Number(json.ErrorCode) === 101) {
          const diag = [
            `url=${url}`,
            `xSrc=${storageApiState.xTokenSource}`,
            `xLen=${xToken.length}`,
            `tLen=${token.length}`,
            `xhrKeys=${storageApiState.lastBodyKeys.join(',') || 'none'}`,
            `xhrHdr=${storageApiState.lastHeaders.join(',') || 'none'}`
          ].join(' | ');
          if (!xToken) {
            throw new Error(`Нет XToken сессии (101). Нажмите «Обновить» в почте и повторите. [${diag}]`);
          }
          throw new Error(`RainLoop отклонил токен для ${action} (101). [${diag}]`);
        }
        throw new Error(`RainLoop вернул ошибку для ${action}${json.ErrorCode ? ` (${json.ErrorCode})` : ''}`);
      }
      return json?.Result;
    }

    throw lastError || new Error(`Не удалось выполнить запрос ${action}`);
  }

  function flattenFolders(foldersResult) {
    const out = [];
    const collection = Array.isArray(foldersResult?.['@Collection'])
      ? foldersResult['@Collection']
      : (Array.isArray(foldersResult) ? foldersResult : []);
    const walk = (items, depth = 0) => {
      items.forEach((item) => {
        if (!item || typeof item !== 'object') return;
        const fullName = String(item.FullNameRaw || item.FullName || '').trim();
        if (fullName && item.Selectable !== false) {
          out.push({
            fullName,
            name: String(item.Name || fullName).trim(),
            depth,
            type: Number(item.Type || 0),
            isSystem: Boolean(item.Type && Number(item.Type) > 0)
          });
        }
        const sub = item.SubFolders?.['@Collection'];
        if (Array.isArray(sub) && sub.length) {
          walk(sub, depth + 1);
        }
      });
    };
    walk(collection, 0);
    return out;
  }

  function parseStorageTimestamp(msg) {
    const raw = msg?.DateTimeStampInUTC ??
      msg?.TimeStampInUTC ??
      msg?.TimeStampInUtc ??
      msg?.MessageDateTimeInUTC ??
      msg?.TimeStamp ??
      msg?.DateTime ??
      msg?.Date ??
      0;
    if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
      return raw > 1e12 ? Math.floor(raw / 1000) : raw;
    }
    if (typeof raw === 'string' && raw.trim()) {
      const asNum = Number(raw);
      if (Number.isFinite(asNum) && asNum > 0) {
        return asNum > 1e12 ? Math.floor(asNum / 1000) : asNum;
      }
      const parsed = Date.parse(raw);
      if (Number.isFinite(parsed) && parsed > 0) {
        return Math.floor(parsed / 1000);
      }
    }
    return 0;
  }

  function translateStorageFolder(rawName) {
    const value = String(rawName || '').trim();
    if (!value) return '';
    const map = {
      inbox: 'Входящие',
      sent: 'Отправленные',
      'sent items': 'Отправленные',
      'sent messages': 'Отправленные',
      drafts: 'Черновики',
      draft: 'Черновики',
      trash: 'Корзина',
      deleted: 'Корзина',
      'deleted items': 'Корзина',
      spam: 'Спам',
      junk: 'Спам',
      bulk: 'Спам',
      archive: 'Архив',
      archives: 'Архив'
    };
    const key = value.toLowerCase();
    return map[key] || value;
  }

  function extractFolderMessages(listResult, folderName) {
    const rows = Array.isArray(listResult?.['@Collection']) ? listResult['@Collection'] : [];
    return rows.map((msg) => ({
      uid: String(msg.Uid || ''),
      folder: String(msg.Folder || folderName || ''),
      size: Number(msg.Size || 0),
      subject: String(msg.Subject || '(без темы)'),
      from: Array.isArray(msg.From) ? msg.From.map((a) => a?.Name || a?.DisplayName || a?.Email || '').filter(Boolean).join(', ') : '',
      timestamp: parseStorageTimestamp(msg),
      hasAttachments: Boolean(msg.HasAttachments),
      requestHash: String(msg.RequestHash || ''),
      attachments: null,
      attExpanded: false
    })).filter((m) => m.uid);
  }

  function getRainLoopSessionToken() {
    const ajax = storageApiState.ajaxUrl || '';
    let match = ajax.match(/q\[\]=\/([^/]+)\//);
    if (match?.[1]) return match[1];
    try {
      const entries = getRainLoopPage()?.performance?.getEntriesByType?.('resource') || [];
      for (let i = entries.length - 1; i >= 0; i -= 1) {
        const name = String(entries[i]?.name || '');
        if (!/\?\/Ajax\//i.test(name)) continue;
        match = name.match(/q\[\]=\/([^/]+)\//);
        if (match?.[1]) return match[1];
      }
    } catch (_) {}
    return '';
  }

  function buildStorageEmlUrl(msg) {
    const sessionToken = getRainLoopSessionToken();
    if (!sessionToken || !msg?.requestHash) return '';
    return `${location.origin}/?/Raw/&q[]=/${sessionToken}/Download/&q[]=/${msg.requestHash}`;
  }

  function sanitizeFilenamePart(value, fallback = 'mail') {
    const cleaned = String(value || '')
      .replace(/[<>:"/\\|?*\x00-\x1F]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80);
    return cleaned || fallback;
  }

  function buildStorageEmlPath(msg, usedNames) {
    const folderLabel = sanitizeFilenamePart(translateStorageFolder(msg.folder), 'mail');
    const datePrefix = msg.timestamp > 0
      ? new Date(msg.timestamp * 1000).toISOString().slice(0, 10) + '_'
      : '';
    const subj = sanitizeFilenamePart(msg.subject, 'bez-temy');
    const baseName = `${datePrefix}${subj}_${sanitizeFilenamePart(msg.uid, 'id')}.eml`;
    return `${folderLabel}/${uniqueFilename(baseName, usedNames)}`;
  }

  async function downloadSelectedStorageEml() {
    const backdrop = storageCleanerState.backdrop;
    const progressEl = backdrop?.querySelector('.ady-storage-progress');
    const emlBtn = backdrop?.querySelector('[data-storage-action="download-eml"]');
    const byKey = new Map(storageCleanerState.messages.map((m) => [getStorageMsgKey(m), m]));
    const selected = [];
    storageCleanerState.selectedKeys.forEach((key) => {
      const msg = byKey.get(key);
      if (msg && msg.requestHash) selected.push(msg);
    });
    if (!selected.length) {
      if (progressEl) {
        progressEl.hidden = false;
        progressEl.textContent = 'Нет выбранных писем со ссылкой на оригинал (.eml).';
      }
      return;
    }
    const sessionToken = getRainLoopSessionToken();
    if (!sessionToken) {
      if (progressEl) {
        progressEl.hidden = false;
        progressEl.textContent = 'Не найден токен сессии для скачивания .eml. Нажмите «Сканировать» ещё раз.';
      }
      return;
    }

    const CHUNK_LIMIT = 200 * 1024 * 1024;
    const totalEstimated = selected.reduce((sum, m) => sum + (m.size || 0), 0);
    const multiPart = totalEstimated > CHUNK_LIMIT;
    const stamp = new Date().toISOString().slice(0, 10);
    const usedNames = new Set();
    const controller = new AbortController();
    storageCleanerState.abortController = controller;
    if (emlBtn) emlBtn.disabled = true;

    let partIndex = 1;
    let partBytes = 0;
    let partEntries = [];
    let savedFiles = 0;

    const flushPart = async () => {
      if (!partEntries.length) return;
      const entries = partEntries;
      partEntries = [];
      partBytes = 0;
      const currentPart = partIndex;
      partIndex += 1;
      const zipBlob = await createStoredZip(entries, (idx, total, name) => {
        if (progressEl) {
          progressEl.hidden = false;
          progressEl.textContent = `Упаковка ZIP${multiPart ? ` (часть ${currentPart})` : ''} ${idx + 1} / ${total}: ${name}`;
        }
      });
      const filename = multiPart
        ? `mail-eml-${stamp}-part${currentPart}.zip`
        : `mail-eml-${stamp}.zip`;
      downloadBlob(zipBlob, filename);
      savedFiles += entries.length;
    };

    try {
      for (let i = 0; i < selected.length; i += 1) {
        if (controller.signal.aborted) break;
        const msg = selected[i];
        const url = buildStorageEmlUrl(msg);
        if (!url) continue;
        if (progressEl) {
          progressEl.hidden = false;
          progressEl.textContent = `Скачивание .eml ${i + 1} / ${selected.length}: ${msg.subject}`;
        }
        const blob = await fetchAttachment({ name: `${msg.subject}.eml`, url });
        if (partEntries.length > 0 && partBytes + blob.size > CHUNK_LIMIT) {
          await flushPart();
        }
        partEntries.push({
          name: buildStorageEmlPath(msg, usedNames),
          blob
        });
        partBytes += blob.size;
      }
      if (!controller.signal.aborted) {
        await flushPart();
        if (progressEl) {
          progressEl.hidden = false;
          progressEl.textContent = `Готово: скачано ${savedFiles} писем в .eml (${partIndex - 1} ZIP).`;
        }
        showCopyToast?.(`Скачано писем (.eml): ${savedFiles}`);
      } else if (progressEl) {
        progressEl.hidden = false;
        progressEl.textContent = `Скачивание остановлено. Сохранено писем: ${savedFiles}.`;
      }
    } catch (err) {
      if (progressEl) {
        progressEl.hidden = false;
        progressEl.textContent = `Ошибка скачивания .eml: ${err?.message || err}`;
      }
    } finally {
      storageCleanerState.abortController = null;
      if (emlBtn) emlBtn.disabled = false;
      renderStorageModal();
    }
  }

  async function scanFolderMessages(folderName, options = {}) {
    const { limit = 50, onProgress, signal } = options;
    const collected = [];
    let offset = 0;
    let total = null;
    while (true) {
      if (signal?.aborted) break;
      const result = await rlApiRequest('MessageList', {
        Folder: folderName,
        Offset: offset,
        Limit: limit,
        Search: '',
        UseThreads: 0
      }, signal);
      const batch = extractFolderMessages(result, folderName);
      if (total === null) {
        const count = Number(result?.MessageCount ?? result?.MessageUnseenCount);
        if (Number.isFinite(count) && count >= 0 && result?.MessageCount !== undefined) {
          total = count;
        }
      }
      collected.push(...batch);
      if (typeof onProgress === 'function') {
        onProgress({ folder: folderName, loaded: collected.length, total });
      }
      if (batch.length < limit) break;
      if (total !== null && collected.length >= total) break;
      offset += batch.length;
    }
    return collected;
  }

  const storageCleanerState = {
    backdrop: null,
    messages: [],
    folders: [],
    selectedKeys: new Set(),
    folderFilter: '',
    minSizeBytes: 0,
    ageDays: 0,
    search: '',
    sortBy: 'size-desc',
    scanning: false,
    abortController: null
  };

  function escapeStorageHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  function getStorageMsgKey(msg) {
    return `${encodeURIComponent(msg.folder)}|${encodeURIComponent(msg.uid)}`;
  }

  function formatStorageDate(timestamp) {
    if (!Number.isFinite(timestamp) || timestamp <= 0) return '—';
    try {
      return new Intl.DateTimeFormat('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      }).format(new Date(timestamp * 1000));
    } catch (_) {
      return '—';
    }
  }

  function extractMessageAttachments(msgResult) {
    const raw = Array.isArray(msgResult?.Attachments?.['@Collection'])
      ? msgResult.Attachments['@Collection']
      : (Array.isArray(msgResult?.Attachments) ? msgResult.Attachments : []);
    if (!raw.length) return [];
    return raw.map((item) => {
      const name = String(item?.FileName || item?.Name || 'вложение').trim() || 'вложение';
      const size = Number(item?.EstimatedSize || item?.Size || 0);
      const rawUrl = String(
        item?.Download ||
        item?.LinkDownload ||
        item?.Link ||
        item?.Actions?.download?.url ||
        item?.Url ||
        item?.url ||
        ''
      ).trim();
      const url = rawUrl ? new URL(rawUrl, location.origin).href : '';
      return { name, size, url };
    });
  }

  async function ensureStorageAttachments(msg, signal) {
    if (Array.isArray(msg.attachments)) return msg.attachments;
    const result = await rlApiRequest('Message', {
      Folder: msg.folder,
      Uid: msg.uid
    }, signal);
    msg.attachments = extractMessageAttachments(result);
    return msg.attachments;
  }

  async function downloadSelectedStorageAttachments() {
    const backdrop = storageCleanerState.backdrop;
    const progressEl = backdrop?.querySelector('.ady-storage-progress');
    const byKey = new Map(storageCleanerState.messages.map((m) => [getStorageMsgKey(m), m]));
    const selected = [];
    storageCleanerState.selectedKeys.forEach((key) => {
      const msg = byKey.get(key);
      if (msg && msg.hasAttachments) selected.push(msg);
    });
    if (!selected.length) {
      if (progressEl) {
        progressEl.hidden = false;
        progressEl.textContent = 'Среди выбранных писем нет писем с вложениями.';
      }
      return;
    }

    const zipBtn = backdrop?.querySelector('[data-storage-action="download-zip"]');
    if (zipBtn) zipBtn.disabled = true;
    try {
      const files = [];
      for (let i = 0; i < selected.length; i += 1) {
        const msg = selected[i];
        if (progressEl) {
          progressEl.hidden = false;
          progressEl.textContent = `Загрузка списка вложений (${i + 1} / ${selected.length})…`;
        }
        const atts = await ensureStorageAttachments(msg);
        atts.filter((att) => att.url).forEach((att) => files.push({ name: att.name, url: att.url }));
      }
      if (!files.length) {
        if (progressEl) {
          progressEl.hidden = false;
          progressEl.textContent = 'Не найдено доступных для скачивания вложений.';
        }
        return;
      }

      const usedNames = new Set();
      const entries = [];
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        if (progressEl) {
          progressEl.hidden = false;
          progressEl.textContent = `Скачивание ${i + 1} / ${files.length}: ${file.name}`;
        }
        const blob = await fetchAttachment(file);
        entries.push({ name: uniqueFilename(file.name, usedNames), blob });
      }
      const zipBlob = await createStoredZip(entries, (idx, total, name) => {
        if (progressEl) {
          progressEl.hidden = false;
          progressEl.textContent = `Упаковка ZIP ${idx + 1} / ${total}: ${name}`;
        }
      });
      const stamp = new Date().toISOString().slice(0, 10);
      downloadBlob(zipBlob, `mail-attachments-${stamp}.zip`);
      if (progressEl) {
        progressEl.hidden = false;
        progressEl.textContent = `ZIP готов: ${entries.length} файлов (${formatQuotaBytes(zipBlob.size)}).`;
      }
      showCopyToast?.(`Скачано вложений: ${entries.length}`);
    } catch (err) {
      if (progressEl) {
        progressEl.hidden = false;
        progressEl.textContent = `Ошибка скачивания: ${err?.message || err}`;
      }
    } finally {
      if (zipBtn) zipBtn.disabled = false;
      renderStorageModal();
    }
  }

  async function deleteSelectedStorageMessages(permanent) {
    const backdrop = storageCleanerState.backdrop;
    const progressEl = backdrop?.querySelector('.ady-storage-progress');
    const byKey = new Map(storageCleanerState.messages.map((m) => [getStorageMsgKey(m), m]));
    const selected = [];
    storageCleanerState.selectedKeys.forEach((key) => {
      const msg = byKey.get(key);
      if (msg) selected.push(msg);
    });
    if (!selected.length) return;

    const totalBytes = selected.reduce((sum, m) => sum + m.size, 0);
    const promptText = permanent
      ? `Удалить НАВСЕГДА ${selected.length} писем (${formatQuotaBytes(totalBytes)})? Это действие нельзя отменить.`
      : `Переместить ${selected.length} писем (${formatQuotaBytes(totalBytes)}) в корзину «${storageApiState.trashFolder}»?\n\nВнимание: письма в корзине продолжают занимать квоту 3 ГБ, пока вы не очистите корзину.`;
    if (!window.confirm(promptText)) return;

    const groups = new Map();
    selected.forEach((msg) => {
      const list = groups.get(msg.folder) || [];
      list.push(msg.uid);
      groups.set(msg.folder, list);
    });

    const moveBtn = backdrop?.querySelector('[data-storage-action="move-trash"]');
    const delBtn = backdrop?.querySelector('[data-storage-action="delete-forever"]');
    if (moveBtn) moveBtn.disabled = true;
    if (delBtn) delBtn.disabled = true;

    const processedKeys = new Set();
    try {
      for (const [folder, uids] of groups.entries()) {
        if (progressEl) {
          progressEl.hidden = false;
          progressEl.textContent = permanent
            ? `Удаление навсегда из «${folder}» (${uids.length})…`
            : `Перемещение в корзину из «${folder}» (${uids.length})…`;
        }
        if (permanent) {
          await rlApiRequest('MessageDelete', {
            Folder: folder,
            Uids: uids.join(',')
          });
        } else {
          if (folder === storageApiState.trashFolder) {
            await rlApiRequest('MessageDelete', {
              Folder: folder,
              Uids: uids.join(',')
            });
          } else {
            await rlApiRequest('MessageMove', {
              Folder: folder,
              ToFolder: storageApiState.trashFolder,
              Uids: uids.join(',')
            });
          }
        }
        uids.forEach((uid) => processedKeys.add(getStorageMsgKey({ folder, uid })));
      }

      if (permanent) {
        storageCleanerState.messages = storageCleanerState.messages.filter((m) => !processedKeys.has(getStorageMsgKey(m)));
      } else {
        storageCleanerState.messages = storageCleanerState.messages.map((m) => {
          const key = getStorageMsgKey(m);
          if (!processedKeys.has(key)) return m;
          if (m.folder === storageApiState.trashFolder) return null;
          return { ...m, folder: storageApiState.trashFolder };
        }).filter(Boolean);
      }
      processedKeys.forEach((key) => storageCleanerState.selectedKeys.delete(key));

      try {
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      } catch (_) {}
      try {
        rlApiRequest('Quota').catch(() => {});
      } catch (_) {}

      const doneMsg = permanent
        ? `Удалено навсегда: ${processedKeys.size} писем (${formatQuotaBytes(totalBytes)}).`
        : `Перемещено в корзину: ${processedKeys.size} писем. Чтобы освободить квоту, очистите корзину.`;
      if (progressEl) {
        progressEl.hidden = false;
        progressEl.textContent = doneMsg;
      }
      showCopyToast?.(permanent ? `Удалено: ${processedKeys.size}` : `В корзину: ${processedKeys.size}`);
    } catch (err) {
      if (progressEl) {
        progressEl.hidden = false;
        progressEl.textContent = `Ошибка операции: ${err?.message || err}`;
      }
    } finally {
      renderStorageModal();
    }
  }

  function getFilteredStorageMessages() {
    const query = storageCleanerState.search.trim().toLowerCase();
    const minBytes = storageCleanerState.minSizeBytes;
    const minTs = storageCleanerState.ageDays > 0
      ? Math.floor(Date.now() / 1000) - storageCleanerState.ageDays * 86400
      : 0;
    const list = storageCleanerState.messages.filter((msg) => {
      if (storageCleanerState.folderFilter && msg.folder !== storageCleanerState.folderFilter) return false;
      if (minBytes > 0 && msg.size < minBytes) return false;
      if (minTs > 0 && msg.timestamp > minTs) return false;
      if (query) {
        const hay = `${msg.subject}\n${msg.from}\n${msg.folder}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
    const sortBy = storageCleanerState.sortBy;
    list.sort((a, b) => {
      if (sortBy === 'size-asc') return a.size - b.size;
      if (sortBy === 'date-asc') return a.timestamp - b.timestamp;
      if (sortBy === 'date-desc') return b.timestamp - a.timestamp;
      return b.size - a.size;
    });
    return list;
  }

  function renderStorageModal() {
    const backdrop = storageCleanerState.backdrop;
    if (!backdrop) return;
    const chipsEl = backdrop.querySelector('.ady-storage-chips');
    const tbody = backdrop.querySelector('.ady-storage-table tbody');
    const emptyEl = backdrop.querySelector('.ady-storage-empty');
    const summaryEl = backdrop.querySelector('.ady-storage-summary');
    const selectAllEl = backdrop.querySelector('[data-storage-select-all]');
    const scanBtn = backdrop.querySelector('[data-storage-action="scan"]');
    const stopBtn = backdrop.querySelector('[data-storage-action="stop"]');
    const subtitleEl = backdrop.querySelector('.ady-storage-subtitle');

    if (scanBtn) scanBtn.hidden = storageCleanerState.scanning;
    if (stopBtn) stopBtn.hidden = !storageCleanerState.scanning;

    const totalSize = storageCleanerState.messages.reduce((sum, m) => sum + m.size, 0);
    if (subtitleEl) {
      subtitleEl.textContent = storageCleanerState.messages.length
        ? `Найдено писем: ${storageCleanerState.messages.length} (${formatQuotaBytes(totalSize)})`
        : 'Нажмите «Сканировать», чтобы найти самые большие письма и вложения';
    }

    if (chipsEl) {
      const counts = new Map();
      storageCleanerState.messages.forEach((m) => {
        const prev = counts.get(m.folder) || { count: 0, size: 0 };
        prev.count += 1;
        prev.size += m.size;
        counts.set(m.folder, prev);
      });
      const chips = [
        `<button type="button" class="ady-storage-chip${!storageCleanerState.folderFilter ? ' is-active' : ''}" data-folder="">Все (${storageCleanerState.messages.length})</button>`
      ];
      storageCleanerState.folders.forEach((folder) => {
        const stat = counts.get(folder.fullName);
        if (!stat) return;
        const active = storageCleanerState.folderFilter === folder.fullName ? ' is-active' : '';
        chips.push(
          `<button type="button" class="ady-storage-chip${active}" data-folder="${escapeStorageHtml(folder.fullName)}">${escapeStorageHtml(translateStorageFolder(folder.name))} · ${stat.count} (${formatQuotaBytes(stat.size)})</button>`
        );
      });
      chipsEl.innerHTML = chips.join('');
    }

    const filtered = getFilteredStorageMessages();
    if (tbody) {
      tbody.innerHTML = filtered.slice(0, 500).map((msg) => {
        const key = getStorageMsgKey(msg);
        const checked = storageCleanerState.selectedKeys.has(key) ? ' checked' : '';
        const attLoaded = Array.isArray(msg.attachments);
        const attCount = attLoaded ? msg.attachments.length : 0;
        const attToggle = msg.hasAttachments
          ? ` <button type="button" class="ady-storage-chip" data-storage-att-toggle="${escapeStorageHtml(key)}">${attLoaded ? (msg.attExpanded ? `📎 Скрыть (${attCount})` : `📎 Показать (${attCount})`) : '📎 Показать'}</button>`
          : '';
        const attList = attLoaded && msg.attExpanded
          ? (msg.attachments.length
            ? `<div class="ady-storage-att-list">${msg.attachments.map((a) => `<span class="ady-storage-att-pill">${escapeStorageHtml(a.name)}${a.size ? ` (${formatQuotaBytes(a.size)})` : ''}</span>`).join('')}</div>`
            : `<div class="ady-storage-att-list"><span class="ady-storage-att-pill">Вложения не найдены</span></div>`)
          : '';
        return `<tr data-msg-key="${escapeStorageHtml(key)}">
          <td><input type="checkbox" data-storage-check="${escapeStorageHtml(key)}"${checked}></td>
          <td>
            <div>${escapeStorageHtml(msg.subject)}${attToggle}</div>
            <div class="ady-storage-subtitle">${escapeStorageHtml(sanitizeDisplaySenderText(msg.from || '—'))}</div>
            ${attList}
          </td>
          <td>${escapeStorageHtml(translateStorageFolder(msg.folder))}</td>
          <td>${formatStorageDate(msg.timestamp)}</td>
          <td class="ady-storage-size">${formatQuotaBytes(msg.size)}</td>
        </tr>`;
      }).join('');
    }
    if (emptyEl) {
      emptyEl.hidden = filtered.length > 0;
      emptyEl.textContent = storageCleanerState.messages.length
        ? 'По текущим фильтрам писем не найдено.'
        : 'Нажмите «Сканировать», чтобы загрузить список писем из папок.';
    }

    let selCount = 0;
    let selBytes = 0;
    const byKey = new Map(storageCleanerState.messages.map((m) => [getStorageMsgKey(m), m]));
    storageCleanerState.selectedKeys.forEach((key) => {
      const m = byKey.get(key);
      if (m) {
        selCount += 1;
        selBytes += m.size;
      }
    });
    if (summaryEl) {
      summaryEl.textContent = selCount
        ? `Выбрано: ${selCount} писем (${formatQuotaBytes(selBytes)})`
        : 'Ничего не выбрано';
    }
    const zipBtn = backdrop.querySelector('[data-storage-action="download-zip"]');
    if (zipBtn) {
      const hasAttSelected = [...storageCleanerState.selectedKeys].some((key) => byKey.get(key)?.hasAttachments);
      zipBtn.disabled = !hasAttSelected;
    }
    const emlBtn = backdrop.querySelector('[data-storage-action="download-eml"]');
    if (emlBtn) {
      const hasEmlSelected = [...storageCleanerState.selectedKeys].some((key) => Boolean(byKey.get(key)?.requestHash));
      emlBtn.disabled = !hasEmlSelected;
    }
    const moveBtn = backdrop.querySelector('[data-storage-action="move-trash"]');
    const delBtn = backdrop.querySelector('[data-storage-action="delete-forever"]');
    const inTrashFilter = Boolean(storageApiState.trashFolder) && storageCleanerState.folderFilter === storageApiState.trashFolder;
    const allSelectedInTrash = selCount > 0 && [...storageCleanerState.selectedKeys].every((key) => {
      const m = byKey.get(key);
      return !m || m.folder === storageApiState.trashFolder;
    });
    if (moveBtn) {
      moveBtn.hidden = inTrashFilter || allSelectedInTrash;
      moveBtn.disabled = selCount === 0 || inTrashFilter || allSelectedInTrash;
    }
    if (delBtn) delBtn.disabled = selCount === 0;
    if (selectAllEl) {
      const visible = filtered.slice(0, 500);
      selectAllEl.checked = visible.length > 0 && visible.every((m) => storageCleanerState.selectedKeys.has(getStorageMsgKey(m)));
    }
  }

  async function runStorageScan() {
    if (storageCleanerState.scanning) return;
    const backdrop = storageCleanerState.backdrop;
    const progressEl = backdrop?.querySelector('.ady-storage-progress');
    const controller = new AbortController();
    storageCleanerState.abortController = controller;
    storageCleanerState.scanning = true;
    storageCleanerState.messages = [];
    storageCleanerState.selectedKeys.clear();
    if (progressEl) {
      progressEl.hidden = false;
      progressEl.textContent = 'Загрузка списка папок…';
    }
    renderStorageModal();

    try {
      const foldersResult = await rlApiRequest('Folders', {}, controller.signal);
      const folders = flattenFolders(foldersResult);
      storageCleanerState.folders = folders;
      const trash = folders.find((f) => f.type === 4 || /trash|корзин/i.test(f.name) || /trash/i.test(f.fullName));
      if (trash) storageApiState.trashFolder = trash.fullName;

      const all = [];
      for (const folder of folders) {
        if (controller.signal.aborted) break;
        const rows = await scanFolderMessages(folder.fullName, {
          limit: 50,
          signal: controller.signal,
          onProgress: ({ loaded, total }) => {
            if (progressEl) {
              progressEl.textContent = `Сканирование «${translateStorageFolder(folder.name)}»: ${loaded}${total !== null ? ` / ${total}` : ''}…`;
            }
          }
        });
        all.push(...rows);
      }
      storageCleanerState.messages = all;
      if (progressEl) {
        progressEl.textContent = controller.signal.aborted
          ? `Сканирование остановлено. Загружено: ${all.length}.`
          : `Готово. Загружено писем: ${all.length}.`;
      }
    } catch (err) {
      if (progressEl) {
        progressEl.textContent = controller.signal.aborted
          ? 'Сканирование отменено.'
          : `Ошибка сканирования: ${err?.message || err}`;
      }
    } finally {
      storageCleanerState.scanning = false;
      storageCleanerState.abortController = null;
      renderStorageModal();
    }
  }

  function ensureStorageModal() {
    if (storageCleanerState.backdrop?.isConnected) return storageCleanerState.backdrop;
    const backdrop = document.createElement('div');
    backdrop.className = 'ady-storage-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Очистка хранилища');
    backdrop.innerHTML = `
      <div class="ady-storage-modal">
        <div class="ady-storage-header">
          <div>
            <h2 class="ady-storage-title">Очистка хранилища</h2>
            <p class="ady-storage-subtitle"></p>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <button type="button" class="ady-storage-btn is-primary" data-storage-action="scan">Сканировать</button>
            <button type="button" class="ady-storage-btn" data-storage-action="stop" hidden>Остановить</button>
            <button type="button" class="ady-storage-btn" data-storage-action="close" aria-label="Закрыть">✕</button>
          </div>
        </div>
        <div class="ady-storage-chips"></div>
        <div class="ady-storage-controls">
          <select data-storage-filter="min-size" aria-label="Минимальный размер">
            <option value="0">Любой размер</option>
            <option value="1048576">≥ 1 МБ</option>
            <option value="5242880">≥ 5 МБ</option>
            <option value="10485760">≥ 10 МБ</option>
            <option value="26214400">≥ 25 МБ</option>
          </select>
          <select data-storage-filter="age" aria-label="Возраст письма">
            <option value="0">Любая дата</option>
            <option value="90">Старше 90 дней</option>
            <option value="180">Старше 6 мес.</option>
            <option value="365">Старше 1 года</option>
            <option value="730">Старше 2 лет</option>
          </select>
          <select data-storage-filter="sort" aria-label="Сортировка">
            <option value="size-desc">Сначала большие</option>
            <option value="size-asc">Сначала маленькие</option>
            <option value="date-asc">Сначала старые</option>
            <option value="date-desc">Сначала новые</option>
          </select>
          <input type="search" data-storage-filter="search" placeholder="Поиск по теме, отправителю, папке…">
        </div>
        <div class="ady-storage-progress" hidden></div>
        <div class="ady-storage-table-wrap">
          <table class="ady-storage-table">
            <colgroup>
              <col style="width:48px;">
              <col style="width:auto;">
              <col style="width:170px;">
              <col style="width:120px;">
              <col style="width:116px;">
            </colgroup>
            <thead>
              <tr>
                <th><input type="checkbox" data-storage-select-all aria-label="Выбрать все"></th>
                <th>Тема / отправитель<span class="ady-storage-col-resizer" data-col-resize="1" title="Тяните для изменения ширины • двойной клик — автоподбор"></span></th>
                <th>Папка<span class="ady-storage-col-resizer" data-col-resize="2" title="Тяните для изменения ширины • двойной клик — автоподбор"></span></th>
                <th>Дата<span class="ady-storage-col-resizer" data-col-resize="3" title="Тяните для изменения ширины • двойной клик — автоподбор"></span></th>
                <th style="text-align:right;">Размер<span class="ady-storage-col-resizer" data-col-resize="4" title="Тяните для изменения ширины • двойной клик — автоподбор"></span></th>
              </tr>
            </thead>
            <tbody></tbody>
          </table>
          <div class="ady-storage-empty"></div>
        </div>
        <div class="ady-storage-footer">
          <span class="ady-storage-summary">Ничего не выбрано</span>
          <div style="display:flex;gap:8px;flex-wrap:wrap;" class="ady-storage-footer-actions">
            <button type="button" class="ady-storage-btn is-primary" data-storage-action="download-zip" disabled>Скачать вложения (ZIP)</button>
            <button type="button" class="ady-storage-btn" data-storage-action="download-eml" disabled>Скачать письма (.eml)</button>
            <button type="button" class="ady-storage-btn" data-storage-action="move-trash" disabled>В корзину</button>
            <button type="button" class="ady-storage-btn is-danger" data-storage-action="delete-forever" disabled>Удалить навсегда</button>
            <button type="button" class="ady-storage-btn" data-storage-action="close">Закрыть</button>
          </div>
        </div>
      </div>
    `;

    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) {
        closeStorageModal();
        return;
      }
      const actionBtn = event.target.closest('[data-storage-action]');
      if (actionBtn) {
        const action = actionBtn.dataset.storageAction;
        if (action === 'close') closeStorageModal();
        if (action === 'scan') runStorageScan();
        if (action === 'stop') storageCleanerState.abortController?.abort();
        if (action === 'download-zip') downloadSelectedStorageAttachments();
        if (action === 'download-eml') downloadSelectedStorageEml();
        if (action === 'move-trash') deleteSelectedStorageMessages(false);
        if (action === 'delete-forever') deleteSelectedStorageMessages(true);
        return;
      }
      const attToggle = event.target.closest('[data-storage-att-toggle]');
      if (attToggle) {
        event.preventDefault();
        event.stopPropagation();
        const key = attToggle.dataset.storageAttToggle;
        const msg = storageCleanerState.messages.find((m) => getStorageMsgKey(m) === key);
        if (!msg) return;
        if (Array.isArray(msg.attachments)) {
          msg.attExpanded = !msg.attExpanded;
          renderStorageModal();
          return;
        }
        attToggle.disabled = true;
        attToggle.textContent = '📎 …';
        const progressEl = backdrop.querySelector('.ady-storage-progress');
        ensureStorageAttachments(msg)
          .then((list) => {
            msg.attExpanded = true;
            if (!list.length && progressEl) {
              progressEl.hidden = false;
              progressEl.textContent = 'В этом письме не удалось получить список вложений.';
            }
          })
          .catch((err) => {
            msg.attachments = null;
            if (progressEl) {
              progressEl.hidden = false;
              progressEl.textContent = `Ошибка загрузки вложений: ${err?.message || err}`;
            }
          })
          .finally(() => renderStorageModal());
        return;
      }
      const chip = event.target.closest('.ady-storage-chip');
      if (chip) {
        storageCleanerState.folderFilter = chip.dataset.folder || '';
        renderStorageModal();
      }
    });

    backdrop.addEventListener('change', (event) => {
      const target = event.target;
      if (target.matches('[data-storage-check]')) {
        const key = target.dataset.storageCheck;
        if (target.checked) storageCleanerState.selectedKeys.add(key);
        else storageCleanerState.selectedKeys.delete(key);
        renderStorageModal();
        return;
      }
      if (target.matches('[data-storage-select-all]')) {
        const visible = getFilteredStorageMessages().slice(0, 500);
        visible.forEach((m) => {
          const key = getStorageMsgKey(m);
          if (target.checked) storageCleanerState.selectedKeys.add(key);
          else storageCleanerState.selectedKeys.delete(key);
        });
        renderStorageModal();
        return;
      }
      if (target.matches('[data-storage-filter="min-size"]')) {
        storageCleanerState.minSizeBytes = Number(target.value || 0);
        renderStorageModal();
      } else if (target.matches('[data-storage-filter="age"]')) {
        storageCleanerState.ageDays = Number(target.value || 0);
        renderStorageModal();
      } else if (target.matches('[data-storage-filter="sort"]')) {
        storageCleanerState.sortBy = target.value || 'size-desc';
        renderStorageModal();
      }
    });

    const applyStorageColWidths = (table, cols, widths) => {
      const total = widths.reduce((sum, w) => sum + w, 0);
      table.classList.add('is-col-resized');
      cols.forEach((col, i) => {
        col.style.width = `${widths[i]}px`;
      });
      // TanStack Table pattern: explicit pixel total width prevents table-layout:fixed
      // from stretching columns back to 100% when shrinking a column.
      table.style.width = `${total}px`;
      table.style.minWidth = '0px';
    };
    const getStorageColWidths = (table) => {
      const ths = [...table.querySelectorAll('thead th')];
      const cols = [...table.querySelectorAll('colgroup col')];
      return { ths, cols };
    };
    const freezeStorageCols = (table) => {
      const { ths, cols } = getStorageColWidths(table);
      const widths = ths.map((cell) => Math.max(40, Math.round(cell.getBoundingClientRect().width)));
      applyStorageColWidths(table, cols, widths);
      return { ths, cols, widths };
    };

    backdrop.addEventListener('dblclick', (event) => {
      const resizer = event.target.closest('[data-col-resize]');
      if (!resizer) return;
      const table = resizer.closest('table');
      if (!table) return;
      const idx = parseInt(resizer.dataset.colResize, 10);
      if (!Number.isFinite(idx) || idx < 0) return;
      // Excel-style AutoFit: measure widest text in this column (header + first 200 rows)
      const { cols, widths } = freezeStorageCols(table);
      const col = cols[idx];
      if (!col) return;
      const probe = document.createElement('span');
      probe.style.cssText = 'position:fixed;visibility:hidden;white-space:nowrap;font:12.5px Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;';
      document.body.appendChild(probe);
      let maxW = 0;
      const th = table.querySelectorAll('thead th')[idx];
      if (th) {
        probe.style.fontWeight = '600';
        probe.textContent = (th.textContent || '').trim();
        maxW = Math.max(maxW, probe.getBoundingClientRect().width);
      }
      probe.style.fontWeight = idx === 4 ? '600' : '400';
      const rows = table.querySelectorAll('tbody tr');
      const limit = Math.min(rows.length, 200);
      for (let r = 0; r < limit; r++) {
        const td = rows[r].children[idx];
        if (!td) continue;
        const lines = (td.innerText || td.textContent || '').split('\n');
        for (const line of lines) {
          const t = line.trim();
          if (!t) continue;
          probe.textContent = t;
          maxW = Math.max(maxW, probe.getBoundingClientRect().width);
        }
      }
      probe.remove();
      const pad = idx === 4 ? 32 : 26;
      const minW = idx === 1 ? 140 : 68;
      const maxCap = idx === 1 ? 640 : 420;
      const fitted = Math.max(minW, Math.min(maxCap, Math.ceil(maxW + pad)));
      widths[idx] = fitted;
      applyStorageColWidths(table, cols, widths);
    });

    backdrop.addEventListener('pointerdown', (event) => {
      const resizer = event.target.closest('[data-col-resize]');
      if (!resizer) return;
      event.preventDefault();
      event.stopPropagation();
      const table = resizer.closest('table');
      if (!table) return;
      const idx = parseInt(resizer.dataset.colResize, 10);
      const { cols, widths } = freezeStorageCols(table);
      const col = cols[idx];
      if (!col) return;
      const startX = event.clientX;
      const startWidth = widths[idx];
      const minW = idx === 1 ? 140 : 68;
      resizer.classList.add('is-dragging');
      const onMove = (moveEvent) => {
        const nextW = Math.max(minW, Math.round(startWidth + (moveEvent.clientX - startX)));
        widths[idx] = nextW;
        applyStorageColWidths(table, cols, widths);
      };
      const onUp = () => {
        resizer.classList.remove('is-dragging');
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });

    backdrop.addEventListener('input', (event) => {
      if (event.target.matches('[data-storage-filter="search"]')) {
        storageCleanerState.search = event.target.value || '';
        renderStorageModal();
      }
    });

    document.body.appendChild(backdrop);
    storageCleanerState.backdrop = backdrop;
    return backdrop;
  }

  function openStorageModal() {
    const backdrop = ensureStorageModal();
    backdrop.classList.add('is-open');
    renderStorageModal();
    if (!storageCleanerState.messages.length && !storageCleanerState.scanning) {
      runStorageScan();
    }
  }

  function closeStorageModal() {
    storageCleanerState.abortController?.abort();
    storageCleanerState.backdrop?.classList.remove('is-open');
  }

  function updateQuotaPanel() {
    const root = document.documentElement;
    if (!isRedesignRuntimeActive() || !left?.isConnected) {
      root.classList.remove('ady-has-quota');
      document.querySelectorAll('#rl-left > .ady-quota-panel').forEach((panel) => panel.remove());
      return;
    }

    synchronizeQuotaAccount();
    const quotaNode = document.querySelector('#rl-sub-left .e-quota');
    // Some RainLoop builds expose Knockout globally. When available, read its
    // existing bound observables to show exact sizes without a second request.
    if (!quotaData && !quotaWaitForAccount && quotaNode) {
      try {
        const page = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
        const view = page.ko?.dataFor?.(quotaNode);
        const limit = Number(view?.userQuota?.());
        const used = Number(view?.userUsageSize?.());
        if (Number.isFinite(limit) && limit > 0 && Number.isFinite(used) && used >= 0) {
          quotaData = { used, limit };
        }
      } catch (_) {
        // Fall back to the native percentage if Knockout is not exposed.
      }
    }

    const nativeText = quotaNode?.querySelector('[data-bind="text: userUsageProc"]')?.textContent || '';
    const nativePercent = Number.parseFloat(nativeText.replace(',', '.'));
    const hasExactQuota = quotaData && quotaData.limit > 0;
    const exactPercent = hasExactQuota ? (quotaData.used / quotaData.limit) * 100 : NaN;
    const percent = hasExactQuota ? exactPercent :
      (!quotaWaitForAccount && Number.isFinite(nativePercent) && nativePercent > 0 && nativePercent <= 100
        ? nativePercent : NaN);

    // Keep an honest, visible status when this RainLoop installation does not
    // expose IMAP QUOTA. It also makes missing quota diagnostically obvious.
    const quotaAvailable = Number.isFinite(percent) && percent >= 0;
    root.classList.add('ady-has-quota');
    let panel = left.querySelector(':scope > .ady-quota-panel');
    if (!panel) {
      panel = document.createElement('div');
      panel.className = 'ady-quota-panel';
      panel.setAttribute('role', 'button');
      panel.title = 'Открыть очистку хранилища';
      panel.tabIndex = 0;
      panel.addEventListener('click', () => openStorageModal());
      panel.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openStorageModal();
        }
      });
      panel.innerHTML = `
        <div class="ady-quota-header">
          <span>Хранилище</span>
          <span class="ady-quota-value"></span>
        </div>
        <div class="ady-quota-track" role="progressbar" aria-label="Заполнение почтового ящика" aria-valuemin="0" aria-valuemax="100">
          <span class="ady-quota-fill"></span>
        </div>
        <div class="ady-quota-detail">
          <span class="ady-quota-used"></span>
          <span class="ady-quota-free"></span>
        </div>
        <span class="ady-quota-compact" aria-hidden="true">
          <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 14h18"/><path d="M17 17h.01"/></svg>
        </span>
      `;
      left.appendChild(panel);
    }

    const value = quotaAvailable ? Math.max(0, Math.min(100, Math.ceil(percent))) : 0;
    const level = !quotaAvailable ? 'unavailable' : percent >= 95 ? 'critical' : percent >= 80 ? 'warning' : 'normal';
    const usedLabel = hasExactQuota ? 'Занято ' + formatQuotaBytes(quotaData.used) : '';
    const freeLabel = hasExactQuota ? 'Свободно ' + formatQuotaBytes(Math.max(0, quotaData.limit - quotaData.used)) : '';
    const tooltip = !quotaAvailable
      ? 'Хранилище: сервер не предоставил сведения об объёме почтового ящика.'
      : hasExactQuota
        ? 'Хранилище: ' + formatQuotaBytes(quotaData.used) + ' из ' + formatQuotaBytes(quotaData.limit) +
          ' (' + value + '%). ' + freeLabel
        : 'Хранилище: занято ' + value + '% (объём не предоставлен).';

    const write = (node, text) => { if (node.textContent !== text) node.textContent = text; };
    const numberNode = panel.querySelector('.ady-quota-value');
    const usedNode = panel.querySelector('.ady-quota-used');
    const freeNode = panel.querySelector('.ady-quota-free');
    const progressNode = panel.querySelector('.ady-quota-track');
    const fillNode = panel.querySelector('.ady-quota-fill');
    write(numberNode, quotaAvailable ? value + '%' : 'Квота недоступна');
    write(usedNode, quotaAvailable
      ? (hasExactQuota ? usedLabel + ' / ' + formatQuotaBytes(quotaData.limit) : 'Занято ' + value + '%') : '');
    write(freeNode, quotaAvailable ? freeLabel : '');

    if (panel.dataset.level !== level) panel.dataset.level = level;
    if (panel.title !== tooltip) panel.title = tooltip;
    if (panel.getAttribute('aria-label') !== tooltip) panel.setAttribute('aria-label', tooltip);
    if (quotaAvailable) {
      if (progressNode.getAttribute('aria-valuenow') !== String(value)) {
        progressNode.setAttribute('aria-valuenow', String(value));
      }
    } else {
      progressNode.removeAttribute('aria-valuenow');
    }
    const width = (quotaAvailable ? Math.min(100, Math.max(0, percent)) : 0).toFixed(2) + '%';
    if (fillNode.style.width !== width) fillNode.style.width = width;
  }

  let lastAppliedStateKey = '';

  const darkMediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');

  function resolveEffectiveTheme(mode) {
    if (mode === 'system') {
      return darkMediaQuery?.matches ? 'dark' : 'light';
    }
    return mode === 'dark' ? 'dark' : 'light';
  }

  darkMediaQuery?.addEventListener?.('change', () => {
    if (state.theme === 'system') applyState(false);
  });

  function applyState(forceLayout = false) {
    const active = isRedesignRuntimeActive();
    const effectiveTheme = resolveEffectiveTheme(state.theme);
    const stateKey = `${active}|${state.theme}|${effectiveTheme}|${state.density}|${state.focus}|${state.collapsed}`;
    const stateChanged = stateKey !== lastAppliedStateKey;
    lastAppliedStateKey = stateKey;

    if (!active) cleanupSidebarActions();
    document.documentElement.classList.toggle('ady-redesign', active);
    document.documentElement.classList.toggle('ady-focus', active && state.focus);
    document.documentElement.classList.toggle('ady-collapsed', active && state.collapsed);

    if (active) {
      document.documentElement.dataset.adyTheme = effectiveTheme;
      document.documentElement.dataset.adyDensity = state.density;
    } else {
      document.documentElement.removeAttribute('data-ady-theme');
      document.documentElement.removeAttribute('data-ady-density');
    }

    if (folderHandle) folderHandle.hidden = !active;
    if (listHandle) listHandle.hidden = !active;
    if (!state.enabled && stateChanged) restoreOriginals();
    if (active) updateFolderFooterIcons();

    if (stateChanged || forceLayout) {
      window.dispatchEvent(new Event('resize'));
      if (active) requestAnimationFrame(() => applyLayout());
    }
  }

  function isSettingsOpen() {
    if (!document.documentElement.classList.contains('rl-user-auth')) return false;
    const routeMatch = /(?:^|#\/)settings(?:\/|$)/i.test(location.hash);
    if (routeMatch) return true;
    return [...document.querySelectorAll('.b-settings.b-settins-right, .b-settins-right')].some((pane) => {
      if (!pane.getClientRects().length) return false;
      const paneStyle = getComputedStyle(pane);
      return paneStyle.display !== 'none' && paneStyle.visibility !== 'hidden' && paneStyle.opacity !== '0';
    });
  }

  function isNativeMobileView() {
    if (/\?\/MobileVersion\/?/i.test(location.search) || /\/MobileVersion\/?/i.test(location.pathname)) return true;
    if (document.documentElement.classList.contains('rl-mobile-layout')) return true;

    return [...document.querySelectorAll('a[href*="/DesktopVersion/"]')].some((link) => {
      if (!link.getClientRects().length) return false;
      const linkStyle = getComputedStyle(link);
      return linkStyle.display !== 'none' && linkStyle.visibility !== 'hidden';
    });
  }

  function isRedesignRuntimeActive() {
    return state.enabled && !isSettingsOpen() && !isNativeMobileView();
  }

  function releaseLayoutOverrides() {
    const properties = ['left', 'right', 'width'];
    for (const element of [left, right, subLeft, subRight]) {
      if (!element?.isConnected) continue;
      properties.forEach((property) => element.style.removeProperty(property));
    }
  }

  function syncSettingsRedesignUi() {
    const html = document.documentElement;
    if (!state.enabled || isNativeMobileView() || !isSettingsOpen()) {
      html.classList.remove('ady-settings-redesign');
      return;
    }
    html.classList.add('ady-settings-redesign');
    html.setAttribute('data-ady-theme', state.theme || 'dark');

    // Themes tab is unsupported under AdygMail Renew — redirect away to General
    if (/(?:^|#\/)settings\/themes(?:\/|$)/i.test(location.hash)) {
      location.hash = '#/settings/general';
    }

    const leftContent = document.querySelector('#rl-left .b-settins-left > .b-content') || document.querySelector('#rl-left .b-settins-left');
    if (leftContent && !leftContent.querySelector('.ady-settings-back-btn')) {
      const backBtn = document.createElement('a');
      backBtn.className = 'ady-settings-back-btn';
      backBtn.href = '#/mailbox/INBOX';
      backBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg><span>Назад к почте</span>`;
      leftContent.insertBefore(backBtn, leftContent.firstChild);
    }

    const menu = document.querySelector('#rl-left .b-settins-left .b-settings-menu, #rl-left .b-settins-left .b-menu');
    if (menu) {
      const groups = [
        ['core', 'Основные'],
        ['mail', 'Почта и контакты'],
        ['sec', 'Защита']
      ];
      for (const [id, label] of groups) {
        if (!menu.querySelector(`.ady-settings-group-lbl[data-g="${id}"]`)) {
          const lbl = document.createElement('div');
          lbl.className = 'ady-settings-group-lbl';
          lbl.dataset.g = id;
          lbl.textContent = label;
          menu.appendChild(lbl);
        }
      }

      const iconPaths = {
        general: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
        themes: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
        folders: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
        contacts: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
        accounts: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
        security: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
        'change-password': '<path d="M2 18v3c0 .6.4 1 1 1h4v-3h3v-3h2l1.4-1.4a6.5 6.5 0 1 0-4-4Z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>'
      };
      menu.querySelectorAll('a.e-item[href*="/settings/"]').forEach((link) => {
        if (link.querySelector('.ady-settings-ico')) return;
        const m = (link.getAttribute('href') || '').match(/\/settings\/([a-z-]+)/i);
        const key = m ? m[1].toLowerCase() : '';
        const path = iconPaths[key];
        if (!path) return;
        const ico = document.createElement('span');
        ico.className = 'ady-settings-ico';
        ico.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
        link.insertBefore(ico, link.firstChild);
      });
    }

    if (leftContent && !leftContent.querySelector('.ady-settings-theme-toggle')) {
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'ady-settings-theme-toggle';
      const renderLabel = () => {
        const isDark = (state.theme || 'dark') === 'dark';
        toggle.innerHTML = `<span>Тема: ${isDark ? 'Тёмная' : 'Светлая'}</span><span>${isDark ? '🌙' : '☀️'}</span>`;
      };
      renderLabel();
      toggle.addEventListener('click', () => {
        state.theme = (state.theme || 'dark') === 'dark' ? 'light' : 'dark';
        GM_setValue(KEYS.theme, state.theme);
        html.setAttribute('data-ady-theme', state.theme);
        renderLabel();
      });
      leftContent.appendChild(toggle);
    }

    // Replace legacy user silhouette in ALL Settings top-right dropdowns (mailbox one may be hidden)
    document.querySelectorAll('#rl-right .b-system-drop-down .system-dropdown i.icon-user').forEach((sysDropIcon) => {
      if (sysDropIcon.dataset.adyLucide) return;
      sysDropIcon.dataset.adyLucide = '1';
      sysDropIcon.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
    });
  }

  function suspendRedesignForNativeUi() {
    if (!isSettingsOpen() && !isNativeMobileView()) {
      document.documentElement.classList.remove('ady-settings-redesign');
      return false;
    }
    cleanupSidebarActions();

    document.documentElement.classList.remove(
      'ady-redesign',
      'ady-focus',
      'ady-collapsed',
      'ady-settings-open',
      'ady-resizing',
      'ady-contact-scan'
    );
    document.documentElement.removeAttribute('data-ady-theme');
    document.documentElement.removeAttribute('data-ady-density');
    document.documentElement.classList.remove('ady-has-quota');
    document.querySelectorAll('#rl-left > .ady-quota-panel').forEach((panel) => panel.remove());

    document.querySelectorAll('.ady-recipient-menu, .ady-recipient-editor-backdrop, .ady-storage-backdrop')
      .forEach((node) => node.classList.remove('is-open'));
    document.querySelectorAll('.b-compose.ady-file-dragging')
      .forEach((node) => node.classList.remove('ady-file-dragging'));

    folderHandle?.remove();
    listHandle?.remove();
    folderHandle = null;
    listHandle = null;

    releaseLayoutOverrides();
    if (isSettingsOpen() && !isNativeMobileView()) {
      syncSettingsRedesignUi();
    } else {
      document.documentElement.classList.remove('ady-settings-redesign');
    }
    return true;
  }

  function createHandle(id, kind) {
    const handle = document.createElement('div');
    handle.id = id;
    handle.setAttribute('role', 'separator');
    handle.setAttribute('aria-orientation', 'vertical');
    handle.tabIndex = 0;
    let startX = 0;
    let startValue = 0;

    handle.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      startX = event.clientX;
      startValue = kind === 'folder' ? state.folderWidth : state.listWidth;
      handle.setPointerCapture(event.pointerId);
      handle.classList.add('ady-dragging');
      document.documentElement.classList.add('ady-resizing');
      event.preventDefault();
    });
    handle.addEventListener('pointermove', (event) => {
      if (!handle.hasPointerCapture(event.pointerId)) return;
      const value = startValue + event.clientX - startX;
      if (kind === 'folder') state.folderWidth = value;
      else state.listWidth = value;
      applyLayout();
    });
    const finish = (event) => {
      if (!handle.hasPointerCapture(event.pointerId)) return;
      handle.releasePointerCapture(event.pointerId);
      handle.classList.remove('ady-dragging');
      document.documentElement.classList.remove('ady-resizing');
      applyLayout(true);
    };
    handle.addEventListener('pointerup', finish);
    handle.addEventListener('pointercancel', finish);
    handle.addEventListener('dblclick', (event) => {
      if (!isRedesignRuntimeActive()) return;
      if (kind === 'list') state.listWidth = 410;
      else state.folderWidth = 236;
      applyLayout(true);
      event.preventDefault();
    });
    handle.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      const delta = (event.shiftKey ? 24 : 8) * (event.key === 'ArrowRight' ? 1 : -1);
      if (kind === 'folder') state.folderWidth += delta;
      else state.listWidth += delta;
      applyLayout(true);
      event.preventDefault();
    });
    return handle;
  }

  function visibleItems() {
    return [...document.querySelectorAll('#rl-sub-left .messageListItem')].filter((item) => item.getClientRects().length);
  }

  function openRelative(direction) {
    const items = visibleItems();
    if (!items.length) return;
    const current = document.querySelector('#rl-sub-left .messageListItem.selected, #rl-sub-left .messageListItem.focused');
    const currentIndex = items.indexOf(current);
    const nextIndex = currentIndex < 0
      ? (direction > 0 ? 0 : items.length - 1)
      : clamp(currentIndex + direction, 0, items.length - 1);
    items[nextIndex].click();
    items[nextIndex].scrollIntoView({ block: 'nearest' });
  }

  function isEditableTarget(target) {
    if (!target || target.nodeType !== 1) return false;
    if (target.matches?.('input, textarea, select, [contenteditable="true"], [contenteditable=""], .cke_editable')) return true;
    return Boolean(target.closest?.('[contenteditable="true"], .cke_editable'));
  }

  function clickVisibleButton(selectors) {
    for (const selector of selectors) {
      const btn = [...document.querySelectorAll(selector)].find((item) => item.getClientRects().length);
      if (btn) {
        btn.click();
        return true;
      }
    }
    return false;
  }

  function clickMessageViewMenuItem(i18nKey) {
    const anchors = document.querySelectorAll('ul[aria-labelledby="more-view-dropdown-id"] li.e-item a.e-link.menuitem:not(.disabled)');
    for (const anchor of anchors) {
      if (anchor.querySelector(`.i18n[data-i18n="${i18nKey}"]`)) {
        anchor.click();
        return true;
      }
    }
    return false;
  }

  function ensureHotkeysModal() {
    let backdrop = document.querySelector('.ady-hotkeys-backdrop');
    if (backdrop) return backdrop;
    backdrop = document.createElement('div');
    backdrop.className = 'ady-hotkeys-backdrop';
    backdrop.innerHTML = `
      <div class="ady-hotkeys-modal" role="dialog" aria-modal="true" aria-label="Горячие клавиши">
        <div class="ady-hotkeys-head">
          <div>
            <h3 class="ady-hotkeys-title">Горячие клавиши</h3>
            <p class="ady-hotkeys-sub">Работают и в русской, и в английской раскладке</p>
          </div>
          <button type="button" class="ady-hotkeys-close" aria-label="Закрыть">${getActionIcon('closeX')}</button>
        </div>
        <div class="ady-hotkeys-body">
          <div>
            <div class="ady-hotkeys-group-title">Навигация</div>
            <div class="ady-hotkeys-list">
              <div class="ady-hotkeys-row"><span>Следующее письмо</span><span class="ady-hotkeys-keys"><kbd>J</kbd></span></div>
              <div class="ady-hotkeys-row"><span>Предыдущее письмо</span><span class="ady-hotkeys-keys"><kbd>K</kbd></span></div>
              <div class="ady-hotkeys-row"><span>Поиск по письмам</span><span class="ady-hotkeys-keys"><kbd>/</kbd></span></div>
              <div class="ady-hotkeys-row"><span>Эта шпаргалка</span><span class="ady-hotkeys-keys"><kbd>?</kbd></span></div>
            </div>
          </div>
          <div>
            <div class="ady-hotkeys-group-title">Письма</div>
            <div class="ady-hotkeys-list">
              <div class="ady-hotkeys-row"><span>Написать письмо</span><span class="ady-hotkeys-keys"><kbd>C</kbd></span></div>
              <div class="ady-hotkeys-row"><span>Ответить</span><span class="ady-hotkeys-keys"><kbd>R</kbd></span></div>
              <div class="ady-hotkeys-row"><span>Ответить всем</span><span class="ady-hotkeys-keys"><kbd>A</kbd></span></div>
              <div class="ady-hotkeys-row"><span>Переслать</span><span class="ady-hotkeys-keys"><kbd>F</kbd></span></div>
            </div>
          </div>
          <div>
            <div class="ady-hotkeys-group-title">Действия</div>
            <div class="ady-hotkeys-list">
              <div class="ady-hotkeys-row"><span>Звёздочка / флажок</span><span class="ady-hotkeys-keys"><kbd>S</kbd></span></div>
              <div class="ady-hotkeys-row"><span>Прочитано / не прочитано</span><span class="ady-hotkeys-keys"><kbd>M</kbd></span></div>
              <div class="ady-hotkeys-row"><span>В корзину / удалить</span><span class="ady-hotkeys-keys"><kbd>Del</kbd></span></div>
            </div>
          </div>
          <div>
            <div class="ady-hotkeys-group-title">Окна и редактор</div>
            <div class="ady-hotkeys-list">
              <div class="ady-hotkeys-row"><span>Отправить письмо</span><span class="ady-hotkeys-keys"><kbd>Ctrl</kbd><kbd>Enter</kbd></span></div>
              <div class="ady-hotkeys-row"><span>Назад / закрыть письмо</span><span class="ady-hotkeys-keys"><kbd>Backspace</kbd></span></div>
              <div class="ady-hotkeys-row"><span>Закрыть / выйти из фокуса</span><span class="ady-hotkeys-keys"><kbd>Esc</kbd></span></div>
            </div>
          </div>
        </div>
      </div>
    `;
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) backdrop.classList.remove('is-open');
    });
    backdrop.querySelector('.ady-hotkeys-close')?.addEventListener('click', () => {
      backdrop.classList.remove('is-open');
    });
    document.body.appendChild(backdrop);
    return backdrop;
  }

  function toggleHotkeysModal(force) {
    const backdrop = ensureHotkeysModal();
    const shouldOpen = typeof force === 'boolean' ? force : !backdrop.classList.contains('is-open');
    backdrop.classList.toggle('is-open', shouldOpen);
  }

  document.addEventListener('keydown', (event) => {
    if (!isRedesignRuntimeActive()) return;

    const composeOpen = document.querySelector('.b-compose:not(.hide)');
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key === 'Enter' && composeOpen) {
      const sendBtn = composeOpen.querySelector('.b-header-toolbar .button-send:not(.disabled), a[data-bind*="sendCommand"]:not(.disabled)');
      if (sendBtn) {
        sendBtn.click();
        event.preventDefault();
      }
      return;
    }

    if (event.key === 'Escape') {
      const tpl = document.querySelector('.ady-tpl-backdrop.is-open');
      if (tpl) {
        tpl.classList.remove('is-open');
        event.preventDefault();
        return;
      }
      const hotkeys = document.querySelector('.ady-hotkeys-backdrop.is-open');
      if (hotkeys) {
        hotkeys.classList.remove('is-open');
        event.preventDefault();
        return;
      }
      if (state.focus) {
        state.focus = false;
        GM_setValue(KEYS.focus, false);
        applyState();
      }
      return;
    }

    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (isEditableTarget(event.target)) return;

    if (event.key === 'Backspace' && !event.shiftKey) {
      if (composeOpen) return;
      const tpl = document.querySelector('.ady-tpl-backdrop.is-open');
      if (tpl) {
        tpl.classList.remove('is-open');
        event.preventDefault();
        return;
      }
      const hotkeys = document.querySelector('.ady-hotkeys-backdrop.is-open');
      if (hotkeys) {
        hotkeys.classList.remove('is-open');
        event.preventDefault();
        return;
      }
      const recipientEditor = document.querySelector('.ady-recipient-editor-backdrop.is-open');
      if (recipientEditor) {
        recipientEditor.classList.remove('is-open');
        event.preventDefault();
        return;
      }
      if (document.querySelector('.ady-storage-backdrop.is-open')) {
        closeStorageModal();
        event.preventDefault();
        return;
      }
      if (document.querySelector('.ady-ab-backdrop.is-open')) {
        closeAddressBookModal();
        event.preventDefault();
        return;
      }
      if (document.querySelector('.ady-local-settings-backdrop.is-open')) {
        closeLocalSettingsModal();
        event.preventDefault();
        return;
      }
      if (document.querySelector('.ady-local-reader.is-open')) {
        closeLocalReader();
        event.preventDefault();
        return;
      }
      const closeBtn = document.querySelector('#rl-sub-right .messageItemHeader .subjectParent button.close');
      if (document.documentElement.classList.contains('ady-mail-message-open') || closeBtn?.getClientRects().length) {
        triggerReaderCommand('#rl-sub-right .messageItemHeader .subjectParent button.close');
        setTimeout(syncMailruMessageOpenState, 80);
        event.preventDefault();
        return;
      }
      return;
    }

    if (composeOpen || document.querySelector('.ady-storage-backdrop.is-open, .ady-tpl-backdrop.is-open')) return;

    if (event.key === '?' || (event.shiftKey && event.code === 'Slash')) {
      toggleHotkeysModal();
      event.preventDefault();
    } else if (event.shiftKey && event.code === 'Digit3') {
      if (clickVisibleButton([
        '#rl-sub-left > div > div.toolbar .btn[data-bind*="deleteCommand"]:not(.disabled)',
        '#rl-sub-left > div > div.toolbar .buttonDelete:not(.disabled)',
        '#rl-sub-right .btn[data-bind*="deleteCommand"]:not(.disabled)',
        '#rl-sub-right .buttonDelete:not(.disabled)'
      ]) || clickMessageViewMenuItem('MESSAGE/BUTTON_DELETE')) {
        event.preventDefault();
      }
    } else if (event.shiftKey) {
      return;
    } else if (event.code === 'KeyJ') {
      openRelative(1);
      event.preventDefault();
    } else if (event.code === 'KeyK') {
      openRelative(-1);
      event.preventDefault();
    } else if (event.code === 'Slash') {
      const search = document.querySelector('input.inputSearch');
      if (search?.getClientRects().length) {
        search.focus();
        search.select?.();
        event.preventDefault();
      }
    } else if (event.code === 'KeyC') {
      if (clickVisibleButton(['#rl-left .b-toolbar .buttonCompose'])) {
        event.preventDefault();
      }
    } else if (event.code === 'KeyR') {
      if (clickVisibleButton([
        '#rl-sub-right a.buttonReply:not(.disabled)',
        '#rl-sub-right a[data-bind*="replyCommand"]:not(.disabled)'
      ]) || clickMessageViewMenuItem('MESSAGE/BUTTON_REPLY')) {
        event.preventDefault();
      }
    } else if (event.code === 'KeyA') {
      if (clickVisibleButton([
        '#rl-sub-right a[data-bind*="replyAllCommand"]:not(.disabled)'
      ]) || clickMessageViewMenuItem('MESSAGE/BUTTON_REPLY_ALL')) {
        event.preventDefault();
      }
    } else if (event.code === 'KeyF') {
      if (clickVisibleButton([
        '#rl-sub-right a[data-bind*="forwardCommand"]:not(.disabled)'
      ]) || clickMessageViewMenuItem('MESSAGE/BUTTON_FORWARD')) {
        event.preventDefault();
      }
    } else if (event.code === 'KeyS') {
      const selected = document.querySelector('#rl-sub-left .messageListItem.selected, #rl-sub-left .messageListItem.focused');
      const flag = selected?.querySelector('.flagParent');
      if (flag) {
        flag.click();
        event.preventDefault();
      }
    } else if (event.code === 'KeyM') {
      const selected = document.querySelector('#rl-sub-left .messageListItem.selected, #rl-sub-left .messageListItem.focused');
      if (selected) {
        const isUnseen = selected.classList.contains('unseen');
        const bindName = isUnseen ? 'listSetSeen' : 'listUnsetSeen';
        const action = document.querySelector(`#rl-sub-left .dropdown-menu a[data-bind*="${bindName}"]`);
        if (action) {
          action.click();
          event.preventDefault();
        }
      }
    } else if (event.key === 'Delete') {
      if (clickVisibleButton([
        '#rl-sub-left > div > div.toolbar .btn[data-bind*="deleteCommand"]:not(.disabled)',
        '#rl-sub-left > div > div.toolbar .buttonDelete:not(.disabled)',
        '#rl-sub-right .btn[data-bind*="deleteCommand"]:not(.disabled)',
        '#rl-sub-right .buttonDelete:not(.disabled)'
      ]) || clickMessageViewMenuItem('MESSAGE/BUTTON_DELETE')) {
        event.preventDefault();
      }
    }
  });

  document.addEventListener('click', (event) => {
    const resize = event.target.closest?.('#rl-left .b-footer .buttonResize');
    if (!resize || !isRedesignRuntimeActive()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    state.collapsed = !state.collapsed;
    GM_setValue(KEYS.collapsed, state.collapsed);
    resize.title = state.collapsed ? 'Развернуть боковую панель' : 'Свернуть боковую панель';
    resize.setAttribute('aria-label', resize.title);
    applyState();
  }, true);

  document.addEventListener('click', (event) => {
    if (!isRedesignRuntimeActive() || !state.collapsed) return;
    if (event.target.closest?.('.e-collapsed-sign')) return;

    const link = event.target.closest?.('#rl-left .b-folders-user > .e-item > .e-link');
    if (!link) return;

    const rootItem = link.closest('.e-item');
    const subFolders = rootItem?.querySelector(':scope > .b-sub-folders');
    if (!subFolders?.querySelector(':scope > .e-item')) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    state.collapsed = false;
    GM_setValue(KEYS.collapsed, false);
    applyState();

    requestAnimationFrame(() => {
      const collapseSign = link.querySelector(':scope > .e-collapsed-sign');
      if (subFolders.classList.contains('collapsed') && collapseSign) {
        collapseSign.click();
      }
      link.scrollIntoView({ block: 'nearest' });
    });
  }, true);

  function positionMessageButtons() {
    if (!state.enabled) return;
    const messageItem = document.querySelector('#rl-sub-right .messageItem');
    if (!messageItem || !messageItem.getClientRects().length) return;

    const rect = messageItem.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const baseRight = Math.max(16, Math.round(window.innerWidth - rect.right + 16));
    const baseBottom = Math.max(16, Math.round(window.innerHeight - rect.bottom + 16));
    const controls = [
      [messageItem.querySelector('.buttonUp'), baseRight + 40],
      [messageItem.querySelector('.buttonFull'), baseRight],
      [messageItem.querySelector('.buttonUnFull'), baseRight],
    ];

    for (const [button, rightOffset] of controls) {
      if (!button) continue;
      button.style.setProperty('right', `${rightOffset}px`, 'important');
      button.style.setProperty('bottom', `${baseBottom}px`, 'important');
      button.style.setProperty('z-index', '120', 'important');
      if (!button.dataset.adyRepositionBound) {
        button.dataset.adyRepositionBound = 'true';
        button.addEventListener('click', () => {
          requestAnimationFrame(() => {
            positionMessageButtons();
            applyLayout();
          });
          window.setTimeout(() => {
            positionMessageButtons();
            applyLayout();
          }, 80);
        });
      }
    }
  }

  function decorateAttachmentItem(item, compose = false) {
    if (!item || item.classList.contains('ady-decorated')) return;
    const nameEl = item.querySelector('.attachmentNameParent .attachmentName, .attachmentName');
    const iconParent = item.querySelector('.attachmentIconParent');
    if (!nameEl || !iconParent) return;

    const filename = nameEl.textContent.trim();
    if (!filename) return;

    item.classList.add('ady-decorated');
    const icon = document.createElement('span');
    icon.className = getFileTypeClass(filename);
    icon.setAttribute('aria-hidden', 'true');

    const existingIcon = iconParent.querySelector('.iconMain');
    if (existingIcon) existingIcon.style.display = 'none';
    if (!compose) {
      const background = iconParent.querySelector('.iconBG');
      if (background) background.style.display = 'none';
    }

    iconParent.style.display = 'flex';
    iconParent.style.alignItems = 'center';
    iconParent.style.justifyContent = 'center';
    iconParent.appendChild(icon);
  }

  let composeDragHideTimer = 0;
  let composeDragHandlersInstalled = false;

  function visibleComposeWindow() {
    return [...document.querySelectorAll('.b-compose')].find((compose) => {
      if (!compose.getClientRects().length) return false;
      const style = getComputedStyle(compose);
      return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
    }) || null;
  }

  function isFileDrag(event) {
    const types = event?.dataTransfer?.types;
    return Boolean(types && [...types].includes('Files'));
  }

  function hideComposeDropHint() {
    window.clearTimeout(composeDragHideTimer);
    document.querySelectorAll('.b-compose.ady-file-dragging')
      .forEach((compose) => compose.classList.remove('ady-file-dragging'));
  }

  function installComposeDragHandlers() {
    if (composeDragHandlersInstalled) return;
    composeDragHandlersInstalled = true;

    document.addEventListener('dragover', (event) => {
      if (!isRedesignRuntimeActive() || !isFileDrag(event)) return;
      const compose = visibleComposeWindow();
      if (!compose) return;

      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
      compose.classList.add('ady-file-dragging');

      window.clearTimeout(composeDragHideTimer);
      composeDragHideTimer = window.setTimeout(hideComposeDropHint, 220);
    }, true);

    document.addEventListener('drop', () => {
      window.setTimeout(hideComposeDropHint, 80);
    }, false);

    document.addEventListener('dragend', hideComposeDropHint, true);
  }

  function resizeComposeEditorForAttachments(compose, textArea, attachmentArea, hasAttachments) {
    compose.classList.toggle('ady-compose-has-attachments', hasAttachments);

    if (!hasAttachments) {
      compose.style.removeProperty('--ady-compose-editor-height');
      return;
    }

    requestAnimationFrame(() => {
      if (!compose.isConnected || !textArea.isConnected || !attachmentArea.isConnected) return;

      const attachmentHeight = Math.min(
        190,
        Math.max(0, Math.ceil(attachmentArea.getBoundingClientRect().height || attachmentArea.scrollHeight))
      );
      const textTop = textArea.getBoundingClientRect().top;
      const available = Math.max(200, Math.floor(window.innerHeight - textTop - 40 - attachmentHeight));
      compose.style.setProperty('--ady-compose-editor-height', `${available}px`);

      // CKEditor/RainLoop listens to resize and recalculates its inner viewport.
      window.dispatchEvent(new Event('resize'));
    });
  }

  function normalizeComposeDeleteButton(compose) {
    const deleteButton = compose?.querySelector('.b-header-toolbar .button-delete');
    if (!deleteButton) return;

    let icon = deleteButton.querySelector('i');
    if (!icon) {
      icon = document.createElement('i');
      deleteButton.appendChild(icon);
    }

    icon.innerHTML = getActionIcon('trash');
    icon.classList.add('ady-icon-replaced');
    icon.style.setProperty('background', 'transparent', 'important');
    icon.style.setProperty('background-image', 'none', 'important');

    deleteButton.setAttribute('aria-label', 'Удалить письмо');
    deleteButton.setAttribute('title', 'Удалить письмо');

    if (!deleteButton.dataset.adyDeleteBound) {
      deleteButton.dataset.adyDeleteBound = 'true';
      deleteButton.addEventListener('click', (event) => {
        if (deleteButton.dataset.adyDeleteReplay === 'true') {
          deleteButton.dataset.adyDeleteReplay = '';
          return;
        }

        // RainLoop may render an opened draft a fraction of a second before its
        // deleteCommand becomes enabled. Treat a click during that short window
        // as pending instead of requiring the user to click the trash twice.
        if (!deleteButton.classList.contains('disabled')) return;

        event.preventDefault();
        event.stopImmediatePropagation();

        const startedAt = performance.now();
        const waitForNativeDelete = () => {
          if (!compose.isConnected || !deleteButton.isConnected) return;

          if (!deleteButton.classList.contains('disabled')) {
            deleteButton.dataset.adyDeleteReplay = 'true';
            deleteButton.click();
            return;
          }

          if (performance.now() - startedAt < 450) {
            requestAnimationFrame(waitForNativeDelete);
            return;
          }

          // If RainLoop never enables deleteCommand, this is a genuinely new,
          // unsaved message. Keep the trash control acting as "discard".
          compose.querySelector('.close-custom')?.click();
        };

        requestAnimationFrame(waitForNativeDelete);
      }, true);
    }
  }

  function normalizeComposeAttachments() {
    if (!state.enabled) return;
    installComposeDragHandlers();

    document.querySelectorAll('.b-compose').forEach((compose) => {
      normalizeComposeDeleteButton(compose);
      const textArea = compose.querySelector('.textAreaParent');
      const attachmentArea = compose.querySelector('.attachmentAreaParent');
      if (!textArea || !attachmentArea) return;

      const switchGroup = [...compose.querySelectorAll('.btn-group[data-toggle="buttons-radio"]')]
        .find((group) => /attachmentsPlace\s*\(/.test(group.getAttribute('data-bind') || '') ||
          [...group.querySelectorAll('[data-bind]')].some((node) => /attachmentsPlace\s*\(/.test(node.getAttribute('data-bind') || '')));

      if (switchGroup) {
        switchGroup.classList.add('ady-compose-mode-switch');

        // Keep CKEditor initialized in text mode. CSS makes both sections visible
        // when needed, so RainLoop's obsolete mode switch is no longer required.
        if (!switchGroup.dataset.adyComposeEditorForced) {
          switchGroup.dataset.adyComposeEditorForced = 'true';
          const editorButton = [...switchGroup.querySelectorAll('button')].find((button) =>
            /attachmentsPlace\s*\(\s*false\s*\)/.test(button.getAttribute('data-bind') || '')
          );
          editorButton?.click();
        }
      }

      attachmentArea.classList.add('ady-compose-inline-attachments');
      if (attachmentArea.previousElementSibling !== textArea) {
        textArea.insertAdjacentElement('afterend', attachmentArea);
      }

      // Keep RainLoop's actual Jua drop target and its upload handlers, but move
      // the same bound node to the modal root so it can cover header + editor.
      let dropZone = compose.querySelector('.b-attachment-place.ady-compose-drop-overlay') ||
        attachmentArea.querySelector('.b-attachment-place');
      if (dropZone) {
        dropZone.classList.add('ady-compose-drop-overlay');
        if (dropZone.parentElement !== compose) compose.appendChild(dropZone);
        if (!dropZone.dataset.adyDropHintBuilt) {
          dropZone.dataset.adyDropHintBuilt = 'true';
          dropZone.innerHTML = `
            <span class="ady-compose-drop-title">Отпустите, чтобы прикрепить файлы</span>
          `;
        }
      }

      const hasAttachments = Boolean(attachmentArea.querySelector('.attachmentItem'));
      attachmentArea.classList.toggle('ady-has-attachments', hasAttachments);

      attachmentArea.querySelectorAll('.attachmentItem:not(.ady-decorated)')
        .forEach((item) => decorateAttachmentItem(item, true));

      bindComposeAttachmentReorder(attachmentArea);
      resizeComposeEditorForAttachments(compose, textArea, attachmentArea, hasAttachments);
    });
  }

  function decorateAttachments() {
    if (!state.enabled) return;

    document.querySelectorAll('#rl-sub-right .attachmentItem:not(.ady-decorated)')
      .forEach((item) => decorateAttachmentItem(item, false));

    document.querySelectorAll('#rl-sub-right .attachmentsPlace').forEach(addDownloadAllButton);
    normalizeComposeAttachments();
  }

  function attachmentDownloadLink(item) {
    const directLink = [...item.querySelectorAll('a[href]')].find((node) => /\/Download\//i.test(node.href));
    if (directLink?.href) return directLink.href;

    // RainLoop keeps non-preview download URLs in its view model. Its dragstart
    // handler exposes the same URL as a DownloadURL payload, so use that before
    // falling back to a preview link.
    if (typeof DataTransfer !== 'undefined' && typeof DragEvent !== 'undefined') {
      try {
        const dataTransfer = new DataTransfer();
        item.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer }));
        const payload = dataTransfer.getData('DownloadURL');
        const protocolIndex = payload.indexOf('://');
        const separatorIndex = protocolIndex > -1 ? payload.lastIndexOf(':', protocolIndex) : -1;
        const dragLink = separatorIndex > -1 ? payload.slice(separatorIndex + 1) : '';
        if (dragLink) return dragLink;
      } catch (error) {
        // Some browsers do not allow constructing DataTransfer outside a real drag.
      }
    }

    const link = [...item.querySelectorAll('a[href]')].find((node) => /download|raw|attachment/i.test(node.href)) || item.querySelector('a[href]');
    return link?.href || item.dataset.downloadUrl || item.dataset.url || '';
  }

  function uniqueFilename(name, used) {
    const clean = (name || 'attachment').replace(/[\\/:*?"<>|]/g, '_').trim() || 'attachment';
    const dot = clean.lastIndexOf('.');
    const stem = dot > 0 ? clean.slice(0, dot) : clean;
    const ext = dot > 0 ? clean.slice(dot) : '';
    let result = clean;
    let index = 2;
    while (used.has(result.toLocaleLowerCase())) result = `${stem} (${index++})${ext}`;
    used.add(result.toLocaleLowerCase());
    return result;
  }

  async function fetchAttachment(file) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 90000);
    try {
      const response = await fetch(file.url, {
        credentials: 'same-origin',
        cache: 'no-store',
        signal: controller.signal
      });
      if (!response.ok) throw new Error(`Ошибка загрузки: ${file.name}`);
      return response.blob();
    } catch (error) {
      if (error.name === 'AbortError') throw new Error(`Слишком долго загружается: ${file.name}`);
      throw error;
    } finally {
      window.clearTimeout(timeout);
    }
  }

  const ZIP_CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let index = 0; index < table.length; index += 1) {
      let value = index;
      for (let bit = 0; bit < 8; bit += 1) value = (value & 1) ? (0xEDB88320 ^ (value >>> 1)) : (value >>> 1);
      table[index] = value >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let value = 0xFFFFFFFF;
    for (let index = 0; index < bytes.length; index += 1) value = ZIP_CRC_TABLE[(value ^ bytes[index]) & 0xFF] ^ (value >>> 8);
    return (value ^ 0xFFFFFFFF) >>> 0;
  }

  async function crc32Blob(blob, chunkSize = 2 * 1024 * 1024) {
    let value = 0xFFFFFFFF;
    for (let pos = 0; pos < blob.size; pos += chunkSize) {
      const buf = await blob.slice(pos, pos + chunkSize).arrayBuffer();
      const bytes = new Uint8Array(buf);
      for (let index = 0; index < bytes.length; index += 1) {
        value = ZIP_CRC_TABLE[(value ^ bytes[index]) & 0xFF] ^ (value >>> 8);
      }
      if (pos + chunkSize < blob.size) {
        await new Promise((resolve) => window.setTimeout(resolve, 0));
      }
    }
    return (value ^ 0xFFFFFFFF) >>> 0;
  }

  function writeUint16(bytes, offset, value) {
    new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).setUint16(offset, value, true);
  }

  function writeUint32(bytes, offset, value) {
    new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).setUint32(offset, value, true);
  }

  function zipDateParts(date) {
    const year = Math.max(1980, date.getFullYear());
    return {
      time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
      date: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
    };
  }

  async function createStoredZip(entries, onProgress) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    const dateParts = zipDateParts(new Date());
    let offset = 0;
    let centralSize = 0;

    for (let index = 0; index < entries.length; index += 1) {
      const entry = entries[index];
      onProgress(index, entries.length, entry.name);
      await new Promise((resolve) => window.setTimeout(resolve, 0));
      const nameBytes = encoder.encode(entry.name);
      const size = entry.blob.size;
      const checksum = await crc32Blob(entry.blob);
      const local = new Uint8Array(30 + nameBytes.length);
      writeUint32(local, 0, 0x04034B50);
      writeUint16(local, 4, 20);
      writeUint16(local, 6, 0x0800);
      writeUint16(local, 8, 0);
      writeUint16(local, 10, dateParts.time);
      writeUint16(local, 12, dateParts.date);
      writeUint32(local, 14, checksum);
      writeUint32(local, 18, size);
      writeUint32(local, 22, size);
      writeUint16(local, 26, nameBytes.length);
      writeUint16(local, 28, 0);
      local.set(nameBytes, 30);
      localParts.push(local, entry.blob);

      const central = new Uint8Array(46 + nameBytes.length);
      writeUint32(central, 0, 0x02014B50);
      writeUint16(central, 4, 20);
      writeUint16(central, 6, 20);
      writeUint16(central, 8, 0x0800);
      writeUint16(central, 10, 0);
      writeUint16(central, 12, dateParts.time);
      writeUint16(central, 14, dateParts.date);
      writeUint32(central, 16, checksum);
      writeUint32(central, 20, size);
      writeUint32(central, 24, size);
      writeUint16(central, 28, nameBytes.length);
      writeUint16(central, 30, 0);
      writeUint16(central, 32, 0);
      writeUint16(central, 34, 0);
      writeUint16(central, 36, 0);
      writeUint32(central, 38, 0);
      writeUint32(central, 42, offset);
      central.set(nameBytes, 46);
      centralParts.push(central);
      offset += local.byteLength + size;
      centralSize += central.byteLength;
    }

    onProgress(entries.length, entries.length, '');
    const end = new Uint8Array(22);
    writeUint32(end, 0, 0x06054B50);
    writeUint16(end, 4, 0);
    writeUint16(end, 6, 0);
    writeUint16(end, 8, entries.length);
    writeUint16(end, 10, entries.length);
    writeUint32(end, 12, centralSize);
    writeUint32(end, 16, offset);
    writeUint16(end, 20, 0);
    return new Blob([...localParts, ...centralParts, end], { type: 'application/zip' });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  async function downloadAllAttachments(place, button, status) {
    const files = [...place.querySelectorAll('.attachmentItem')].map((item) => ({
      name: item.querySelector('.attachmentName')?.textContent.trim() || 'attachment',
      url: attachmentDownloadLink(item)
    }));
    if (!files.length || files.some((file) => !file.url)) throw new Error('Не удалось получить ссылки на все вложения');
    button.disabled = true;
    try {
      status.textContent = `Загрузка 0 из ${files.length}`;
      const blobs = [];
      for (let i = 0; i < files.length; i += 1) {
        const blob = await fetchAttachment(files[i]);
        blobs.push(blob);
        status.textContent = `Загружено ${i + 1} из ${files.length}`;
      }
      const used = new Set();
      const entries = files.map((file, index) => ({ name: uniqueFilename(file.name, used), blob: blobs[index] }));
      status.textContent = 'Подготовка архива…';
      const blob = await createStoredZip(entries, (current, total) => {
        status.textContent = current === total ? 'Архив готовится к скачиванию…' : `Создание архива: ${current + 1} из ${total}`;
      });
      const subject = document.querySelector('#rl-sub-right .subject, #rl-sub-right .messageSubject')?.textContent.trim() || 'attachments';
      downloadBlob(blob, `${subject.replace(/[\\/:*?"<>|]/g, '_').slice(0, 80) || 'attachments'}.zip`);
      status.textContent = `Скачано файлов: ${files.length}`;
    } finally {
      button.disabled = false;
    }
  }

  function addDownloadAllButton(place) {
    const attachments = place.querySelectorAll('.attachmentItem');
    const existingFooter = place.querySelector('.ady-attachments-footer');
    if (attachments.length < 2) {
      existingFooter?.remove();
      return;
    }
    if (existingFooter) return;
    const footer = document.createElement('div');
    footer.className = 'ady-attachments-footer';
    footer.innerHTML = `<span class="ady-download-status" role="status" aria-live="polite"></span><button type="button" class="ady-download-all"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg><span>Скачать всё</span></button>`;
    const button = footer.querySelector('.ady-download-all');
    const status = footer.querySelector('.ady-download-status');
    button.addEventListener('click', () => downloadAllAttachments(place, button, status).catch((error) => { status.textContent = error.message; button.disabled = false; }));
    place.appendChild(footer);
  }

  console.assert(uniqueFilename('file.pdf', new Set(['file.pdf'])) === 'file (2).pdf', 'ady: duplicate attachment names');

  function installRecipientMenu() {
    if (document.querySelector('.ady-recipient-menu')) return;

    const menu = document.createElement('div');
    menu.className = 'ady-recipient-menu';
    menu.setAttribute('role', 'listbox');
    document.body.appendChild(menu);

    const editorBackdrop = document.createElement('div');
    editorBackdrop.className = 'ady-recipient-editor-backdrop';
    editorBackdrop.innerHTML = `
      <div class="ady-recipient-editor" role="dialog" aria-modal="true" aria-labelledby="ady-recipient-editor-title">
        <div class="ady-recipient-editor-header">
          <h2 class="ady-recipient-editor-title" id="ady-recipient-editor-title">Редактировать адресатов</h2>
          <button type="button" class="ady-recipient-editor-close" aria-label="Закрыть">×</button>
        </div>
        <div class="ady-recipient-editor-body">
          <p class="ady-recipient-editor-help">Отметьте адреса, которые должны показываться в блоке «Закреплённые». Поиск работает одновременно по названию и email.</p>
          <div class="ady-recipient-search">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input type="search" class="ady-recipient-search-input" placeholder="Поиск по названию или email" autocomplete="off">
            <button type="button" class="ady-recipient-search-clear" aria-label="Очистить поиск" title="Очистить">×</button>
          </div>
          <form class="ady-recipient-manual-form">
            <input type="text" class="ady-recipient-manual-name" placeholder="Название или имя">
            <input type="email" class="ady-recipient-manual-address" placeholder="email@example.ru" required>
            <button type="submit" class="ady-recipient-editor-button">Добавить</button>
          </form>
          <div class="ady-recipient-editor-error" role="status" aria-live="polite"></div>
          <div class="ady-recipient-editor-lists"></div>
        </div>
        <div class="ady-recipient-editor-footer">
          <button type="button" class="ady-recipient-editor-button ady-recipient-editor-cancel">Отмена</button>
          <button type="button" class="ady-recipient-editor-button primary ady-recipient-editor-save">Сохранить</button>
        </div>
      </div>
    `;
    document.body.appendChild(editorBackdrop);

    const editor = editorBackdrop.querySelector('.ady-recipient-editor');
    const editorLists = editorBackdrop.querySelector('.ady-recipient-editor-lists');
    const editorError = editorBackdrop.querySelector('.ady-recipient-editor-error');
    const manualForm = editorBackdrop.querySelector('.ady-recipient-manual-form');
    const manualName = editorBackdrop.querySelector('.ady-recipient-manual-name');
    const manualAddress = editorBackdrop.querySelector('.ady-recipient-manual-address');
    const editorSearchWrap = editorBackdrop.querySelector('.ady-recipient-search');
    const editorSearch = editorBackdrop.querySelector('.ady-recipient-search-input');
    const editorSearchClear = editorBackdrop.querySelector('.ady-recipient-search-clear');

    const emailPattern = /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/;
    const emailExactPattern = /^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/;
    const cleanName = (value) => (value || '').replace(/[<>\"]/g, '').trim();
    const escapeHtml = (value) => String(value || '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);

    const normalizePinnedRecipients = () => {
      const seen = new Set();
      pinnedRecipients = (Array.isArray(pinnedRecipients) ? pinnedRecipients : [])
        .map(migratePinnedLibraryRecipient)
        .map((entry) => {
          const name = Array.isArray(entry) ? entry[0] : entry?.name;
          const address = Array.isArray(entry) ? entry[1] : (typeof entry === 'string' ? entry : entry?.address);
          return { name: cleanName(name), address: String(address || '').trim() };
        })
        .filter((entry) => {
          if (!emailExactPattern.test(entry.address)) return false;
          const key = entry.address.toLowerCase();
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
      GM_setValue(KEYS.pinnedRecipients, pinnedRecipients);
    };

    const savePinnedRecipients = () => {
      normalizePinnedRecipients();
      GM_setValue(KEYS.pinnedRecipients, pinnedRecipients);
    };

    const getPinnedAddresses = () => new Set(
      pinnedRecipients.map((entry) => entry.address.toLowerCase())
    );

    const normalizeAvailableRecipients = () => {
      const seen = new Set();
      availableRecipients = (Array.isArray(availableRecipients) ? availableRecipients : [])
        .map((entry) => ({
          name: cleanName(entry?.name),
          address: String(entry?.address || '').trim()
        }))
        .filter((entry) => {
          if (!emailExactPattern.test(entry.address)) return false;
          const key = entry.address.toLowerCase();
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .slice(0, 10000);
      GM_setValue(KEYS.availableRecipients, availableRecipients);
    };

    const saveAvailableRecipients = () => {
      normalizeAvailableRecipients();
      GM_setValue(KEYS.availableRecipients, availableRecipients);
    };

    const rememberAvailableRecipient = (name, address) => {
      const normalizedAddress = String(address || '').trim();
      if (!emailExactPattern.test(normalizedAddress)) return false;
      const key = normalizedAddress.toLowerCase();
      const normalizedName = cleanName(name);
      const existing = availableRecipients.find((entry) => entry.address.toLowerCase() === key);
      if (existing) {
        const existingIsAddress = !existing.name || existing.name.toLowerCase() === existing.address.toLowerCase();
        if (normalizedName && normalizedName.toLowerCase() !== normalizedAddress.toLowerCase() && (existingIsAddress || normalizedName !== existing.name)) {
          existing.name = normalizedName;
          return true;
        }
        return false;
      }
      availableRecipients.push({
        name: normalizedName && normalizedName.toLowerCase() !== normalizedAddress.toLowerCase() ? normalizedName : '',
        address: normalizedAddress
      });
      return true;
    };

    const collectAvailableContactsFromDom = () => {
      let changed = false;
      document.querySelectorAll('.e-contact-item .listName').forEach((node) => {
        const text = (node.textContent || '').replace(/\s+/g, ' ').trim();
        const address = text.match(emailPattern)?.[0];
        if (!address) return;
        const name = cleanName(text.replace(address, '').replace(/[()\[\]«»]/g, ' '));
        if (rememberAvailableRecipient(name, address)) changed = true;
      });
      if (changed) saveAvailableRecipients();
      return changed;
    };


    const collectAvailableContactsFromAjax = (data) => {
      const list = data?.Result?.List;
      if (!Array.isArray(list)) return false;

      let changed = false;
      for (const item of list) {
        if (!item || item['@Object'] !== 'Object/Contact') continue;

        let fullName = '';
        let firstName = '';
        let lastName = '';
        const emails = [];

        for (const property of (Array.isArray(item.Properties) ? item.Properties : [])) {
          const type = Number(property?.Type);
          const value = String(property?.Value || '').trim();
          if (!value) continue;

          if (type === 10) fullName = value;
          else if (type === 15) firstName = value;
          else if (type === 16) lastName = value;
          else if (type === 30 && emailExactPattern.test(value)) emails.push(value);
        }

        let name = cleanName(fullName || [firstName, lastName].filter(Boolean).join(' '));
        const display = cleanName(item.Display);
        if (!name && display && !emailExactPattern.test(display)) {
          name = display.replace(emailPattern, '').replace(/[<>()[\]«»]/g, ' ').replace(/\s+/g, ' ').trim();
        }

        for (const address of emails) {
          if (rememberAvailableRecipient(name, address)) changed = true;
        }
      }

      if (changed) saveAvailableRecipients();
      return changed;
    };

    const pageWindow = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    let rainLoopContactsHooksInstalled = false;
    let fullContactsRequestPending = false;
    let fullContactsRestorePending = false;
    let fullContactsExpectedCount = 0;
    let fullContactsScanDoneCount = 0;
    let fullContactsKickTimer = 0;

    const visibleContactsPopup = () => [...document.querySelectorAll('.b-contacts-content')]
      .find((popup) => popup.getClientRects().length && getComputedStyle(popup).display !== 'none') || null;

    const currentContactsPageLink = () => visibleContactsPopup()?.querySelector('.e-pagenator .e-page.current') || null;

    const requestFullContactsScan = (count) => {
      if (!rainLoopContactsHooksInstalled || fullContactsRequestPending || fullContactsRestorePending) return;

      fullContactsExpectedCount = Math.max(1, Number(count) || 0);
      fullContactsRequestPending = true;
      document.documentElement.classList.add('ady-contact-scan');

      clearTimeout(fullContactsKickTimer);
      let attempts = 0;
      const kick = () => {
        const freshCurrentPage = currentContactsPageLink();
        if (freshCurrentPage) {
          freshCurrentPage.click();
          return;
        }

        attempts += 1;
        if (attempts < 15) {
          fullContactsKickTimer = window.setTimeout(kick, 100);
          return;
        }

        fullContactsRequestPending = false;
        document.documentElement.classList.remove('ady-contact-scan');
      };

      fullContactsKickTimer = window.setTimeout(kick, 80);
    };

    const installRainLoopContactsHooks = () => {
      if (rainLoopContactsHooksInstalled) return true;
      const rl = pageWindow?.rl;
      if (!rl || typeof rl.addHook !== 'function') return false;

      rl.addHook('ajax-default-request', (action, parameters) => {
        if (action !== 'Contacts' || !fullContactsRequestPending || !parameters) return;
        if (String(parameters.Search || '') !== '') return;

        parameters.Offset = 0;
        parameters.Limit = Math.max(fullContactsExpectedCount, 5000);
      });

      rl.addHook('ajax-default-response', (action, data, _type, _cached, parameters) => {
        if (action !== 'Contacts' || !data?.Result) return;

        const contactsChanged = collectAvailableContactsFromAjax(data);
        const count = Math.max(0, Number(data.Result.Count) || 0);
        const offset = Math.max(0, Number(parameters?.Offset) || 0);
        const limit = Math.max(0, Number(parameters?.Limit) || 0);
        const search = String(parameters?.Search || '');

        if (contactsChanged && editorBackdrop.classList.contains('is-open')) {
          buildEditorDraft();
          renderEditor();
        }

        const isFullScanResponse = fullContactsRequestPending &&
          search === '' &&
          offset === 0 &&
          limit >= Math.max(fullContactsExpectedCount, 5000);

        if (isFullScanResponse) {
          fullContactsRequestPending = false;
          fullContactsScanDoneCount = Math.max(fullContactsScanDoneCount, count);
          fullContactsRestorePending = true;

          window.setTimeout(() => {
            const currentPage = currentContactsPageLink();
            if (currentPage) {
              currentPage.click();
            } else {
              fullContactsRestorePending = false;
              document.documentElement.classList.remove('ady-contact-scan');
            }
          }, 80);
          return;
        }

        if (fullContactsRestorePending) {
          fullContactsRestorePending = false;
          document.documentElement.classList.remove('ady-contact-scan');
          return;
        }

        if (
          search === '' &&
          offset === 0 &&
          count > 0 &&
          count > fullContactsScanDoneCount &&
          !fullContactsRequestPending
        ) {
          requestFullContactsScan(count);
        }
      });

      rainLoopContactsHooksInstalled = true;
      return true;
    };

    const normalizeStoredRecipients = () => {
      const now = Date.now();
      const seen = new Set();
      recentRecipients = recentRecipients
        .filter((entry) => entry && typeof entry.address === 'string' && emailPattern.test(entry.address))
        .map((entry, index) => ({
          name: cleanName(entry.name),
          address: entry.address.trim(),
          uses: Math.max(1, Number(entry.uses) || 1),
          lastUsed: Number(entry.lastUsed) || (now - index)
        }))
        .filter((entry) => {
          const key = entry.address.toLowerCase();
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .slice(0, 40);
      GM_setValue(KEYS.recentRecipients, recentRecipients);
    };

    const saveRecentRecipients = () => {
      recentRecipients.sort((a, b) => (Number(b.uses) || 0) - (Number(a.uses) || 0) || (Number(b.lastUsed) || 0) - (Number(a.lastUsed) || 0));
      recentRecipients = recentRecipients.slice(0, 40);
      GM_setValue(KEYS.recentRecipients, recentRecipients);
    };

    const rememberRecipient = (name, address, bumpUsage = false) => {
      const normalizedAddress = (address || '').trim();
      if (!emailPattern.test(normalizedAddress)) return false;
      const key = normalizedAddress.toLowerCase();

      const normalizedName = cleanName(name);
      const existing = recentRecipients.find((entry) => entry.address.toLowerCase() === key);
      if (existing) {
        let changed = false;
        if (normalizedName && normalizedName !== existing.name) {
          existing.name = normalizedName;
          changed = true;
        }
        if (bumpUsage) {
          existing.uses = Math.max(1, Number(existing.uses) || 1) + 1;
          existing.lastUsed = Date.now();
          changed = true;
        }
        return changed;
      }

      recentRecipients.push({
        name: normalizedName,
        address: normalizedAddress,
        uses: bumpUsage ? 1 : 0,
        lastUsed: bumpUsage ? Date.now() : 0
      });
      return true;
    };

    const recipientFromNode = (node) => {
      if (!node) return null;
      const sources = [
        node.getAttribute?.('data-value'),
        node.getAttribute?.('data-email'),
        node.getAttribute?.('title'),
        node.textContent
      ].filter(Boolean);
      for (const source of sources) {
        const address = String(source).match(emailPattern)?.[0];
        if (!address) continue;
        return {
          address,
          name: cleanName(node.textContent.replace(address, ''))
        };
      }
      return null;
    };

    const rememberStockSuggestions = () => {
      let changed = false;
      const suggestions = new Map();
      document.querySelectorAll('.ui-autocomplete li').forEach((node) => {
        const recipient = recipientFromNode(node);
        if (!recipient?.address) return;
        const key = recipient.address.toLowerCase();
        const previous = suggestions.get(key);
        if (!previous || (recipient.name || '').length > (previous.name || '').length) {
          suggestions.set(key, recipient);
        }
      });

      for (const recipient of suggestions.values()) {
        if (rememberRecipient(recipient.name, recipient.address, false)) changed = true;
      }
      if (changed) saveRecentRecipients();
      return changed;
    };

    const rememberChosenRecipients = () => {
      let changed = false;
      document.querySelectorAll('.inputosaurus-container li:not(.inputosaurus-input)').forEach((item) => {
        if (item.dataset.adyRecipientRemembered === 'true') return;
        const recipient = recipientFromNode(item);
        if (!recipient) return;
        item.dataset.adyRecipientRemembered = 'true';
        if (rememberRecipient(recipient.name, recipient.address, true)) changed = true;
      });
      if (changed) saveRecentRecipients();
      return changed;
    };

    normalizePinnedRecipients();
    normalizeStoredRecipients();
    normalizeAvailableRecipients();
    collectAvailableContactsFromDom();
    installRainLoopContactsHooks();

    let activeInput = null;
    let editorDraft = new Map();
    let editorPinnedOrder = [];
    let draggedPinnedKey = '';
    let editingPinnedKey = '';
    let editorSearchQuery = '';

    const isToInput = (input) => {
      if (!input?.isConnected) return false;
      const container = input.closest('.inputosaurus-container');
      return Boolean(container?.querySelector('.inputosaurus-input-hidden input[data-bind*="emailsTags: to"]'));
    };

    const getToInputFromTarget = (target) => {
      const container = target?.closest?.('.inputosaurus-container');
      if (!container) return null;
      const input = container.querySelector('input.ui-autocomplete-input');
      return isToInput(input) ? input : null;
    };

    const getInput = () => {
      if (activeInput?.isConnected && activeInput.getClientRects().length && isToInput(activeInput)) return activeInput;
      return [...document.querySelectorAll('input.ui-autocomplete-input')]
        .find((item) => item.getClientRects().length && isToInput(item)) || null;
    };

    const render = () => {
      const input = getInput();
      if (!input) return false;
      rememberStockSuggestions();
      rememberChosenRecipients();

      const query = input.value.trim().toLocaleLowerCase('ru');
      const added = new Set([...input.closest('.inputosaurus-container')?.querySelectorAll('li:not(.inputosaurus-input)') || []]
        .flatMap((item) => (item.textContent.match(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g) || []).map((address) => address.toLowerCase())));
      const pinnedAddressSet = getPinnedAddresses();
      const matches = (entry) => !added.has(entry.address.toLowerCase()) && (!query || `${entry.name || ''} ${entry.address} ${entry.org || ''}`.toLocaleLowerCase('ru').includes(query));
      const primary = pinnedRecipients.filter(matches);
      const recent = recentRecipients
        .filter((entry) => entry?.address && !added.has(entry.address.toLowerCase()) && !pinnedAddressSet.has(entry.address.toLowerCase()))
        .filter((entry) => !query || `${entry.name || ''} ${entry.address}`.toLocaleLowerCase('ru').includes(query))
        .sort((a, b) => (Number(b.uses) || 0) - (Number(a.uses) || 0) || (Number(b.lastUsed) || 0) - (Number(a.lastUsed) || 0))
        .slice(0, 20);
      const recentSet = new Set(recent.map((e) => e.address.toLowerCase()));
      const bookPool = new Map();
      for (const c of (Array.isArray(abState?.contacts) ? abState.contacts : [])) {
        if (c?.email) bookPool.set(c.email.toLowerCase(), { name: c.name || '', address: c.email, org: c.org || '' });
      }
      for (const r of (Array.isArray(availableRecipients) ? availableRecipients : [])) {
        const addr = String(r?.address || '').trim();
        if (!addr) continue;
        const k = addr.toLowerCase();
        if (!bookPool.has(k)) bookPool.set(k, { name: r?.name || '', address: addr, org: '' });
      }
      const bookMatches = query
        ? [...bookPool.values()]
          .filter((entry) => !added.has(entry.address.toLowerCase()) && !pinnedAddressSet.has(entry.address.toLowerCase()) && !recentSet.has(entry.address.toLowerCase()))
          .filter(matches)
          .slice(0, 15)
        : [];
      const alreadyAddedMatch = query && [...added].some((addr) => addr.includes(query));

      const button = ({ name, address }) => `<button type="button" class="ady-recipient-item" role="option" data-address="${escapeHtml(address)}"><span class="ady-recipient-name">${escapeHtml(name || address)}</span><span class="ady-recipient-address">${escapeHtml(address)}</span></button>`;
      const pinnedHeader = '<div class="ady-recipient-section ady-recipient-section-row"><span>Закреплённые</span><button type="button" class="ady-recipient-edit">Редактировать</button></div>';
      const emptyNote = (!primary.length && !recent.length && !bookMatches.length && query)
        ? `<div style="padding:8px 12px;font-size:12px;color:var(--ady-muted);">${alreadyAddedMatch ? 'Этот адрес уже добавлен' : 'Совпадений не найдено'}</div>`
        : '';
      menu.innerHTML = `${pinnedHeader}${primary.map(button).join('')}${recent.length ? '<div class="ady-recipient-section">Часто используемые</div>' : ''}${recent.map(button).join('')}${bookMatches.length ? '<div class="ady-recipient-section">Адресная книга</div>' : ''}${bookMatches.map(button).join('')}${emptyNote}`;
      return true;
    };

    const place = () => {
      const input = getInput();
      if (!input) return;
      const rect = input.getBoundingClientRect();
      menu.style.left = `${Math.round(rect.left)}px`;
      menu.style.top = `${Math.round(rect.bottom + 6)}px`;
      menu.style.width = `${Math.max(260, Math.round(rect.width + 150))}px`;
    };

    const open = (input) => {
      activeInput = input;
      place();
      if (render()) menu.classList.add('is-open');
      else menu.classList.remove('is-open');
      if (typeof abLoadAndSeed === 'function' && (!abState.contacts || !abState.contacts.length)) {
        abLoadAndSeed().then(() => {
          if (menu.classList.contains('is-open')) render();
        }).catch(() => {});
      }
    };

    const buildEditorDraft = () => {
      const selected = getPinnedAddresses();
      const draft = new Map();

      const add = (name, address, source) => {
        const normalizedAddress = String(address || '').trim();
        if (!emailExactPattern.test(normalizedAddress)) return;
        const key = normalizedAddress.toLowerCase();
        const normalizedName = cleanName(name);
        const existing = draft.get(key);
        if (existing) {
          const existingIsAddress = !existing.name || existing.name.toLowerCase() === existing.address.toLowerCase();
          if (normalizedName && normalizedName.toLowerCase() !== normalizedAddress.toLowerCase() && existingIsAddress) {
            existing.name = normalizedName;
          }
          if (source === 'recent') existing.source = 'recent';
          if (selected.has(key)) existing.checked = true;
          return;
        }
        draft.set(key, {
          name: normalizedName || normalizedAddress,
          address: normalizedAddress,
          source,
          checked: selected.has(key)
        });
      };

      recentRecipients
        .slice()
        .sort((a, b) => (Number(b.uses) || 0) - (Number(a.uses) || 0) || (Number(b.lastUsed) || 0) - (Number(a.lastUsed) || 0))
        .forEach((entry) => add(entry.name, entry.address, 'recent'));

      availableRecipients.forEach((entry) => add(entry.name, entry.address, 'available'));

      // Keep the historical built-in addresses available for users who have not
      // yet opened RainLoop's Contacts view, but the live address book is now the
      // primary source for the "Доступные контакты" section.
      FREQUENT_RECIPIENTS.forEach(([name, address]) => add(name, address, 'available'));

      pinnedRecipients.forEach((entry) => {
        const key = entry.address.toLowerCase();
        if (draft.has(key)) {
          draft.get(key).checked = true;
          if (entry.name) draft.get(key).name = entry.name;
        } else {
          add(entry.name, entry.address, 'available');
          draft.get(key).checked = true;
        }
      });

      editorDraft = draft;
      editorPinnedOrder = pinnedRecipients
        .map((entry) => entry.address.toLowerCase())
        .filter((key, index, list) => draft.has(key) && list.indexOf(key) === index);

      for (const [key, entry] of draft) {
        if (entry.checked && !editorPinnedOrder.includes(key)) editorPinnedOrder.push(key);
      }
    };

    const movePinned = (key, direction) => {
      const index = editorPinnedOrder.indexOf(key);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= editorPinnedOrder.length) return;
      [editorPinnedOrder[index], editorPinnedOrder[nextIndex]] = [editorPinnedOrder[nextIndex], editorPinnedOrder[index]];
      renderEditor();
    };

    const renderEditor = () => {
      const query = editorSearchQuery.trim().toLocaleLowerCase('ru');
      const matchesSearch = (entry) => !query || `${entry.name || ''} ${entry.address || ''}`.toLocaleLowerCase('ru').includes(query);

      const pinnedEntries = editorPinnedOrder
        .map((key) => editorDraft.get(key))
        .filter((entry) => entry?.checked && matchesSearch(entry));

      const availableRecent = [...editorDraft.values()]
        .filter((entry) => entry.source === 'recent' && !entry.checked && matchesSearch(entry))
        .sort((a, b) => {
          const aa = recentRecipients.find((item) => item.address.toLowerCase() === a.address.toLowerCase());
          const bb = recentRecipients.find((item) => item.address.toLowerCase() === b.address.toLowerCase());
          return (Number(bb?.uses) || 0) - (Number(aa?.uses) || 0) || (Number(bb?.lastUsed) || 0) - (Number(aa?.lastUsed) || 0);
        });

      const availableContacts = [...editorDraft.values()]
        .filter((entry) => entry.source !== 'recent' && !entry.checked && matchesSearch(entry))
        .sort((a, b) => (a.name || a.address).localeCompare(b.name || b.address, 'ru', { sensitivity: 'base' }));

      const pinnedRow = (entry, index) => {
        const key = entry.address.toLowerCase();
        const isEditing = key === editingPinnedKey;
        const editIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
        const saveIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
        const cancelIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12"/><path d="M18 6 6 18"/></svg>';

        return `
          <div class="ady-recipient-editor-row is-pinned ${isEditing ? 'is-editing' : ''}" data-address="${escapeHtml(entry.address)}">
            <input type="checkbox" data-address="${escapeHtml(entry.address)}" checked aria-label="Закрепить ${escapeHtml(entry.name || entry.address)}">
            <span class="ady-recipient-drag-handle" draggable="${isEditing ? 'false' : 'true'}" title="Перетащить" aria-label="Перетащить">⋮⋮</span>
            ${isEditing ? `
              <span class="ady-recipient-inline-fields">
                <input type="text" class="ady-recipient-inline-name" value="${escapeHtml(entry.name || '')}" placeholder="Название или имя" aria-label="Название или имя">
                <input type="email" class="ady-recipient-inline-address" value="${escapeHtml(entry.address)}" placeholder="email@example.ru" aria-label="Email">
              </span>
            ` : `
              <span class="ady-recipient-editor-row-main">
                <span class="ady-recipient-editor-row-name">${escapeHtml(entry.name || entry.address)}</span>
                <span class="ady-recipient-editor-row-address">${escapeHtml(entry.address)}</span>
              </span>
            `}
            <span class="ady-recipient-move-controls">
              ${isEditing ? `
                <button type="button" class="ady-recipient-contact-save" data-address="${escapeHtml(entry.address)}" title="Применить изменения" aria-label="Применить изменения">${saveIcon}</button>
                <button type="button" class="ady-recipient-contact-cancel" data-address="${escapeHtml(entry.address)}" title="Отмена" aria-label="Отменить редактирование">${cancelIcon}</button>
              ` : `
                <button type="button" class="ady-recipient-contact-edit" data-address="${escapeHtml(entry.address)}" title="Редактировать контакт" aria-label="Редактировать контакт">${editIcon}</button>
                <button type="button" class="ady-recipient-move" data-direction="-1" data-address="${escapeHtml(entry.address)}" title="Выше" aria-label="Переместить выше" ${editorPinnedOrder.indexOf(key) === 0 ? 'disabled' : ''}>↑</button>
                <button type="button" class="ady-recipient-move" data-direction="1" data-address="${escapeHtml(entry.address)}" title="Ниже" aria-label="Переместить ниже" ${editorPinnedOrder.indexOf(key) === editorPinnedOrder.length - 1 ? 'disabled' : ''}>↓</button>
              `}
            </span>
          </div>
        `;
      };

      const availableRow = (entry) => `
        <label class="ady-recipient-editor-row">
          <input type="checkbox" data-address="${escapeHtml(entry.address)}">
          <span class="ady-recipient-editor-row-main">
            <span class="ady-recipient-editor-row-name">${escapeHtml(entry.name || entry.address)}</span>
            <span class="ady-recipient-editor-row-address">${escapeHtml(entry.address)}</span>
          </span>
        </label>
      `;

      const group = (title, entries, emptyText = 'Пока нет адресов.') => `
        <section class="ady-recipient-editor-group">
          <h3 class="ady-recipient-editor-group-title">${title}</h3>
          <div class="ady-recipient-editor-list">
            ${entries.length ? entries.map(availableRow).join('') : `<div class="ady-recipient-editor-empty">${emptyText}</div>`}
          </div>
        </section>
      `;

      const totalMatches = pinnedEntries.length + availableRecent.length + availableContacts.length;
      editorLists.innerHTML = `
        ${query && totalMatches === 0 ? '<div class="ady-recipient-editor-empty">Ничего не найдено.</div>' : ''}
        <section class="ady-recipient-editor-group">
          <h3 class="ady-recipient-editor-group-title">Закреплённые</h3>
          <div class="ady-recipient-editor-list ady-recipient-pinned-list">
            ${pinnedEntries.length ? pinnedEntries.map(pinnedRow).join('') : '<div class="ady-recipient-editor-empty">Нет закреплённых адресов.</div>'}
          </div>
        </section>
        ${group('Часто используемые', availableRecent)}
        ${group('Доступные контакты', availableContacts, 'Откройте штатный раздел «Контакты», чтобы скрипт собрал адресную книгу.')}
      `;
    };

    const openEditor = () => {
      rememberStockSuggestions();
      rememberChosenRecipients();
      collectAvailableContactsFromDom();
      buildEditorDraft();
      editingPinnedKey = '';
      editorSearchQuery = '';
      editorSearch.value = '';
      editorSearchWrap.classList.remove('has-value');
      renderEditor();
      editorError.textContent = '';
      manualName.value = '';
      manualAddress.value = '';
      menu.classList.remove('is-open');
      editorBackdrop.classList.add('is-open');
      window.setTimeout(() => editorSearch.focus(), 0);
    };

    const closeEditor = () => {
      editorBackdrop.classList.remove('is-open');
      editorError.textContent = '';
      editingPinnedKey = '';
    };

    let stockObserverTimer = 0;
    const stockObserver = new MutationObserver((mutations) => {
      if (!isRedesignRuntimeActive()) return;
      const editorOpen = editorBackdrop.classList.contains('is-open');
      const menuOpen = menu.classList.contains('is-open');
      if (!editorOpen && !menuOpen && !visibleComposeWindow() && !visibleContactsPopup()) return;

      const externalMutation = mutations.some((mutation) => !menu.contains(mutation.target) && !editorBackdrop.contains(mutation.target));
      if (!externalMutation || stockObserverTimer) return;

      stockObserverTimer = window.setTimeout(() => {
        stockObserverTimer = 0;
        const changed = rememberStockSuggestions() || rememberChosenRecipients();
        const contactsChanged = collectAvailableContactsFromDom();
        if (changed && menu.classList.contains('is-open')) render();
        if (contactsChanged && editorBackdrop.classList.contains('is-open')) {
          buildEditorDraft();
          renderEditor();
        }
      }, 150);
    });
    stockObserver.observe(document.body, { childList: true, subtree: true, characterData: true });

    document.addEventListener('click', (event) => {
      if (!isRedesignRuntimeActive() || editorBackdrop.classList.contains('is-open')) return;
      const input = getToInputFromTarget(event.target);
      if (input?.getClientRects().length) open(input);
    });

    document.addEventListener('input', (event) => {
      if (!isRedesignRuntimeActive() || !menu.classList.contains('is-open')) return;
      const input = event.target.closest?.('input.ui-autocomplete-input');
      if (input && isToInput(input) && input.getClientRects().length && !editorBackdrop.classList.contains('is-open')) {
        activeInput = input;
        place();
        render();
      }
    });
    document.addEventListener('keydown', (event) => {
      if (!isRedesignRuntimeActive()) return;
      if (event.key === 'Escape') {
        if (editorBackdrop.classList.contains('is-open')) {
          closeEditor();
        } else {
          menu.classList.remove('is-open');
        }
        return;
      }
      const input = event.target.closest?.('input.ui-autocomplete-input');
      if (!input || !isToInput(input) || event.key !== 'Enter') return;
      const address = input.value.match(emailPattern)?.[0];
      if (address && rememberRecipient('', address, true)) saveRecentRecipients();
    });

    menu.addEventListener('mousedown', (event) => {
      const editButton = event.target.closest('.ady-recipient-edit');
      if (editButton) {
        event.preventDefault();
        event.stopPropagation();
        openEditor();
        return;
      }

      const item = event.target.closest('.ady-recipient-item');
      if (!item) return;
      event.preventDefault();

      const input = getInput();
      if (!input) return;

      const address = item.dataset.address;
      const name = item.querySelector('.ady-recipient-name')?.textContent || '';
      if (rememberRecipient(name, address, true)) saveRecentRecipients();

      activeInput = input;
      input.focus();

      const container = input.closest('.inputosaurus-container');
      const originalInput = container?.querySelector('.inputosaurus-input-hidden input');
      const jq = pageWindow?.jQuery || pageWindow?.$ || window.jQuery || window.$;
      let parsed = false;

      if (originalInput && jq?.fn?.inputosaurus) {
        try {
          input.value = address;
          jq(originalInput).inputosaurus('parseInput');
          parsed = true;
        } catch (_) {
          parsed = false;
        }
      }

      if (!parsed) {
        input.value = `${address};`;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new KeyboardEvent('keydown', {
          key: ';',
          code: 'Semicolon',
          keyCode: 186,
          which: 186,
          bubbles: true
        }));
      }

      menu.classList.remove('is-open');
      window.setTimeout(() => {
        rememberChosenRecipients();
        if (!input.isConnected || !isToInput(input)) return;
        input.focus();
        activeInput = input;
        place();
        if (render()) menu.classList.add('is-open');
      }, 80);
    });

    editorLists.addEventListener('change', (event) => {
      const checkbox = event.target.closest('input[type="checkbox"][data-address]');
      if (!checkbox) return;
      const key = checkbox.dataset.address.toLowerCase();
      const entry = editorDraft.get(key);
      if (!entry) return;

      entry.checked = checkbox.checked;
      if (entry.checked) {
        if (!editorPinnedOrder.includes(key)) editorPinnedOrder.push(key);
      } else {
        editorPinnedOrder = editorPinnedOrder.filter((item) => item !== key);
        if (editingPinnedKey === key) editingPinnedKey = '';
      }
      renderEditor();
    });

    editorLists.addEventListener('click', (event) => {
      const editButton = event.target.closest('.ady-recipient-contact-edit');
      if (editButton) {
        event.preventDefault();
        event.stopPropagation();
        editingPinnedKey = editButton.dataset.address.toLowerCase();
        editorError.textContent = '';
        renderEditor();
        requestAnimationFrame(() => {
          const row = editorLists.querySelector(`.ady-recipient-editor-row.is-pinned[data-address="${CSS.escape(editButton.dataset.address)}"]`);
          const field = row?.querySelector('.ady-recipient-inline-name');
          if (!field) return;

          // For long names show the beginning, not the tail. Selecting the whole
          // value makes browsers scroll the input to the end.
          field.focus({ preventScroll: true });
          try {
            field.setSelectionRange(0, 0);
          } catch (_) {}
          field.scrollLeft = 0;

          requestAnimationFrame(() => {
            try {
              field.setSelectionRange(0, 0);
            } catch (_) {}
            field.scrollLeft = 0;
          });
        });
        return;
      }

      const cancelButton = event.target.closest('.ady-recipient-contact-cancel');
      if (cancelButton) {
        event.preventDefault();
        event.stopPropagation();
        editingPinnedKey = '';
        editorError.textContent = '';
        renderEditor();
        return;
      }

      const saveButton = event.target.closest('.ady-recipient-contact-save');
      if (saveButton) {
        event.preventDefault();
        event.stopPropagation();

        const oldKey = saveButton.dataset.address.toLowerCase();
        const row = saveButton.closest('.ady-recipient-editor-row.is-pinned');
        const current = editorDraft.get(oldKey);
        if (!row || !current) return;

        const name = cleanName(row.querySelector('.ady-recipient-inline-name')?.value);
        const address = (row.querySelector('.ady-recipient-inline-address')?.value || '').trim();
        const newKey = address.toLowerCase();

        if (!emailExactPattern.test(address)) {
          editorError.textContent = 'Введите корректный email.';
          row.querySelector('.ady-recipient-inline-address')?.focus();
          return;
        }
        if (newKey !== oldKey && editorDraft.has(newKey)) {
          editorError.textContent = 'Контакт с таким email уже есть в списке.';
          row.querySelector('.ady-recipient-inline-address')?.focus();
          return;
        }

        const updated = {
          ...current,
          name: name || address,
          address,
          source: newKey === oldKey ? current.source : 'available',
          checked: true
        };

        if (newKey === oldKey) {
          editorDraft.set(oldKey, updated);
        } else {
          editorDraft.delete(oldKey);
          editorDraft.set(newKey, updated);
          editorPinnedOrder = editorPinnedOrder.map((key) => key === oldKey ? newKey : key);
        }

        editingPinnedKey = '';
        editorError.textContent = '';
        renderEditor();
        return;
      }

      const moveButton = event.target.closest('.ady-recipient-move');
      if (!moveButton) return;
      event.preventDefault();
      event.stopPropagation();
      movePinned(moveButton.dataset.address.toLowerCase(), Number(moveButton.dataset.direction));
    });

    editorLists.addEventListener('dragstart', (event) => {
      const handle = event.target.closest('.ady-recipient-drag-handle');
      const row = handle?.closest('.ady-recipient-editor-row.is-pinned');
      if (!row) return;
      draggedPinnedKey = row.dataset.address.toLowerCase();
      row.classList.add('is-dragging');
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', draggedPinnedKey);
    });

    editorLists.addEventListener('dragend', () => {
      draggedPinnedKey = '';
      editorLists.querySelectorAll('.is-dragging, .is-drop-before, .is-drop-after').forEach((node) => {
        node.classList.remove('is-dragging', 'is-drop-before', 'is-drop-after');
      });
    });

    editorLists.addEventListener('dragover', (event) => {
      if (!draggedPinnedKey) return;
      const row = event.target.closest('.ady-recipient-editor-row.is-pinned');
      if (!row || row.dataset.address.toLowerCase() === draggedPinnedKey) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';

      editorLists.querySelectorAll('.is-drop-before, .is-drop-after').forEach((node) => {
        if (node !== row) node.classList.remove('is-drop-before', 'is-drop-after');
      });

      const rect = row.getBoundingClientRect();
      const after = event.clientY > rect.top + rect.height / 2;
      row.classList.toggle('is-drop-before', !after);
      row.classList.toggle('is-drop-after', after);
    });

    editorLists.addEventListener('drop', (event) => {
      if (!draggedPinnedKey) return;
      const row = event.target.closest('.ady-recipient-editor-row.is-pinned');
      if (!row) return;
      event.preventDefault();

      const targetKey = row.dataset.address.toLowerCase();
      if (targetKey === draggedPinnedKey) return;

      const rect = row.getBoundingClientRect();
      const after = event.clientY > rect.top + rect.height / 2;
      const reordered = editorPinnedOrder.filter((key) => key !== draggedPinnedKey);
      let targetIndex = reordered.indexOf(targetKey);
      if (targetIndex < 0) return;
      if (after) targetIndex += 1;
      reordered.splice(targetIndex, 0, draggedPinnedKey);
      editorPinnedOrder = reordered;
      draggedPinnedKey = '';
      renderEditor();
    });

    editorSearch.addEventListener('input', () => {
      editorSearchQuery = editorSearch.value.trim();
      editorSearchWrap.classList.toggle('has-value', Boolean(editorSearchQuery));
      editingPinnedKey = '';
      renderEditor();
    });

    editorSearchClear.addEventListener('click', () => {
      editorSearch.value = '';
      editorSearchQuery = '';
      editorSearchWrap.classList.remove('has-value');
      editingPinnedKey = '';
      renderEditor();
      editorSearch.focus();
    });

    manualForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const address = manualAddress.value.trim();
      const name = cleanName(manualName.value);

      if (!emailExactPattern.test(address)) {
        editorError.textContent = 'Введите корректный email.';
        manualAddress.focus();
        return;
      }

      const key = address.toLowerCase();
      const existing = editorDraft.get(key);
      if (existing) {
        existing.checked = true;
        if (name) existing.name = name;
      } else {
        editorDraft.set(key, {
          name: name || address,
          address,
          source: 'available',
          checked: true
        });
      }
      if (!editorPinnedOrder.includes(key)) editorPinnedOrder.push(key);

      editorError.textContent = '';
      manualName.value = '';
      manualAddress.value = '';
      renderEditor();
      manualName.focus();
    });

    editorBackdrop.querySelector('.ady-recipient-editor-save').addEventListener('click', () => {
      pinnedRecipients = editorPinnedOrder
        .map((key) => editorDraft.get(key))
        .filter((entry) => entry?.checked)
        .map((entry) => ({ name: entry.name, address: entry.address }));
      savePinnedRecipients();
      closeEditor();
      if (getInput()) {
        place();
        render();
        menu.classList.add('is-open');
      }
    });

    editorBackdrop.querySelector('.ady-recipient-editor-cancel').addEventListener('click', closeEditor);
    editorBackdrop.querySelector('.ady-recipient-editor-close').addEventListener('click', closeEditor);
    editorBackdrop.addEventListener('mousedown', (event) => {
      if (event.target === editorBackdrop) closeEditor();
    });

    document.addEventListener('click', (event) => {
      const clickedToField = Boolean(getToInputFromTarget(event.target));
      if (!menu.contains(event.target) && !clickedToField && !editor?.contains(event.target)) {
        menu.classList.remove('is-open');
      }
    });
    window.addEventListener('resize', () => { if (menu.classList.contains('is-open')) place(); });
  }

  let copyToastTimer = 0;

  function normalizeAccountEmail(accountPlace) {
    if (!accountPlace) return '';
    let text = accountPlace.textContent.trim();
    if (!text) return '';

    const compact = text.replace(/\s+/g, '');
    if (compact.length % 2 === 0) {
      const half = compact.length / 2;
      const first = compact.slice(0, half);
      const second = compact.slice(half);
      if (first.toLowerCase() === second.toLowerCase() && first.includes('@')) {
        text = first;
        accountPlace.textContent = first;
      }
    }

    const emails = text.match(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g) || [];
    if (emails.length > 1 && emails.every((email) => email.toLowerCase() === emails[0].toLowerCase())) {
      accountPlace.textContent = emails[0];
      return emails[0];
    }
    return emails[0] || text;
  }

  function normalizeSystemToolbar() {
    if (!state.enabled) return;
    const system = document.querySelector('#rl-right > div.rl-view-model.RL-SystemDropDown');
    if (!system) return;

    const systemDropDown = system.querySelector(':scope > .b-system-drop-down') || system.querySelector('.b-system-drop-down');
    if (!systemDropDown) return;

    const outerToolbar = systemDropDown.querySelector(':scope > .b-toolbar');
    const buttonToolbar = outerToolbar?.querySelector(':scope > .btn-toolbar');
    if (outerToolbar && buttonToolbar) outerToolbar.replaceWith(buttonToolbar);

    const toolbar = systemDropDown.querySelector(':scope > .btn-toolbar') || systemDropDown.querySelector('.btn-toolbar');
    if (!toolbar) return;

    const accountPlaces = [...toolbar.querySelectorAll(':scope > .accountPlace')];
    accountPlaces.slice(1).forEach((node) => node.remove());
    const accountPlace = accountPlaces[0] || toolbar.querySelector('.accountPlace');
    if (!accountPlace) return;

    const email = normalizeAccountEmail(accountPlace);
    accountPlace.setAttribute('role', 'button');
    accountPlace.setAttribute('tabindex', '0');
    accountPlace.setAttribute('aria-label', email ? `Скопировать адрес ${email}` : 'Скопировать адрес электронной почты');
    accountPlace.title = 'Нажмите, чтобы скопировать адрес';
    if (!accountPlace.querySelector('.ady-account-copy-icon')) {
      const copyIcon = document.createElement('span');
      copyIcon.className = 'ady-account-copy-icon';
      copyIcon.setAttribute('aria-hidden', 'true');
      copyIcon.innerHTML = '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
      accountPlace.appendChild(copyIcon);
    }
    if (!accountPlace.dataset.adyCopyBound) {
      accountPlace.dataset.adyCopyBound = 'true';
      accountPlace.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        copyAccountEmail(accountPlace);
      });
      accountPlace.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        event.stopPropagation();
        copyAccountEmail(accountPlace);
      });
    }
  }

  function showCopyToast(message) {
    let toast = document.querySelector('.ady-copy-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'ady-copy-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(copyToastTimer);
    copyToastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
  }

  async function copyTextToClipboard(text) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch (_) {
        // Fall back to execCommand for older RainLoop/browser combinations.
      }
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    textarea.remove();
    if (!copied) throw new Error('copy failed');
  }

  async function copyAccountEmail(accountPlace) {
    const email = normalizeAccountEmail(accountPlace);
    if (!email) return;
    try {
      await copyTextToClipboard(email);
      accountPlace.classList.add('is-copied');
      const icon = accountPlace.querySelector('.ady-account-copy-icon');
      if (icon) {
        icon.innerHTML = '<svg viewBox="0 0 24 24"><path d="m5 12 5 5L20 7"/></svg>';
      }
      window.clearTimeout(accountPlace.__adyCopiedTimer);
      accountPlace.__adyCopiedTimer = window.setTimeout(() => {
        accountPlace.classList.remove('is-copied');
        const currentIcon = accountPlace.querySelector('.ady-account-copy-icon');
        if (currentIcon) {
          currentIcon.innerHTML = '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
        }
      }, 1600);
      showCopyToast(`Скопировано: ${email}`);
    } catch (_) {
      showCopyToast('Не удалось скопировать адрес');
    }
  }

  function normalizeComposeButton() {
    if (!isRedesignRuntimeActive()) return;
    const button = left?.querySelector('.b-toolbar .buttonCompose');
    if (!button) return;
    let label = button.querySelector('.buttonComposeText .i18n, .buttonComposeText');
    if (!label) {
      label = document.createElement('span');
      label.className = 'buttonComposeText ady-generated-compose-label';
      button.appendChild(label);
    } else if (!label.hasAttribute('data-ady-original-label')) {
      label.dataset.adyOriginalLabel = label.textContent;
    }
    if (label.textContent !== 'Написать письмо') label.textContent = 'Написать письмо';
    button.title = 'Написать письмо';
    button.setAttribute('aria-label', 'Написать письмо');
  }

  // Keep the native RainLoop sidebar tree and its Knockout bindings intact.
  // Only add isolated, layout-positioned proxy controls to the outer #rl-left.
  function normalizeSidebarActions() {
    if (!isRedesignRuntimeActive() || !left?.isConnected) return;

    if (!left.querySelector(':scope > .ady-sidebar-services')) {
      const services = document.createElement('div');
      services.className = 'ady-sidebar-services';
      services.setAttribute('role', 'group');
      services.setAttribute('aria-label', 'Служебные разделы');

      for (const [action, label, icon] of [
        ['contacts', 'Адресная книга', 'user'],
        ['settings', 'Настройки', 'settings']
      ]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'ady-sidebar-service';
        button.dataset.action = action;
        button.title = label;
        button.setAttribute('aria-label', label);
        const glyph = document.createElement('span');
        glyph.className = 'ady-sidebar-service-icon';
        glyph.innerHTML = getActionIcon(icon);
        const text = document.createElement('span');
        text.className = 'ady-sidebar-service-text';
        text.textContent = label;
        button.append(glyph, text);
        services.append(button);
      }

      services.addEventListener('click', (event) => {
        if (!isRedesignRuntimeActive()) return;
        const button = event.target.closest?.('button[data-action]');
        if (!button || !services.contains(button)) return;
        if (button.dataset.action === 'contacts') {
          const native = left.querySelector('.b-toolbar .buttonContacts');
          if (native) native.click();
        } else if (button.dataset.action === 'settings') {
          const native = document.querySelector('#rl-right .g-ui-menu a[data-bind*="settingsClick"]');
          if (native) native.click();
          else location.hash = '#/settings';
        }
      });
      left.appendChild(services);
    }

    const wrapper = left.querySelector('.b-folders .b-content.opacity-on-panel-disabled .content-wrapper');
    if (wrapper && !wrapper.querySelector(':scope > .ady-sidebar-create-folder')) {
      const create = document.createElement('button');
      create.type = 'button';
      create.className = 'ady-sidebar-create-folder';
      create.title = 'Создать папку';
      create.setAttribute('aria-label', 'Создать папку');
      create.innerHTML = getActionIcon('folderAdd') + '<span>Новая папка</span>';
      create.addEventListener('click', () => {
        if (!isRedesignRuntimeActive()) return;
        const native = left.querySelector('.b-footer [data-bind*="createFolder"]');
        if (native && !native.classList.contains('disabled')) native.click();
      });
      wrapper.appendChild(create);
    }
  }

  function cleanupSidebarActions() {
    document.querySelectorAll('#rl-left > .ady-sidebar-services, #rl-left .ady-sidebar-create-folder')
      .forEach((node) => node.remove());
    document.querySelector('#rl-left .ady-generated-compose-label')?.remove();
    document.querySelectorAll('#rl-left .buttonComposeText [data-ady-original-label], #rl-left .buttonComposeText[data-ady-original-label]')
      .forEach((node) => {
        node.textContent = node.dataset.adyOriginalLabel;
        node.removeAttribute('data-ady-original-label');
      });
  }

  function folderTooltip(name) {
    const key = String(name || '').trim().toLocaleLowerCase('ru');
    const nativeNames = {
      inbox: 'Входящие',
      sent: 'Отправленные',
      drafts: 'Черновики',
      draft: 'Черновики',
      spam: 'Спам',
      junk: 'Спам',
      'junk e-mail': 'Спам',
      trash: 'Корзина',
      'deleted items': 'Корзина',
      archive: 'Архив',
    };
    return nativeNames[key] || name;
  }

  function decorateFolders() {
    document.querySelectorAll('#rl-left .e-link:not(.ady-folder-decorated)').forEach(link => {
      const name = link.querySelector('.name')?.textContent.trim();
      if (!name) return;
      const icon = document.createElement('span');
      icon.className = 'ady-folder-icon';
      icon.innerHTML = getFolderIcon(name);
      link.prepend(icon);
      link.classList.add('ady-folder-decorated');
      link.title = folderTooltip(name);
    });

    // When a nested user folder is selected, its top-level branch represents
    // that selection while the sidebar is collapsed.
    document.querySelectorAll('#rl-left .b-folders-user > .e-item').forEach((rootItem) => {
      const rootLink = rootItem.querySelector(':scope > .e-link');
      const selectedDescendant = rootItem.querySelector(':scope > .b-sub-folders .e-link.selected');
      rootLink?.classList.toggle('ady-descendant-selected', Boolean(selectedDescendant));
    });
  }

  const ADY_AVATAR_PALETTE = [
    '#3B82F6', '#8B5CF6', '#EC4899', '#EF4444', '#F97316',
    '#EAB308', '#10B981', '#14B8A6', '#06B6D4', '#6366F1'
  ];
  const ADY_RU_MONTHS = {
    'января': 0, 'февраля': 1, 'марта': 2, 'апреля': 3, 'мая': 4, 'июня': 5,
    'июля': 6, 'августа': 7, 'сентября': 8, 'октября': 9, 'ноября': 10, 'декабря': 11
  };
  const ADY_RU_MONTH_TITLES = [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
  ];

  function getAvatarInfo(senderText) {
    const clean = String(senderText || '').replace(/^["'«»\s]+/, '').trim();
    const letter = clean ? clean[0].toUpperCase() : '?';
    let hash = 0;
    for (let i = 0; i < clean.length; i++) hash = ((hash << 5) - hash + clean.charCodeAt(i)) | 0;
    return { letter, color: ADY_AVATAR_PALETTE[Math.abs(hash) % ADY_AVATAR_PALETTE.length] };
  }

  function getMailruDateGroup(titleStr) {
    if (!titleStr) return '';
    const m = String(titleStr).match(/(\d{1,2})\s+([а-яё]+)\s+(\d{4})/i);
    if (!m) return '';
    const day = Number(m[1]);
    const monthIdx = ADY_RU_MONTHS[m[2].toLowerCase()];
    const year = Number(m[3]);
    if (monthIdx === undefined || !day || !year) return '';
    const msgDate = new Date(year, monthIdx, day);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.round((today - msgDate) / 86400000);
    if (diffDays === 0) return 'Сегодня';
    if (diffDays === 1) return 'Вчера';
    if (diffDays > 1 && diffDays < 7) return 'На этой неделе';
    return `${ADY_RU_MONTH_TITLES[monthIdx]} ${year}`;
  }

  function triggerReaderCommand(selector) {
    const el = document.querySelector(selector);
    if (!el) return;
    el.click();
  }

  function openAdjacentMessage(delta) {
    const items = [...document.querySelectorAll('#rl-sub-left .messageListItem')];
    if (!items.length) return;
    let idx = items.findIndex((it) => it.classList.contains('selected'));
    if (idx === -1) idx = items.findIndex((it) => it.classList.contains('focused'));
    const nextIdx = idx === -1 ? 0 : idx + delta;
    if (nextIdx < 0 || nextIdx >= items.length) return;
    const target = items[nextIdx].querySelector('.subjectParent') || items[nextIdx].querySelector('.wrapper') || items[nextIdx];
    const pageWin = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    ['mousedown', 'mouseup'].forEach((ev) => {
      try {
        target.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true }));
      } catch (_) {
        try {
          target.dispatchEvent(new pageWin.MouseEvent(ev, { bubbles: true, cancelable: true }));
        } catch (__) { /* ignore */ }
      }
    });
    if (typeof target.click === 'function') {
      target.click();
    } else {
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    }
    items[nextIdx].scrollIntoView({ block: 'nearest' });
    setTimeout(syncMailruMessageOpenState, 120);
  }

  function ensureMailruReaderBar() {
    const subRightEl = document.querySelector('#rl-sub-right');
    if (!subRightEl) return;
    const mkBtn = (label, svgPath, onClick, opts = {}) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ady-reader-bar-btn' + (opts.iconOnly ? ' is-icon-only' : '');
      b.title = opts.title || label;
      b.setAttribute('aria-label', opts.title || label);
      b.innerHTML = `<svg viewBox="0 0 24 24">${svgPath}</svg>${opts.iconOnly ? '' : `<span>${label}</span>`}`;
      b.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      });
      return b;
    };
    const mkSep = () => {
      const s = document.createElement('span');
      s.className = 'ady-reader-bar-sep';
      return s;
    };

    if (!subRightEl.querySelector(':scope > .ady-reader-bar')) {
      const bar = document.createElement('div');
      bar.className = 'ady-reader-bar';

      const moreWrap = document.createElement('span');
      moreWrap.className = 'ady-reader-more-wrap';
      const moreMenu = document.createElement('div');
      moreMenu.className = 'ady-reader-more-menu';
      const mkMenuItem = (label, sel) => {
        const it = document.createElement('button');
        it.type = 'button';
        it.className = 'ady-reader-more-item';
        it.textContent = label;
        it.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          moreMenu.classList.remove('is-open');
          triggerReaderCommand(sel);
        });
        return it;
      };
      moreMenu.append(
        mkMenuItem('Ответить всем', '#rl-sub-right .message-fixed-button-toolbar a[data-bind*="replyAllCommand"]'),
        mkMenuItem('Распечатать', '#rl-sub-right .message-fixed-button-toolbar a[data-bind*="printMessage"]'),
        mkMenuItem('В отдельном окне', '#rl-sub-right .message-fixed-button-toolbar a[data-bind*="viewPopupMessage"]'),
        mkMenuItem('Показать оригинал', '#rl-sub-right .message-fixed-button-toolbar a[data-bind*="viewViewLink"]'),
        mkMenuItem('Скачать .eml', '#rl-sub-right .message-fixed-button-toolbar a[data-bind*="viewDownloadLink"]'),
        mkMenuItem('Редактировать как новое', '#rl-sub-right .message-fixed-button-toolbar a[data-bind*="editAsNewCommand"]'),
        mkMenuItem('Переслать как файл', '#rl-sub-right .message-fixed-button-toolbar a[data-bind*="forwardAsAttachmentCommand"]')
      );
      const moreBtn = mkBtn('Ещё', '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>', () => {
        moreMenu.classList.toggle('is-open');
      }, { iconOnly: true, title: 'Ещё действия' });
      moreWrap.append(moreBtn, moreMenu);
      document.addEventListener('click', (e) => {
        if (!moreWrap.contains(e.target)) moreMenu.classList.remove('is-open');
      }, true);

      const unsubBtn = mkBtn('Отписаться', '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>', () => {
        triggerReaderCommand('#rl-sub-right .message-fixed-button-toolbar a[data-bind*="viewUnsubscribeLink"]');
      });
      unsubBtn.dataset.adyUnsubBtn = '1';

      bar.append(
        mkBtn('Назад', '<path d="m15 18-6-6 6-6"/>', () => {
          triggerReaderCommand('#rl-sub-right .messageItemHeader .subjectParent button.close');
          setTimeout(syncMailruMessageOpenState, 80);
        }, { iconOnly: true, title: 'Назад к списку (Backspace)' }),
        mkBtn('Удалить', '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>', () => {
          triggerReaderCommand('#rl-sub-right .message-fixed-button-toolbar a[data-bind*="deleteCommand"], #rl-sub-left .button-delete');
          setTimeout(syncMailruMessageOpenState, 150);
        }),
        mkBtn('В архив', '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>', () => {
          triggerReaderCommand('#rl-sub-right .message-fixed-button-toolbar a[data-bind*="archiveCommand"], #rl-sub-left .button-archive');
          setTimeout(syncMailruMessageOpenState, 150);
        }),
        mkBtn('В папку', '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>', () => {
          triggerReaderCommand('#rl-sub-left .buttonMove');
        }),
        mkBtn('Спам', '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v4"/><path d="M12 16h.01"/>', () => {
          triggerReaderCommand('#rl-sub-right .message-fixed-button-toolbar a[data-bind*="spamCommand"], #rl-sub-left .button-spam');
          setTimeout(syncMailruMessageOpenState, 150);
        }),
        unsubBtn,
        moreWrap,
        mkBtn('Ответить', '<path d="m9 14-5-5 5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>', () => {
          triggerReaderCommand('#rl-sub-right .message-fixed-button-toolbar a[data-bind*="replyCommand"]');
        }),
        mkBtn('Переслать', '<path d="m15 14 5-5-5-5"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/>', () => {
          triggerReaderCommand('#rl-sub-right .message-fixed-button-toolbar a[data-bind*="forwardCommand"]');
        }),
        (() => {
          const pinBtn = mkBtn('Сохранить', '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>', () => {
            pinCurrentOnlineMessage();
          }, { iconOnly: true, title: 'Сохранить и закрепить локально (со всеми вложениями)' });
          pinBtn.dataset.adyPinOnlineBtn = '1';
          return pinBtn;
        })(),
        (() => {
          const themeBodyBtn = mkBtn('Фон письма', '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>', () => {
            document.documentElement.classList.toggle('ady-reader-force-light');
            updateReaderBodyThemeButton();
            adaptMessageBodiesForDarkTheme();
          }, { iconOnly: true, title: 'Показать письмо на светлом фоне' });
          themeBodyBtn.dataset.adyBodyThemeBtn = '1';
          return themeBodyBtn;
        })(),
        Object.assign(document.createElement('span'), { className: 'ady-reader-bar-spacer' }),
        mkBtn('Предыдущее', '<path d="m18 15-6-6-6 6"/>', () => openAdjacentMessage(-1), { iconOnly: true, title: 'Предыдущее письмо' }),
        mkBtn('Следующее', '<path d="m6 9 6 6 6-6"/>', () => openAdjacentMessage(1), { iconOnly: true, title: 'Следующее письмо' })
      );
      subRightEl.prepend(bar);
    }

    if (!subRightEl.querySelector(':scope > .ady-reader-bottom-bar')) {
      const bbar = document.createElement('div');
      bbar.className = 'ady-reader-bottom-bar';
      bbar.append(
        mkBtn('Ответить', '<path d="m9 14-5-5 5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>', () => {
          triggerReaderCommand('#rl-sub-right .message-fixed-button-toolbar a[data-bind*="replyCommand"]');
        }),
        mkBtn('Ответить всем', '<path d="m7 14-5-5 5-5"/><path d="m13 14-5-5 5-5"/><path d="M22 20v-7a4 4 0 0 0-4-4H8"/>', () => {
          triggerReaderCommand('#rl-sub-right .message-fixed-button-toolbar a[data-bind*="replyAllCommand"]');
        }),
        mkBtn('Переслать', '<path d="m15 14 5-5-5-5"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/>', () => {
          triggerReaderCommand('#rl-sub-right .message-fixed-button-toolbar a[data-bind*="forwardCommand"]');
        }),
        Object.assign(document.createElement('span'), { className: 'ady-reader-bar-spacer' }),
        mkBtn('Распечатать', '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>', () => {
          triggerReaderCommand('#rl-sub-right .message-fixed-button-toolbar a[data-bind*="printMessage"]');
        })
      );
      subRightEl.append(bbar);
    }

    // Show/hide "Отписаться" based on native RainLoop availability
    const unsubLink = subRightEl.querySelector('.message-fixed-button-toolbar a[data-bind*="viewUnsubscribeLink"]');
    const unsubUi = subRightEl.querySelector('[data-ady-unsub-btn="1"]');
    if (unsubUi) {
      const hasUnsub = Boolean(unsubLink && unsubLink.getAttribute('href') && unsubLink.getAttribute('href') !== '#');
      unsubUi.style.display = hasUnsub ? '' : 'none';
    }
  }

  let readerScrollTarget = null;
  function bindReaderScrollCollapse() {
    const sc = document.querySelector('#rl-sub-right .messageItem > .content.g-scrollbox');
    if (sc === readerScrollTarget) return;
    readerScrollTarget = sc;
    if (!sc) {
      document.documentElement.classList.remove('ady-reader-scrolled');
      return;
    }
    const update = () => {
      const y = sc.scrollTop || 0;
      if (y > 28) document.documentElement.classList.add('ady-reader-scrolled');
      else if (y < 14) document.documentElement.classList.remove('ady-reader-scrolled');
    };
    sc.addEventListener('scroll', update, { passive: true });
    update();
  }

  function ensureMailruBulkBar() {
    const wrap = document.querySelector('#rl-sub-left .b-message-list-wrapper');
    if (!wrap) return;
    let bar = wrap.querySelector(':scope > .ady-bulk-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'ady-bulk-bar';
      const mkBtn = (label, svgPath, onClick, cls = '') => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ady-bulk-btn ' + cls;
        b.innerHTML = `<svg viewBox="0 0 24 24">${svgPath}</svg>${label ? `<span>${label}</span>` : ''}`;
        b.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          onClick();
        });
        return b;
      };
      const selectAll = mkBtn('Выделить все', '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>', () => {
        triggerReaderCommand('#rl-sub-left .checkboxCkeckAll');
        setTimeout(syncMailruMessageOpenState, 60);
      }, 'ady-when-idle');
      const clearX = mkBtn('', '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', () => {
        triggerReaderCommand('#rl-sub-left .checkboxCkeckAll');
        setTimeout(syncMailruMessageOpenState, 60);
      }, 'ady-when-checked is-icon-only');
      clearX.title = 'Снять выделение';
      const countSpan = document.createElement('span');
      countSpan.className = 'ady-bulk-count ady-when-checked';
      countSpan.textContent = '0';
      const uncheckBtn = mkBtn('Снять выделение', '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>', () => {
        triggerReaderCommand('#rl-sub-left .checkboxCkeckAll');
        setTimeout(syncMailruMessageOpenState, 60);
      }, 'ady-when-checked');
      const delBtn = mkBtn('Удалить', '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>', () => {
        triggerReaderCommand('#rl-sub-left .button-delete');
        setTimeout(syncMailruMessageOpenState, 180);
      }, 'ady-when-checked');
      const archBtn = mkBtn('В архив', '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>', () => {
        triggerReaderCommand('#rl-sub-left .button-archive');
        setTimeout(syncMailruMessageOpenState, 180);
      }, 'ady-when-checked');
      const moveBtn = mkBtn('В папку', '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>', () => {
        triggerReaderCommand('#rl-sub-left .buttonMove');
      }, 'ady-when-checked');
      const spamBtn = mkBtn('Спам', '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v4"/><path d="M12 16h.01"/>', () => {
        triggerReaderCommand('#rl-sub-left .button-spam');
        setTimeout(syncMailruMessageOpenState, 180);
      }, 'ady-when-checked');
      const moreWrap = document.createElement('span');
      moreWrap.className = 'ady-reader-more-wrap ady-when-checked';
      const moreMenu = document.createElement('div');
      moreMenu.className = 'ady-reader-more-menu';
      const triggerBulkMenuByText = (pattern) => {
        const items = [...document.querySelectorAll('#rl-sub-left .dropdown-menu a.menuitem, #rl-sub-left .dropdown-menu a')];
        const hit = items.find((a) => pattern.test((a.textContent || '').trim()));
        if (hit) {
          hit.click();
          return true;
        }
        return false;
      };
      const mkBulkMenuItem = (label, pattern, after) => {
        const it = document.createElement('button');
        it.type = 'button';
        it.className = 'ady-reader-more-item';
        it.textContent = label;
        it.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          moreMenu.classList.remove('is-open');
          triggerBulkMenuByText(pattern);
          if (after) setTimeout(after, 140);
        });
        return it;
      };
      moreMenu.append(
        mkBulkMenuItem('Отметить прочитанными', /^отметить как прочитанное$/i, syncMailruMessageOpenState),
        mkBulkMenuItem('Отметить непрочитанными', /^отметить как непрочитанное$/i, syncMailruMessageOpenState),
        mkBulkMenuItem('Отметить звёздочкой', /^отметить зв[ёе]здочкой$/i, syncMailruMessageOpenState),
        mkBulkMenuItem('Убрать звёздочку', /^убрать зв[ёе]здочку$/i, syncMailruMessageOpenState),
        mkBulkMenuItem('Отметить все как прочитанные', /^отметить все как прочитанные$/i, syncMailruMessageOpenState),
        mkBulkMenuItem('Переслать сообщения', /^переслать сообщения$/i),
        mkBulkMenuItem('Не спам', /^не спам$/i, syncMailruMessageOpenState),
        mkBulkMenuItem('Удалить мимо корзины', /^удалить мимо корзины$/i, syncMailruMessageOpenState)
      );
      const moreBtn = mkBtn('', '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>', (e) => {
        e?.stopPropagation?.();
        moreMenu.classList.toggle('is-open');
      }, 'is-icon-only');
      moreBtn.title = 'Ещё действия';
      moreWrap.append(moreBtn, moreMenu);
      document.addEventListener('click', (e) => {
        if (!moreWrap.contains(e.target)) moreMenu.classList.remove('is-open');
      }, true);
      bar.append(selectAll, clearX, countSpan, uncheckBtn, delBtn, archBtn, moveBtn, spamBtn, moreWrap);
      wrap.append(bar);
    }
    const checkedCount = document.querySelectorAll('#rl-sub-left .messageListItem.checked').length;
    const countEl = bar.querySelector('.ady-bulk-count');
    if (countEl) countEl.textContent = String(checkedCount);
    document.documentElement.classList.toggle('ady-has-checked-messages', checkedCount > 0);
  }

  const ADY_ATT_LUCIDE_SVGS = {
    attachment: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
    text: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    zip: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M10 12h1"/><path d="M10 15h1"/><path d="M10 18h1"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    video: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m10 9 5 3-5 3z"/>',
    audio: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>'
  };

  function syncListAttachmentIcons() {
    document.querySelectorAll('#rl-sub-left .messageListItem .attachmentParent .attachment i').forEach((el) => {
      const cls = el.className || '';
      if (el.dataset.adyAttCls === cls && el.querySelector('svg')) return;
      let key = 'attachment';
      if (/image|picture|photo/i.test(cls)) key = 'image';
      else if (/video|movie|play|film/i.test(cls)) key = 'video';
      else if (/audio|music|sound/i.test(cls)) key = 'audio';
      else if (/zip|archive|compress/i.test(cls)) key = 'zip';
      else if (/text|doc|pdf|word|excel|sheet/i.test(cls)) key = 'text';
      else if (/file/i.test(cls)) key = 'file';
      el.dataset.adyAttCls = cls;
      el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ADY_ATT_LUCIDE_SVGS[key]}</svg>`;
    });
  }

  function sanitizeDisplaySenderText(str) {
    return String(str || '').replace(/\\"/g, '"').replace(/\\+\s*$/g, '');
  }

  function sanitizeSenderBackslashes() {
    document.querySelectorAll('#rl-sub-right .messageItemHeader .informationShort .from a, #rl-sub-right .messageItemHeader .informationShort .from, #rl-sub-left .messageListItem .sender').forEach((el) => {
      if (el.children.length > 0) return;
      const raw = el.textContent || '';
      if (!raw.includes('\\')) return;
      const clean = sanitizeDisplaySenderText(raw);
      if (clean !== raw) el.textContent = clean;
    });
  }

  function copyEmailText(text, btn) {
    const markCopied = () => {
      if (!btn) return;
      btn.classList.add('is-copied');
      const prev = btn.dataset.origLabel;
      if (btn.classList.contains('ady-rcpt-copy-all') && prev) btn.textContent = 'Скопировано';
      setTimeout(() => {
        btn.classList.remove('is-copied');
        if (btn.classList.contains('ady-rcpt-copy-all') && prev) btn.textContent = prev;
      }, 1200);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(markCopied).catch(() => {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
          markCopied();
        } catch {}
      });
    } else {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        markCopied();
      } catch {}
    }
  }

  function syncRecipientCopyChips() {
    document.querySelectorAll('#rl-sub-right .messageItemHeader .informationShort .to, #rl-sub-right .messageItemHeader .informationFull .to.uiLabelValue, #rl-sub-right .messageItemHeader .informationFull .cc.uiLabelValue').forEach((el) => {
      const currentRaw = (el.dataset.adyRcptRaw || el.textContent || '').trim();
      if (!currentRaw) return;
      if (el.querySelector('.ady-rcpt-list')) return;
      const emailRe = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
      const parts = currentRaw.split(',').map((p) => p.trim()).filter(Boolean);
      const parsed = parts.map((p) => {
        const m = p.match(emailRe);
        return m ? { label: sanitizeDisplaySenderText(p), email: m[0] } : null;
      }).filter(Boolean);
      if (!parsed.length) return;
      el.dataset.adyRcptRaw = currentRaw;
      const wrap = document.createElement('span');
      wrap.className = 'ady-rcpt-list';
      parsed.forEach((item) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ady-rcpt-copy';
        b.textContent = item.label;
        b.title = `Скопировать: ${item.email}`;
        b.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          copyEmailText(item.email, b);
        });
        wrap.appendChild(b);
      });
      if (parsed.length > 1) {
        const allBtn = document.createElement('button');
        allBtn.type = 'button';
        allBtn.className = 'ady-rcpt-copy-all';
        allBtn.textContent = 'Скопировать все';
        allBtn.dataset.origLabel = 'Скопировать все';
        allBtn.title = 'Скопировать все адреса через запятую';
        allBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          copyEmailText(parsed.map((x) => x.email).join(', '), allBtn);
        });
        wrap.appendChild(allBtn);
      }
      el.textContent = '';
      el.appendChild(wrap);
    });
  }

  let adySkeletonTimer = 0;
  let adySavedScroll = null;
  let adyLastScrollItemsCount = 0;
  let adyLastUserScrollAt = 0;
  function ensureListSkeleton() {
    const wrap = document.querySelector('#rl-sub-left .b-message-list-wrapper');
    if (!wrap) return null;
    let sk = wrap.querySelector(':scope > .ady-list-skeleton');
    if (!sk) {
      sk = document.createElement('div');
      sk.className = 'ady-list-skeleton';
      const widths = [[150, '58%'], [190, '46%'], [130, '66%'], [175, '52%'], [140, '60%'], [185, '42%'], [160, '55%']];
      sk.innerHTML = widths.map(([sw, tj]) => `<div class="ady-skel-row"><div class="ady-skel-dot"></div><div class="ady-skel-bar" style="width:${sw}px"></div><div class="ady-skel-bar" style="width:${tj}"></div><div class="ady-skel-bar" style="width:62px"></div></div>`).join('');
      wrap.appendChild(sk);
    }
    return sk;
  }
  function bindScrollPreserveOnLoad() {
    const sc = document.querySelector('#rl-sub-left .content.g-scrollbox');
    if (!sc || sc.__adyScrollPreserveBound) return;
    sc.__adyScrollPreserveBound = true;
    // Track explicit user scroll intent; actual anchor restoration is handled centrally in installQuotaHook().
    const markUserScroll = () => { adyLastUserScrollAt = Date.now(); };
    sc.addEventListener('wheel', markUserScroll, { passive: true });
    sc.addEventListener('touchmove', markUserScroll, { passive: true });
    sc.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
        markUserScroll();
      }
    }, { passive: true });
  }
  function syncLoadingIndicators() {
    bindScrollPreserveOnLoad();
    const sk = ensureListSkeleton();
    const lineLoad = document.querySelector('#rl-sub-left .line-loading');
    const isLoading = Boolean(lineLoad && getComputedStyle(lineLoad).display !== 'none');
    const itemCount = document.querySelectorAll('#rl-sub-left .messageListItem').length;
    if (isLoading && itemCount === 0) {
      if (!adySkeletonTimer && sk) {
        adySkeletonTimer = setTimeout(() => { sk.classList.add('is-visible'); adySkeletonTimer = 0; }, 120);
      }
    } else {
      if (adySkeletonTimer) { clearTimeout(adySkeletonTimer); adySkeletonTimer = 0; }
      if (sk) sk.classList.remove('is-visible');
      if (!isLoading) adySavedScroll = null;
    }
  }

  function syncMailruMessageOpenState() {
    if (!isRedesignRuntimeActive()) return;
    ensureMailruBulkBar();
    syncListAttachmentIcons();
    sanitizeSenderBackslashes();
    syncLoadingIndicators();
    const mi = document.querySelector('#rl-sub-right .messageItem');
    const isOpen = Boolean(mi && getComputedStyle(mi).display !== 'none' && mi.offsetHeight > 0);
    document.documentElement.classList.toggle('ady-mail-message-open', isOpen);
    if (isOpen) {
      ensureMailruReaderBar();
      bindReaderScrollCollapse();
      syncRecipientCopyChips();
      document.querySelectorAll('#rl-sub-right .messageItemHeader .informationShort').forEach((row) => {
        const fromEl = row.querySelector('.from');
        if (fromEl) {
          const senderText = (fromEl.textContent || fromEl.getAttribute('title') || '').trim();
          const { letter, color } = getAvatarInfo(senderText);
          if (row.dataset.adyReaderAvatar !== letter) row.dataset.adyReaderAvatar = letter;
          if (row.style.getPropertyValue('--ady-reader-avatar-bg') !== color) {
            row.style.setProperty('--ady-reader-avatar-bg', color);
          }
        } else if (row.hasAttribute('data-ady-reader-avatar')) {
          row.removeAttribute('data-ady-reader-avatar');
          row.style.removeProperty('--ady-reader-avatar-bg');
        }
      });
    } else {
      document.documentElement.classList.remove('ady-reader-scrolled');
      readerScrollTarget = null;
    }
  }

  function installMailruStateWatchers() {
    if (window.__adyMailruWatchersInstalled) return;
    window.__adyMailruWatchersInstalled = true;

    // Mail.ru clickable read/unread dot (left 0..32px of .messageListItem > .wrapper)
    let activeDotRow = null;
    const ensureDotTip = () => {
      let tip = document.getElementById('ady-read-dot-tip');
      if (!tip) {
        tip = document.createElement('div');
        tip.id = 'ady-read-dot-tip';
        document.body.appendChild(tip);
      }
      return tip;
    };
    const clearDotHover = () => {
      if (activeDotRow) {
        activeDotRow.removeAttribute('data-ady-dot-hover');
        activeDotRow = null;
      }
      const tip = document.getElementById('ady-read-dot-tip');
      if (tip) tip.classList.remove('is-visible');
    };
    const isInReadDotZone = (e, wrapper) => {
      if (!wrapper) return false;
      const r = wrapper.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.left + 32 && e.clientY >= r.top && e.clientY <= r.bottom;
    };
    const toggleSingleMessageSeen = (item) => {
      const pageWin = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
      const ko = pageWin.ko || window.ko;
      if (!ko || !item) return;
      const vm = ko.dataFor(item);
      const ctx = ko.contextFor(item);
      const p = ctx && ctx.$parent;
      if (!vm || !p || typeof vm.unseen !== 'function') return;
      const wasUnseen = Boolean(vm.unseen());
      if (!wasUnseen) suppressNewMailNotifications(8000);
      const folder = vm.folderFullNameRaw || '';
      if (typeof p.setAction === 'function') {
        // RainLoop 1.17.0: MessageSetAction.SetSeen = 0, MessageSetAction.UnsetSeen = 1
        // (calling listSetSeen/listUnsetSeen synchronously fails because messageListCheckedOrSelected is throttled)
        const arr = typeof pageWin.Array === 'function' ? new pageWin.Array(vm) : [vm];
        p.setAction(folder, wasUnseen ? 0 : 1, arr);
        setTimeout(syncMailruMessageOpenState, 60);
        return;
      }
      if (typeof vm.checked !== 'function') return;
      const list = typeof p.messageList === 'function' ? p.messageList() : [];
      const prevChecked = list.map((m) => [m, typeof m.checked === 'function' ? Boolean(m.checked()) : false]);
      prevChecked.forEach(([m]) => {
        if (typeof m.checked === 'function') m.checked(m === vm);
      });
      setTimeout(() => {
        try {
          if (wasUnseen && typeof p.listSetSeen === 'function') p.listSetSeen();
          else if (!wasUnseen && typeof p.listUnsetSeen === 'function') p.listUnsetSeen();
        } finally {
          prevChecked.forEach(([m, c]) => {
            if (typeof m.checked === 'function') m.checked(c);
          });
          syncMailruMessageOpenState();
        }
      }, 20);
    };
    document.addEventListener('scroll', clearDotHover, { capture: true, passive: true });
    document.addEventListener('mouseleave', clearDotHover, { passive: true });
    document.addEventListener('mousemove', (e) => {
      const wrapper = e.target.closest?.('#rl-sub-left .messageListItem > .wrapper');
      const item = wrapper?.parentElement;
      if (!wrapper || !item || !isInReadDotZone(e, wrapper)) {
        clearDotHover();
        return;
      }
      if (activeDotRow !== item) {
        if (activeDotRow) activeDotRow.removeAttribute('data-ady-dot-hover');
        activeDotRow = item;
        item.setAttribute('data-ady-dot-hover', '1');
      }
      const tip = ensureDotTip();
      const isUnseen = item.classList.contains('unseen');
      tip.textContent = isUnseen ? 'Пометить прочитанным' : 'Пометить непрочитанным';
      const wr = wrapper.getBoundingClientRect();
      tip.style.left = `${Math.max(8, Math.round(wr.left - 8))}px`;
      tip.style.top = `${Math.round(wr.bottom + 4)}px`;
      tip.classList.add('is-visible');
    }, { passive: true });
    document.addEventListener('mousedown', (e) => {
      const wrapper = e.target.closest?.('#rl-sub-left .messageListItem > .wrapper');
      if (wrapper && isInReadDotZone(e, wrapper)) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    }, true);
    document.addEventListener('click', (e) => {
      const wrapper = e.target.closest?.('#rl-sub-left .messageListItem > .wrapper');
      if (wrapper && isInReadDotZone(e, wrapper)) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        toggleSingleMessageSeen(wrapper.parentElement);
        clearDotHover();
        return;
      }
      if (e.target.closest?.('#rl-left .e-link')) {
        if (document.documentElement.classList.contains('ady-mail-message-open')) {
          const closeBtn = document.querySelector('#rl-sub-right .messageItemHeader .subjectParent button.close');
          if (closeBtn) closeBtn.click();
          document.documentElement.classList.remove('ady-mail-message-open', 'ady-reader-scrolled');
          readerScrollTarget = null;
        }
        setTimeout(syncMailruMessageOpenState, 80);
        setTimeout(syncMailruMessageOpenState, 250);
        return;
      }
      if (e.target.closest?.('#rl-sub-right .messageItemHeader .infoParent')) {
        const hdr = e.target.closest('.messageItemHeader');
        if (hdr) hdr.dataset.adyShowDetails = hdr.dataset.adyShowDetails === '1' ? '0' : '1';
      }
      if (e.target.closest?.('#rl-sub-left .messageListItem, #rl-sub-right button.close, #rl-sub-left .checkboxMessage, #rl-sub-left .checkboxCkeckAll')) {
        setTimeout(syncMailruMessageOpenState, 60);
        setTimeout(syncMailruMessageOpenState, 220);
      }
    }, true);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        setTimeout(syncMailruMessageOpenState, 60);
      }
    }, true);
  }

  // ---------- Mail.ru-style safe message list snippets (IndexedDB + IntersectionObserver) ----------
  const SNIPPET_DB_NAME = 'AdygMailSnippets';
  const SNIPPET_STORE_NAME = 'snippets';
  const SNIPPET_CACHE_VERSION = 3;
  const SNIPPET_MAX_LEN = 160;
  const SNIPPET_CONCURRENCY = 2;
  const SNIPPET_DELAY_MS = 160;

  const snippetState = {
    db: null,
    dbReady: null,
    mem: new Map(),
    pendingKeys: new Set(),
    failedKeys: new Set(),
    queue: [],
    active: 0,
    pumpTimer: 0,
    abortController: null,
    observer: null,
    observedScroller: null,
    serverMarksSeen: false
  };

  function openSnippetDb() {
    if (snippetState.dbReady) return snippetState.dbReady;
    snippetState.dbReady = new Promise((resolve) => {
      try {
        if (typeof indexedDB === 'undefined') { resolve(null); return; }
        const req = indexedDB.open(SNIPPET_DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(SNIPPET_STORE_NAME)) {
            db.createObjectStore(SNIPPET_STORE_NAME);
          }
        };
        req.onsuccess = () => {
          snippetState.db = req.result;
          resolve(snippetState.db);
        };
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
    return snippetState.dbReady;
  }

  function makeSnippetKey(folder, uid, hash) {
    return `${folder || ''}:${uid || ''}:${hash || ''}`;
  }

  function getCachedSnippet(key) {
    return snippetState.mem.has(key) ? snippetState.mem.get(key) : undefined;
  }

  function readSnippetFromDb(key) {
    return openSnippetDb().then((db) => {
      if (!db) return undefined;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(SNIPPET_STORE_NAME, 'readonly');
          const req = tx.objectStore(SNIPPET_STORE_NAME).get(key);
          req.onsuccess = () => {
            const val = req.result;
            if (val && val.v === SNIPPET_CACHE_VERSION && typeof val.s === 'string') {
              snippetState.mem.set(key, val.s);
              resolve(val.s);
            } else {
              resolve(undefined);
            }
          };
          req.onerror = () => resolve(undefined);
        } catch (_) {
          resolve(undefined);
        }
      });
    });
  }

  function writeSnippetToDb(key, text) {
    snippetState.mem.set(key, text);
    openSnippetDb().then((db) => {
      if (!db) return;
      try {
        const tx = db.transaction(SNIPPET_STORE_NAME, 'readwrite');
        tx.objectStore(SNIPPET_STORE_NAME).put({ s: text, t: Date.now(), v: SNIPPET_CACHE_VERSION }, key);
      } catch (_) { /* ignore quota errors */ }
    });
  }

  function looksLikeBase64Text(str) {
    const sample = String(str || '').replace(/\s+/g, '');
    if (sample.length < 40) return false;
    if (!/^[A-Za-z0-9+/=]+$/.test(sample)) return false;
    // Real Russian/English prose contains spaces/punctuation; long unbroken base64 does not.
    const firstToken = String(str || '').trim().split(/\s+/)[0] || '';
    return firstToken.length >= 36 && /^[A-Za-z0-9+/=]+$/.test(firstToken);
  }

  function tryDecodeBase64Utf8(str) {
    try {
      const cleaned = String(str || '').replace(/\s+/g, '');
      const bin = atob(cleaned);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
      const decoded = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
      // Reject if decoding produced lots of replacement/control garbage.
      const bad = (decoded.match(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFD]/g) || []).length;
      if (bad > Math.max(2, decoded.length * 0.05)) return '';
      return decoded;
    } catch (_) {
      return '';
    }
  }

  function looksLikeQuotedPrintable(str) {
    const s = String(str || '');
    const matches = s.match(/=[0-9A-F]{2}/gi);
    return Boolean(matches && matches.length >= 4 && (matches.length * 3) / Math.max(1, s.length) >= 0.12);
  }

  function tryDecodeQuotedPrintableUtf8(str) {
    try {
      const normalized = String(str || '').replace(/=\r?\n/g, '');
      const bytes = [];
      for (let i = 0; i < normalized.length; i += 1) {
        if (normalized[i] === '=' && i + 2 < normalized.length && /^[0-9A-F]{2}$/i.test(normalized.slice(i + 1, i + 3))) {
          bytes.push(parseInt(normalized.slice(i + 1, i + 3), 16));
          i += 2;
        } else {
          const code = normalized.charCodeAt(i);
          if (code < 128) bytes.push(code);
          else {
            const enc = new TextEncoder().encode(normalized[i]);
            enc.forEach((b) => bytes.push(b));
          }
        }
      }
      return new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(bytes));
    } catch (_) {
      return '';
    }
  }

  function looksLikeMimeDump(str) {
    const s = String(str || '');
    return /(?:^|\s)--{1,}[A-Za-z0-9_=.-]{8,}/.test(s) && /content-type\s*:/i.test(s);
  }

  function stripMimeBoilerplate(raw) {
    const lines = String(raw || '').replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    let skippingHeaders = false;
    for (const line of lines) {
      const t = line.trim();
      if (/^--{1,}[A-Za-z0-9_=.-]{8,}$/.test(t)) {
        skippingHeaders = true;
        continue;
      }
      if (skippingHeaders) {
        if (!t) {
          skippingHeaders = false;
        }
        continue;
      }
      if (/^(content-type|content-transfer-encoding|content-disposition|mime-version|charset=)\b/i.test(t)) continue;
      if (/^-{2,}[A-Za-z0-9_=.-]{12,}/.test(t)) continue;
      out.push(line);
    }
    return out.join('\n');
  }

  function truncateInlineQuote(text) {
    const patterns = [
      /\s+On\s+(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),?\s+\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}\b/i,
      /\s+On\s+\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b.*?(?:wrote:|написал)/i,
      /\s+\d{1,2}\.\d{1,2}\.\d{4}\s+\d{1,2}:\d{2}\b.*?(?:написал|писал)/i,
      /\s+-{2,}\s*(?:Original|Forwarded|Исходное|Пересылаемое)\s+(?:Message|сообщение)/i,
      /\s+Content-Type:\s*text\/(?:plain|html)\b/i
    ];
    let res = text;
    for (const rx of patterns) {
      const m = res.match(rx);
      if (m && typeof m.index === 'number' && m.index > 0) {
        res = res.slice(0, m.index);
      }
    }
    return res;
  }

  function cleanSnippetText(raw) {
    if (!raw) return '';
    let source = String(raw);
    if (looksLikeMimeDump(source)) {
      source = stripMimeBoilerplate(source);
    }
    if (looksLikeQuotedPrintable(source)) {
      const decodedQp = tryDecodeQuotedPrintableUtf8(source);
      if (decodedQp) source = decodedQp;
    }
    if (looksLikeBase64Text(source)) {
      const decoded = tryDecodeBase64Utf8(source);
      if (!decoded) return '';
      source = decoded;
    }
    const lines = source
      .replace(/\r\n?/g, '\n')
      .split('\n');
    const kept = [];
    for (const line of lines) {
      const t = line.trim();
      if (!t) continue;
      if (t.startsWith('>')) continue;
      if (/^--{1,}[A-Za-z0-9_=.-]{8,}/.test(t)) continue;
      if (/^(content-type|content-transfer-encoding|content-disposition|mime-version)\s*:/i.test(t)) continue;
      if (/^(from|to|cc|date|sent|subject|от|кому|копия|дата|тема|отправлено)\s*:/i.test(t)) continue;
      if (/^-{2,}\s*(original|forwarded|исходное|пересылаемое)/i.test(t)) break;
      if (/^on .+ (?:wrote:|написал)/i.test(t) || /^on (?:mon|tue|wed|thu|fri|sat|sun),?\s+\d/i.test(t) || /^\d{2}\.\d{2}\.\d{4}.*написал/i.test(t)) break;
      if (looksLikeBase64Text(t)) continue;
      kept.push(t);
      if (kept.join(' ').length > SNIPPET_MAX_LEN * 2) break;
    }
    const compact = truncateInlineQuote(kept.join(' ')).replace(/\s+/g, ' ').trim();
    if (!compact || looksLikeBase64Text(compact)) return '';
    return compact.length > SNIPPET_MAX_LEN ? `${compact.slice(0, SNIPPET_MAX_LEN - 1).trim()}…` : compact;
  }

  function extractSnippetFromMessage(result) {
    if (!result || typeof result !== 'object') return '';
    if (typeof result.Plain === 'string' && result.Plain.trim()) {
      const rawPlain = result.Plain;
      if (!looksLikeMimeDump(rawPlain) && !looksLikeBase64Text(rawPlain) && !looksLikeQuotedPrintable(rawPlain)) {
        const plain = cleanSnippetText(rawPlain);
        if (plain) return plain;
      }
    }
    if (typeof result.Html === 'string' && result.Html.trim()) {
      try {
        // Parse strictly in detached DOMParser document so no scripts/images/tracking pixels ever load.
        const doc = new DOMParser().parseFromString(result.Html, 'text/html');
        doc.querySelectorAll('script, style, head, noscript, img, svg, iframe, blockquote, .gmail_quote').forEach((el) => el.remove());
        // Insert whitespace around block elements so adjacent nodes never glue together (textContent ignores CSS layout).
        doc.querySelectorAll('br').forEach((el) => el.replaceWith('\n'));
        doc.querySelectorAll('p, div, tr, td, th, li, h1, h2, h3, h4, h5, h6, section, article, header, footer').forEach((el) => {
          el.append(' ');
        });
        const text = doc.body?.textContent || '';
        const cleaned = cleanSnippetText(text);
        if (cleaned) return cleaned;
      } catch (_) {
        /* fallback to Plain below */
      }
    }
    if (typeof result.Plain === 'string' && result.Plain.trim()) {
      return cleanSnippetText(result.Plain);
    }
    return '';
  }

  function getItemSnippetMeta(item) {
    if (!item) return null;
    try {
      const page = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
      const d = page?.ko?.dataFor ? page.ko.dataFor(item) : null;
      if (!d) return null;
      const folder = String(typeof d.folderFullNameRaw === 'function' ? d.folderFullNameRaw() : (d.folderFullNameRaw || ''));
      const uid = String(typeof d.uid === 'function' ? d.uid() : (d.uid || ''));
      const hash = String(typeof d.hash === 'function' ? d.hash() : (d.hash || ''));
      const isUnseen = typeof d.unseen === 'function' ? Boolean(d.unseen()) : Boolean(d.unseen);
      if (!folder || !uid) return null;
      return { folder, uid, hash, isUnseen, key: makeSnippetKey(folder, uid, hash) };
    } catch (_) {
      return null;
    }
  }

  function applySnippetToRow(item, text) {
    if (!item || !item.isConnected) return;
    const subjectParent = item.querySelector('.subjectParent');
    if (!subjectParent) return;
    let el = subjectParent.querySelector(':scope > .ady-msg-snippet');
    if (!text) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('span');
      el.className = 'ady-msg-snippet';
      subjectParent.appendChild(el);
    }
    if (el.textContent !== text) el.textContent = text;
  }

  function cacheSnippetFromMessageResult(result) {
    const folder = String(result.Folder || '');
    const uid = String(result.Uid || '');
    const hash = String(result.Hash || '');
    if (!folder || !uid) return;
    const text = extractSnippetFromMessage(result);
    const key = makeSnippetKey(folder, uid, hash);
    writeSnippetToDb(key, text);
    document.querySelectorAll('#rl-sub-left .messageListItem').forEach((row) => {
      const meta = getItemSnippetMeta(row);
      if (meta && meta.key === key) applySnippetToRow(row, text);
    });
  }

  function resetSnippetQueueForFolder() {
    if (snippetState.abortController) {
      try { snippetState.abortController.abort(); } catch (_) { /* ignore */ }
      snippetState.abortController = null;
    }
    snippetState.queue.length = 0;
    snippetState.pendingKeys.clear();
  }

  function ensureSnippetObserver() {
    const scroller = getMessageListScrollTarget();
    if (!scroller) return null;
    if (snippetState.observer && snippetState.observedScroller === scroller) return snippetState.observer;
    if (snippetState.observer) snippetState.observer.disconnect();
    snippetState.observedScroller = scroller;
    snippetState.observer = new IntersectionObserver((entries) => {
      if (!isRedesignRuntimeActive()) return;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const item = entry.target;
        const meta = getItemSnippetMeta(item);
        if (!meta) continue;
        if (snippetState.serverMarksSeen && meta.isUnseen) continue;
        const memVal = getCachedSnippet(meta.key);
        if (memVal !== undefined) {
          applySnippetToRow(item, memVal);
          continue;
        }
        if (snippetState.pendingKeys.has(meta.key) || snippetState.failedKeys.has(meta.key)) continue;
        enqueueSnippetFetch(meta, item);
      }
    }, { root: scroller, rootMargin: '180px 0px', threshold: 0.01 });
    return snippetState.observer;
  }

  function enqueueSnippetFetch(meta, item) {
    if (snippetState.pendingKeys.has(meta.key) || snippetState.failedKeys.has(meta.key)) return;
    snippetState.pendingKeys.add(meta.key);
    readSnippetFromDb(meta.key).then((cached) => {
      if (cached !== undefined) {
        snippetState.pendingKeys.delete(meta.key);
        applySnippetToRow(item, cached);
        return;
      }
      snippetState.queue.push(meta);
      scheduleSnippetPump(0);
    });
  }

  function scheduleSnippetPump(delayMs) {
    if (snippetState.pumpTimer) return;
    snippetState.pumpTimer = window.setTimeout(() => {
      snippetState.pumpTimer = 0;
      pumpSnippetQueue();
    }, delayMs);
  }

  function pumpSnippetQueue() {
    if (!isRedesignRuntimeActive()) return;
    if (document.documentElement.classList.contains('ady-mail-message-open') || document.querySelector('.ady-storage-backdrop.is-open')) {
      scheduleSnippetPump(450);
      return;
    }
    while (snippetState.active < SNIPPET_CONCURRENCY && snippetState.queue.length > 0) {
      const meta = snippetState.queue.shift();
      if (!meta) continue;
      if (snippetState.serverMarksSeen && meta.isUnseen) {
        snippetState.pendingKeys.delete(meta.key);
        continue;
      }
      snippetState.active++;
      if (!snippetState.abortController) snippetState.abortController = new AbortController();
      const signal = snippetState.abortController.signal;
      fetchSnippetForMeta(meta, signal).finally(() => {
        snippetState.active = Math.max(0, snippetState.active - 1);
        snippetState.pendingKeys.delete(meta.key);
        if (snippetState.queue.length > 0) scheduleSnippetPump(SNIPPET_DELAY_MS);
      });
    }
  }

  async function fetchSnippetForMeta(meta, signal) {
    try {
      const result = await rlApiRequest('Message', { Folder: meta.folder, Uid: meta.uid }, signal);
      if (!result || typeof result !== 'object') {
        snippetState.failedKeys.add(meta.key);
        return;
      }
      // Safety guard: if the server ever marks an unread message as seen during preview fetch,
      // immediately disable background preview fetches for unseen mail and restore unread status.
      if (meta.isUnseen && result.IsSeen === true) {
        snippetState.serverMarksSeen = true;
        console.warn('[AdygMail Renew] Сервер пометил непрочитанное письмо при предзагрузке превью — фоновая загрузка непрочитанных отключена.');
        try {
          suppressNewMailNotifications(4000);
          await rlApiRequest('MessageSetSeen', { Folder: meta.folder, Uids: meta.uid, SetAction: 1 });
        } catch (_) { /* ignore */ }
        return;
      }
      const text = extractSnippetFromMessage(result);
      writeSnippetToDb(meta.key, text);
      document.querySelectorAll('#rl-sub-left .messageListItem').forEach((row) => {
        const rm = getItemSnippetMeta(row);
        if (rm && rm.key === meta.key) applySnippetToRow(row, text);
      });
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      snippetState.failedKeys.add(meta.key);
    }
  }

  function syncMessageSnippet(item) {
    if (!item || !isRedesignRuntimeActive()) return;
    const meta = getItemSnippetMeta(item);
    if (!meta) return;
    if (item.dataset.adySnippetKey !== meta.key) {
      item.dataset.adySnippetKey = meta.key;
      const old = item.querySelector('.subjectParent > .ady-msg-snippet');
      if (old) old.remove();
    }
    const memVal = getCachedSnippet(meta.key);
    if (memVal !== undefined) {
      applySnippetToRow(item, memVal);
      return;
    }
    if (snippetState.serverMarksSeen && meta.isUnseen) return;
    const obs = ensureSnippetObserver();
    if (obs) obs.observe(item);
  }

  function normalizeMessageListLayout() {
    if (!state.enabled) return;
    let prevGroup = '';
    document.querySelectorAll('#rl-sub-left .messageListItem').forEach((item) => {
      const date = item.querySelector('.dateParent');
      if (date && !date.title) date.title = date.textContent.trim();
      const wrapper = item.querySelector(':scope > .wrapper');
      const senderParent = wrapper?.querySelector(':scope > .senderParent');
      const attachmentParent = wrapper?.querySelector(':scope > .attachmentParent');
      const subjectParent = wrapper?.querySelector(':scope > .subjectParent');
      const checkedParent = wrapper?.querySelector(':scope > .checkedParent');
      if (!wrapper || !senderParent || !attachmentParent || !subjectParent) return;

      // v3.1.26 physically moved subjectParent before senderParent. Restore the
      // native RainLoop order (sender -> attachment -> subject) and let CSS Grid
      // control only the visual placement. This keeps Knockout and float-dependent
      // controls such as attachment/reply icons intact.
      if (senderParent.nextElementSibling !== attachmentParent || attachmentParent.nextElementSibling !== subjectParent) {
        wrapper.insertBefore(senderParent, subjectParent);
        wrapper.insertBefore(attachmentParent, subjectParent);
      }
      if (checkedParent) {
        const senderText = senderParent.textContent.trim();
        const { letter, color } = getAvatarInfo(senderText);
        if (checkedParent.dataset.adyAvatar !== letter) checkedParent.dataset.adyAvatar = letter;
        if (checkedParent.style.getPropertyValue('--ady-avatar-bg') !== color) {
          checkedParent.style.setProperty('--ady-avatar-bg', color);
        }
      }
      const momentSpan = date?.querySelector('[data-bind*="moment"]');
      const group = getMailruDateGroup(momentSpan?.getAttribute('title') || '');
      if (group && group !== prevGroup) {
        if (item.dataset.adyDateGroup !== group) item.dataset.adyDateGroup = group;
        prevGroup = group;
      } else if (item.hasAttribute('data-ady-date-group')) {
        item.removeAttribute('data-ady-date-group');
      }
      item.classList.remove('ady-subject-first');
      item.classList.add('ady-subject-grid');
      syncMessageSnippet(item);
    });
    syncMailruMessageOpenState();
    installMailruStateWatchers();
  }

  function decorateToolbarButtons() {
    const buttons = [
      [document.querySelector('#rl-left .buttonCompose'), '__compose__', 'Новое письмо'],
      [document.querySelector('#rl-left .buttonContacts'), '__contacts__', 'Контакты'],
    ];
    for (const [button, iconName, title] of buttons) {
      if (!button || button.querySelector('.ady-toolbar-icon')) continue;
      const icon = document.createElement('span');
      icon.className = 'ady-toolbar-icon';
      icon.innerHTML = getFolderIcon(iconName);
      button.prepend(icon);
      button.title = title;
    }
  }

  let messageToolbarObserver = null;
  let observedMessageToolbar = null;
  let adaptiveToolbarScheduled = false;
  const adaptiveActionDefs = [
    { selector: '.button-spam', name: 'Спам', icon: 'spam' },
    { selector: '.button-not-spam', name: 'Не спам', icon: 'check' },
    { selector: '.button-archive', name: 'Архивировать', icon: 'archive' },
    { selector: '.button-delete', name: 'Удалить', icon: 'trash' },
  ];

  function updateAdaptiveMessageToolbar() {
    if (!isRedesignRuntimeActive() || !subLeft?.isConnected) return;
    const bar = subLeft.querySelector('.messageList > .toolbar > .btn-toolbar');
    const menu = bar?.querySelector('ul[aria-labelledby="more-list-dropdown-id"]');
    const more = bar?.querySelector('.buttonMore');
    if (!bar || !menu || !more) return;

    const actions = adaptiveActionDefs.map((def) => ({ ...def, button: bar.querySelector(def.selector) }));
    const group = actions.find((entry) => entry.button)?.button.closest('.btn-group');
    actions.forEach(({ button }) => button?.classList.remove('ady-toolbar-overflowed'));
    group?.classList.remove('ady-toolbar-empty-group');

    // Keep a minimum set of direct actions. Hide low-priority actions only
    // when the real toolbar no longer fits, not from 1px subpixel rounding or
    // an open dropdown menu inflating scrollWidth.
    const barWidth = Math.max(0, bar.clientWidth);
    if (barWidth < 100) return; // Hidden or transitioning RainLoop pane.
    const dropdownOpen = Boolean(bar.querySelector('.dropdown.open, .open > .dropdown-menu'));
    const maxWidth = barWidth + 2;
    const candidates = [...actions];
    const hidden = new Set();

    if (!dropdownOpen) {
      for (const action of candidates) {
        const tooWide = bar.scrollWidth > maxWidth;
        if (!tooWide) break;
        if (!action.button || action.button.style.display === 'none') continue;
        action.button.classList.add('ady-toolbar-overflowed');
        hidden.add(action.selector);
      }
    }

    // One last fallback at very small widths: shorten gap, but keep Reload,
    // Move and More as native RainLoop buttons.
    bar.classList.toggle('ady-toolbar-tight', !dropdownOpen && bar.scrollWidth > maxWidth);
    const remaining = group ? [...group.querySelectorAll(':scope > .btn')].filter((button) =>
      button.style.display !== 'none' && !button.classList.contains('ady-toolbar-overflowed')) : [];
    group?.classList.toggle('ady-toolbar-empty-group', remaining.length === 0);

    const hadEntries = Boolean(menu.querySelector(':scope > .ady-overflow-item'));
    if (!hadEntries) {
      // Do not move bound RainLoop controls: proxy clicks keep Knockout intact.
      const divider = document.createElement('li');
      divider.className = 'divider ady-overflow-divider';
      divider.setAttribute('role', 'presentation');
      menu.appendChild(divider);
      actions.forEach(({ selector, name, icon }) => {
        const li = document.createElement('li');
        li.className = 'e-item ady-overflow-item';
        li.dataset.actionSelector = selector;
        li.setAttribute('role', 'presentation');
        const link = document.createElement('a');
        link.className = 'e-link menuitem';
        link.href = '#';
        link.tabIndex = -1;
        const glyph = document.createElement('i');
        glyph.className = 'ady-menu-icon';
        glyph.innerHTML = getActionIcon(icon);
        const title = document.createElement('span');
        title.textContent = name;
        link.append(glyph, title);
        li.appendChild(link);
        menu.appendChild(li);
      });
      menu.addEventListener('click', (event) => {
        const target = event.target.closest?.('.ady-overflow-item');
        if (!target || !menu.contains(target)) return;
        event.preventDefault();
        event.stopPropagation();
        const original = bar.querySelector(target.dataset.actionSelector);
        if (!original || target.classList.contains('disabled') ||
            original.classList.contains('disabled') || original.classList.contains('disable')) return;
        original.click();
        // Keep RainLoop's dropdown handler responsible for closing the menu.
        if (more.getAttribute('aria-expanded') === 'true' || more.parentElement?.classList.contains('open')) {
          more.click();
        }
      });
    }

    let count = 0;
    menu.querySelectorAll('.ady-overflow-item').forEach((li) => {
      const selector = li.dataset.actionSelector;
      const original = bar.querySelector(selector);
      const isHidden = Boolean(original && hidden.has(selector) && original.style.display !== 'none');
      li.hidden = !isHidden;
      li.style.display = isHidden ? '' : 'none';
      li.classList.toggle('disabled', Boolean(original?.classList.contains('disabled') ||
        original?.classList.contains('disable')));
      if (isHidden) count += 1;
    });
    const divider = menu.querySelector(':scope > .ady-overflow-divider');
    if (divider) divider.style.display = count ? '' : 'none';

    const size = subLeft.getBoundingClientRect().width;
    const compactSearch = size < 250;
    subLeft.classList.toggle('ady-narrow-message-list', compactSearch);
    const second = subLeft.querySelector('.second-toolbar');
    const search = second?.querySelector('input.inputSearch');
    const wasCompact = second?.classList.contains('ady-search-compact');
    second?.classList.toggle('ady-search-compact', compactSearch);
    // Expand once when entering compact mode with an active query, but permit
    // the user to close the field explicitly with the search toggle.
    if (second && !wasCompact && compactSearch && search?.value.trim()) {
      second.classList.add('ady-search-expanded');
    }
    if (second && !compactSearch) second.classList.remove('ady-search-expanded');
  }

  function scheduleAdaptiveToolbar() {
    if (adaptiveToolbarScheduled) return;
    adaptiveToolbarScheduled = true;
    requestAnimationFrame(() => {
      adaptiveToolbarScheduled = false;
      updateAdaptiveMessageToolbar();
    });
  }

  function installAdaptiveMessageToolbar() {
    if (!isRedesignRuntimeActive() || !subLeft?.isConnected) return;
    const bar = subLeft.querySelector('.messageList > .toolbar > .btn-toolbar');
    if (!bar) return;

    if (observedMessageToolbar !== bar) {
      messageToolbarObserver?.disconnect();
      observedMessageToolbar = bar;
      if (typeof ResizeObserver === 'function') {
        messageToolbarObserver = new ResizeObserver(scheduleAdaptiveToolbar);
        messageToolbarObserver.observe(bar);
      }
    }

    const second = subLeft.querySelector('.second-toolbar');
    if (second && !second.querySelector('.ady-search-toggle')) {
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'ady-search-toggle';
      toggle.title = 'Поиск писем';
      toggle.setAttribute('aria-label', 'Открыть поиск писем');
      toggle.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
      toggle.addEventListener('click', () => {
        const expanded = second.classList.toggle('ady-search-expanded');
        const input = second.querySelector('input.inputSearch');
        toggle.setAttribute('aria-label', expanded ? 'Свернуть поиск' : 'Открыть поиск писем');
        if (expanded) input?.focus();
      });
      second.querySelector('.form-inline')?.prepend(toggle);
    }

    scheduleAdaptiveToolbar();
  }

  function parseCssColor(raw) {
    if (!raw) return null;
    const s = String(raw).trim().toLowerCase();
    if (!s || s === 'transparent' || s === 'inherit' || s === 'initial' || s === 'unset' || s === 'currentcolor') return null;
    if (s === 'black') return { r: 0, g: 0, b: 0, a: 1 };
    if (s === 'white') return { r: 255, g: 255, b: 255, a: 1 };
    const hex3 = s.match(/^#([0-9a-f]{3})$/);
    if (hex3) {
      const h = hex3[1];
      return {
        r: parseInt(h[0] + h[0], 16),
        g: parseInt(h[1] + h[1], 16),
        b: parseInt(h[2] + h[2], 16),
        a: 1
      };
    }
    const hex6 = s.match(/^#([0-9a-f]{6})$/);
    if (hex6) {
      const h = hex6[1];
      return {
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16),
        a: 1
      };
    }
    const rgb = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/);
    if (rgb) {
      return {
        r: Math.min(255, Math.max(0, Number(rgb[1]))),
        g: Math.min(255, Math.max(0, Number(rgb[2]))),
        b: Math.min(255, Math.max(0, Number(rgb[3]))),
        a: rgb[4] === undefined ? 1 : Math.min(1, Math.max(0, Number(rgb[4])))
      };
    }
    return null;
  }

  function updateReaderBodyThemeButton() {
    const btn = document.querySelector('#rl-sub-right .ady-reader-bar [data-ady-body-theme-btn="1"]');
    if (!btn) return;
    const isDarkTheme = document.documentElement.getAttribute('data-ady-theme') === 'dark';
    btn.style.display = isDarkTheme ? '' : 'none';
    if (!isDarkTheme) return;
    const forcedLight = document.documentElement.classList.contains('ady-reader-force-light');
    const title = forcedLight ? 'Показать письмо на тёмном фоне' : 'Показать письмо на светлом фоне';
    btn.title = title;
    btn.setAttribute('aria-label', title);
    const svg = btn.querySelector('svg');
    if (svg) {
      svg.innerHTML = forcedLight
        ? '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'
        : '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>';
    }
  }

  function adaptMessageBodiesForDarkTheme() {
    const shouldAdapt = document.documentElement.getAttribute('data-ady-theme') === 'dark'
      && !document.documentElement.classList.contains('ady-reader-force-light');
    const containers = document.querySelectorAll('#rl-sub-right .messageView .b-text-part:not(.plain)');
    containers.forEach((root) => {
      root.querySelectorAll('[style], font[color], [bgcolor]').forEach((el) => {
        const tag = el.tagName;
        if (tag === 'IMG' || tag === 'SVG' || tag === 'VIDEO' || tag === 'CANVAS' || tag === 'IFRAME' || tag === 'PICTURE') return;

        if (shouldAdapt) {
          if (el.hasAttribute('color') && !el.dataset.adyOrigFontColor) {
            const parsed = parseCssColor(el.getAttribute('color'));
            if (parsed) {
              const lum = (0.2126 * parsed.r + 0.7152 * parsed.g + 0.0722 * parsed.b) / 255;
              if (lum < 0.34) {
                el.dataset.adyOrigFontColor = el.getAttribute('color');
                el.setAttribute('color', '#E7E8EA');
              }
            }
          }
          if (el.hasAttribute('bgcolor') && !el.dataset.adyOrigBgAttr) {
            const parsed = parseCssColor(el.getAttribute('bgcolor'));
            if (parsed) {
              const lum = (0.2126 * parsed.r + 0.7152 * parsed.g + 0.0722 * parsed.b) / 255;
              if (lum > 0.85) {
                el.dataset.adyOrigBgAttr = el.getAttribute('bgcolor');
                el.setAttribute('bgcolor', 'transparent');
              }
            }
          }
          if (el.style) {
            if (el.style.color && !el.dataset.adyOrigColor) {
              const parsed = parseCssColor(el.style.color);
              if (parsed) {
                const lum = (0.2126 * parsed.r + 0.7152 * parsed.g + 0.0722 * parsed.b) / 255;
                const spread = Math.max(parsed.r, parsed.g, parsed.b) - Math.min(parsed.r, parsed.g, parsed.b);
                if (lum < 0.34 && spread < 80) {
                  el.dataset.adyOrigColor = el.style.color;
                  el.style.setProperty('color', '#E7E8EA', 'important');
                } else if (lum < 0.28 && parsed.b > parsed.r + 40) {
                  el.dataset.adyOrigColor = el.style.color;
                  el.style.setProperty('color', '#60A5FA', 'important');
                }
              }
            }
            if (el.style.backgroundColor && !el.dataset.adyOrigBg) {
              const parsed = parseCssColor(el.style.backgroundColor);
              if (parsed && parsed.a > 0.5) {
                const lum = (0.2126 * parsed.r + 0.7152 * parsed.g + 0.0722 * parsed.b) / 255;
                if (lum > 0.85) {
                  el.dataset.adyOrigBg = el.style.backgroundColor;
                  el.style.setProperty('background-color', 'transparent', 'important');
                }
              }
            }
          }
        } else {
          if (el.dataset.adyOrigFontColor) {
            el.setAttribute('color', el.dataset.adyOrigFontColor);
            delete el.dataset.adyOrigFontColor;
          }
          if (el.dataset.adyOrigBgAttr) {
            el.setAttribute('bgcolor', el.dataset.adyOrigBgAttr);
            delete el.dataset.adyOrigBgAttr;
          }
          if (el.dataset.adyOrigColor) {
            el.style.setProperty('color', el.dataset.adyOrigColor);
            delete el.dataset.adyOrigColor;
          }
          if (el.dataset.adyOrigBg) {
            el.style.setProperty('background-color', el.dataset.adyOrigBg);
            delete el.dataset.adyOrigBg;
          }
        }
      });
    });
  }

  function decorateActionIcons() {
    const reloadButton = document.querySelector('#rl-sub-left .buttonReload');
    if (reloadButton) {
      reloadButton.removeAttribute('data-tooltip-join');
      reloadButton.removeAttribute('title');
      reloadButton.classList.add('ady-no-tooltip');
      if (!reloadButton.dataset.adyTooltipDisabled) {
        reloadButton.dataset.adyTooltipDisabled = 'true';
        reloadButton.addEventListener('mouseenter', () => {
          reloadButton.removeAttribute('title');
          reloadButton.removeAttribute('data-tooltip-join');
        });
      }
    }
    if (reloadButton && !reloadButton.querySelector('i')) {
      const icon = document.createElement('i');
      icon.className = 'ady-reload-icon';
      reloadButton.appendChild(icon);
    }
    const reloadIcon = reloadButton?.querySelector('i');
    if (reloadIcon) {
      reloadIcon.className = 'ady-reload-icon';
      reloadIcon.removeAttribute('data-bind');
      reloadIcon.innerHTML = getActionIcon('reload');
      reloadIcon.style.setProperty('background', 'transparent', 'important');
      reloadIcon.style.setProperty('background-image', 'none', 'important');
    }
    document.querySelectorAll('#rl-sub-left > div > div.toolbar .btn, #rl-left .b-toolbar a, #rl-right .system-dropdown').forEach((button) => {
      const hint = button.getAttribute('title') || button.getAttribute('aria-label') || button.textContent.trim();
      const semantic = button.classList.contains('buttonReload') ? 'Обновить список писем'
        : button.classList.contains('buttonMore') ? 'Ещё действия'
        : button.classList.contains('buttonCompose') ? 'Новое письмо'
        : button.classList.contains('buttonContacts') ? 'Контакты'
        : button.classList.contains('buttonResize') ? 'Свернуть или развернуть панель' : hint;
      if (semantic && !button.getAttribute('aria-label')) button.setAttribute('aria-label', semantic);
      button.removeAttribute('title');
      button.removeAttribute('data-tooltip');
      button.removeAttribute('data-tooltip-join');
    });
    const overflowIconMap = new Map(adaptiveActionDefs.map((def) => [def.selector, def.icon]));
    document.querySelectorAll('ul[aria-labelledby="more-list-dropdown-id"] > .ady-overflow-item').forEach((item) => {
      const expected = overflowIconMap.get(item.dataset.actionSelector);
      if (!expected) return;
      const glyph = item.querySelector('.ady-menu-icon, i');
      if (!glyph) return;
      if (glyph.dataset.adyActionIcon !== expected) {
        glyph.dataset.adyActionIcon = expected;
        glyph.className = `ady-menu-icon ady-icon-replaced ${expected}`;
        glyph.innerHTML = getActionIcon(expected);
        glyph.style.setProperty('background', 'transparent', 'important');
        glyph.style.setProperty('background-image', 'none', 'important');
      }
    });
    const buttons = [
      ['#rl-sub-left .buttonReload i', 'reload'],
      ['#rl-sub-left > div > div.toolbar .buttonMove i.icon-folder', 'folderMove'],
      ['#rl-sub-left > div > div.toolbar .buttonMove i.icon-copy', 'folderMove'],
      ['#rl-sub-left > div > div.toolbar .button-archive i', 'archive'],
      ['#rl-sub-left > div > div.toolbar .button-spam i', 'spam'],
      ['#rl-sub-left > div > div.toolbar .button-not-spam i', 'check'],
      ['#rl-sub-left > div > div.toolbar .button-delete i', 'trash'],
      ['#rl-sub-left > div > div.toolbar .buttonMore i', 'more'],
      ['#rl-right .system-dropdown > i', 'user'],
      ['.b-compose .b-header-toolbar .button-send i', 'send'],
      ['.b-compose .b-header-toolbar .button-save i', 'save'],
      ['.b-compose .b-header-toolbar .button-delete i', 'trash'],
      ['.b-compose .b-header a.btn > i.icon-attachment', 'paperclip'],
    ];
    document.querySelectorAll('.b-compose .b-header a.btn > i.icon-attachment').forEach((icon) => {
      icon.classList.add('ady-paperclip-icon');
    });
    document.querySelectorAll('.modal.b-ask-content .modal-footer .btn.buttonYes i').forEach((icon) => {
      if (icon.dataset.adyAskIcon !== 'check' || !icon.querySelector('svg')) {
        icon.dataset.adyAskIcon = 'check';
        icon.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
      }
    });
    document.querySelectorAll('.modal.b-ask-content .modal-footer .btn.buttonNo i').forEach((icon) => {
      if (icon.dataset.adyAskIcon !== 'closeX' || !icon.querySelector('svg')) {
        icon.dataset.adyAskIcon = 'closeX';
        icon.innerHTML = getActionIcon('closeX');
      }
    });
    document.querySelectorAll('.modal.b-advanced-search-content .modal-footer .btn i').forEach((icon) => {
      if (icon.dataset.adySearchIcon !== 'search' || !icon.querySelector('svg')) {
        icon.dataset.adySearchIcon = 'search';
        icon.innerHTML = getActionIcon('search');
      }
    });
    document.querySelectorAll('#rl-sub-right .messageItemHeader button.close').forEach((btn) => {
      if (btn.dataset.adyCloseIcon !== 'closeX' || !btn.querySelector('svg')) {
        btn.dataset.adyCloseIcon = 'closeX';
        btn.innerHTML = getActionIcon('closeX');
        btn.title = btn.title || 'Закрыть письмо';
        btn.setAttribute('aria-label', 'Закрыть письмо');
      }
    });
    document.querySelectorAll('#rl-sub-right a.btn.buttonEdit i').forEach((icon) => {
      if (icon.dataset.adyEditIcon !== 'edit' || !icon.querySelector('svg')) {
        icon.dataset.adyEditIcon = 'edit';
        icon.innerHTML = getActionIcon('edit');
        icon.classList.add('ady-icon-replaced');
      }
    });
    document.querySelectorAll('#rl-sub-right .messageItemHeader .infoParent i').forEach((icon) => {
      if (icon.dataset.adyInfoIcon !== 'info' || !icon.querySelector('svg')) {
        icon.dataset.adyInfoIcon = 'info';
        icon.innerHTML = getActionIcon('info');
        icon.classList.add('ady-icon-replaced');
      }
    });
    document.querySelectorAll('#rl-sub-right .messageItemHeader .flagParent i').forEach((icon) => {
      if (icon.dataset.adyStarIcon !== 'star' || !icon.querySelector('svg')) {
        icon.dataset.adyStarIcon = 'star';
        icon.innerHTML = getActionIcon('star');
        icon.classList.add('ady-icon-replaced');
      }
    });
    [
      ['#rl-sub-right .message-fixed-button-toolbar a.buttonReply i', 'reply'],
      ['#rl-sub-right .message-fixed-button-toolbar a.buttonReplyAll i', 'replyAll'],
      ['#rl-sub-right .message-fixed-button-toolbar a.buttonForward i', 'forward']
    ].forEach(([sel, name]) => {
      document.querySelectorAll(sel).forEach((icon) => {
        if (icon.dataset.adyActionIcon !== name || !icon.querySelector('svg')) {
          icon.dataset.adyActionIcon = name;
          icon.innerHTML = getActionIcon(name);
          icon.classList.add('ady-icon-replaced');
        }
      });
    });
    document.querySelectorAll('#rl-sub-right .message-fixed-button-toolbar a.buttonMore').forEach((btn) => {
      if (!btn.querySelector('svg.ady-more-chevron')) {
        btn.insertAdjacentHTML('beforeend', getActionIcon('chevronDown').replace('ady-inline-icon', 'ady-inline-icon ady-more-chevron'));
      }
    });
    document.querySelectorAll('#rl-sub-left .second-toolbar .close-input-wrp a.close').forEach((btn) => {
      if (btn.dataset.adySearchClearIcon !== 'closeX' || !btn.querySelector('svg')) {
        btn.dataset.adySearchClearIcon = 'closeX';
        btn.innerHTML = getActionIcon('closeX');
        btn.title = 'Очистить поиск';
        btn.setAttribute('aria-label', 'Очистить поиск');
      }
    });
    document.querySelectorAll('#rl-sub-right .messageView .bodyParent, #rl-sub-right .messageView .b-text-part').forEach((el) => {
      const hasMedia = Boolean(el.querySelector('img, table, iframe, video, svg'));
      const text = (el.textContent || '').replace(/[\s\u00a0]+/g, '');
      el.classList.toggle('ady-empty-body', !hasMedia && text.length === 0);
    });
    updateReaderBodyThemeButton();
    adaptMessageBodiesForDarkTheme();
    document.querySelectorAll('#rl-sub-right .messageItemHeader .informationShort .date').forEach((el) => {
      el.childNodes.forEach((node) => {
        if (node.nodeType === 3) {
          const cleaned = node.nodeValue.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');
          if (cleaned !== node.nodeValue) node.nodeValue = cleaned;
        }
      });
    });
    document.querySelectorAll('#rl-sub-right .messageView .rlBlockquoteSwitcher').forEach((btn) => {
      if (btn.dataset.adyBqIcon !== '1' || !btn.querySelector('svg.ady-bq-ellipsis')) {
        btn.dataset.adyBqIcon = '1';
        btn.title = 'Показать / скрыть цитату';
        btn.setAttribute('aria-label', 'Показать / скрыть цитату');
        btn.innerHTML = '<svg class="ady-bq-ellipsis" viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="18" cy="12" r="1.8" fill="currentColor"/></svg>';
      }
    });
    // Modern Lucide icons for Address Book modal toolbar
    document.querySelectorAll('.modal.b-contacts-content .modal-header .close').forEach((btn) => {
      if (btn.dataset.adyContactsClose !== '1' || !btn.querySelector('svg')) {
        btn.dataset.adyContactsClose = '1';
        btn.innerHTML = getActionIcon('closeX');
        btn.title = 'Закрыть';
        btn.setAttribute('aria-label', 'Закрыть');
      }
    });
    const contactsIconMap = [
      ['.modal.b-contacts-content .modal-header .button-create-contact i', 'plus', '<path d="M12 5v14"/><path d="M5 12h14"/>'],
      ['.modal.b-contacts-content .modal-header .button-new-message i', 'mail', '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>'],
      ['.modal.b-contacts-content .modal-header .button-delete i', 'trash', '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>'],
      ['.modal.b-contacts-content .modal-header .buttonMore i', 'more', '<circle cx="6" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="1.6" fill="currentColor" stroke="none"/>']
    ];
    for (const [sel, key, path] of contactsIconMap) {
      document.querySelectorAll(sel).forEach((icon) => {
        if (icon.dataset.adyContactsIcon !== key || !icon.querySelector('svg')) {
          icon.dataset.adyContactsIcon = key;
          icon.innerHTML = `<svg class="ady-inline-icon" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
        }
      });
    }
    for (const [selector, iconName] of buttons) {
      const icon = document.querySelector(selector);
      if (!icon) continue;
      icon.querySelectorAll('svg.ady-inline-icon').forEach((svg, index) => { if (index > 0) svg.remove(); });
      icon.style.setProperty('background-image', 'none', 'important');
      icon.style.setProperty('background', 'transparent', 'important');
      if (icon.classList.contains('ady-icon-replaced')) continue;
      icon.innerHTML = getActionIcon(iconName);
      icon.classList.add('ady-icon-replaced');
    }

    updateFolderFooterIcons();
    document.querySelectorAll('#rl-sub-left > div > div.toolbar .btn').forEach((button) => {
      // Deduplicate only within each <i> wrapper so dual-icon buttons (.buttonMove)
      // keep both their visible icon-folder SVG and hidden icon-copy SVG.
      button.querySelectorAll('i').forEach((iconEl) => {
        iconEl.querySelectorAll('svg.ady-inline-icon').forEach((svg, index) => {
          if (index > 0) svg.remove();
        });
      });
    });

    document.querySelectorAll('#rl-right .g-ui-menu a.e-link.menuitem').forEach((link) => {
      link.childNodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE && /^[\s\u00a0]+$/.test(node.textContent || '')) {
          node.textContent = '';
        }
      });
    });

    document.querySelectorAll('#rl-right .g-ui-menu i').forEach((icon) => {
      if (icon.closest('li.ady-notify-toggle-item, li.ady-notify-sound-item, li.ady-theme-switcher-item')) return;
      const classes = icon.className;
      const inAccountItem = Boolean(icon.closest('a.account-item'));
      const iconName = (inAccountItem && classes.includes('icon-ok')) ? 'user'
        : classes.includes('icon-ok') ? 'check'
        : classes.includes('icon-cog') ? 'settings'
        : classes.includes('icon-user') ? 'user'
        : classes.includes('icon-plus') ? 'userAdd'
        : classes.includes('icon-help') ? 'help'
        : classes.includes('icon-laptop') ? 'laptop'
        : classes.includes('icon-mobile') ? 'mobile'
        : classes.includes('icon-power') ? 'logout'
        : 'more';

      // Re-apply even if this node was decorated before: older versions mapped
      // several semantic RainLoop icons to the generic ellipsis.
      icon.innerHTML = getActionIcon(iconName);
      icon.classList.add('ady-icon-replaced');
      icon.dataset.adyActionIcon = iconName;
      if (inAccountItem && classes.includes('icon-ok')) {
        icon.style.removeProperty('background');
        icon.style.setProperty('background-image', 'none', 'important');
      } else {
        icon.style.setProperty('background', 'transparent', 'important');
        icon.style.setProperty('background-image', 'none', 'important');
      }
    });
    // Message-view actions live in a separate dropdown, outside #rl-sub-left.
    // Identify actions by RainLoop's stable i18n keys, not their translated labels.
    const messageMenuIcons = {
      'MESSAGE/BUTTON_REPLY': 'reply',
      'MESSAGE/BUTTON_REPLY_ALL': 'replyAll',
      'MESSAGE/BUTTON_FORWARD': 'forward',
      'MESSAGE/BUTTON_EDIT_AS_NEW': 'edit',
      'MESSAGE/BUTTON_FORWARD_AS_ATTACHMENT': 'forwardAttachment',
      'MESSAGE/BUTTON_ARCHIVE': 'archive',
      'MESSAGE/BUTTON_SPAM': 'spam',
      'MESSAGE/BUTTON_NOT_SPAM': 'check',
      'MESSAGE/BUTTON_DELETE': 'trash',
      'MESSAGE/MENU_PRINT': 'print',
      'MESSAGE/BUTTON_IN_NEW_WINDOW': 'externalWindow',
      'MESSAGE/MENU_VIEW_ORIGINAL': 'sourceCode',
      'MESSAGE/MENU_DOWNLOAD_ORIGINAL': 'download',
    };
    document.querySelectorAll('ul[aria-labelledby="more-view-dropdown-id"] li.e-item a.e-link.menuitem').forEach((anchor) => {
      const key = anchor.querySelector('.i18n[data-i18n]')?.getAttribute('data-i18n');
      const iconName = messageMenuIcons[key];
      if (!iconName) return;

      const icon = anchor.querySelector('i');
      if (!icon) return;
      if (icon.dataset.adyActionIcon === iconName && icon.querySelector('svg.ady-inline-icon')) return;

      icon.className = 'ady-menu-icon ady-icon-replaced';
      icon.dataset.adyActionIcon = iconName;
      icon.innerHTML = getActionIcon(iconName);

      // RainLoop's template inserts NBSP separators; flex gap replaces them.
      anchor.childNodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) node.remove();
      });
    });

    document.querySelectorAll('#rl-sub-left .btn-group.dropdown ul li.e-item').forEach((item) => {
      // Adaptive proxy actions supply their own semantic icons. They must not
      // be overwritten by the legacy generic-menu decorator.
      if (item.classList.contains('ady-overflow-item')) return;
      const anchor = item.querySelector('a.e-link, a');
      if (!anchor) return;

      const itemBind = item.getAttribute('data-bind') || '';
      const anchorBind = anchor.getAttribute('data-bind') || '';
      const bind = `${itemBind} ${anchorBind}`.toLowerCase();
      const text = item.textContent.replace(/\s+/g, ' ').trim().toLocaleLowerCase('ru');

      let iconName = 'more';
      if (/listunsetseen/.test(bind) || text.includes('непрочитан')) iconName = 'mail';
      else if (/listsetallseen/.test(bind) || text.includes('все как прочитан')) iconName = 'checkCheck';
      else if (/listsetseen/.test(bind) || text.includes('прочитан')) iconName = 'mailOpen';
      else if (/listunsetflags/.test(bind) || text.includes('снять флаг') || text.includes('убрать звёзд')) {
        iconName = 'starOff';
        const labelEl = anchor.querySelector('.i18n');
        if (labelEl && labelEl.textContent.trim() !== 'Убрать звёздочку') labelEl.textContent = 'Убрать звёздочку';
      } else if (/listsetflags/.test(bind) || text.includes('флаг') || text.includes('звёзд')) {
        iconName = 'star';
        const labelEl = anchor.querySelector('.i18n');
        if (labelEl && labelEl.textContent.trim() !== 'Отметить звёздочкой') labelEl.textContent = 'Отметить звёздочкой';
      }
      else if (/forward/.test(bind) || text.includes('пересла')) iconName = 'forward';
      else if (/delete/.test(bind) || text.includes('удал')) iconName = 'trash';
      else if (/clear/.test(bind) || text.includes('очист')) iconName = 'fire';
      else if (/spam/.test(bind) || text.includes('спам')) iconName = 'spam';
      else if (/archive/.test(bind) || text.includes('архив')) iconName = 'archive';
      else if (/move/.test(bind) || text.includes('перенести') || text.includes('переместить')) iconName = 'folderMove';

      let icon = anchor.querySelector('i.ady-menu-icon, i');
      if (!icon) {
        icon = document.createElement('i');
        anchor.prepend(icon);
      }

      anchor.childNodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) node.remove();
      });

      icon.className = `ady-menu-icon ady-icon-replaced ${iconName}`;
      icon.innerHTML = getActionIcon(iconName);
      icon.style.setProperty('background', 'transparent', 'important');
      icon.style.setProperty('background-image', 'none', 'important');
    });
  }

  function syncComposeOptionToggles() {
    document.querySelectorAll('.b-compose').forEach((compose) => {
      const footer = compose.querySelector(':scope > .modal-header.b-header-toolbar');
      if (!footer) return;

      // Remove RainLoop's leading NBSP nodes inside text-only Send/Save buttons.
      footer.querySelectorAll('.button-send, .button-save').forEach((btn) => {
        btn.childNodes.forEach((node) => {
          if (node.nodeType === Node.TEXT_NODE && !node.textContent.replace(/\u00a0/g, '').trim()) {
            node.remove();
          }
        });
      });

      // Mirror "Копия", "Скрытая", "Отвечать на" right inside the Subject row like Mail.ru.
      const subjectCell = compose.querySelector('.b-header .g-ui-table .e-cell.e-value:has(> input[data-bind*="subject"])');
      const firstRow = compose.querySelector('.b-header .g-ui-table > .e-row:first-child');
      if (subjectCell && firstRow) {
        const linkDefs = [
          { label: 'Копия', rowSel: '.cc-row', bindKey: 'showCc' },
          { label: 'Скрытая', rowSel: '.bcc-row', bindKey: 'showBcc' },
          { label: 'Отвечать на', rowSel: '.reply-to-row', bindKey: 'showReplyTo' }
        ];
        let linksGroup = subjectCell.querySelector(':scope > .ady-compose-subject-links');
        if (!linksGroup) {
          linksGroup = document.createElement('div');
          linksGroup.className = 'ady-compose-subject-links';
          linkDefs.forEach((def) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'ady-compose-subject-link';
            btn.dataset.rowSel = def.rowSel;
            btn.textContent = def.label;
            btn.addEventListener('click', (event) => {
              event.preventDefault();
              event.stopPropagation();
              const nativeToggle = firstRow.querySelector(`[data-bind*="${def.bindKey}(true)"]`)
                || [...firstRow.querySelectorAll('span.g-ui-link, a')].find((el) => (el.getAttribute('data-bind') || '').includes(def.bindKey));
              nativeToggle?.click();
              requestAnimationFrame(() => syncComposeOptionToggles());
            });
            linksGroup.appendChild(btn);
          });
          subjectCell.appendChild(linksGroup);
        }
        linkDefs.forEach((def) => {
          const btn = linksGroup.querySelector(`[data-row-sel="${def.rowSel}"]`);
          const targetRow = compose.querySelector(`.b-header .g-ui-table > ${def.rowSel}`);
          if (btn && targetRow) {
            btn.classList.toggle('is-active', targetRow.style.display !== 'none' && targetRow.getClientRects().length > 0);
          }
        });
      }

      // Unify top-right window controls (−, ⤢, ×) with crisp Lucide SVGs.
      const minBtn = footer.querySelector('.minimize-custom');
      if (minBtn && !minBtn.querySelector('svg')) {
        minBtn.innerHTML = getActionIcon('minus');
        minBtn.setAttribute('aria-label', 'Свернуть');
        minBtn.title = 'Свернуть';
      }
      const closeBtn = footer.querySelector('.close-custom');
      if (closeBtn && !closeBtn.querySelector('svg')) {
        closeBtn.innerHTML = getActionIcon('closeX');
        closeBtn.setAttribute('aria-label', 'Закрыть');
        closeBtn.title = 'Закрыть';
      }
      let expandBtn = footer.querySelector(':scope > .ady-compose-expand-btn');
      if (!expandBtn) {
        expandBtn = document.createElement('button');
        expandBtn.type = 'button';
        expandBtn.className = 'ady-compose-expand-btn';
        expandBtn.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();
          const expanded = compose.classList.toggle('ady-compose-expanded');
          expandBtn.innerHTML = getActionIcon(expanded ? 'minimize2' : 'maximize2');
          const label = expanded ? 'Обычный размер' : 'На весь экран';
          expandBtn.title = label;
          expandBtn.setAttribute('aria-label', label);
          window.dispatchEvent(new Event('resize'));
        });
        footer.appendChild(expandBtn);
      }
      const isExpanded = compose.classList.contains('ady-compose-expanded');
      if (!expandBtn.querySelector('svg')) {
        expandBtn.innerHTML = getActionIcon(isExpanded ? 'minimize2' : 'maximize2');
      }
      const expandLabel = isExpanded ? 'Обычный размер' : 'На весь экран';
      expandBtn.title = expandLabel;
      expandBtn.setAttribute('aria-label', expandLabel);
      const defs = [
        { bind: 'markAsImportant', title: 'Отметить как важное', icon: 'alertCircle' },
        { bind: 'requestReadReceipt', title: 'Запрос о прочтении письма', icon: 'mailCheck' },
        { bind: 'requestDsn', title: 'Запросить уведомление о доставке', icon: 'bell' }
      ];
      let group = footer.querySelector(':scope > .ady-compose-option-toggles');
      if (!group) {
        group = document.createElement('div');
        group.className = 'ady-compose-option-toggles';
        const tplBtn = document.createElement('button');
        tplBtn.type = 'button';
        tplBtn.className = 'ady-compose-opt-btn ady-compose-tpl-btn';
        tplBtn.title = 'Шаблоны писем';
        tplBtn.setAttribute('aria-label', 'Шаблоны писем');
        tplBtn.innerHTML = getActionIcon('fileText');
        tplBtn.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();
          openTemplatesModal(compose);
        });
        group.appendChild(tplBtn);
        defs.forEach((def) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ady-compose-opt-btn';
          btn.dataset.optBind = def.bind;
          btn.title = def.title;
          btn.setAttribute('aria-label', def.title);
          btn.setAttribute('aria-pressed', 'false');
          btn.innerHTML = getActionIcon(def.icon);
          btn.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            const targetLi = compose.querySelector(`.b-header .dropdown-menu li[data-bind*="${def.bind}"]`);
            targetLi?.click();
            requestAnimationFrame(() => syncComposeOptionToggles());
          });
          group.appendChild(btn);
        });
        footer.appendChild(group);
      }
      defs.forEach((def) => {
        const btn = group.querySelector(`[data-opt-bind="${def.bind}"]`);
        const targetLi = compose.querySelector(`.b-header .dropdown-menu li[data-bind*="${def.bind}"]`);
        if (!btn || !targetLi) return;
        const checked = Boolean(
          targetLi.querySelector('.icon-checkbox-checked, .checkbox-checked, input:checked')
        );
        btn.classList.toggle('is-active', checked);
        btn.setAttribute('aria-pressed', checked ? 'true' : 'false');
      });
    });
  }

  const DEFAULT_TEMPLATES = [
    {
      id: 'tpl-report-request',
      name: 'Запрос отчёта',
      to: '',
      subject: 'Запрос информации / отчёта',
      body: 'Добрый день!\n\nПросим направить актуальные сведения в срок до ___.___.202__ г.\n\nС уважением,'
    },
    {
      id: 'tpl-received',
      name: 'Подтверждение получения',
      to: '',
      subject: 'Материалы получены',
      body: 'Добрый день!\n\nСпасибо, материалы получены и приняты в работу.\n\nС уважением,'
    }
  ];

  function loadMailTemplates() {
    try {
      const raw = GM_getValue(KEYS.templates, null);
      if (raw === null || raw === undefined) return DEFAULT_TEMPLATES.map((t) => ({ ...t }));
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return Array.isArray(parsed) ? parsed : DEFAULT_TEMPLATES.map((t) => ({ ...t }));
    } catch {
      return DEFAULT_TEMPLATES.map((t) => ({ ...t }));
    }
  }

  function saveMailTemplates(list) {
    try {
      GM_setValue(KEYS.templates, JSON.stringify(list));
    } catch (err) {
      console.warn('[AdygMail Renew] Не удалось сохранить шаблоны:', err);
    }
  }

  function plainTextToHtml(text) {
    const escaped = String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return escaped.replace(/\n/g, '<br>');
  }

  function insertTemplateIntoCompose(compose, tpl, mode = 'replace') {
    const targetCompose = compose && compose.isConnected ? compose : document.querySelector('.b-compose:not(.hide)');
    if (!targetCompose) return;

    if (tpl.subject) {
      const subjectInput = targetCompose.querySelector('input[data-bind*="subject"], .b-header input[type="text"]:not([readonly])');
      if (subjectInput) {
        if (mode === 'replace' || !subjectInput.value.trim()) {
          subjectInput.value = tpl.subject;
          subjectInput.dispatchEvent(new Event('input', { bubbles: true }));
          subjectInput.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    }

    if (tpl.to && tpl.to.trim()) {
      const recipients = tpl.to.split(/[,;]+/).map((s) => s.trim()).filter(Boolean);
      const toInput = targetCompose.querySelector('.inputosaurus-input input, input[data-bind*="to"]');
      if (toInput && recipients.length) {
        recipients.forEach((email) => {
          toInput.focus();
          toInput.value = email;
          toInput.dispatchEvent(new Event('input', { bubbles: true }));
          toInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
          toInput.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
          toInput.dispatchEvent(new Event('change', { bubbles: true }));
        });
      }
    }

    const html = plainTextToHtml(tpl.body || '');
    const pageWindow = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    const ck = pageWindow?.CKEDITOR;
    let inserted = false;
    if (ck?.instances) {
      const inst = Object.values(ck.instances).find((i) => i && i.element && targetCompose.contains(i.element.$))
        || Object.values(ck.instances)[0];
      if (inst) {
        if (mode === 'append') {
          const current = inst.getData() || '';
          inst.setData(current ? `${current}<br><br>${html}` : html);
        } else {
          inst.setData(html);
        }
        inst.fire?.('change');
        inserted = true;
      }
    }
    if (!inserted) {
      const editable = targetCompose.querySelector('[contenteditable="true"], .cke_editable');
      if (editable) {
        editable.innerHTML = mode === 'append' && editable.innerHTML.trim()
          ? `${editable.innerHTML}<br><br>${html}`
          : html;
        editable.dispatchEvent(new Event('input', { bubbles: true }));
        inserted = true;
      }
    }
    if (!inserted) {
      const textarea = targetCompose.querySelector('textarea');
      if (textarea) {
        textarea.value = mode === 'append' && textarea.value.trim()
          ? `${textarea.value}\n\n${tpl.body || ''}`
          : (tpl.body || '');
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        textarea.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  }

  function openTemplatesModal(compose) {
    let backdrop = document.querySelector('.ady-tpl-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.className = 'ady-tpl-backdrop';
      backdrop.innerHTML = `
        <div class="ady-tpl-modal" role="dialog" aria-modal="true" aria-label="Шаблоны писем">
          <div class="ady-tpl-head">
            <h3 class="ady-tpl-title">Шаблоны писем</h3>
            <button type="button" class="ady-tpl-close" aria-label="Закрыть">${getActionIcon('closeX')}</button>
          </div>
          <div class="ady-tpl-body">
            <div class="ady-tpl-side">
              <input type="text" class="ady-tpl-search" placeholder="Поиск шаблона…">
              <div class="ady-tpl-list"></div>
              <button type="button" class="ady-tpl-new-btn">+ Новый шаблон</button>
            </div>
            <div class="ady-tpl-editor">
              <label class="ady-tpl-field">
                <span class="ady-tpl-label">Название</span>
                <input type="text" class="ady-tpl-input" data-field="name" placeholder="Например: Запрос отчёта">
              </label>
              <label class="ady-tpl-field">
                <span class="ady-tpl-label">Получатели (необязательно, через запятую)</span>
                <input type="text" class="ady-tpl-input" data-field="to" placeholder="email1@..., email2@...">
              </label>
              <label class="ady-tpl-field">
                <span class="ady-tpl-label">Тема</span>
                <input type="text" class="ady-tpl-input" data-field="subject" placeholder="Тема письма">
              </label>
              <label class="ady-tpl-field grow">
                <span class="ady-tpl-label">Текст письма</span>
                <textarea class="ady-tpl-textarea" data-field="body" placeholder="Текст шаблона…"></textarea>
              </label>
              <div class="ady-tpl-actions">
                <button type="button" class="ady-tpl-btn primary" data-action="replace">Вставить</button>
                <button type="button" class="ady-tpl-btn" data-action="append">Добавить в конец</button>
                <button type="button" class="ady-tpl-btn" data-action="save">Сохранить</button>
                <button type="button" class="ady-tpl-btn danger" data-action="delete">Удалить</button>
              </div>
            </div>
          </div>
        </div>
      `;
      backdrop.addEventListener('click', (event) => {
        if (event.target === backdrop) backdrop.classList.remove('is-open');
      });
      backdrop.querySelector('.ady-tpl-close')?.addEventListener('click', () => {
        backdrop.classList.remove('is-open');
      });
      document.body.appendChild(backdrop);
    }

    backdrop._adyCompose = compose;
    let templates = loadMailTemplates();
    let selectedId = templates[0]?.id || null;

    const searchInput = backdrop.querySelector('.ady-tpl-search');
    const listEl = backdrop.querySelector('.ady-tpl-list');
    const fName = backdrop.querySelector('[data-field="name"]');
    const fTo = backdrop.querySelector('[data-field="to"]');
    const fSubject = backdrop.querySelector('[data-field="subject"]');
    const fBody = backdrop.querySelector('[data-field="body"]');

    const fillEditor = () => {
      const tpl = templates.find((t) => t.id === selectedId);
      fName.value = tpl?.name || '';
      fTo.value = tpl?.to || '';
      fSubject.value = tpl?.subject || '';
      fBody.value = tpl?.body || '';
    };

    const renderList = () => {
      const q = (searchInput.value || '').trim().toLowerCase();
      const filtered = q
        ? templates.filter((t) => `${t.name} ${t.subject} ${t.body}`.toLowerCase().includes(q))
        : templates;
      listEl.innerHTML = '';
      if (!filtered.length) {
        const empty = document.createElement('div');
        empty.className = 'ady-tpl-empty';
        empty.textContent = 'Шаблонов не найдено';
        listEl.appendChild(empty);
        return;
      }
      filtered.forEach((tpl) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = `ady-tpl-item${tpl.id === selectedId ? ' is-active' : ''}`;
        const n = document.createElement('span');
        n.className = 'ady-tpl-item-name';
        n.textContent = tpl.name || 'Без названия';
        const s = document.createElement('span');
        s.className = 'ady-tpl-item-sub';
        s.textContent = tpl.subject || tpl.body || 'Пустой шаблон';
        item.append(n, s);
        item.addEventListener('click', () => {
          selectedId = tpl.id;
          fillEditor();
          renderList();
        });
        listEl.appendChild(item);
      });
    };

    const saveCurrent = () => {
      const data = {
        name: fName.value.trim() || 'Новый шаблон',
        to: fTo.value.trim(),
        subject: fSubject.value.trim(),
        body: fBody.value
      };
      const idx = templates.findIndex((t) => t.id === selectedId);
      if (idx >= 0) {
        templates[idx] = { ...templates[idx], ...data };
      } else {
        const newTpl = { id: `tpl-${Date.now()}`, ...data };
        templates.unshift(newTpl);
        selectedId = newTpl.id;
      }
      saveMailTemplates(templates);
      renderList();
      return templates.find((t) => t.id === selectedId);
    };

    searchInput.oninput = renderList;
    backdrop.querySelector('.ady-tpl-new-btn').onclick = () => {
      const newTpl = { id: `tpl-${Date.now()}`, name: 'Новый шаблон', to: '', subject: '', body: '' };
      templates.unshift(newTpl);
      selectedId = newTpl.id;
      saveMailTemplates(templates);
      fillEditor();
      renderList();
      fName.focus();
      fName.select();
    };
    backdrop.querySelector('[data-action="save"]').onclick = () => {
      saveCurrent();
    };
    backdrop.querySelector('[data-action="delete"]').onclick = () => {
      if (!selectedId) return;
      templates = templates.filter((t) => t.id !== selectedId);
      selectedId = templates[0]?.id || null;
      saveMailTemplates(templates);
      fillEditor();
      renderList();
    };
    backdrop.querySelector('[data-action="replace"]').onclick = () => {
      const tpl = saveCurrent();
      if (tpl) insertTemplateIntoCompose(backdrop._adyCompose, tpl, 'replace');
      backdrop.classList.remove('is-open');
    };
    backdrop.querySelector('[data-action="append"]').onclick = () => {
      const tpl = saveCurrent();
      if (tpl) insertTemplateIntoCompose(backdrop._adyCompose, tpl, 'append');
      backdrop.classList.remove('is-open');
    };

    searchInput.value = '';
    fillEditor();
    renderList();
    backdrop.classList.add('is-open');
  }

  function isMessageItemChecked(item) {
    if (!item) return false;
    return item.classList.contains('checked')
      || Boolean(item.querySelector('.checkedParent .icon-checkbox-checked, .checkedParent input[type="checkbox"]:checked'));
  }

  function isViewingTrashFolder() {
    const hash = decodeURIComponent(location.hash || '').toLowerCase();
    const trash = String(storageApiState?.trashFolder || 'Trash').toLowerCase();
    return hash.includes('/mailbox/' + trash) || /\/mailbox\/(trash|deleted|корзин)/i.test(hash);
  }

  function getMessageListItems() {
    return [...document.querySelectorAll('#rl-sub-left .messageListItem')];
  }

  let lastCheckedMessageIndex = -1;
  let bulkBarRaf = 0;

  function ensureBulkBar() {
    let bar = document.querySelector('.ady-bulk-bar');
    if (bar) return bar;
    bar = document.createElement('div');
    bar.className = 'ady-bulk-bar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Групповые действия с письмами');
    bar.innerHTML = `
      <span class="ady-bulk-count">Выбрано: 0</span>
      <button type="button" class="ady-bulk-btn" data-bulk="seen" title="Отметить как прочитанные">${getActionIcon('mailOpen')}<span>Прочитано</span></button>
      <button type="button" class="ady-bulk-btn" data-bulk="unseen" title="Отметить как непрочитанные">${getActionIcon('mail')}<span>Не прочитано</span></button>
      <button type="button" class="ady-bulk-btn" data-bulk="move" title="Переместить в папку">${getActionIcon('folderMove')}<span>В папку</span></button>
      <button type="button" class="ady-bulk-btn danger" data-bulk="delete" title="В корзину">${getActionIcon('trash')}<span data-bulk-delete-label>В корзину</span></button>
      <span class="ady-bulk-sep" aria-hidden="true"></span>
      <button type="button" class="ady-bulk-btn" data-bulk="clear" title="Снять выделение">${getActionIcon('closeX')}</button>
    `;
    bar.addEventListener('click', (event) => {
      const btn = event.target.closest?.('.ady-bulk-btn');
      if (!btn) return;
      const action = btn.dataset.bulk;
      if (action === 'seen') {
        document.querySelector('#rl-sub-left .dropdown-menu a[data-bind*="listSetSeen"]')?.click();
      } else if (action === 'unseen') {
        document.querySelector('#rl-sub-left .dropdown-menu a[data-bind*="listUnsetSeen"]')?.click();
      } else if (action === 'move') {
        clickVisibleButton(['#rl-sub-left > div > div.toolbar .buttonMove:not(.disabled)']);
      } else if (action === 'delete') {
        clickVisibleButton([
          '#rl-sub-left > div > div.toolbar .btn[data-bind*="deleteCommand"]:not(.disabled)',
          '#rl-sub-left > div > div.toolbar .buttonDelete:not(.disabled)'
        ]);
      } else if (action === 'clear') {
        getMessageListItems().forEach((item) => {
          if (isMessageItemChecked(item)) {
            item.querySelector('.checkedParent')?.click();
          }
        });
        lastCheckedMessageIndex = -1;
      }
      scheduleBulkBarSync();
    });
    document.body.appendChild(bar);
    return bar;
  }

  function syncBulkBar() {
    bulkBarRaf = 0;
    // Inline Mail.ru bulk bar (.b-message-list-wrapper > .ady-bulk-bar) is managed by syncMailruMessageOpenState().
    syncMailruMessageOpenState();
  }

  function scheduleBulkBarSync() {
    if (bulkBarRaf) return;
    bulkBarRaf = requestAnimationFrame(syncBulkBar);
  }

  document.addEventListener('click', (event) => {
    if (!isRedesignRuntimeActive()) return;
    const checkboxArea = event.target.closest?.('#rl-sub-left .messageListItem .checkedParent');
    if (!checkboxArea) return;
    const item = checkboxArea.closest('.messageListItem');
    const items = getMessageListItems();
    const currentIndex = items.indexOf(item);
    if (currentIndex < 0) return;

    if (event.shiftKey && lastCheckedMessageIndex >= 0 && lastCheckedMessageIndex !== currentIndex && lastCheckedMessageIndex < items.length) {
      event.preventDefault();
      event.stopPropagation();
      const targetChecked = !isMessageItemChecked(item);
      const start = Math.min(lastCheckedMessageIndex, currentIndex);
      const end = Math.max(lastCheckedMessageIndex, currentIndex);
      for (let i = start; i <= end; i += 1) {
        const row = items[i];
        if (isMessageItemChecked(row) !== targetChecked) {
          row.querySelector('.checkedParent')?.click();
        }
      }
      lastCheckedMessageIndex = currentIndex;
    } else {
      lastCheckedMessageIndex = currentIndex;
    }
    scheduleBulkBarSync();
  }, true);

  document.addEventListener('click', (event) => {
    if (event.target.closest?.('a[data-bind*="listUnsetSeen"], [data-bulk="unseen"]')) {
      suppressNewMailNotifications(8000);
    }
  }, true);

  window.addEventListener('hashchange', scheduleBulkBarSync);
  window.setInterval(scheduleBulkBarSync, 600);

  // Desktop notifications + soft Web Audio chime for new unread emails
  const notifyState = {
    enabled: Boolean(GM_getValue(KEYS.notifyEnabled, false)),
    sound: Boolean(GM_getValue(KEYS.notifySound, true)),
    lastUnread: null,
    suppressUntil: 0,
    audioCtx: null
  };

  function suppressNewMailNotifications(ms = 8000) {
    notifyState.suppressUntil = Math.max(notifyState.suppressUntil || 0, Date.now() + ms);
  }

  function playGentleNotificationChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!notifyState.audioCtx) notifyState.audioCtx = new AudioCtx();
      const ctx = notifyState.audioCtx;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});

      const now = ctx.currentTime;
      // Soft two-note warm bell (E5 -> B5), subtle and unobtrusive
      const notes = [
        { freq: 659.25, start: 0, dur: 0.28, gain: 0.055 },
        { freq: 987.77, start: 0.11, dur: 0.36, gain: 0.045 }
      ];
      notes.forEach(({ freq, start, dur, gain }) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + start);
        g.gain.setValueAtTime(0.0001, now + start);
        g.gain.exponentialRampToValueAtTime(gain, now + start + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + start);
        osc.stop(now + start + dur + 0.02);
      });
    } catch {
      // Audio playback blocked or unavailable — fail silently
    }
  }

  function readInboxUnreadCount() {
    const inboxItem = document.querySelector('#rl-left .b-folders a[href*="/INBOX"], #rl-left .b-folders a[data-bind*="INBOX"]');
    const badge = inboxItem?.querySelector('.badge, .count, b');
    if (badge) {
      const n = parseInt((badge.textContent || '').replace(/\D+/g, ''), 10);
      if (Number.isFinite(n)) return n;
      if (!(badge.textContent || '').trim()) return 0;
    }
    const titleMatch = (document.title || '').match(/^\s*\((\d+)\)/);
    if (titleMatch) return parseInt(titleMatch[1], 10);
    return null;
  }

  function getLatestUnseenSnippet() {
    const row = document.querySelector('#rl-sub-left .messageListItem.unseen');
    if (!row) return '';
    const sender = (row.querySelector('.sender')?.textContent || '').trim();
    const subject = (row.querySelector('.subject')?.textContent || '').trim();
    return [sender, subject].filter(Boolean).join(' — ');
  }

  function showNewMailNotification(delta, totalUnread) {
    if (notifyState.sound) playGentleNotificationChime();
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    try {
      const title = delta === 1 ? 'Новое письмо' : `Новых писем: ${delta}`;
      const snippet = getLatestUnseenSnippet();
      const body = snippet || `Непрочитанных во «Входящих»: ${totalUnread}`;
      const note = new Notification(title, {
        body,
        tag: 'adygmail-new-mail',
        renotify: true,
        silent: true
      });
      note.onclick = () => {
        try { window.focus(); } catch {}
        if (!/\/mailbox\/INBOX/i.test(location.hash)) {
          location.hash = '#/mailbox/INBOX';
        }
        note.close();
      };
    } catch {
      // Ignore notification errors in restricted contexts
    }
  }

  function pollUnreadNotifications() {
    if (!isRedesignRuntimeActive()) return;
    const count = readInboxUnreadCount();
    if (count === null) return;
    if (notifyState.lastUnread === null) {
      notifyState.lastUnread = count;
      return;
    }
    if (count > notifyState.lastUnread && notifyState.enabled) {
      if (Date.now() >= (notifyState.suppressUntil || 0)) {
        showNewMailNotification(count - notifyState.lastUnread, count);
      }
    }
    notifyState.lastUnread = count;
  }

  function syncNotifyMenuItems() {
    const menu = document.querySelector('#rl-right .RL-SystemDropDown .g-ui-menu');
    if (!menu) return;
    let notifyLi = menu.querySelector('li.ady-notify-toggle-item');
    let soundLi = menu.querySelector('li.ady-notify-sound-item');

    if (!notifyLi) {
      const divider = document.createElement('li');
      divider.className = 'divider ady-notify-divider';
      divider.setAttribute('role', 'presentation');

      notifyLi = document.createElement('li');
      notifyLi.className = 'e-item ady-notify-toggle-item';
      notifyLi.setAttribute('role', 'presentation');
      notifyLi.innerHTML = `<a class="e-link menuitem" href="#" tabindex="-1"><i class="ady-icon-replaced" data-ady-action-icon="bell">${getActionIcon('bell')}</i><span>Уведомления</span><span class="ady-notify-pill" data-notify-state>Выкл</span></a>`;
      notifyLi.querySelector('a').addEventListener('click', async (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (!notifyState.enabled && typeof Notification !== 'undefined' && Notification.permission === 'default') {
          try { await Notification.requestPermission(); } catch {}
        }
        notifyState.enabled = !notifyState.enabled;
        GM_setValue(KEYS.notifyEnabled, notifyState.enabled);
        if (notifyState.enabled && notifyState.sound) playGentleNotificationChime();
        syncNotifyMenuItems();
      });

      soundLi = document.createElement('li');
      soundLi.className = 'e-item ady-notify-sound-item';
      soundLi.setAttribute('role', 'presentation');
      soundLi.innerHTML = `<a class="e-link menuitem" href="#" tabindex="-1"><i class="ady-icon-replaced" data-ady-sound-icon>${getActionIcon(notifyState.sound ? 'volume2' : 'volumeX')}</i><span>Звук писем</span><span class="ady-notify-pill" data-sound-state>Вкл</span></a>`;
      soundLi.querySelector('a').addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        notifyState.sound = !notifyState.sound;
        GM_setValue(KEYS.notifySound, notifyState.sound);
        if (notifyState.sound) playGentleNotificationChime();
        syncNotifyMenuItems();
      });

      menu.append(divider, notifyLi, soundLi);
    }

    let themeLi = menu.querySelector('li.ady-theme-switcher-item');
    if (!themeLi) {
      const tDivider = document.createElement('li');
      tDivider.className = 'divider ady-theme-divider';
      tDivider.setAttribute('role', 'presentation');

      themeLi = document.createElement('li');
      themeLi.className = 'ady-theme-switcher-item';
      themeLi.setAttribute('role', 'presentation');
      themeLi.innerHTML = `
        <div class="ady-theme-seg" role="group" aria-label="Тема оформления">
          <button type="button" class="ady-theme-seg-btn" data-theme-mode="light" title="Светлая тема">${getActionIcon('sun')}<span>Светлая</span></button>
          <button type="button" class="ady-theme-seg-btn" data-theme-mode="dark" title="Тёмная тема">${getActionIcon('moon')}<span>Тёмная</span></button>
          <button type="button" class="ady-theme-seg-btn" data-theme-mode="system" title="Как в системе">${getActionIcon('monitor')}<span>Авто</span></button>
        </div>
      `;
      themeLi.querySelectorAll('.ady-theme-seg-btn').forEach((btn) => {
        btn.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();
          const mode = btn.dataset.themeMode || 'light';
          state.theme = mode;
          GM_setValue(KEYS.theme, mode);
          applyState(false);
          syncNotifyMenuItems();
        });
      });
      menu.append(tDivider, themeLi);
    }
    themeLi.querySelectorAll('.ady-theme-seg-btn').forEach((btn) => {
      const isActive = btn.dataset.themeMode === state.theme;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    const nPill = notifyLi.querySelector('[data-notify-state]');
    if (nPill) {
      nPill.textContent = notifyState.enabled ? 'Вкл' : 'Выкл';
      nPill.classList.toggle('is-on', notifyState.enabled);
    }
    const sPill = soundLi?.querySelector('[data-sound-state]');
    if (sPill) {
      sPill.textContent = notifyState.sound ? 'Вкл' : 'Выкл';
      sPill.classList.toggle('is-on', notifyState.sound);
    }
    const sIcon = soundLi?.querySelector('[data-ady-sound-icon]');
    if (sIcon) {
      sIcon.innerHTML = getActionIcon(notifyState.sound ? 'volume2' : 'volumeX');
    }
  }

  window.setInterval(() => {
    pollUnreadNotifications();
    syncNotifyMenuItems();
  }, 3000);

  function startAutoRefresh() {
    if (autoRefreshTimer) return;
    autoRefreshTimer = window.setInterval(() => {
      if (!isRedesignRuntimeActive() || document.visibilityState !== 'visible') return;
      if (document.querySelector('#rl-center [contenteditable="true"]')) return;
      document.documentElement.classList.add('ady-auto-refreshing');
      // Ask RainLoop to reconcile the current route directly instead of sending
      // a separate MessageList POST whose response was previously discarded.
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      window.setTimeout(() => document.documentElement.classList.remove('ady-auto-refreshing'), 1200);
    }, 60000);
  }

  function getPaginator() {
    return document.querySelector('#rl-sub-left .e-pagenator');
  }

  function pageEntries(pager) {
    return [...pager.querySelectorAll('.e-page')].map((el) => {
      const text = el.textContent.trim();
      const title = el.getAttribute('title') || '';
      const number = Number(text) || Number(title);
      return { el, number: Number.isFinite(number) ? number : 0 };
    }).filter((entry) => entry.number > 0);
  }

  function decoratePaginator() {
    const pager = getPaginator();
    if (!pager) return;
    let prev = pager.querySelector('.ady-page-arrow[data-direction="prev"]');
    let next = pager.querySelector('.ady-page-arrow[data-direction="next"]');
    const go = (direction) => {
      if (infiniteScrollBusy) return;
      const entries = pageEntries(pager);
      const current = pager.querySelector('.e-page.current');
      const currentNumber = Number(current?.textContent.trim()) || 1;
      const wanted = currentNumber + direction;
      const target = entries.find((entry) => entry.number === wanted) || entries.find((entry) => direction > 0 ? entry.number > currentNumber : entry.number < currentNumber);
      if (target?.el) target.el.click();
    };
    if (!prev) {
      prev = document.createElement('button');
      prev.type = 'button';
      prev.className = 'ady-page-arrow';
      prev.dataset.direction = 'prev';
      prev.textContent = '‹';
      prev.setAttribute('aria-label', 'Предыдущая страница');
      prev.addEventListener('click', () => go(-1));
      pager.prepend(prev);
    }
    if (!next) {
      next = document.createElement('button');
      next.type = 'button';
      next.className = 'ady-page-arrow';
      next.dataset.direction = 'next';
      next.textContent = '›';
      next.setAttribute('aria-label', 'Следующая страница');
      next.addEventListener('click', () => go(1));
      pager.append(next);
    }
  }

  function getMessageListScrollTarget() {
    // RainLoop uses nanoScroller: .b-content is the outer clipped viewport and
    // .content.g-scrollbox is the element that actually scrolls and fires scroll events.
    return document.querySelector('#rl-sub-left .b-message-list-wrapper > .b-content > .content.g-scrollbox')
      || document.querySelector('#rl-sub-left .b-message-list-wrapper > .b-content > .content')
      || document.querySelector('#rl-sub-left .b-message-list-wrapper > .b-content');
  }

  function startInfiniteScroll() {
    const target = getMessageListScrollTarget();
    if (!target || target === infiniteScrollTarget) return;
    infiniteScrollTarget = target;
    target.addEventListener('scroll', () => {
      if (!isRedesignRuntimeActive()) return;
      if (infiniteListState.pending && target.scrollTop > 0) {
        infiniteListState.savedScrollTop = target.scrollTop;
        infiniteListState.savedAnchor = captureScrollAnchor(target);
      }
      if (infiniteScrollBusy || infiniteListState.pending || target.scrollHeight <= target.clientHeight) return;
      if (target.scrollTop + target.clientHeight < target.scrollHeight - 600) return;

      const step = Math.max(60, infiniteListState.baseLimit * 2);
      const nextLimit = infiniteListState.baseLimit + infiniteListState.extraLimit + step;
      const loadedAll = infiniteListState.lastTotal > 0 && infiniteListState.lastCount >= infiniteListState.lastTotal;
      if (loadedAll || infiniteListState.baseLimit + infiniteListState.extraLimit >= infiniteListState.maxLimit) return;

      const reloadBtn = document.querySelector('#rl-sub-left .buttonReload');
      if (!reloadBtn) return;

      infiniteScrollBusy = true;
      infiniteListState.pending = true;
      infiniteListState.savedScrollTop = target.scrollTop;
      infiniteListState.savedAnchor = captureScrollAnchor(target);
      document.documentElement.classList.add('ady-list-refreshing');
      infiniteListState.extraLimit = Math.min(
        infiniteListState.maxLimit - infiniteListState.baseLimit,
        nextLimit - infiniteListState.baseLimit
      );
      reloadBtn.click();
      updateListFooterStatus();

      window.setTimeout(() => {
        if (infiniteListState.pending) {
          infiniteListState.pending = false;
          infiniteListState.savedScrollTop = null;
          infiniteListState.savedAnchor = null;
          document.documentElement.classList.remove('ady-list-refreshing');
          updateListFooterStatus();
        }
        infiniteScrollBusy = false;
      }, 2500);
    }, { passive: true });
  }

  let isConnecting = false;

  function connect() {
    if (isConnecting) return;
    isConnecting = true;
    try {
      document.getElementById('ady-redesign-dock')?.remove();

      // Native settings and RainLoop mobile mode are strict no-touch zones.
      // Check before mailbox-only DOM guards because these views may reuse only
      // part of the desktop pane structure.
      if (suspendRedesignForNativeUi()) {
        lastAppliedStateKey = '';
        return;
      }

      const nextCenter = document.querySelector('#rl-center');
      const nextLeft = document.querySelector('#rl-left');
      const nextRight = document.querySelector('#rl-right');
      const nextSubLeft = document.querySelector('#rl-sub-left');
      const nextSubRight = document.querySelector('#rl-sub-right');
      if (!nextCenter || !nextLeft || !nextRight || !nextSubLeft || !nextSubRight) return;

      const changed = center !== nextCenter || left !== nextLeft || right !== nextRight || subLeft !== nextSubLeft || subRight !== nextSubRight;
      center = nextCenter;
      left = nextLeft;
      right = nextRight;
      subLeft = nextSubLeft;
      subRight = nextSubRight;

      if (changed || !captured) {
        [center, left, right, subLeft, subRight].forEach(rememberOriginal);
        captured = true;
      }
      if (!folderHandle?.isConnected || folderHandle.parentElement !== center) {
        folderHandle?.remove();
        folderHandle = createHandle('ady-folder-resizer', 'folder');
        center.appendChild(folderHandle);
      }
      if (!listHandle?.isConnected || listHandle.parentElement !== right) {
        listHandle?.remove();
        listHandle = createHandle('ady-list-resizer', 'list');
        right.appendChild(listHandle);
      }
      applyState(changed);
      installQuotaHook();
      updateQuotaPanel();
      normalizeSystemToolbar();
      normalizeComposeButton();
      normalizeSidebarActions();
      decorateToolbarButtons();
      decorateActionIcons();
      syncComposeOptionToggles();
      installAdaptiveMessageToolbar();
      decorateFolders();
      normalizeMessageListLayout();
      decorateAttachments();
      positionMessageButtons();
      decoratePaginator();
      updateListFooterStatus();
      startInfiniteScroll();
      installRecipientMenu();
      startAutoRefresh();
      syncLocalArchiveUi();
    syncAddressBookUi();
    syncComposeDraftGuard();
    syncMobileUi();
    } finally {
      // Discard mutations caused by our own DOM decorations to avoid feedback loops.
      observer?.takeRecords();
      isConnecting = false;
    }
  }

  // ---------- Local Email Archive (IndexedDB + StorageManager API) ----------
  const LOCAL_DB_NAME = 'AdygMailLocalArchive';
  const LOCAL_DB_VERSION = 1;
  const LOCAL_STORE_MESSAGES = 'messages';
  const LOCAL_STORE_ATTACHMENTS = 'attachments';

  const localArchiveState = {
    db: null,
    dbReady: null,
    mode: 'online', // 'online' | 'local'
    filter: 'all', // 'all' | 'attachments' | 'pinned' | 'deleted'
    folderFilter: '',
    searchQuery: '',
    selectedKey: null,
    lastOnlineMessage: null,
    estimate: { usage: 0, quota: 0, persisted: false },
    stats: { count: 0, deletedCount: 0, pinnedCount: 0 },
    toastTimer: null,
    settingsBound: false,
    sidebarBound: false,
    searchBound: false,
    refreshTimer: null
  };

  function getLocalConfig() {
    return {
      enabled: GM_getValue(KEYS.localEnabled, true) !== false,
      autoAttach: GM_getValue(KEYS.localAutoAttach, true) !== false,
      attachLimitMb: Math.max(0, Number(GM_getValue(KEYS.localAttachLimitMb, 15)) || 15),
      warnGb: Math.max(1, Number(GM_getValue(KEYS.localWarnGb, 10)) || 10)
    };
  }

  function showLocalToast(text) {
    let toast = document.querySelector('.ady-local-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'ady-local-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = text;
    toast.classList.add('is-open');
    clearTimeout(localArchiveState.toastTimer);
    localArchiveState.toastTimer = setTimeout(() => {
      toast.classList.remove('is-open');
    }, 2600);
  }

  function openLocalArchiveDb() {
    if (localArchiveState.db) return Promise.resolve(localArchiveState.db);
    if (localArchiveState.dbReady) return localArchiveState.dbReady;
    localArchiveState.dbReady = new Promise((resolve) => {
      try {
        const req = indexedDB.open(LOCAL_DB_NAME, LOCAL_DB_VERSION);
        req.onupgradeneeded = (ev) => {
          const db = ev.target.result;
          if (!db.objectStoreNames.contains(LOCAL_STORE_MESSAGES)) {
            const ms = db.createObjectStore(LOCAL_STORE_MESSAGES, { keyPath: 'messageKey' });
            ms.createIndex('folder', 'folder', { unique: false });
            ms.createIndex('dateTs', 'dateTs', { unique: false });
          }
          if (!db.objectStoreNames.contains(LOCAL_STORE_ATTACHMENTS)) {
            const as = db.createObjectStore(LOCAL_STORE_ATTACHMENTS, { keyPath: 'id' });
            as.createIndex('messageKey', 'messageKey', { unique: false });
          }
        };
        req.onsuccess = () => {
          localArchiveState.db = req.result;
          resolve(req.result);
        };
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
    return localArchiveState.dbReady;
  }

  function makeLocalMessageKey(result) {
    const folder = String(result.Folder || result.folder || '');
    const uid = String(result.Uid || result.uid || '');
    const mid = String(result.MessageId || result.messageId || '').trim();
    if (mid) return `mid:${mid}`;
    return `fu:${folder}:${uid}`;
  }

  function extractAddressList(arr) {
    if (!Array.isArray(arr)) return '';
    return arr.map((a) => {
      if (!a) return '';
      const name = sanitizeDisplaySenderText(a.DisplayName || a.Name || '');
      const email = String(a.Email || '');
      if (name && email) return `${name} <${email}>`;
      return email || name;
    }).filter(Boolean).join(', ');
  }

  function extractAddressText(obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return sanitizeDisplaySenderText(obj);
    if (Array.isArray(obj)) return extractAddressList(obj);
    const name = sanitizeDisplaySenderText(obj.DisplayName || obj.Name || '');
    const email = String(obj.Email || '');
    return name || email;
  }

  function formatLocalShortDate(tsSec) {
    if (!tsSec) return '';
    const d = new Date(Number(tsSec) * 1000);
    if (Number.isNaN(d.getTime())) return '';
    const now = new Date();
    const sameYear = d.getFullYear() === now.getFullYear();
    const sameDay = sameYear && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    if (sameDay) {
      return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('ru-RU', sameYear
      ? { day: 'numeric', month: 'short' }
      : { day: '2-digit', month: '2-digit', year: '2-digit' });
  }

  async function refreshLocalStorageEstimate() {
    try {
      if (navigator.storage?.estimate) {
        const est = await navigator.storage.estimate();
        localArchiveState.estimate.usage = Number(est.usage || 0);
        localArchiveState.estimate.quota = Number(est.quota || 0);
      }
      if (navigator.storage?.persisted) {
        localArchiveState.estimate.persisted = Boolean(await navigator.storage.persisted());
      }
    } catch (_) { /* ignore */ }
    const db = await openLocalArchiveDb();
    if (db) {
      await new Promise((resolve) => {
        try {
          const tx = db.transaction(LOCAL_STORE_MESSAGES, 'readonly');
          const req = tx.objectStore(LOCAL_STORE_MESSAGES).getAll();
          req.onsuccess = () => {
            const list = req.result || [];
            localArchiveState.stats.count = list.length;
            localArchiveState.stats.deletedCount = list.filter((m) => m.deletedOnServer).length;
            localArchiveState.stats.pinnedCount = list.filter((m) => m.pinned).length;
            resolve();
          };
          req.onerror = () => resolve();
        } catch (_) { resolve(); }
      });
    }
    updateLocalQuotaRow();
    updateModeSwitchBadges();
    updateLocalWarningBanner();
  }

  function getLocalWarnState() {
    const cfg = getLocalConfig();
    const usage = localArchiveState.estimate.usage || 0;
    const quota = localArchiveState.estimate.quota || 0;
    const warnBytes = cfg.warnGb * 1024 * 1024 * 1024;
    const pct = quota > 0 ? (usage / quota) * 100 : 0;
    const overGb = usage >= warnBytes;
    const overPct = quota > 0 && pct >= 80;
    const level = (overGb || pct >= 92) ? 'critical' : overPct ? 'warning' : 'normal';
    return { usage, quota, pct, overGb, overPct, level, warnGb: cfg.warnGb };
  }

  function scheduleLocalStatsRefresh() {
    clearTimeout(localArchiveState.refreshTimer);
    localArchiveState.refreshTimer = setTimeout(() => {
      refreshLocalStorageEstimate();
      if (localArchiveState.mode === 'local' && !localArchiveState.selectedKey) {
        renderLocalList();
      }
    }, 500);
  }

  async function requestLocalPersistence() {
    try {
      if (navigator.storage?.persist) {
        const granted = await navigator.storage.persist();
        localArchiveState.estimate.persisted = Boolean(granted);
        showLocalToast(granted
          ? 'Постоянное хранилище активировано'
          : 'Браузер не выдал постоянное хранилище (попробуйте позже)');
        updateLocalQuotaRow();
        updateLocalSettingsModalContent();
      }
    } catch (_) {
      showLocalToast('Не удалось запросить защиту хранилища');
    }
  }

  async function getLocalMessage(messageKey) {
    const db = await openLocalArchiveDb();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(LOCAL_STORE_MESSAGES, 'readonly');
        const req = tx.objectStore(LOCAL_STORE_MESSAGES).get(messageKey);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (_) { resolve(null); }
    });
  }

  async function putLocalMessage(record) {
    const db = await openLocalArchiveDb();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(LOCAL_STORE_MESSAGES, 'readwrite');
        tx.objectStore(LOCAL_STORE_MESSAGES).put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) { resolve(false); }
    });
  }

  async function saveLocalAttachmentBlob(record) {
    const db = await openLocalArchiveDb();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(LOCAL_STORE_ATTACHMENTS, 'readwrite');
        tx.objectStore(LOCAL_STORE_ATTACHMENTS).put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) { resolve(false); }
    });
  }

  async function getLocalAttachmentsForMessage(messageKey) {
    const db = await openLocalArchiveDb();
    if (!db) return [];
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(LOCAL_STORE_ATTACHMENTS, 'readonly');
        const idx = tx.objectStore(LOCAL_STORE_ATTACHMENTS).index('messageKey');
        const req = idx.getAll(messageKey);
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      } catch (_) { resolve([]); }
    });
  }

  async function deleteLocalMessage(messageKey) {
    const db = await openLocalArchiveDb();
    if (!db) return;
    await new Promise((resolve) => {
      try {
        const tx = db.transaction([LOCAL_STORE_MESSAGES, LOCAL_STORE_ATTACHMENTS], 'readwrite');
        tx.objectStore(LOCAL_STORE_MESSAGES).delete(messageKey);
        const attStore = tx.objectStore(LOCAL_STORE_ATTACHMENTS);
        const idx = attStore.index('messageKey');
        const req = idx.getAllKeys(messageKey);
        req.onsuccess = () => {
          (req.result || []).forEach((k) => attStore.delete(k));
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (_) { resolve(); }
    });
    scheduleLocalStatsRefresh();
  }

  function resolveAttachmentDownloadUrl(att) {
    const raw = att?.Download || att?.Link || att?.Actions?.download?.url || '';
    if (!raw) return '';
    try {
      return new URL(raw, location.origin).href;
    } catch (_) {
      return String(raw);
    }
  }

  async function saveMessageResultToLocalArchive(result, opts = {}) {
    const cfg = getLocalConfig();
    if (!opts.force && !cfg.enabled) return null;
    const folder = String(result.Folder || '');
    const uid = String(result.Uid || '');
    if (!folder || !uid) return null;

    const messageKey = makeLocalMessageKey(result);
    const existing = await getLocalMessage(messageKey);

    const rawAtts = Array.isArray(result.Attachments?.['@Collection'])
      ? result.Attachments['@Collection']
      : [];
    const attachmentsMeta = rawAtts.map((a, idx) => ({
      id: `${messageKey}::${idx}::${a.FileName || 'file'}`,
      name: String(a.FileName || `attachment-${idx + 1}`),
      mimeType: String(a.MimeType || 'application/octet-stream'),
      size: Number(a.EstimatedSize || 0),
      isInline: Boolean(a.IsInline),
      downloadUrl: resolveAttachmentDownloadUrl(a),
      saved: Boolean(existing?.attachmentsMeta?.find((e) => e.name === String(a.FileName || '') && e.saved))
    }));

    const record = {
      messageKey,
      messageId: String(result.MessageId || ''),
      folder,
      uid,
      hash: String(result.Hash || ''),
      subject: String(result.Subject || '(без темы)'),
      from: extractAddressText(result.From),
      fromFull: extractAddressList(result.From),
      to: extractAddressList(result.To),
      cc: extractAddressList(result.Cc),
      dateTs: Number(result.TimeStampInUTC || existing?.dateTs || Math.floor(Date.now() / 1000)),
      size: Number(result.Size || 0),
      html: String(result.Html || existing?.html || ''),
      text: String(result.Plain || existing?.text || ''),
      snippet: extractSnippetFromMessage(result) || existing?.snippet || '',
      savedAt: Date.now(),
      autoSaved: opts.pinned ? false : (existing ? existing.autoSaved : true),
      pinned: opts.pinned === true ? true : Boolean(existing?.pinned),
      deletedOnServer: false,
      attachmentCount: attachmentsMeta.filter((a) => !a.isInline).length,
      attachmentsSavedBytes: Number(existing?.attachmentsSavedBytes || 0),
      attachmentsMeta
    };

    await putLocalMessage(record);

    const nonInline = attachmentsMeta.filter((a) => !a.isInline && a.downloadUrl);
    const totalAttBytes = nonInline.reduce((sum, a) => sum + (a.size || 0), 0);
    const limitBytes = cfg.attachLimitMb * 1024 * 1024;
    const shouldDownload = opts.forceAllAttachments || (cfg.autoAttach && nonInline.length > 0 && totalAttBytes <= limitBytes);

    if (shouldDownload && nonInline.length > 0) {
      let savedBytes = 0;
      for (const meta of nonInline) {
        if (meta.saved && !opts.forceAllAttachments) {
          savedBytes += meta.size;
          continue;
        }
        try {
          const resp = await fetch(meta.downloadUrl, { credentials: 'include' });
          if (!resp.ok) continue;
          const blob = await resp.blob();
          await saveLocalAttachmentBlob({
            id: meta.id,
            messageKey,
            name: meta.name,
            mimeType: meta.mimeType || blob.type || 'application/octet-stream',
            size: blob.size || meta.size,
            blob
          });
          meta.saved = true;
          meta.size = blob.size || meta.size;
          savedBytes += meta.size;
        } catch (_) { /* ignore failed attachment fetch */ }
      }
      record.attachmentsSavedBytes = savedBytes;
      await putLocalMessage(record);
    }

    scheduleLocalStatsRefresh();
    return record;
  }

  function isSentFolderName(folder) {
    const f = String(folder || '').trim().toLowerCase();
    return f === 'sent' || f === 'sent items' || f === 'sent mail' || f.includes('отправлен') || f.endsWith('/sent');
  }

  function isMessageCurrentlyOpenedByUser(result) {
    if (!document.documentElement.classList.contains('ady-mail-message-open')) return false;
    const uid = String(result?.Uid || '');
    const hash = String(result?.Hash || '');
    if (!uid && !hash) return false;
    const activeRow = document.querySelector('#rl-sub-left .messageListItem.selected, #rl-sub-left .messageListItem.focused');
    if (!activeRow) return true;
    const meta = getItemSnippetMeta(activeRow);
    if (!meta) return true;
    return (uid && meta.uid === uid) || (hash && meta.hash === hash);
  }

  function handleLocalArchiveMessageResponse(result) {
    localArchiveState.lastOnlineMessage = result;
    updateOnlinePinButtonState();
    if (!getLocalConfig().enabled) return;
    if (localArchiveState.estimate.quota === 0) {
      requestAnimationFrame(() => refreshLocalStorageEstimate());
    }
    const isSent = isSentFolderName(result?.Folder);
    const isOpened = isMessageCurrentlyOpenedByUser(result);
    if (!isSent && !isOpened) return;
    saveMessageResultToLocalArchive(result, { pinned: false, forceAllAttachments: false });
  }

  async function handleLocalArchiveMessageListResponse(result) {
    if (!getLocalConfig().enabled) return;
    const folder = String(result.Folder || '');
    const items = Array.isArray(result['@Collection']) ? result['@Collection'] : [];
    if (!folder || items.length === 0) return;

    const presentUids = new Set();
    let minUid = Infinity;
    let maxUid = -Infinity;
    for (const item of items) {
      const uidNum = Number(item.Uid);
      if (Number.isFinite(uidNum)) {
        presentUids.add(String(item.Uid));
        if (uidNum < minUid) minUid = uidNum;
        if (uidNum > maxUid) maxUid = uidNum;
      }
    }
    if (!Number.isFinite(minUid) || !Number.isFinite(maxUid)) return;

    const db = await openLocalArchiveDb();
    if (!db) return;
    await new Promise((resolve) => {
      try {
        const tx = db.transaction(LOCAL_STORE_MESSAGES, 'readwrite');
        const idx = tx.objectStore(LOCAL_STORE_MESSAGES).index('folder');
        const req = idx.getAll(folder);
        req.onsuccess = () => {
          const rows = req.result || [];
          const store = tx.objectStore(LOCAL_STORE_MESSAGES);
          for (const row of rows) {
            const uidNum = Number(row.uid);
            if (!Number.isFinite(uidNum)) continue;
            if (uidNum >= minUid && uidNum <= maxUid) {
              const shouldMarkDeleted = !presentUids.has(String(row.uid));
              if (Boolean(row.deletedOnServer) !== shouldMarkDeleted) {
                row.deletedOnServer = shouldMarkDeleted;
                store.put(row);
              }
            }
          }
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (_) { resolve(); }
    });
    scheduleLocalStatsRefresh();
  }

  async function updateOnlinePinButtonState() {
    const btn = document.querySelector('#rl-sub-right .ady-mailru-reader-bar [data-ady-pin-online-btn="1"]');
    if (!btn) return;
    const msg = localArchiveState.lastOnlineMessage;
    if (!msg) {
      btn.classList.remove('is-ady-pinned');
      return;
    }
    const existing = await getLocalMessage(makeLocalMessageKey(msg));
    const pinned = Boolean(existing?.pinned);
    btn.classList.toggle('is-ady-pinned', pinned);
    btn.title = pinned
      ? 'Закреплено локально (нажмите, чтобы открепить)'
      : 'Сохранить и закрепить локально (со всеми вложениями)';
  }

  async function pinCurrentOnlineMessage() {
    const msg = localArchiveState.lastOnlineMessage;
    if (!msg) {
      showLocalToast('Откройте письмо, чтобы сохранить его локально');
      return;
    }
    const key = makeLocalMessageKey(msg);
    const existing = await getLocalMessage(key);
    if (existing?.pinned) {
      existing.pinned = false;
      await putLocalMessage(existing);
      updateOnlinePinButtonState();
      scheduleLocalStatsRefresh();
      showLocalToast('Откреплено от локального архива');
      return;
    }
    showLocalToast('Сохраняю письмо и вложения...');
    const saved = await saveMessageResultToLocalArchive(msg, {
      force: true,
      pinned: true,
      forceAllAttachments: true
    });
    updateOnlinePinButtonState();
    if (saved) {
      const attInfo = saved.attachmentsSavedBytes > 0
        ? ` · вложений ${formatQuotaBytes(saved.attachmentsSavedBytes)}`
        : '';
      showLocalToast(`Сохранено и закреплено локально${attInfo}`);
    }
  }

  function ensureLocalModeSwitch() {
    const toolbar = document.querySelector('#rl-sub-left .second-toolbar.ady-search-compact');
    if (!toolbar) return;
    let sw = toolbar.querySelector(':scope > .ady-mode-switch');
    if (!sw) {
      sw = document.createElement('div');
      sw.className = 'ady-mode-switch';
      sw.innerHTML = `
        <button type="button" class="ady-mode-btn is-active" data-ady-mode="online">Онлайн</button>
        <button type="button" class="ady-mode-btn" data-ady-mode="local">
          <span>Локально</span>
          <span class="ady-mode-dot" hidden title="Есть письма, удалённые на сервере"></span>
          <span class="ady-mode-warn" hidden title="Проверьте объём локального хранилища">
            <svg viewBox="0 0 24 24"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
          </span>
        </button>
      `;
      sw.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-ady-mode]');
        if (!btn) return;
        setArchiveMode(btn.dataset.adyMode);
      });
      toolbar.appendChild(sw);
    }
    sw.querySelectorAll('.ady-mode-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.adyMode === localArchiveState.mode);
    });
    updateModeSwitchBadges();
  }

  function updateModeSwitchBadges() {
    const sw = document.querySelector('.ady-mode-switch');
    if (!sw) return;
    const dot = sw.querySelector('.ady-mode-dot');
    const warn = sw.querySelector('.ady-mode-warn');
    if (dot) dot.hidden = localArchiveState.stats.deletedCount === 0;
    const ws = getLocalWarnState();
    if (warn) warn.hidden = !(ws.overGb || ws.overPct);
  }

  function setArchiveMode(mode) {
    localArchiveState.mode = mode === 'local' ? 'local' : 'online';
    document.documentElement.classList.toggle('ady-local-mode', localArchiveState.mode === 'local');
    ensureLocalModeSwitch();
    if (localArchiveState.mode === 'local') {
      ensureLocalOverlay();
      localArchiveState.selectedKey = null;
      closeLocalReader();
      refreshLocalStorageEstimate();
      renderLocalList();
    } else {
      closeLocalReader();
    }
  }

  function updateLocalQuotaRow() {
    const panel = document.querySelector('#rl-left > .ady-quota-panel');
    if (!panel) return;
    let localRow = panel.querySelector(':scope > .ady-quota-local');
    if (!localRow) {
      localRow = document.createElement('div');
      localRow.className = 'ady-quota-local';
      localRow.setAttribute('role', 'button');
      localRow.tabIndex = 0;
      localRow.title = 'Настройки локального архива писем';
      localRow.innerHTML = `
        <div class="ady-quota-local-header">
          <span class="ady-quota-local-label">Локально</span>
          <span class="ady-quota-local-value">0%</span>
        </div>
        <div class="ady-quota-local-track">
          <span class="ady-quota-local-fill"></span>
        </div>
        <div class="ady-quota-local-detail"></div>
      `;
      const openHandler = (e) => {
        e.stopPropagation();
        e.preventDefault();
        openLocalSettingsModal();
      };
      localRow.addEventListener('click', openHandler);
      localRow.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') openHandler(e);
      });
      panel.appendChild(localRow);
    }

    const ws = getLocalWarnState();
    localRow.dataset.level = ws.level;
    const valNode = localRow.querySelector('.ady-quota-local-value');
    const fillNode = localRow.querySelector('.ady-quota-local-fill');
    const detailNode = localRow.querySelector('.ady-quota-local-detail');
    const warnBytes = ws.warnGb * 1024 * 1024 * 1024;
    const pctNum = warnBytes > 0 ? Math.min(100, Math.max(0, (ws.usage / warnBytes) * 100)) : 0;
    const pctText = `${Math.round(pctNum)}%`;
    const detailText = `Занято ${formatQuotaBytes(ws.usage)} / ${ws.warnGb} ГБ`;
    if (valNode && valNode.textContent !== pctText) valNode.textContent = pctText;
    if (detailNode && detailNode.textContent !== detailText) detailNode.textContent = detailText;
    if (fillNode) {
      fillNode.style.width = `${pctNum.toFixed(1)}%`;
    }
    const tip = `Локально: ${formatQuotaBytes(ws.usage)} из ${ws.warnGb} ГБ. Писем: ${localArchiveState.stats.count}.`;
    if (localRow.title !== tip) localRow.title = tip;
  }

  function ensureLocalOverlay() {
    const right = document.querySelector('#rl-right');
    if (!right) return null;
    let overlay = right.querySelector(':scope > .ady-local-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'ady-local-overlay';
      overlay.innerHTML = `
        <div class="ady-local-warn-bar">
          <span class="ady-local-warn-text"></span>
          <button type="button" class="ady-local-warn-btn" data-ady-local-clean="1">Очистить старые</button>
        </div>
        <div class="ady-local-toolbar">
          <button type="button" class="ady-local-chip is-active" data-ady-local-filter="all">Все</button>
          <button type="button" class="ady-local-chip" data-ady-local-filter="attachments">С вложениями</button>
          <button type="button" class="ady-local-chip" data-ady-local-filter="pinned">Закреплённые</button>
          <button type="button" class="ady-local-chip" data-ady-local-filter="deleted">Нет на сервере</button>
          <span class="ady-local-toolbar-spacer"></span>
          <span class="ady-local-stats"></span>
          <button type="button" class="ady-local-gear-btn" data-ady-local-settings="1" title="Настройки локального архива">
            <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            <span>Настройки</span>
          </button>
        </div>
        <div class="ady-local-list"></div>
        <div class="ady-local-reader">
          <div class="ady-local-reader-bar">
            <button type="button" class="ady-local-reader-btn" data-ady-lr-back="1" title="Назад к списку (Backspace)">
              <svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg>
              <span>Назад</span>
            </button>
            <button type="button" class="ady-local-reader-btn" data-ady-lr-pin="1">
              <svg viewBox="0 0 24 24"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>
              <span data-ady-lr-pin-label="1">Закрепить</span>
            </button>
            <button type="button" class="ady-local-reader-btn" data-ady-lr-eml="1">
              <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              <span>Скачать .eml</span>
            </button>
            <span class="ady-local-toolbar-spacer"></span>
            <button type="button" class="ady-local-reader-btn is-danger" data-ady-lr-del="1">
              <svg viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>
              <span>Удалить из архива</span>
            </button>
          </div>
          <div class="ady-local-reader-scroll">
            <div class="ady-local-reader-card"></div>
          </div>
        </div>
      `;
      overlay.addEventListener('click', async (e) => {
        const chip = e.target.closest('[data-ady-local-filter]');
        if (chip) {
          localArchiveState.filter = chip.dataset.adyLocalFilter;
          overlay.querySelectorAll('.ady-local-chip').forEach((c) => {
            c.classList.toggle('is-active', c.dataset.adyLocalFilter === localArchiveState.filter);
          });
          renderLocalList();
          return;
        }
        if (e.target.closest('[data-ady-local-settings]')) {
          openLocalSettingsModal();
          return;
        }
        if (e.target.closest('[data-ady-local-clean]')) {
          await clearUnpinnedLocalMessages();
          return;
        }
        if (e.target.closest('[data-ady-lr-back]')) {
          closeLocalReader();
          return;
        }
        if (e.target.closest('[data-ady-lr-pin]') && localArchiveState.selectedKey) {
          const rec = await getLocalMessage(localArchiveState.selectedKey);
          if (rec) {
            rec.pinned = !rec.pinned;
            await putLocalMessage(rec);
            updateLocalReaderPinBtn(rec.pinned);
            scheduleLocalStatsRefresh();
            showLocalToast(rec.pinned ? 'Письмо закреплено' : 'Письмо откреплено');
          }
          return;
        }
        if (e.target.closest('[data-ady-lr-eml]') && localArchiveState.selectedKey) {
          await downloadLocalMessageEml(localArchiveState.selectedKey);
          return;
        }
        if (e.target.closest('[data-ady-lr-del]') && localArchiveState.selectedKey) {
          await deleteLocalMessage(localArchiveState.selectedKey);
          closeLocalReader();
          renderLocalList();
          showLocalToast('Удалено из локального архива');
          return;
        }
        const row = e.target.closest('.ady-local-row');
        if (row && row.dataset.key) {
          openLocalMessage(row.dataset.key);
        }
      });
      right.appendChild(overlay);
    }
    return overlay;
  }

  function updateLocalWarningBanner() {
    const bar = document.querySelector('.ady-local-warn-bar');
    if (!bar) return;
    const ws = getLocalWarnState();
    const show = ws.overGb || ws.overPct;
    bar.classList.toggle('is-visible', show);
    if (show) {
      const text = bar.querySelector('.ady-local-warn-text');
      if (text) {
        text.textContent = ws.overGb
          ? `Локальный архив занимает ${formatQuotaBytes(ws.usage)} (порог ${ws.warnGb} ГБ) — рекомендуется очистить старые незакреплённые письма.`
          : `Занято ${ws.pct.toFixed(0)}% квоты браузера (${formatQuotaBytes(ws.usage)} из ${formatQuotaBytes(ws.quota)}) — рекомендуется очистить старые письма.`;
      }
    }
  }

  async function renderLocalList() {
    const overlay = ensureLocalOverlay();
    if (!overlay) return;
    const listEl = overlay.querySelector('.ady-local-list');
    const statsEl = overlay.querySelector('.ady-local-stats');
    const db = await openLocalArchiveDb();
    if (!db) {
      listEl.innerHTML = '<div class="ady-local-empty">IndexedDB недоступна в этом браузере.</div>';
      return;
    }

    const rows = await new Promise((resolve) => {
      try {
        const tx = db.transaction(LOCAL_STORE_MESSAGES, 'readonly');
        const req = tx.objectStore(LOCAL_STORE_MESSAGES).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      } catch (_) { resolve([]); }
    });

    const q = (localArchiveState.searchQuery || '').trim().toLowerCase();
    const filtered = rows
      .filter((r) => {
        if (localArchiveState.folderFilter && r.folder !== localArchiveState.folderFilter) return false;
        if (localArchiveState.filter === 'attachments' && !(r.attachmentCount > 0)) return false;
        if (localArchiveState.filter === 'pinned' && !r.pinned) return false;
        if (localArchiveState.filter === 'deleted' && !r.deletedOnServer) return false;
        if (q) {
          const hay = `${r.subject || ''} ${r.from || ''} ${r.snippet || ''} ${r.text || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.dateTs || 0) - (a.dateTs || 0));

    if (statsEl) {
      const ws = getLocalWarnState();
      statsEl.textContent = `${filtered.length} пис. · ${formatQuotaBytes(ws.usage)} из ${ws.warnGb} ГБ`;
    }

    if (filtered.length === 0) {
      listEl.innerHTML = '<div class="ady-local-empty">В локальном архиве пока нет подходящих писем. Открытые письма сохраняются автоматически.</div>';
      return;
    }

    listEl.innerHTML = filtered.map((r) => {
      const hasAtt = r.attachmentCount > 0;
      const savedAtt = Array.isArray(r.attachmentsMeta) && r.attachmentsMeta.some((a) => !a.isInline && a.saved);
      const badge = r.deletedOnServer ? '<span class="ady-local-badge">Нет на сервере</span>' : '';
      const attIcon = hasAtt
        ? `<span class="ady-local-att-icon ${savedAtt ? 'is-saved' : ''}" title="${savedAtt ? 'Вложения сохранены локально' : 'Сохранены только метаданные вложений'}"><svg viewBox="0 0 24 24"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg></span>`
        : '';
      return `
        <div class="ady-local-row" data-key="${escapeStorageHtml(r.messageKey)}">
          <span class="ady-local-pin-icon ${r.pinned ? 'is-pinned' : ''}" title="${r.pinned ? 'Закреплено' : 'Автосохранение'}">
            <svg viewBox="0 0 24 24"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>
          </span>
          <span class="ady-local-sender">${escapeStorageHtml(r.from || 'Без отправителя')}</span>
          <span class="ady-local-subj-wrap">
            <span class="ady-local-subject">${escapeStorageHtml(r.subject || '(без темы)')}</span>
            ${r.snippet ? `<span class="ady-local-snippet">${escapeStorageHtml(r.snippet)}</span>` : ''}
          </span>
          ${badge}
          ${attIcon}
          <span class="ady-local-date">${escapeStorageHtml(formatLocalShortDate(r.dateTs))}</span>
        </div>
      `;
    }).join('');
  }

  function updateLocalReaderPinBtn(pinned) {
    const btn = document.querySelector('[data-ady-lr-pin]');
    const label = document.querySelector('[data-ady-lr-pin-label]');
    if (btn) btn.classList.toggle('is-pinned', Boolean(pinned));
    if (label) label.textContent = pinned ? 'Открепить' : 'Закрепить';
  }

  async function openLocalMessage(messageKey) {
    const overlay = ensureLocalOverlay();
    if (!overlay) return;
    const rec = await getLocalMessage(messageKey);
    if (!rec) return;
    localArchiveState.selectedKey = messageKey;
    const reader = overlay.querySelector('.ady-local-reader');
    const card = overlay.querySelector('.ady-local-reader-card');
    updateLocalReaderPinBtn(rec.pinned);

    const savedBlobs = await getLocalAttachmentsForMessage(messageKey);
    const blobMap = new Map(savedBlobs.map((b) => [b.id, b]));
    const nonInline = (rec.attachmentsMeta || []).filter((a) => !a.isInline);

    const attsHtml = nonInline.length
      ? `<div class="ady-local-reader-atts">${nonInline.map((a) => {
        const hasBlob = blobMap.has(a.id);
        return `<button type="button" class="ady-local-att-card ${hasBlob ? '' : 'is-missing'}" data-ady-att-id="${escapeStorageHtml(a.id)}" ${hasBlob ? '' : 'disabled title="Вложение не скачано локально"'}>
          <span>${escapeStorageHtml(a.name)}</span>
          <span style="opacity:.7">(${formatQuotaBytes(a.size || 0)}${hasBlob ? '' : ' · нет локально'})</span>
        </button>`;
      }).join('')}</div>`
      : '';

    const dt = rec.dateTs ? new Date(rec.dateTs * 1000).toLocaleString('ru-RU') : '—';
    const delBadge = rec.deletedOnServer ? ' <span class="ady-local-badge">Нет на сервере</span>' : '';

    card.innerHTML = `
      <h1 class="ady-local-reader-title">${escapeStorageHtml(rec.subject || '(без темы)')}${delBadge}</h1>
      <div class="ady-local-reader-meta">
        <div><strong>От:</strong> ${escapeStorageHtml(rec.fromFull || rec.from || '—')}</div>
        ${rec.to ? `<div><strong>Кому:</strong> ${escapeStorageHtml(rec.to)}</div>` : ''}
        ${rec.cc ? `<div><strong>Копия:</strong> ${escapeStorageHtml(rec.cc)}</div>` : ''}
        <div><strong>Дата:</strong> ${escapeStorageHtml(dt)} · <strong>Папка:</strong> ${escapeStorageHtml(translateStorageFolder(rec.folder || ''))}</div>
      </div>
      ${attsHtml}
      <div class="ady-local-reader-body"></div>
    `;

    card.querySelectorAll('[data-ady-att-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const entry = blobMap.get(btn.dataset.adyAttId);
        if (!entry?.blob) return;
        const url = URL.createObjectURL(entry.blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = entry.name || 'attachment';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      });
    });

    const bodyHost = card.querySelector('.ady-local-reader-body');
    if (rec.html && rec.html.trim()) {
      const isDark = document.documentElement.getAttribute('data-ady-theme') === 'dark' && !document.documentElement.classList.contains('ady-reader-force-light');
      const iframe = document.createElement('iframe');
      iframe.className = 'ady-local-reader-frame';
      iframe.setAttribute('sandbox', 'allow-same-origin');
      const frameCss = isDark
        ? 'html,body{color-scheme:dark;background:#2A2A2B;color:#E5E7EB;font-family:system-ui,-apple-system,sans-serif;padding:18px;margin:0;line-height:1.6;word-break:break-word;}a{color:#60A5FA;}blockquote{border-left:2px solid #4B5563;color:#A1A1AA;padding-left:12px;margin-left:0;}img{max-width:100%;height:auto;}'
        : 'body{font-family:system-ui,-apple-system,sans-serif;padding:18px;margin:0;color:#1f2430;line-height:1.6;word-break:break-word;}img{max-width:100%;height:auto;}';
      iframe.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><style>${frameCss}</style></head><body>${rec.html}</body></html>`;
      bodyHost.appendChild(iframe);
    } else {
      const pre = document.createElement('pre');
      pre.className = 'ady-local-reader-plain';
      pre.textContent = rec.text || '(Пустое сообщение)';
      bodyHost.appendChild(pre);
    }

    reader.classList.add('is-open');
  }

  function closeLocalReader() {
    localArchiveState.selectedKey = null;
    document.querySelector('.ady-local-reader')?.classList.remove('is-open');
  }

  async function downloadLocalMessageEml(messageKey) {
    const rec = await getLocalMessage(messageKey);
    if (!rec) return;
    const headers = [
      `Subject: ${rec.subject || ''}`,
      `From: ${rec.fromFull || rec.from || ''}`,
      rec.to ? `To: ${rec.to}` : '',
      rec.cc ? `Cc: ${rec.cc}` : '',
      rec.messageId ? `Message-ID: ${rec.messageId}` : '',
      `Date: ${new Date((rec.dateTs || Date.now() / 1000) * 1000).toUTCString()}`,
      'MIME-Version: 1.0',
      rec.html ? 'Content-Type: text/html; charset=utf-8' : 'Content-Type: text/plain; charset=utf-8',
      '',
      rec.html || rec.text || ''
    ].filter((l) => l !== '').join('\r\n');
    const blob = new Blob([headers], { type: 'message/rfc822;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(rec.subject || 'message').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 60)}.eml`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function clearUnpinnedLocalMessages() {
    const db = await openLocalArchiveDb();
    if (!db) return;
    const deletedCount = await new Promise((resolve) => {
      let count = 0;
      try {
        const tx = db.transaction([LOCAL_STORE_MESSAGES, LOCAL_STORE_ATTACHMENTS], 'readwrite');
        const ms = tx.objectStore(LOCAL_STORE_MESSAGES);
        const as = tx.objectStore(LOCAL_STORE_ATTACHMENTS);
        const idx = as.index('messageKey');
        const req = ms.getAll();
        req.onsuccess = () => {
          for (const row of (req.result || [])) {
            if (!row.pinned) {
              ms.delete(row.messageKey);
              const kr = idx.getAllKeys(row.messageKey);
              kr.onsuccess = () => (kr.result || []).forEach((k) => as.delete(k));
              count += 1;
            }
          }
        };
        tx.oncomplete = () => resolve(count);
        tx.onerror = () => resolve(0);
      } catch (_) { resolve(0); }
    });
    await refreshLocalStorageEstimate();
    if (localArchiveState.mode === 'local') renderLocalList();
    updateLocalSettingsModalContent();
    showLocalToast(`Очищено незакреплённых писем: ${deletedCount}`);
  }

  async function exportLocalArchiveJson() {
    const db = await openLocalArchiveDb();
    if (!db) return;
    const messages = await new Promise((resolve) => {
      try {
        const tx = db.transaction(LOCAL_STORE_MESSAGES, 'readonly');
        const req = tx.objectStore(LOCAL_STORE_MESSAGES).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      } catch (_) { resolve([]); }
    });
    const payload = JSON.stringify({ version: 1, exportedAt: Date.now(), messages });
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `adygmail-local-archive-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showLocalToast(`Экспортировано писем: ${messages.length}`);
  }

  async function importLocalArchiveJson(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed?.messages) ? parsed.messages : [];
      if (!list.length) {
        showLocalToast('Файл не содержит писем');
        return;
      }
      for (const rec of list) {
        if (rec && rec.messageKey) await putLocalMessage(rec);
      }
      await refreshLocalStorageEstimate();
      if (localArchiveState.mode === 'local') renderLocalList();
      updateLocalSettingsModalContent();
      showLocalToast(`Импортировано писем: ${list.length}`);
    } catch (_) {
      showLocalToast('Ошибка чтения файла архива');
    }
  }

  function ensureLocalSettingsModal() {
    let backdrop = document.querySelector('.ady-local-settings-backdrop');
    if (backdrop) return backdrop;
    backdrop = document.createElement('div');
    backdrop.className = 'ady-local-settings-backdrop';
    backdrop.innerHTML = `
      <div class="ady-local-settings-modal" role="dialog" aria-label="Локальный архив писем">
        <div class="ady-local-settings-header">
          <span>Локальный архив писем</span>
          <button type="button" class="ady-local-btn" data-ady-ls-close="1">Закрыть</button>
        </div>
        <div class="ady-local-settings-body">
          <div class="ady-local-settings-meter" data-ady-ls-meter="1"></div>
          <label class="ady-local-setting-row">
            <span>Сохранять открытые письма локально</span>
            <input type="checkbox" data-ady-ls-enabled="1">
          </label>
          <label class="ady-local-setting-row">
            <span>Автосохранять вложения (до лимита МБ)</span>
            <input type="checkbox" data-ady-ls-auto-att="1">
          </label>
          <label class="ady-local-setting-row">
            <span>Лимит автосохранения вложений, МБ</span>
            <input type="number" min="0" max="500" step="1" data-ady-ls-att-mb="1">
          </label>
          <label class="ady-local-setting-row">
            <span>Предупреждать при превышении, ГБ</span>
            <input type="number" min="1" max="500" step="1" data-ady-ls-warn-gb="1">
          </label>
          <div class="ady-local-setting-row">
            <span data-ady-ls-persist-status="1">Защита браузера: —</span>
            <button type="button" class="ady-local-btn" data-ady-ls-persist-btn="1">Запросить</button>
          </div>
        </div>
        <div class="ady-local-settings-footer">
          <button type="button" class="ady-local-btn is-danger" data-ady-ls-clean="1">Очистить незакреплённые</button>
          <button type="button" class="ady-local-btn" data-ady-ls-export="1">Экспорт JSON</button>
          <button type="button" class="ady-local-btn" data-ady-ls-import="1">Импорт JSON</button>
          <input type="file" accept="application/json" hidden data-ady-ls-file="1">
        </div>
      </div>
    `;
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target.closest('[data-ady-ls-close]')) {
        closeLocalSettingsModal();
        return;
      }
      if (e.target.closest('[data-ady-ls-persist-btn]')) {
        requestLocalPersistence();
        return;
      }
      if (e.target.closest('[data-ady-ls-clean]')) {
        clearUnpinnedLocalMessages();
        return;
      }
      if (e.target.closest('[data-ady-ls-export]')) {
        exportLocalArchiveJson();
        return;
      }
      if (e.target.closest('[data-ady-ls-import]')) {
        backdrop.querySelector('[data-ady-ls-file]')?.click();
      }
    });
    backdrop.querySelector('[data-ady-ls-enabled]')?.addEventListener('change', (e) => {
      GM_setValue(KEYS.localEnabled, Boolean(e.target.checked));
    });
    backdrop.querySelector('[data-ady-ls-auto-att]')?.addEventListener('change', (e) => {
      GM_setValue(KEYS.localAutoAttach, Boolean(e.target.checked));
    });
    backdrop.querySelector('[data-ady-ls-att-mb]')?.addEventListener('change', (e) => {
      GM_setValue(KEYS.localAttachLimitMb, Math.max(0, Number(e.target.value) || 0));
    });
    backdrop.querySelector('[data-ady-ls-warn-gb]')?.addEventListener('change', (e) => {
      GM_setValue(KEYS.localWarnGb, Math.max(1, Number(e.target.value) || 10));
      updateLocalWarningBanner();
      updateModeSwitchBadges();
      updateLocalQuotaRow();
    });
    backdrop.querySelector('[data-ady-ls-file]')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) importLocalArchiveJson(file);
      e.target.value = '';
    });
    document.body.appendChild(backdrop);
    return backdrop;
  }

  function updateLocalSettingsModalContent() {
    const backdrop = document.querySelector('.ady-local-settings-backdrop');
    if (!backdrop) return;
    const cfg = getLocalConfig();
    const ws = getLocalWarnState();
    backdrop.querySelector('[data-ady-ls-enabled]').checked = cfg.enabled;
    backdrop.querySelector('[data-ady-ls-auto-att]').checked = cfg.autoAttach;
    backdrop.querySelector('[data-ady-ls-att-mb]').value = String(cfg.attachLimitMb);
    backdrop.querySelector('[data-ady-ls-warn-gb]').value = String(cfg.warnGb);
    const meter = backdrop.querySelector('[data-ady-ls-meter]');
    if (meter) {
      meter.innerHTML = `
        <div>Занято: <strong>${escapeStorageHtml(formatQuotaBytes(ws.usage))}</strong> из ${ws.warnGb} ГБ</div>
        <div style="opacity:.82;margin-top:2px">Писем: ${localArchiveState.stats.count} · закреплено: ${localArchiveState.stats.pinnedCount} · нет на сервере: ${localArchiveState.stats.deletedCount}</div>
      `;
    }
    const pStatus = backdrop.querySelector('[data-ady-ls-persist-status]');
    const pBtn = backdrop.querySelector('[data-ady-ls-persist-btn]');
    if (pStatus) {
      pStatus.textContent = localArchiveState.estimate.persisted
        ? 'Защита браузера: постоянное хранилище активно'
        : 'Защита браузера: не подтверждена (данные могут удалиться при нехватке места)';
    }
    if (pBtn) pBtn.hidden = Boolean(localArchiveState.estimate.persisted);
  }

  async function openLocalSettingsModal() {
    const backdrop = ensureLocalSettingsModal();
    backdrop.classList.add('is-open');
    await refreshLocalStorageEstimate();
    updateLocalSettingsModalContent();
  }

  function closeLocalSettingsModal() {
    document.querySelector('.ady-local-settings-backdrop')?.classList.remove('is-open');
  }

  function bindLocalArchiveInteractions() {
    if (!localArchiveState.sidebarBound) {
      localArchiveState.sidebarBound = true;
      document.addEventListener('click', (e) => {
        if (localArchiveState.mode !== 'local') return;
        const folderItem = e.target.closest('#rl-left .b-folders .e-item');
        if (!folderItem) return;
        const ctx = unsafeWindow.ko?.dataFor?.(folderItem);
        const rawName = typeof ctx?.fullNameRaw === 'string'
          ? ctx.fullNameRaw
          : (typeof ctx?.fullNameRaw === 'function' ? ctx.fullNameRaw() : '');
        localArchiveState.folderFilter = String(rawName || '');
        closeLocalReader();
        renderLocalList();
      }, true);
    }
    if (!localArchiveState.searchBound) {
      localArchiveState.searchBound = true;
      document.addEventListener('input', (e) => {
        if (localArchiveState.mode !== 'local') return;
        if (!e.target?.matches?.('input.inputSearch')) return;
        localArchiveState.searchQuery = String(e.target.value || '');
        renderLocalList();
      }, true);
    }
  }

  function syncLocalArchiveUi() {
    ensureLocalModeSwitch();
    updateLocalQuotaRow();
    bindLocalArchiveInteractions();
    if (localArchiveState.estimate.quota === 0 && !localArchiveState.refreshTimer) {
      scheduleLocalStatsRefresh();
    }
  }

  // ===== Modern Native Address Book (v4.7.0) =====
  const AB_DB_NAME = 'AdygMailContactsCache';
  const AB_DB_VERSION = 1;
  const AB_STORE = 'contacts';
  const AB_AVATAR_COLORS = ['#6366F1', '#3B82F6', '#0EA5E9', '#14B8A6', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#8B5CF6'];

  const abState = {
    dbPromise: null,
    contacts: [],
    selectedEmail: '',
    filter: 'all',
    query: '',
    mode: 'detail', // 'detail' | 'cleanup' | 'create'
    syncing: false,
    allowNativeOnce: false,
    clickBound: false,
    keyBound: false,
    historySeq: 0
  };

  function openAbDb() {
    if (abState.dbPromise) return abState.dbPromise;
    abState.dbPromise = new Promise((resolve, reject) => {
      try {
        const req = indexedDB.open(AB_DB_NAME, AB_DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(AB_STORE)) {
            db.createObjectStore(AB_STORE, { keyPath: 'email' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      } catch (err) {
        reject(err);
      }
    });
    return abState.dbPromise;
  }

  async function abGetAll() {
    const db = await openAbDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(AB_STORE, 'readonly');
      const req = tx.objectStore(AB_STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });
  }

  async function abPut(record) {
    if (!record?.email) return;
    const norm = {
      email: String(record.email).trim().toLowerCase(),
      name: String(record.name || '').trim(),
      org: String(record.org || '').trim(),
      phone: String(record.phone || '').trim(),
      notes: String(record.notes || '').trim(),
      tags: Array.isArray(record.tags) ? [...new Set(record.tags.map((t) => String(t || '').trim()).filter(Boolean))] : [],
      pinned: Boolean(record.pinned),
      updatedAt: Number(record.updatedAt || Date.now())
    };
    const db = await openAbDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(AB_STORE, 'readwrite');
      tx.objectStore(AB_STORE).put(norm);
      tx.oncomplete = () => resolve(norm);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function abDelete(email) {
    const key = String(email || '').trim().toLowerCase();
    if (!key) return;
    const db = await openAbDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(AB_STORE, 'readwrite');
      tx.objectStore(AB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  function abHashColor(str) {
    let h = 0;
    const s = String(str || '');
    for (let i = 0; i < s.length; i += 1) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return AB_AVATAR_COLORS[Math.abs(h) % AB_AVATAR_COLORS.length];
  }

  function abInitials(name, email) {
    const clean = String(name || '').replace(/["'«»()\[\]]/g, ' ').trim();
    if (clean) {
      const parts = clean.split(/\s+/).filter(Boolean);
      if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
      return clean.slice(0, 2).toUpperCase();
    }
    const local = String(email || '').split('@')[0] || '?';
    return local.replace(/[^a-zA-Zа-яА-ЯёЁ0-9]/g, '').slice(0, 2).toUpperCase() || '?';
  }

  function abNormalizeContact(raw) {
    const email = String(raw?.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) return null;
    return {
      email,
      name: String(raw?.name || '').trim(),
      org: String(raw?.org || '').trim(),
      phone: String(raw?.phone || '').trim(),
      notes: String(raw?.notes || '').trim(),
      tags: Array.isArray(raw?.tags) ? [...new Set(raw.tags.map((t) => String(t || '').trim()).filter(Boolean))] : [],
      pinned: Boolean(raw?.pinned),
      updatedAt: Number(raw?.updatedAt || Date.now())
    };
  }

  function abMergeContact(existing, incoming) {
    if (!existing) return incoming;
    return {
      email: existing.email,
      name: existing.name || incoming.name || '',
      org: existing.org || incoming.org || '',
      phone: existing.phone || incoming.phone || '',
      notes: existing.notes || incoming.notes || '',
      tags: [...new Set([...(existing.tags || []), ...(incoming.tags || [])])],
      pinned: Boolean(existing.pinned || incoming.pinned),
      updatedAt: Math.max(Number(existing.updatedAt || 0), Number(incoming.updatedAt || 0), Date.now())
    };
  }

  async function abLoadAndSeed() {
    const stored = await abGetAll().catch(() => []);
    const map = new Map();
    for (const c of stored) {
      const norm = abNormalizeContact(c);
      if (norm) map.set(norm.email, norm);
    }
    // Seed from captured RainLoop recipients cache without overwriting user edits
    for (const r of (Array.isArray(availableRecipients) ? availableRecipients : [])) {
      const norm = abNormalizeContact({ email: r?.address || r?.email, name: r?.name || '' });
      if (!norm) continue;
      if (!map.has(norm.email)) {
        map.set(norm.email, norm);
        await abPut(norm).catch(() => {});
      } else if (!map.get(norm.email).name && norm.name) {
        const merged = abMergeContact(map.get(norm.email), norm);
        map.set(norm.email, merged);
        await abPut(merged).catch(() => {});
      }
    }
    abState.contacts = [...map.values()].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      const an = (a.name || a.email).toLowerCase();
      const bn = (b.name || b.email).toLowerCase();
      return an.localeCompare(bn, 'ru');
    });
  }

  function abParseRainLoopContactsResponse(data) {
    const list = data?.Result?.List;
    if (!Array.isArray(list)) return { items: [], count: 0 };
    const items = [];
    for (const item of list) {
      if (!item || item['@Object'] !== 'Object/Contact') continue;
      let fullName = '';
      let firstName = '';
      let lastName = '';
      let phone = '';
      let org = '';
      let notes = '';
      const emails = [];
      for (const prop of (Array.isArray(item.Properties) ? item.Properties : [])) {
        const type = Number(prop?.Type);
        const value = String(prop?.Value || '').trim();
        if (!value) continue;
        if (type === 10) fullName = value;
        else if (type === 15) firstName = value;
        else if (type === 16) lastName = value;
        else if (type === 30 && value.includes('@')) emails.push(value);
        else if (type === 40 && !phone) phone = value;
        else if (type === 50 && !org) org = value;
        else if (type === 100 && !notes) notes = value;
      }
      const name = String(fullName || [firstName, lastName].filter(Boolean).join(' ')).trim();
      for (const em of emails) {
        items.push({ email: em, name, phone, org, notes });
      }
    }
    return { items, count: Number(data?.Result?.Count || list.length || 0) };
  }

  async function abSyncFromServer() {
    if (abState.syncing) return;
    if (!storageApiState.ajaxUrl || !storageApiState.xToken) {
      showLocalToast('Нет активной сессии AJAX — откройте классическую книгу один раз');
      return;
    }
    abState.syncing = true;
    const syncBtn = document.querySelector('.ady-ab-modal [data-ab-sync]');
    if (syncBtn) {
      syncBtn.disabled = true;
      syncBtn.textContent = 'Синхронизация…';
    }
    try {
      const existingMap = new Map(abState.contacts.map((c) => [c.email, c]));
      let offset = 0;
      const limit = 100;
      let total = 0;
      let fetched = 0;
      for (let page = 0; page < 25; page += 1) {
        const body = new URLSearchParams({
          Action: 'Contacts',
          Offset: String(offset),
          Limit: String(limit),
          Search: '',
          XToken: storageApiState.xToken
        }).toString();
        const resp = await fetch(storageApiState.ajaxUrl, {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
          body
        });
        if (!resp.ok) break;
        const json = await resp.json();
        const { items, count } = abParseRainLoopContactsResponse(json);
        if (count > total) total = count;
        for (const it of items) {
          const norm = abNormalizeContact(it);
          if (!norm) continue;
          const merged = abMergeContact(existingMap.get(norm.email), norm);
          existingMap.set(norm.email, merged);
          await abPut(merged).catch(() => {});
          fetched += 1;
        }
        const rawListLen = Array.isArray(json?.Result?.List) ? json.Result.List.length : 0;
        if (rawListLen < limit) break;
        offset += limit;
        if (total && offset >= total) break;
      }
      await abLoadAndSeed();
      abRender();
      showLocalToast(`Синхронизировано контактов: ${fetched || abState.contacts.length}`);
    } catch (err) {
      showLocalToast('Не удалось загрузить контакты с сервера');
    } finally {
      abState.syncing = false;
      if (syncBtn) {
        syncBtn.disabled = false;
        syncBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg><span>Обновить</span>';
      }
    }
  }

  function abGetAllTags() {
    const s = new Set();
    for (const c of abState.contacts) {
      for (const t of (c.tags || [])) s.add(t);
    }
    return [...s].sort((a, b) => a.localeCompare(b, 'ru'));
  }

  function abGetFilteredContacts() {
    const q = abState.query.trim().toLowerCase();
    return abState.contacts.filter((c) => {
      if (abState.filter === 'pinned' && !c.pinned) return false;
      if (abState.filter === 'gov' && !c.email.endsWith('@adygheya.gov.ru')) return false;
      if (abState.filter === 'external' && c.email.endsWith('@adygheya.gov.ru')) return false;
      if (abState.filter === 'unnamed' && c.name) return false;
      if (abState.filter.startsWith('tag:')) {
        const tag = abState.filter.slice(4);
        if (!(c.tags || []).includes(tag)) return false;
      }
      if (!q) return true;
      const hay = `${c.name} ${c.email} ${c.org} ${c.phone} ${c.notes} ${(c.tags || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function abFindDuplicatesAndUnnamed() {
    const dupGroups = [];
    const byLocal = new Map();
    for (const c of abState.contacts) {
      const key = c.email.trim().toLowerCase();
      const arr = byLocal.get(key) || [];
      arr.push(c);
      byLocal.set(key, arr);
    }
    for (const [key, arr] of byLocal.entries()) {
      if (arr.length > 1) dupGroups.push({ key, items: arr });
    }
    const unnamed = abState.contacts.filter((c) => !c.name);
    return { dupGroups, unnamed };
  }

  function abComposeTo(email) {
    const addr = String(email || '').trim();
    if (!addr) return;
    closeAddressBookModal();
    const composeBtn = document.querySelector('#rl-left .b-toolbar .buttonCompose');
    if (composeBtn) composeBtn.click();
    let tries = 0;
    const fill = () => {
      tries += 1;
      const toInput = document.querySelector('.b-compose .inputTo, .b-compose input[data-bind*="to"]');
      if (toInput) {
        toInput.focus();
        toInput.value = addr;
        toInput.dispatchEvent(new Event('input', { bubbles: true }));
        toInput.dispatchEvent(new Event('change', { bubbles: true }));
        toInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
        return;
      }
      if (tries < 15) setTimeout(fill, 120);
    };
    setTimeout(fill, 180);
  }

  function abCopyText(text, msg = 'Скопировано') {
    if (!text) return;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => showLocalToast(msg)).catch(() => {
        showLocalToast('Не удалось скопировать');
      });
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); showLocalToast(msg); } catch (_) {}
      ta.remove();
    }
  }

  async function abLoadContactHistory(email) {
    const needle = String(email || '').trim().toLowerCase();
    const results = [];
    if (!needle) return results;
    try {
      const db = await openLocalArchiveDb();
      const all = await new Promise((resolve) => {
        const tx = db.transaction(LOCAL_STORE_MESSAGES, 'readonly');
        const req = tx.objectStore(LOCAL_STORE_MESSAGES).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      });
      for (const m of all) {
        const fromStr = String(m.from || '').toLowerCase();
        const toStr = String(m.to || '').toLowerCase();
        if (fromStr.includes(needle) || toStr.includes(needle)) {
          results.push({
            source: 'local',
            key: m.messageKey,
            dir: fromStr.includes(needle) ? '←' : '→',
            subject: m.subject || '(Без темы)',
            dateTs: Number(m.dateTs || 0),
            dateLabel: m.dateLabel || (m.dateTs ? new Date(m.dateTs * 1000).toLocaleDateString('ru-RU') : '')
          });
        }
      }
    } catch (_) {}
    results.sort((a, b) => b.dateTs - a.dateTs);
    if (results.length < 5) {
      const seenSubj = new Set(results.map((r) => r.subject));
      document.querySelectorAll('#rl-sub-left .messageListItem').forEach((row) => {
        if (results.length >= 5) return;
        const txt = (row.textContent || '').toLowerCase();
        if (!txt.includes(needle)) return;
        const subj = (row.querySelector('.subjectParent .subject')?.textContent || '(Без темы)').trim();
        if (seenSubj.has(subj)) return;
        seenSubj.add(subj);
        results.push({
          source: 'dom',
          row,
          dir: '·',
          subject: subj,
          dateTs: 0,
          dateLabel: (row.querySelector('.dateParent .date')?.textContent || '').trim()
        });
      });
    }
    return results.slice(0, 5);
  }

  function abExportCsv() {
    const rows = [['Name', 'Email', 'Organization', 'Phone', 'Tags', 'Notes']];
    const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
    for (const c of abState.contacts) {
      rows.push([c.name, c.email, c.org, c.phone, (c.tags || []).join('; '), c.notes].map(esc));
    }
    const blob = new Blob(['\uFEFF' + rows.map((r) => r.join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `adygmail-contacts-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showLocalToast(`Экспортировано в CSV: ${abState.contacts.length}`);
  }

  function abExportVcf() {
    const lines = [];
    for (const c of abState.contacts) {
      lines.push('BEGIN:VCARD', 'VERSION:3.0');
      lines.push(`FN:${c.name || c.email}`);
      lines.push(`N:${c.name || ''};;;;`);
      lines.push(`EMAIL;TYPE=INTERNET:${c.email}`);
      if (c.phone) lines.push(`TEL:${c.phone}`);
      if (c.org) lines.push(`ORG:${c.org}`);
      if (c.notes) lines.push(`NOTE:${c.notes.replace(/\r?\n/g, '\\n')}`);
      if ((c.tags || []).length) lines.push(`CATEGORIES:${c.tags.join(',')}`);
      lines.push('END:VCARD');
    }
    const blob = new Blob([lines.join('\r\n')], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `adygmail-contacts-${new Date().toISOString().slice(0, 10)}.vcf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showLocalToast(`Экспортировано в vCard: ${abState.contacts.length}`);
  }

  async function abImportFile(file) {
    if (!file) return;
    const text = await file.text();
    const isVcf = /\.vcf$/i.test(file.name) || /BEGIN:VCARD/i.test(text);
    let imported = 0;
    const existingMap = new Map(abState.contacts.map((c) => [c.email, c]));

    if (isVcf) {
      const blocks = text.split(/BEGIN:VCARD/i).slice(1);
      for (const blk of blocks) {
        const getVal = (re) => (blk.match(re)?.[1] || '').trim();
        const email = getVal(/EMAIL[^:]*:([^\r\n]+)/i).toLowerCase();
        if (!email || !email.includes('@')) continue;
        const name = getVal(/^FN[^:]*:([^\r\n]+)/im);
        const phone = getVal(/^TEL[^:]*:([^\r\n]+)/im);
        const org = getVal(/^ORG[^:]*:([^\r\n]+)/im);
        const notes = getVal(/^NOTE[^:]*:([^\r\n]+)/im).replace(/\\n/g, '\n');
        const tagsRaw = getVal(/^CATEGORIES[^:]*:([^\r\n]+)/im);
        const tags = tagsRaw ? tagsRaw.split(',').map((t) => t.trim()).filter(Boolean) : [];
        const norm = abNormalizeContact({ email, name, phone, org, notes, tags });
        if (norm) {
          const merged = abMergeContact(existingMap.get(norm.email), norm);
          existingMap.set(norm.email, merged);
          await abPut(merged).catch(() => {});
          imported += 1;
        }
      }
    } else {
      const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
      const sep = (lines[0] || '').includes(';') ? ';' : ',';
      const splitLine = (ln) => ln.split(sep).map((s) => s.replace(/^"|"$/g, '').replace(/""/g, '"').trim());
      const startIdx = /email|mail|почта/i.test(lines[0] || '') ? 1 : 0;
      for (let i = startIdx; i < lines.length; i += 1) {
        const cols = splitLine(lines[i]);
        const emailCol = cols.find((c) => c.includes('@'));
        if (!emailCol) continue;
        const name = cols[0] && cols[0] !== emailCol ? cols[0] : '';
        const norm = abNormalizeContact({
          email: emailCol,
          name,
          org: cols[2] || '',
          phone: cols[3] || '',
          tags: (cols[4] || '').split(';').map((t) => t.trim()).filter(Boolean),
          notes: cols[5] || ''
        });
        if (norm) {
          const merged = abMergeContact(existingMap.get(norm.email), norm);
          existingMap.set(norm.email, merged);
          await abPut(merged).catch(() => {});
          imported += 1;
        }
      }
    }
    await abLoadAndSeed();
    abRender();
    showLocalToast(`Импортировано контактов: ${imported}`);
  }

  function ensureAddressBookModal() {
    let backdrop = document.querySelector('.ady-ab-backdrop');
    if (backdrop) return backdrop;
    backdrop = document.createElement('div');
    backdrop.className = 'ady-ab-backdrop';
    backdrop.innerHTML = `
      <div class="ady-ab-modal" role="dialog" aria-modal="true" aria-label="Адресная книга">
        <div class="ady-ab-header">
          <div class="ady-ab-title">
            <svg viewBox="0 0 24 24"><path d="M16 2v2"/><path d="M17.915 21a6 6 0 1 0-12 0"/><circle cx="12" cy="11" r="3"/><rect x="3" y="4" width="18" height="18" rx="2"/></svg>
            <span>Адресная книга</span>
          </div>
          <button type="button" class="ady-ab-btn is-primary" data-ab-new>
            <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
            <span>Контакт</span>
          </button>
          <button type="button" class="ady-ab-btn" data-ab-sync title="Загрузить все контакты с сервера в локальный кэш">
            <svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>
            <span>Обновить</span>
          </button>
          <button type="button" class="ady-ab-btn" data-ab-cleanup>
            <svg viewBox="0 0 24 24"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>
            <span>Очистка</span>
            <span class="ady-ab-badge" data-ab-cleanup-badge hidden>0</span>
          </button>
          <div class="ady-ab-spacer"></div>
          <div class="ady-ab-more-wrap">
            <button type="button" class="ady-ab-btn is-icon" data-ab-more title="Ещё действия (импорт, экспорт, классическое окно)">
              <svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="1.6" fill="currentColor" stroke="none"/></svg>
            </button>
            <div class="ady-ab-more-menu" data-ab-more-menu>
              <button type="button" data-ab-export-vcf>Экспорт в vCard (.vcf)</button>
              <button type="button" data-ab-export-csv>Экспорт в CSV (Excel)</button>
              <button type="button" data-ab-import>Импорт из VCF / CSV…</button>
              <button type="button" data-ab-copy-filtered>Скопировать email из фильтра</button>
              <button type="button" data-ab-classic>Открыть классическое окно</button>
            </div>
          </div>
          <button type="button" class="ady-ab-btn is-icon" data-ab-close title="Закрыть (Esc / Backspace)">
            <svg viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>
        <div class="ady-ab-body">
          <div class="ady-ab-left">
            <div class="ady-ab-search-wrap">
              <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              <input type="text" class="ady-ab-search" data-ab-search placeholder="Поиск по имени, email, тегу… (/)" />
            </div>
            <div class="ady-ab-chips" data-ab-chips></div>
            <div class="ady-ab-list" data-ab-list></div>
            <div class="ady-ab-left-footer">
              <span data-ab-count>0</span>
              <span>↑↓ выбор · Enter письмо</span>
            </div>
          </div>
          <div class="ady-ab-right" data-ab-right></div>
        </div>
        <input type="file" accept=".vcf,.csv,text/vcard,text/csv" data-ab-file hidden />
      </div>
    `;
    document.body.appendChild(backdrop);

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeAddressBookModal();
      const menu = backdrop.querySelector('[data-ab-more-menu]');
      if (menu?.classList.contains('is-open') && !e.target.closest('.ady-ab-more-wrap')) {
        menu.classList.remove('is-open');
      }
    });
    backdrop.querySelector('[data-ab-close]').addEventListener('click', closeAddressBookModal);
    backdrop.querySelector('[data-ab-sync]').addEventListener('click', () => abSyncFromServer());
    backdrop.querySelector('[data-ab-new]').addEventListener('click', () => {
      abState.mode = 'create';
      abRender();
    });
    backdrop.querySelector('[data-ab-cleanup]').addEventListener('click', () => {
      abState.mode = abState.mode === 'cleanup' ? 'detail' : 'cleanup';
      abRender();
    });
    backdrop.querySelector('[data-ab-more]').addEventListener('click', (e) => {
      e.stopPropagation();
      backdrop.querySelector('[data-ab-more-menu]').classList.toggle('is-open');
    });
    backdrop.querySelector('[data-ab-export-vcf]').addEventListener('click', () => {
      backdrop.querySelector('[data-ab-more-menu]').classList.remove('is-open');
      abExportVcf();
    });
    backdrop.querySelector('[data-ab-export-csv]').addEventListener('click', () => {
      backdrop.querySelector('[data-ab-more-menu]').classList.remove('is-open');
      abExportCsv();
    });
    backdrop.querySelector('[data-ab-import]').addEventListener('click', () => {
      backdrop.querySelector('[data-ab-more-menu]').classList.remove('is-open');
      backdrop.querySelector('[data-ab-file]').click();
    });
    backdrop.querySelector('[data-ab-copy-filtered]').addEventListener('click', () => {
      backdrop.querySelector('[data-ab-more-menu]').classList.remove('is-open');
      const list = abGetFilteredContacts().map((c) => c.email).join(', ');
      abCopyText(list, `Скопировано адресов: ${abGetFilteredContacts().length}`);
    });
    backdrop.querySelector('[data-ab-classic]').addEventListener('click', () => {
      backdrop.querySelector('[data-ab-more-menu]').classList.remove('is-open');
      closeAddressBookModal();
      abState.allowNativeOnce = true;
      document.querySelector('#rl-left .b-toolbar .buttonContacts')?.click();
    });
    backdrop.querySelector('[data-ab-file]').addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (f) abImportFile(f);
    });
    backdrop.querySelector('[data-ab-search]').addEventListener('input', (e) => {
      abState.query = String(e.target.value || '');
      abRenderList();
    });

    return backdrop;
  }

  function abRenderChips() {
    const chipsHost = document.querySelector('.ady-ab-modal [data-ab-chips]');
    if (!chipsHost) return;
    const base = [
      ['all', 'Все'],
      ['pinned', 'Закреплённые'],
      ['gov', '@adygheya.gov.ru'],
      ['external', 'Внешние'],
      ['unnamed', 'Без имени']
    ];
    for (const tag of abGetAllTags()) {
      base.push([`tag:${tag}`, `#${tag}`]);
    }
    chipsHost.innerHTML = base.map(([id, label]) => (
      `<button type="button" class="ady-ab-chip ${abState.filter === id ? 'is-active' : ''}" data-ab-chip="${escapeStorageHtml(id)}">${escapeStorageHtml(label)}</button>`
    )).join('');
    chipsHost.querySelectorAll('[data-ab-chip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        abState.filter = btn.dataset.abChip;
        abRenderChips();
        abRenderList();
      });
    });
  }

  function abRenderList() {
    const listHost = document.querySelector('.ady-ab-modal [data-ab-list]');
    const countEl = document.querySelector('.ady-ab-modal [data-ab-count]');
    if (!listHost) return;
    const filtered = abGetFilteredContacts();
    if (countEl) countEl.textContent = `Показано ${filtered.length} из ${abState.contacts.length}`;
    if (!filtered.length) {
      listHost.innerHTML = '<div class="ady-ab-empty" style="height:180px;font-size:13px;">Ничего не найдено</div>';
      return;
    }
    listHost.innerHTML = filtered.map((c) => {
      const sel = c.email === abState.selectedEmail ? 'is-selected' : '';
      const color = abHashColor(c.email);
      const init = abInitials(c.name, c.email);
      const title = c.name || c.email;
      const sub = c.name ? c.email : (c.org || '');
      return `
        <div class="ady-ab-row ${sel}" data-ab-email="${escapeStorageHtml(c.email)}">
          <div class="ady-ab-avatar" style="background:${color}">${escapeStorageHtml(init)}</div>
          <div class="ady-ab-row-meta">
            <div class="ady-ab-row-name">${c.pinned ? '<span style="color:#F59E0B">★</span>' : ''}${escapeStorageHtml(title)}</div>
            ${sub ? `<div class="ady-ab-row-email">${escapeStorageHtml(sub)}</div>` : ''}
          </div>
          <div class="ady-ab-row-actions">
            <button type="button" class="ady-ab-icon-btn" data-ab-row-copy="${escapeStorageHtml(c.email)}" title="Копировать email">
              <svg viewBox="0 0 24 24"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
            </button>
            <button type="button" class="ady-ab-icon-btn ${c.pinned ? 'is-pinned' : ''}" data-ab-row-pin="${escapeStorageHtml(c.email)}" title="${c.pinned ? 'Открепить' : 'Закрепить'}">
              <svg viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
            </button>
            <button type="button" class="ady-ab-icon-btn" data-ab-row-write="${escapeStorageHtml(c.email)}" title="Написать письмо">
              <svg viewBox="0 0 24 24"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
            </button>
          </div>
        </div>
      `;
    }).join('');

    listHost.querySelectorAll('.ady-ab-row').forEach((row) => {
      row.addEventListener('click', (e) => {
        const copyBtn = e.target.closest('[data-ab-row-copy]');
        if (copyBtn) {
          e.stopPropagation();
          abCopyText(copyBtn.dataset.abRowCopy, 'Email скопирован');
          return;
        }
        const pinBtn = e.target.closest('[data-ab-row-pin]');
        if (pinBtn) {
          e.stopPropagation();
          const email = pinBtn.dataset.abRowPin;
          const target = abState.contacts.find((x) => x.email === email);
          if (target) {
            abPut({ ...target, pinned: !target.pinned }).then(async () => {
              await abLoadAndSeed();
              abRender();
            });
          }
          return;
        }
        const writeBtn = e.target.closest('[data-ab-row-write]');
        if (writeBtn) {
          e.stopPropagation();
          abComposeTo(writeBtn.dataset.abRowWrite);
          return;
        }
        abState.selectedEmail = row.dataset.abEmail;
        abState.mode = 'detail';
        abRenderList();
        abRenderRight();
      });
    });
  }

  function abRenderRight() {
    const right = document.querySelector('.ady-ab-modal [data-ab-right]');
    const cleanupBtn = document.querySelector('.ady-ab-modal [data-ab-cleanup]');
    const badge = document.querySelector('.ady-ab-modal [data-ab-cleanup-badge]');
    if (!right) return;
    const { dupGroups, unnamed } = abFindDuplicatesAndUnnamed();
    const issueCount = dupGroups.length + unnamed.length;
    if (badge) {
      badge.textContent = String(issueCount);
      badge.hidden = issueCount === 0;
    }
    if (cleanupBtn) cleanupBtn.classList.toggle('is-active', abState.mode === 'cleanup');

    if (abState.mode === 'create') {
      right.innerHTML = `
        <div class="ady-ab-detail-title" style="margin-bottom:16px">Новый контакт</div>
        <div class="ady-ab-grid">
          <div class="ady-ab-field"><label>Email *</label><input class="ady-ab-input" data-ab-new-email placeholder="user@adygheya.gov.ru" /></div>
          <div class="ady-ab-field"><label>Имя</label><input class="ady-ab-input" data-ab-new-name placeholder="Иванов Иван Иванович" /></div>
          <div class="ady-ab-field"><label>Организация</label><input class="ady-ab-input" data-ab-new-org /></div>
          <div class="ady-ab-field"><label>Телефон</label><input class="ady-ab-input" data-ab-new-phone /></div>
          <div class="ady-ab-field is-full"><label>Теги (через запятую)</label><input class="ady-ab-input" data-ab-new-tags placeholder="Библиотеки, Коллеги" /></div>
          <div class="ady-ab-field is-full"><label>Заметка</label><textarea class="ady-ab-textarea" rows="3" data-ab-new-notes></textarea></div>
        </div>
        <div class="ady-ab-detail-actions" style="margin-top:16px">
          <button type="button" class="ady-ab-btn is-primary" data-ab-create-save>Сохранить</button>
          <button type="button" class="ady-ab-btn" data-ab-create-cancel>Отмена</button>
        </div>
      `;
      right.querySelector('[data-ab-create-cancel]').addEventListener('click', () => {
        abState.mode = 'detail';
        abRenderRight();
      });
      right.querySelector('[data-ab-create-save]').addEventListener('click', async () => {
        const email = right.querySelector('[data-ab-new-email]').value.trim().toLowerCase();
        if (!email || !email.includes('@')) {
          showLocalToast('Укажите корректный email');
          return;
        }
        const tags = right.querySelector('[data-ab-new-tags]').value.split(',').map((t) => t.trim()).filter(Boolean);
        await abPut({
          email,
          name: right.querySelector('[data-ab-new-name]').value.trim(),
          org: right.querySelector('[data-ab-new-org]').value.trim(),
          phone: right.querySelector('[data-ab-new-phone]').value.trim(),
          notes: right.querySelector('[data-ab-new-notes]').value.trim(),
          tags
        });
        abState.selectedEmail = email;
        abState.mode = 'detail';
        await abLoadAndSeed();
        abRender();
        showLocalToast('Контакт сохранён');
      });
      return;
    }

    if (abState.mode === 'cleanup') {
      right.innerHTML = `
        <div class="ady-ab-detail-title" style="margin-bottom:6px">Очистка и дедупликация</div>
        <div style="font-size:13px;color:var(--ady-muted);margin-bottom:18px">Найдено дублей: ${dupGroups.length} · контактов без имени: ${unnamed.length}</div>
        ${dupGroups.length ? `
          <div class="ady-ab-section-title">Дубликаты email</div>
          ${dupGroups.map((g) => `
            <div class="ady-ab-cleanup-row">
              <span>${escapeStorageHtml(g.key)} (${g.items.length})</span>
              <button type="button" class="ady-ab-btn" data-ab-merge="${escapeStorageHtml(g.key)}">Объединить</button>
            </div>
          `).join('')}
        ` : ''}
        <div class="ady-ab-section-title" style="margin-top:16px">Контакты без имени (${unnamed.length})</div>
        ${unnamed.length ? `
          <div style="margin-bottom:10px">
            <button type="button" class="ady-ab-btn" data-ab-autofill-names>Заполнить имена из email (до @)</button>
          </div>
          ${unnamed.slice(0, 40).map((u) => `
            <div class="ady-ab-cleanup-row">
              <span style="font-size:13px;overflow:hidden;text-overflow:ellipsis">${escapeStorageHtml(u.email)}</span>
              <button type="button" class="ady-ab-btn" data-ab-open-unnamed="${escapeStorageHtml(u.email)}">Открыть</button>
            </div>
          `).join('')}
        ` : '<div style="font-size:13px;color:var(--ady-muted)">Все контакты имеют имена.</div>'}
      `;
      right.querySelector('[data-ab-autofill-names]')?.addEventListener('click', async () => {
        for (const u of unnamed) {
          const local = u.email.split('@')[0].replace(/[._-]+/g, ' ').trim();
          if (local) await abPut({ ...u, name: local });
        }
        await abLoadAndSeed();
        abRender();
        showLocalToast(`Заполнено имён: ${unnamed.length}`);
      });
      right.querySelectorAll('[data-ab-open-unnamed]').forEach((btn) => {
        btn.addEventListener('click', () => {
          abState.selectedEmail = btn.dataset.abOpenUnnamed;
          abState.mode = 'detail';
          abRender();
        });
      });
      return;
    }

    const contact = abState.contacts.find((c) => c.email === abState.selectedEmail);
    if (!contact) {
      right.innerHTML = '<div class="ady-ab-empty"><div>Выберите контакт слева или нажмите «+ Контакт»</div><div style="font-size:12px">Если контактов мало — нажмите «Обновить», чтобы загрузить их с сервера</div></div>';
      return;
    }

    const color = abHashColor(contact.email);
    const init = abInitials(contact.name, contact.email);
    right.innerHTML = `
      <div class="ady-ab-detail-head">
        <div class="ady-ab-avatar is-lg" style="background:${color}">${escapeStorageHtml(init)}</div>
        <div style="min-width:0">
          <div class="ady-ab-detail-title">${escapeStorageHtml(contact.name || contact.email)}</div>
          <button type="button" class="ady-ab-detail-email" data-ab-copy-email title="Нажмите, чтобы скопировать email">
            <span>${escapeStorageHtml(contact.email)}</span>
            <svg style="width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:1.85" viewBox="0 0 24 24"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
          </button>
        </div>
      </div>
      <div class="ady-ab-detail-actions">
        <button type="button" class="ady-ab-btn is-primary" data-ab-write>
          <svg viewBox="0 0 24 24"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
          <span>Написать</span>
        </button>
        <button type="button" class="ady-ab-btn ${contact.pinned ? 'is-active' : ''}" data-ab-pin>
          <span>${contact.pinned ? '★ Закреплён' : '☆ Закрепить'}</span>
        </button>
        <button type="button" class="ady-ab-btn is-danger" data-ab-delete>Удалить</button>
      </div>
      <div class="ady-ab-grid">
        <div class="ady-ab-field"><label>Имя</label><input class="ady-ab-input" data-ab-f-name value="${escapeStorageHtml(contact.name)}" /></div>
        <div class="ady-ab-field"><label>Телефон</label><input class="ady-ab-input" data-ab-f-phone value="${escapeStorageHtml(contact.phone)}" /></div>
        <div class="ady-ab-field is-full"><label>Организация</label><input class="ady-ab-input" data-ab-f-org value="${escapeStorageHtml(contact.org)}" /></div>
        <div class="ady-ab-field is-full">
          <label>Группы / теги</label>
          <div class="ady-ab-tags">
            ${(contact.tags || []).map((t) => `<span class="ady-ab-tag">${escapeStorageHtml(t)}<button type="button" data-ab-del-tag="${escapeStorageHtml(t)}">×</button></span>`).join('')}
            <input class="ady-ab-input" style="width:150px;height:26px;padding:0 8px;font-size:12px" data-ab-add-tag placeholder="+ тег и Enter" />
          </div>
        </div>
        <div class="ady-ab-field is-full"><label>Заметка</label><textarea class="ady-ab-textarea" rows="3" data-ab-f-notes>${escapeStorageHtml(contact.notes)}</textarea></div>
      </div>
      <div style="margin-top:12px">
        <button type="button" class="ady-ab-btn is-primary" data-ab-save>Сохранить изменения</button>
      </div>
      <div class="ady-ab-section">
        <div class="ady-ab-section-title">Последние письма</div>
        <div data-ab-history><div style="font-size:12.5px;color:var(--ady-muted)">Поиск переписки…</div></div>
      </div>
    `;

    right.querySelector('[data-ab-copy-email]').addEventListener('click', () => abCopyText(contact.email, 'Email скопирован'));
    right.querySelector('[data-ab-write]').addEventListener('click', () => abComposeTo(contact.email));
    right.querySelector('[data-ab-pin]').addEventListener('click', async () => {
      await abPut({ ...contact, pinned: !contact.pinned });
      await abLoadAndSeed();
      abRender();
    });
    right.querySelector('[data-ab-delete]').addEventListener('click', async () => {
      await abDelete(contact.email);
      abState.selectedEmail = '';
      await abLoadAndSeed();
      abRender();
      showLocalToast('Контакт удалён из локального кэша');
    });
    right.querySelector('[data-ab-save]').addEventListener('click', async () => {
      await abPut({
        ...contact,
        name: right.querySelector('[data-ab-f-name]').value.trim(),
        phone: right.querySelector('[data-ab-f-phone]').value.trim(),
        org: right.querySelector('[data-ab-f-org]').value.trim(),
        notes: right.querySelector('[data-ab-f-notes]').value.trim()
      });
      await abLoadAndSeed();
      abRender();
      showLocalToast('Сохранено');
    });
    right.querySelectorAll('[data-ab-del-tag]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const tg = btn.dataset.abDelTag;
        await abPut({ ...contact, tags: (contact.tags || []).filter((x) => x !== tg) });
        await abLoadAndSeed();
        abRender();
      });
    });
    right.querySelector('[data-ab-add-tag]').addEventListener('keydown', async (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const val = e.target.value.trim();
      if (!val) return;
      await abPut({ ...contact, tags: [...(contact.tags || []), val] });
      await abLoadAndSeed();
      abRender();
    });

    const seq = ++abState.historySeq;
    abLoadContactHistory(contact.email).then((items) => {
      if (seq !== abState.historySeq) return;
      const host = right.querySelector('[data-ab-history]');
      if (!host) return;
      if (!items.length) {
        host.innerHTML = '<div style="font-size:12.5px;color:var(--ady-muted)">Писем с этим адресом пока не найдено</div>';
        return;
      }
      host.innerHTML = items.map((it, idx) => `
        <div class="ady-ab-history-row" data-ab-hist-idx="${idx}">
          <span style="color:var(--ady-muted);font-size:12px">${it.dir}</span>
          <span class="ady-ab-history-subj">${escapeStorageHtml(it.subject)}</span>
          <span class="ady-ab-history-date">${escapeStorageHtml(it.dateLabel)}</span>
        </div>
      `).join('');
      host.querySelectorAll('[data-ab-hist-idx]').forEach((row) => {
        row.addEventListener('click', () => {
          const it = items[Number(row.dataset.abHistIdx)];
          if (!it) return;
          closeAddressBookModal();
          if (it.source === 'local' && it.key) {
            setLocalMode?.('local');
            openLocalReader?.(it.key);
          } else if (it.source === 'dom' && it.row) {
            it.row.click();
          }
        });
      });
    });
  }

  function abRender() {
    abRenderChips();
    abRenderList();
    abRenderRight();
  }

  async function openAddressBookModal() {
    const backdrop = ensureAddressBookModal();
    backdrop.classList.add('is-open');
    await abLoadAndSeed();
    abRender();
    if (abState.contacts.length === 0 && storageApiState.ajaxUrl && storageApiState.xToken) {
      abSyncFromServer();
    }
    setTimeout(() => backdrop.querySelector('[data-ab-search]')?.focus(), 40);
  }

  function closeAddressBookModal() {
    document.querySelector('.ady-ab-backdrop')?.classList.remove('is-open');
  }

  function bindAddressBookKeys() {
    if (abState.keyBound) return;
    abState.keyBound = true;
    document.addEventListener('keydown', (e) => {
      const backdrop = document.querySelector('.ady-ab-backdrop.is-open');
      if (!backdrop) return;
      const inInput = /^(INPUT|TEXTAREA|SELECT)$/i.test(e.target?.tagName || '');
      if (e.key === 'Escape') {
        e.preventDefault();
        closeAddressBookModal();
        return;
      }
      if (e.key === '/' && !inInput) {
        e.preventDefault();
        backdrop.querySelector('[data-ab-search]')?.focus();
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (inInput && e.target !== backdrop.querySelector('[data-ab-search]')) return;
        const list = abGetFilteredContacts();
        if (!list.length) return;
        e.preventDefault();
        const cur = list.findIndex((c) => c.email === abState.selectedEmail);
        const next = e.key === 'ArrowDown'
          ? Math.min(list.length - 1, cur + 1)
          : Math.max(0, cur <= 0 ? 0 : cur - 1);
        abState.selectedEmail = list[next].email;
        abState.mode = 'detail';
        abRenderList();
        abRenderRight();
        backdrop.querySelector(`.ady-ab-row[data-ab-email="${CSS.escape(abState.selectedEmail)}"]`)?.scrollIntoView({ block: 'nearest' });
        return;
      }
      if (e.key === 'Enter' && !inInput && abState.selectedEmail && abState.mode === 'detail') {
        e.preventDefault();
        abComposeTo(abState.selectedEmail);
      }
    }, true);
  }

  function syncAddressBookUi() {
    bindAddressBookKeys();
    if (!abState.clickBound) {
      abState.clickBound = true;
      document.addEventListener('click', (e) => {
        const btn = e.target.closest?.('#rl-left .b-toolbar .buttonContacts');
        if (!btn) return;
        if (abState.allowNativeOnce || e.shiftKey || e.altKey) {
          abState.allowNativeOnce = false;
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        openAddressBookModal();
      }, true);
    }
  }

  // ===== Compose Attachment Drag-and-Drop Reorder & Unsaved Draft Guard (v4.7.1) =====
  let composeDragSource = null;

  function bindComposeAttachmentReorder(attachmentArea) {
    if (!attachmentArea) return;
    const list = attachmentArea.querySelector('ul.attachments, ul.attachmentPlace, ul');
    const items = [...attachmentArea.querySelectorAll('li.attachmentItem')];
    if (items.length < 2) {
      items.forEach((it) => {
        it.removeAttribute('draggable');
        it.removeAttribute('title');
      });
      return;
    }
    items.forEach((item) => {
      item.setAttribute('draggable', 'true');
      if (!item.dataset.adyDragBound) {
        item.dataset.adyDragBound = '1';
        item.addEventListener('dragstart', (e) => {
          if (e.target.closest('button.close, .remove-attachment, .e-remove')) {
            e.preventDefault();
            return;
          }
          composeDragSource = item;
          item.classList.add('ady-dragging');
          try {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', 'ady-attachment');
          } catch (_) {}
        });
        item.addEventListener('dragend', () => {
          item.classList.remove('ady-dragging');
          attachmentArea.querySelectorAll('.ady-drag-over').forEach((n) => n.classList.remove('ady-drag-over'));
          composeDragSource = null;
        });
        item.addEventListener('dragover', (e) => {
          if (!composeDragSource || composeDragSource === item) return;
          e.preventDefault();
          try { e.dataTransfer.dropEffect = 'move'; } catch (_) {}
          item.classList.add('ady-drag-over');
        });
        item.addEventListener('dragleave', () => {
          item.classList.remove('ady-drag-over');
        });
        item.addEventListener('drop', (e) => {
          if (!composeDragSource || composeDragSource === item) return;
          e.preventDefault();
          e.stopPropagation();
          item.classList.remove('ady-drag-over');
          const parentList = item.parentElement;
          const all = [...(parentList?.querySelectorAll(':scope > li.attachmentItem') || [])];
          const fromIdx = all.indexOf(composeDragSource);
          const toIdx = all.indexOf(item);
          if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;

          // Reorder inside RainLoop's Knockout observableArray so send order matches
          let koReordered = false;
          try {
            const koApi = typeof unsafeWindow !== 'undefined' ? unsafeWindow.ko : window.ko;
            const ctx = koApi?.contextFor?.(item);
            const vm = ctx?.$parent || ctx?.$parents?.[1];
            const inProcess = typeof vm?.attachmentsInProcessCount === 'function' ? Number(vm.attachmentsInProcessCount()) : 0;
            if (inProcess > 0) return;
            const candidates = [
              ctx?.$parent?.attachments,
              ctx?.$parent?.files,
              ctx?.$parents?.[1]?.attachments,
              ctx?.$parents?.[1]?.files
            ];
            for (const obs of candidates) {
              if (typeof obs === 'function' && Array.isArray(obs()) && obs().length === all.length) {
                const next = obs().slice();
                const [moved] = next.splice(fromIdx, 1);
                next.splice(toIdx, 0, moved);
                obs(next);
                koReordered = true;
                break;
              }
            }
          } catch (_) {}

          if (!koReordered && parentList) {
            if (fromIdx < toIdx) parentList.insertBefore(composeDragSource, item.nextSibling);
            else parentList.insertBefore(composeDragSource, item);
          }
          showLocalToast('Порядок вложений изменён');
        });
      }
    });
    if (list) list.dataset.adyReorderReady = '1';
  }

  const draftGuardState = {
    lastSavedSnap: '',
    lastSavedStatusText: '',
    lastDraftUid: null,
    lastSavedTime: 0,
    openedAt: 0,
    lastComposeOpen: false,
    allowCloseOnce: false,
    bound: false
  };

  function getComposeKoData(compose) {
    if (!compose) return null;
    try {
      const koApi = typeof unsafeWindow !== 'undefined' ? unsafeWindow.ko : window.ko;
      return koApi?.dataFor?.(compose) || null;
    } catch (_) {
      return null;
    }
  }

  function getComposeSnapshot(compose) {
    if (!compose) return '';
    const recipients = [...compose.querySelectorAll('.inputosaurus-container li:not(.inputosaurus-input)')]
      .map((el) => (el.textContent || '').trim()).join('|');
    const subject = compose.querySelector('input[data-bind*="subject"], input.inputSubject')?.value || '';
    const iframe = compose.querySelector('iframe.cke_wysiwyg_frame');
    let body = '';
    try {
      body = iframe?.contentDocument?.body?.innerText || '';
    } catch (_) {
      body = compose.querySelector('textarea')?.value || '';
    }
    const atts = [...compose.querySelectorAll('.attachmentItem')]
      .map((el) => (el.getAttribute('title') || el.textContent || '').trim()).join('|');
    return `${recipients}\n${subject}\n${body.trim()}\n${atts}`;
  }

  function ensureDraftConfirmModal() {
    let backdrop = document.querySelector('.ady-draft-confirm-backdrop');
    if (backdrop) return backdrop;
    backdrop = document.createElement('div');
    backdrop.className = 'ady-draft-confirm-backdrop';
    backdrop.innerHTML = `
      <div class="ady-draft-confirm-modal" role="dialog" aria-modal="true">
        <h3 class="ady-draft-confirm-title">Несохранённые изменения</h3>
        <p class="ady-draft-confirm-text">В письме есть несохранённые изменения. Сохранить черновик перед закрытием?</p>
        <div class="ady-draft-confirm-actions">
          <button type="button" class="ady-ab-btn" data-dc-cancel>Отмена</button>
          <button type="button" class="ady-ab-btn is-danger" data-dc-discard>Не сохранять</button>
          <button type="button" class="ady-ab-btn is-primary" data-dc-save>Сохранить и закрыть</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.remove('is-open');
    });
    backdrop.querySelector('[data-dc-cancel]').addEventListener('click', () => {
      backdrop.classList.remove('is-open');
    });
    backdrop.querySelector('[data-dc-discard]').addEventListener('click', () => {
      backdrop.classList.remove('is-open');
      const closeBtn = document.querySelector('.b-compose .close-custom');
      if (closeBtn) {
        draftGuardState.allowCloseOnce = true;
        closeBtn.click();
      }
    });
    backdrop.querySelector('[data-dc-save]').addEventListener('click', () => {
      const saveModalBtn = backdrop.querySelector('[data-dc-save]');
      const compose = document.querySelector('.b-compose');
      const saveBtn = compose?.querySelector('.button-save');
      if (!compose || !saveBtn) {
        backdrop.classList.remove('is-open');
        return;
      }
      const vm = getComposeKoData(compose);
      const prevSavedTime = typeof vm?.savedTime === 'function' ? Number(vm.savedTime() || 0) : 0;
      const prevStatus = (compose.querySelector('.b-footer, .saved-time, [data-bind*="savedTime"]')?.textContent || '').trim();
      saveModalBtn.disabled = true;
      saveModalBtn.textContent = 'Сохранение…';
      saveBtn.click();

      const startedAt = Date.now();
      const poll = setInterval(() => {
        const curVm = getComposeKoData(compose);
        const curSavedTime = typeof curVm?.savedTime === 'function' ? Number(curVm.savedTime() || 0) : 0;
        const curSavedErr = typeof curVm?.savedError === 'function' ? Boolean(curVm.savedError()) : false;
        const curInProc = typeof curVm?.attachmentsInProcessCount === 'function' ? Number(curVm.attachmentsInProcessCount() || 0) : 0;
        const curStatus = (compose.querySelector('.b-footer, .saved-time, [data-bind*="savedTime"]')?.textContent || '').trim();
        const done = (curSavedTime > prevSavedTime) || (curStatus && curStatus !== prevStatus && /Сохранено\s+в\s+\d{1,2}:\d{2}/i.test(curStatus));
        const timedOut = Date.now() - startedAt > 8000;

        if (curSavedErr) {
          clearInterval(poll);
          saveModalBtn.disabled = false;
          saveModalBtn.textContent = 'Сохранить и закрыть';
          backdrop.classList.remove('is-open');
          showLocalToast('Не удалось сохранить черновик — окно оставлено открытым');
          return;
        }
        if ((done && curInProc === 0) || timedOut) {
          clearInterval(poll);
          saveModalBtn.disabled = false;
          saveModalBtn.textContent = 'Сохранить и закрыть';
          backdrop.classList.remove('is-open');
          if (!done && timedOut) {
            showLocalToast('Сохранение ещё не подтверждено — проверьте черновик перед закрытием');
            return;
          }
          draftGuardState.lastSavedSnap = getComposeSnapshot(compose);
          draftGuardState.lastSavedTime = curSavedTime;
          const closeBtn = compose.querySelector('.close-custom');
          if (closeBtn) {
            draftGuardState.allowCloseOnce = true;
            closeBtn.click();
          }
        }
      }, 200);
    });
    return backdrop;
  }

  function syncComposeDraftGuard() {
    const compose = [...document.querySelectorAll('.b-compose')].find((el) => el.getClientRects().length > 0);
    const isOpen = Boolean(compose);
    if (isOpen && !draftGuardState.lastComposeOpen) {
      draftGuardState.openedAt = Date.now();
      draftGuardState.lastSavedSnap = getComposeSnapshot(compose);
      draftGuardState.lastSavedStatusText = '';
      const vm = getComposeKoData(compose);
      draftGuardState.lastDraftUid = typeof vm?.draftUid === 'function' ? vm.draftUid() : null;
      draftGuardState.lastSavedTime = typeof vm?.savedTime === 'function' ? Number(vm.savedTime() || 0) : 0;
    }
    draftGuardState.lastComposeOpen = isOpen;
    if (isOpen && compose) {
      const vm = getComposeKoData(compose);
      const curUid = typeof vm?.draftUid === 'function' ? vm.draftUid() : null;
      const curSavedTime = typeof vm?.savedTime === 'function' ? Number(vm.savedTime() || 0) : 0;
      // When opening an existing draft, RainLoop populates subject/body/attachments asynchronously
      if (curUid !== draftGuardState.lastDraftUid || curSavedTime > draftGuardState.lastSavedTime) {
        draftGuardState.lastDraftUid = curUid;
        draftGuardState.lastSavedTime = curSavedTime;
        draftGuardState.lastSavedSnap = getComposeSnapshot(compose);
      } else if (Date.now() - draftGuardState.openedAt < 1800 && curUid) {
        draftGuardState.lastSavedSnap = getComposeSnapshot(compose);
      }
      const statusText = (compose.querySelector('.b-footer, .saved-time, [data-bind*="savedTime"]')?.textContent || '').trim();
      const match = statusText.match(/Сохранено\s+в\s+\d{1,2}:\d{2}/i)?.[0] || '';
      if (match && match !== draftGuardState.lastSavedStatusText) {
        draftGuardState.lastSavedStatusText = match;
        draftGuardState.lastSavedSnap = getComposeSnapshot(compose);
      }
    }
    if (!draftGuardState.bound) {
      draftGuardState.bound = true;
      document.addEventListener('click', (e) => {
        const saveBtn = e.target.closest?.('.b-compose .button-save');
        if (saveBtn) {
          const c = saveBtn.closest('.b-compose');
          setTimeout(() => {
            if (c) draftGuardState.lastSavedSnap = getComposeSnapshot(c);
          }, 400);
          return;
        }
        const closeBtn = e.target.closest?.('.b-compose .close-custom');
        if (!closeBtn) return;
        if (draftGuardState.allowCloseOnce) {
          draftGuardState.allowCloseOnce = false;
          return;
        }
        const c = closeBtn.closest('.b-compose');
        if (!c) return;
        const currentSnap = getComposeSnapshot(c);
        const isDirty = currentSnap !== draftGuardState.lastSavedSnap;
        if (isDirty) {
          e.preventDefault();
          e.stopPropagation();
          ensureDraftConfirmModal().classList.add('is-open');
        }
      }, true);
    }
  }

  let mobileUiBound = false;

  function syncMobileUi() {
    let backdrop = document.querySelector('.ady-mobile-drawer-backdrop');
    if (!backdrop && document.body) {
      backdrop = document.createElement('div');
      backdrop.className = 'ady-mobile-drawer-backdrop';
      document.body.appendChild(backdrop);
      backdrop.addEventListener('click', () => {
        document.documentElement.classList.remove('ady-mobile-drawer-open');
      });
    }

    const toolbar = document.querySelector('#rl-sub-left .first-toolbar, #rl-sub-left .b-toolbar, #rl-sub-left .second-toolbar');
    if (toolbar && !toolbar.querySelector('.ady-mobile-menu-btn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ady-mobile-menu-btn';
      btn.title = 'Папки';
      btn.setAttribute('aria-label', 'Открыть папки');
      btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>';
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        document.documentElement.classList.toggle('ady-mobile-drawer-open');
      });
      toolbar.insertBefore(btn, toolbar.firstChild);
    }

    if (!mobileUiBound) {
      mobileUiBound = true;
      document.addEventListener('click', (e) => {
        if (!document.documentElement.classList.contains('ady-mobile-drawer-open')) return;
        const folderLink = e.target.closest?.('#rl-left .b-folders a, #rl-left .e-item a, #rl-left .buttonCompose');
        if (folderLink) {
          document.documentElement.classList.remove('ady-mobile-drawer-open');
        }
      }, true);
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          document.documentElement.classList.remove('ady-mobile-drawer-open');
        }
      });
      window.addEventListener('resize', () => {
        if (window.innerWidth > 768) {
          document.documentElement.classList.remove('ady-mobile-drawer-open');
        }
      });
    }
  }

  // ===== v4.10.0 Splash Screen Decorator & HTTP 503 Auto-Recovery =====
  (function initModernSplashAndRecovery() {
    const RETRY_KEY = 'ady_splash_retry_count';
    const MAX_AUTO_RETRIES = 3;

    function isAppBooted() {
      const cls = document.documentElement.classList;
      if (cls.contains('rl-started') || cls.contains('rl-user-auth')) return true;
      return Boolean(document.querySelector(
        '#rl-left .b-folders, #rl-left .b-settings-menu, #rl-right .b-toolbar, .b-login-content, .b-two-factor-content.in, .modal.in'
      ));
    }

    function hasAppDataError() {
      try {
        return performance.getEntriesByType('resource').find(
          (r) => /AppData@/i.test(r.name) && Number(r.responseStatus || 0) >= 400
        ) || null;
      } catch (_) {
        return null;
      }
    }

    function ensureSplashUi() {
      if (isAppBooted()) {
        document.getElementById('ady-splash-overlay')?.remove();
        return null;
      }
      let overlay = document.getElementById('ady-splash-overlay');
      if (!overlay) {
        const isLight = (typeof GM_getValue === 'function' && GM_getValue(KEYS.theme, 'dark') === 'light');
        overlay = document.createElement('div');
        overlay.id = 'ady-splash-overlay';
        overlay.style.cssText = `position:fixed;inset:0;width:100vw;height:100dvh;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:${isLight ? '#f1f5f9' : '#19191a'};color:${isLight ? '#0f172a' : '#e7e8ea'};font-family:Inter,-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;box-sizing:border-box;margin:0;padding:24px;`;
        overlay.innerHTML = `
          <div id="ady-splash-inner">
            <div id="ady-splash-logo">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
            </div>
            <div id="ady-splash-title">AdygMail</div>
            <div id="ady-splash-spinner"></div>
            <div id="ady-splash-status">Загрузка почты…</div>
            <button type="button" id="ady-splash-retry">Обновить сейчас</button>
          </div>
        `;
        (document.documentElement || document.body).appendChild(overlay);
        overlay.querySelector('#ady-splash-retry')?.addEventListener('click', () => {
          try { sessionStorage.removeItem(RETRY_KEY); } catch (_) {}
          location.reload();
        });
      }
      return overlay.querySelector('#ady-splash-inner');
    }

    ensureSplashUi();
    let countdownStarted = false;
    let fallbackTried = false;

    async function tryFallbackAppDataBoot() {
      const page = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
      if (typeof page.__initAppData !== 'function') return false;
      try {
        const res = await fetch('/?/AppData@no-mobile-0/0/', { credentials: 'same-origin', cache: 'no-store' });
        if (!res.ok) return false;
        const text = await res.text();
        const match = text.match(/__initAppData\s*\(\s*(\{[\s\S]*\})\s*\)/);
        if (!match) return false;
        const data = JSON.parse(match[1]);
        page.__initAppData(data);
        return true;
      } catch (_) {
        return false;
      }
    }

    const timer = setInterval(() => {
      if (isAppBooted()) {
        clearInterval(timer);
        document.getElementById('ady-splash-overlay')?.remove();
        try { sessionStorage.removeItem(RETRY_KEY); } catch (_) {}
        return;
      }
      const inner = ensureSplashUi();
      const errEntry = hasAppDataError();
      const koMissing = typeof (typeof unsafeWindow !== 'undefined' ? unsafeWindow.ko : window.ko) === 'undefined';
      // Safety cap: if Knockout loaded without errors, never let the splash hide the real UI
      if (!errEntry && !koMissing && performance.now() > 4500) {
        clearInterval(timer);
        document.getElementById('ady-splash-overlay')?.remove();
        try { sessionStorage.removeItem(RETRY_KEY); } catch (_) {}
        return;
      }
      if (!errEntry && !(koMissing && performance.now() > 6000)) return;
      if (countdownStarted) return;
      countdownStarted = true;

      const statusEl = inner?.querySelector('#ady-splash-status');
      const retryBtn = inner?.querySelector('#ady-splash-retry');
      const spinnerEl = inner?.querySelector('#ady-splash-spinner');
      const statusCode = errEntry ? Number(errEntry.responseStatus || 503) : 0;
      let rlA = '';
      try { rlA = String(sessionStorage.getItem('__rlA') || ''); } catch (_) {}
      const hadStaleRlA = rlA.length > 0;

      // Server proxy/WAF returns empty HTTP 503 when GET /?/AppData@no-mobile-0/<400+ char __rlA>/ exceeds URI limit.
      // Load /?/AppData@no-mobile-0/0/ directly into __initAppData (no eval, no automatic wipe of __rlA/__rlT).
      if (!fallbackTried && statusCode === 503 && rlA.length >= 300) {
        fallbackTried = true;
        if (statusEl) statusEl.textContent = 'Восстанавливаем загрузку почты…';
        tryFallbackAppDataBoot().then((ok) => {
          if (ok) {
            setTimeout(() => {
              if (isAppBooted()) {
                clearInterval(timer);
                document.getElementById('ady-splash-overlay')?.remove();
                try { sessionStorage.removeItem(RETRY_KEY); } catch (_) {}
              } else {
                countdownStarted = false;
              }
            }, 2500);
          } else {
            countdownStarted = false;
          }
        });
        return;
      }

      const reason = statusCode === 503
        ? 'Сервер временно вернул ошибку (HTTP 503).'
        : statusCode >= 400
          ? `Ошибка загрузки данных сервера (HTTP ${statusCode}).`
          : 'Сервер слишком долго отвечает.';

      let count = 0;
      try { count = Number(sessionStorage.getItem(RETRY_KEY) || 0); } catch (_) {}
      if (retryBtn) {
        retryBtn.style.display = 'inline-block';
        retryBtn.textContent = 'Обновить сейчас';
        retryBtn.onclick = () => {
          try { sessionStorage.removeItem(RETRY_KEY); } catch (_) {}
          location.reload();
        };
      }
      // Manual secondary reset action ONLY on explicit click (never wipe __rlA / __rlT automatically)
      if (hadStaleRlA && inner && !inner.querySelector('#ady-splash-reset')) {
        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.id = 'ady-splash-reset';
        resetBtn.textContent = 'Сбросить сессию';
        resetBtn.style.cssText = 'display:block;margin:10px auto 0;padding:6px 12px;border:0;background:transparent;color:#94a3b8;font-size:12.5px;font-weight:500;cursor:pointer;text-decoration:underline;';
        resetBtn.addEventListener('click', () => {
          try {
            sessionStorage.removeItem(RETRY_KEY);
            sessionStorage.removeItem('__rlA');
            sessionStorage.removeItem('__rlT');
          } catch (_) {}
          location.reload();
        });
        inner.appendChild(resetBtn);
      }

      if (count >= MAX_AUTO_RETRIES) {
        if (spinnerEl) spinnerEl.style.display = 'none';
        if (statusEl) statusEl.textContent = `${reason} Попробуйте обновить страницу или сбросить сессию ниже.`;
        clearInterval(timer);
        return;
      }

      const delaySec = (count + 1) * 2; // 2s, 4s, 6s polite backoff
      try { sessionStorage.setItem(RETRY_KEY, String(count + 1)); } catch (_) {}
      let left = delaySec;
      const tick = () => {
        if (isAppBooted()) {
          clearInterval(timer);
          document.getElementById('ady-splash-overlay')?.remove();
          return;
        }
        if (statusEl) statusEl.textContent = `${reason} Повторная попытка через ${left} с…`;
        if (left <= 0) {
          location.reload();
          return;
        }
        left -= 1;
        setTimeout(tick, 1000);
      };
      tick();
    }, 500);
  })();

  function scheduleConnect() {
    if (scheduled || isConnecting) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      connect();
    });
  }

  observer = new MutationObserver(scheduleConnect);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('resize', () => { if (isRedesignRuntimeActive()) { applyLayout(); positionMessageButtons(); } });
  window.addEventListener('hashchange', scheduleConnect);
  connect();
  [500, 1500, 3000].forEach((delay) => setTimeout(() => { if (isRedesignRuntimeActive()) decorateActionIcons(); }, delay));
  [250, 1000, 2500, 5000].forEach((delay) => setTimeout(connect, delay));
})();
