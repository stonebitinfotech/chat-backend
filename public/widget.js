; (function () {
  'use strict';

  var script = document.currentScript || (function () {
    var all = document.getElementsByTagName('script');
    return all[all.length - 1];
  })();

  var COMPANY_ID = script.getAttribute('data-company-id');
  var GIPHY_KEY = script.getAttribute('data-giphy-key') || '';
  if (!COMPANY_ID) { console.error('[LiveChat] Missing data-company-id'); return; }

  var BASE_URL = (script.src || '').replace('/widget.js', '');
  var VID_KEY = 'lc_vid_' + COMPANY_ID;

  var visitorId = localStorage.getItem(VID_KEY) || ('v_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9));
  localStorage.setItem(VID_KEY, visitorId);
  var conversationId = null; // always loaded from server on init

  var S = {
    open: false, tab: 'home',
    messages: [], agentOnline: false, agent: null, assignedAgent: null, chatClosed: false,
    infoGiven: false,
    name: '', email: '',
    widget: { color: '#ea4e00', welcomeMessage: 'Hi! How can we help you today?', position: 'bottom-right', companyName: 'Support' },
    articles: [], groupedArticles: {},
    openArticle: null,
    recording: false, mediaRecorder: null, audioChunks: [],
    socket: null, pendingFiles: [],
    emojiOpen: false, gifOpen: false, gifResults: [],
  };
  var E = {};

  var EMOJIS = {
    'Smileys': ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃', '😉', '😊', '😇', '🥰', '😍', '🤩', '😘', '😚', '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥', '😌', '😔', '😪', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🥵', '🥶', '😵', '🤯', '🤠', '🥳', '😎', '🤓', '🧐', '😕', '😟', '🙁', '😮', '😯', '😲', '😳', '🥺', '😦', '😨', '😰', '😥', '😢', '😭', '😱', '😖', '😣', '😞', '😩', '😫', '😤', '😡', '😠', '🤬', '😈', '👿', '💀', '💩', '🤡', '👹', '👺', '👻', '👽', '👾', '🤖'],
    'Gestures': ['👋', '🤚', '🖐', '✋', '🖖', '👌', '🤌', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🙏', '💪', '💅', '🤳', '🫶', '🫵', '🫴', '🫳'],
    'People': ['👶', '🧒', '👦', '👧', '🧑', '👱', '👨', '🧔', '👩', '👴', '👵', '🧓', '👲', '👳', '🧕', '👮', '👷', '💂', '🕵️', '👨‍⚕️', '👩‍⚕️', '👨‍🎓', '👩‍🎓', '👨‍🍳', '👩‍🍳', '👨‍🔧', '👩‍🔧', '👨‍💼', '👩‍💼', '👼', '🎅', '🤶', '🦸', '🦹', '🧙', '🧝', '🧛', '🧟', '🧞', '🧜', '🧚'],
    'Animals': ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🙈', '🙉', '🙊', '🦅', '🦆', '🦉', '🦇', '🐝', '🦋', '🐌', '🐞', '🐜', '🐢', '🐍', '🐙', '🦑', '🐬', '🐳', '🐋', '🦈', '🐅', '🐆', '🦒', '🐘', '🦬', '🐎', '🐑', '🐕', '🦮', '🐈', '🐓', '🦃', '🦚', '🦜', '🦢'],
    'Food': ['🍎', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🫐', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🍅', '🥑', '🥦', '🥕', '🌽', '🌶', '🧄', '🧅', '🥐', '🍞', '🧀', '🥚', '🍳', '🥞', '🍗', '🍖', '🌭', '🍔', '🍟', '🍕', '🌮', '🌯', '🍜', '🍝', '🍣', '🍱', '🎂', '🍰', '🧁', '🍭', '🍬', '🍫', '🍿', '🍩', '🍪', '☕', '🍵', '🧃', '🥤', '🧋', '🍺', '🍹'],
    'Travel': ['🚗', '🚕', '🚙', '🏎', '🚓', '🚑', '🚒', '✈️', '🚀', '🛸', '🚁', '⛵', '🚤', '🚢', '🚂', '🚄', '🚅', '🚇', '🚌', '🏍', '🛵', '🚲', '🛴', '🗺', '🏔', '⛰', '🌋', '🏕', '🏖', '🏙', '🏠', '🏡', '🏢', '🏥', '🌃', '🌄', '🌅', '🌆', '🌇', '🌉'],
    'Objects': ['⌚', '📱', '💻', '⌨️', '🖥', '📷', '📹', '📺', '📻', '📡', '🔋', '🔌', '💡', '🔦', '💰', '💳', '📈', '📉', '📊', '📋', '📌', '📍', '📎', '✂️', '🔒', '🔓', '🔑', '🗝', '🔨', '⚒', '🛠', '🔧', '🔩', '⚙️', '💊', '💉', '🩹', '🏆', '🥇', '🎁', '🎀', '🎈', '🎉', '🎊', '🎮', '🎲', '🎯', '📚', '📖', '📝', '✏️'],
    'Symbols': ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '✅', '❌', '⭕', '🚫', '💯', '🔄', '⬅️', '➡️', '⬆️', '⬇️', '🔔', '🔕', '🔊', '🔇', '♻️', '⚡', '🌈', '☀️', '❄️', '🌊', '🔥', '💧', '🌍', '⭐', '🌟', '💫', '✨', '🎆', '🎇'],
  };

  // ── CSS ────────────────────────────────────────────────────────────────────
  var styleEl = document.createElement('style');
  styleEl.textContent = [
    '@keyframes lcSlideUp{from{opacity:0;transform:translateY(16px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}',
    '@keyframes lcBounce{0%,80%,100%{transform:scale(0)}40%{transform:scale(1)}}',
    '@keyframes lcPulse{0%,100%{opacity:1}50%{opacity:.35}}',
    '#__lc_root__ *{box-sizing:border-box;font-family:var(--lc-font,Poppins,sans-serif);-webkit-font-smoothing:antialiased}',
    '#__lc_popup__{animation:lcSlideUp .22s cubic-bezier(.34,1.4,.64,1)}',
    '.lc-scroll::-webkit-scrollbar{width:4px}.lc-scroll::-webkit-scrollbar-thumb{background:#d1d5db;border-radius:99px}.lc-scroll::-webkit-scrollbar-track{background:transparent}',
    '.lc-dot{display:inline-block;width:6px;height:6px;border-radius:50%;background:#b0bec5;animation:lcBounce 1.4s ease-in-out infinite}',
    '.lc-dot:nth-child(2){animation-delay:.16s}.lc-dot:nth-child(3){animation-delay:.32s}',
    '.lc-txt-tab{border:none;background:none;cursor:pointer;height:44px;padding:0 10px;font-size:13px;font-weight:600;color:#8b97a2;position:relative;flex-shrink:0;transition:color .15s;white-space:nowrap}',
    '.lc-txt-tab::after{content:"";position:absolute;bottom:0;left:12px;right:12px;height:2px;border-radius:2px 2px 0 0;background:transparent;transition:background .15s}',
    '.lc-txt-tab.lc-on{color:#1a1a2e}.lc-txt-tab.lc-on::after{background:var(--lc-c,#ea4e00)}',
    '.lc-card{display:flex;align-items:center;background:#fff;border-radius:10px;padding:10px 14px;cursor:pointer;margin-bottom:6px;box-shadow:0 1px 4px rgba(0,0,0,.07);transition:box-shadow .15s,transform .12s}',
    '.lc-card:hover{box-shadow:0 4px 14px rgba(0,0,0,.11);transform:translateY(-1px)}',
    '.lc-alink{display:block;padding:11px 14px;font-size:13px;font-weight:500;color:#3d5166;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;border-bottom:1px solid #f0f4f8;transition:background .1s}',
    '.lc-alink:hover{background:#f8fafc}.lc-alink:last-child{border-bottom:none}',
    '.lc-mini{flex:1;background:#fff;border-radius:10px;padding:10px 12px;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.07);transition:box-shadow .15s}',
    '.lc-mini:hover{box-shadow:0 4px 14px rgba(0,0,0,.11)}',
    '.lc-picker{display:none;position:absolute;bottom:100%;left:0;right:0;z-index:30;background:#fff;border:1px solid #e5e7eb;border-radius:12px 12px 0 0;box-shadow:0 -6px 24px rgba(0,0,0,.1);flex-direction:column;overflow:hidden;max-height:260px}',
    '.lc-psearch{border:none;border-bottom:1px solid #f0f0f0;padding:9px 14px;font-size:13px;font-family:inherit;outline:none;width:100%;background:#fafafa;color:#374151}',
    '.lc-cattabs{display:flex;overflow-x:auto;border-bottom:1px solid #f0f0f0;flex-shrink:0;scrollbar-width:none}',
    '.lc-cattabs::-webkit-scrollbar{display:none}',
    '.lc-catbtn{border:none;background:none;cursor:pointer;padding:7px 10px;font-size:17px;flex-shrink:0;border-bottom:2px solid transparent;line-height:1}',
    '.lc-catbtn.on{border-bottom-color:var(--lc-c,#ea4e00)}',
    '.lc-egrid{flex:1;overflow-y:auto;padding:6px;display:flex;flex-wrap:wrap;gap:2px}',
    '.lc-ebtn{cursor:pointer;padding:4px;border-radius:6px;border:none;background:none;line-height:1;transition:transform .1s,background .1s;display:flex;align-items:center;justify-content:center;width:30px;height:30px;}',
    '.lc-ebtn:hover{transform:scale(1.18);background:rgba(0,0,0,.05)}',
    '.lc-ggrid{flex:1;overflow-y:auto;padding:8px;display:grid;grid-template-columns:1fr 1fr;gap:4px}',
    '.lc-gitem{cursor:pointer;border-radius:6px;overflow:hidden;transition:opacity .12s}.lc-gitem:hover{opacity:.8}',
    '.lc-ta{width:100%;border:none;outline:none;padding:10px 12px 4px;font-size:13px;font-family:inherit;resize:none;line-height:1.45;max-height:35px;overflow-y:auto;background:transparent;color:#1a1a2e;display:block;box-sizing:border-box}',
    '.lc-ta::placeholder{color:#b0bec5}',
    '.lc-compose{flex:1;border:1.5px solid #e5e7eb;border-radius:12px;overflow:hidden;background:#fff;min-width:0;transition:border-color .15s,box-shadow .15s}',
    '.lc-compose:focus-within{border-color:var(--lc-c,#ea4e00);box-shadow:0 0 0 3px rgba(234,78,0,.1)}',
    '.lc-abtn{width:32px;height:32px;border:none;background:none;cursor:pointer;border-radius:8px;display:flex;align-items:center;justify-content:center;color:#8b97a2;transition:background .12s,color .12s;flex-shrink:0}',
    '.lc-abtn:hover{background:#f0f4f8;color:#3d5166}',
    '.lc-sbtn{width:32px;height:32px;border-radius:8px;border:none;background:none;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-left:auto;color:var(--lc-c,#ea4e00);transition:background .12s,opacity .15s}',
    '.lc-sbtn:hover{background:rgba(234,78,0,.1)}.lc-sbtn:disabled{opacity:.3;cursor:not-allowed}',
    '.lc-field{display:flex;flex-direction:column;gap:5px;}',
    '.lc-field-lbl{font-size:11px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:.05em;padding-left:2px;}',
    '.lc-field-wrap{display:flex;align-items:center;gap:0;background:#fff;border:1.5px solid #e5e7eb;border-radius:12px;overflow:hidden;transition:border-color .15s,box-shadow .15s;}',
    '.lc-field-wrap:focus-within{border-color:var(--lc-c,#ea4e00);box-shadow:0 0 0 3px rgba(234,78,0,.1);}',
    '.lc-field-icon{width:40px;height:42px;display:flex;align-items:center;justify-content:center;flex-shrink:0;color:#c4cdd6;}',
    '.lc-inp{flex:1;border:0 !important;border-bottom:0 !important;box-shadow:none !important;background:transparent !important;padding:11px 12px 11px 0 !important;font-size:13px;font-family:inherit;outline:none !important;color:#1a1a2e;-webkit-appearance:none !important;appearance:none !important;}',
    '.lc-inp::placeholder{color:#c4cdd6;}',
    '.lc-launcher{width:56px;height:56px;border-radius:50%;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 20px rgba(0,0,0,.25),0 2px 8px rgba(0,0,0,.15);transition:transform .2s,box-shadow .2s;background:var(--lc-c,#ea4e00);overflow:hidden}',
    '.lc-launcher:hover{transform:scale(1.06);box-shadow:0 6px 28px rgba(0,0,0,.3)}',
    '.lc-ring{width:36px;height:36px;border-radius:50%;border:2px solid #ef4444;flex-shrink:0;animation:lcPulse 1s ease-in-out infinite}',
    '.lc-artitem{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;border-top:1px solid #f0f4f8;cursor:pointer;transition:background .1s}',
    '.lc-artitem:hover{background:#f8fafc}',
  ].join('');
  document.head.appendChild(styleEl);

  // ── Helpers ────────────────────────────────────────────────────────────────
  function mk(tag, css) { var d = document.createElement(tag); if (css) d.style.cssText = css; return d; }
  function apiFetch(path, opts) {
    return fetch(BASE_URL + path, Object.assign({ headers: { 'Content-Type': 'application/json' } }, opts)).then(function (r) { return r.json(); });
  }
  function timeAgo(d) {
    if (!d) return '';
    var s = (Date.now() - new Date(d)) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    return new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  function chevR(c) { return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="' + (c || '#c4cdd6') + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><polyline points="9 18 15 12 9 6"/></svg>'; }
  function chevL() { return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>'; }
  function detectBrowser() { var u = navigator.userAgent; return /Edg/.test(u) ? 'Edge' : /Chrome/.test(u) ? 'Chrome' : /Firefox/.test(u) ? 'Firefox' : /Safari/.test(u) ? 'Safari' : 'Other'; }
  function detectOS() { var u = navigator.userAgent; return /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'macOS' : /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : 'Linux'; }

  // ── Build Widget ───────────────────────────────────────────────────────────
  function buildWidget() {
    var color = S.widget.color;
    var isRight = S.widget.position !== 'bottom-left';

    var padB = S.widget.paddingBottom != null ? S.widget.paddingBottom : 20;
    var padS = S.widget.paddingSide != null ? S.widget.paddingSide : 20;
    var root = mk('div', 'position:fixed;bottom:' + padB + 'px;' + (isRight ? 'right:' + padS + 'px' : 'left:' + padS + 'px') + ';z-index:2147483647;display:flex;flex-direction:column;align-items:' + (isRight ? 'flex-end' : 'flex-start') + ';');
    root.id = '__lc_root__';
    root.style.setProperty('--lc-c', color);
    E.root = root;

    // Popup
    var popup = mk('div', 'display:none;width:360px;height:520px;border-radius:16px;background:#fff;box-shadow:0 24px 80px rgba(0,0,0,.2),0 8px 32px rgba(0,0,0,.12);flex-direction:column;overflow:hidden;margin-bottom:10px;');
    popup.id = '__lc_popup__';
    E.popup = popup;

    // ── Tab bar ────────────────────────────────────────────────────────────
    var tabBar = mk('div', 'display:flex;align-items:center;height:44px;padding:0 10px;background:#fff;border-bottom:1px solid #f0f4f8;flex-shrink:0;gap:2px;');

    var homeIconBtn = mk('button', 'width:30px;height:30px;border-radius:50%;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-right:4px;background:' + color + ';');
    homeIconBtn.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>';
    homeIconBtn.onclick = function () { switchTab('home'); };
    E.navHome = homeIconBtn;

    var msgsBtn = mk('button'); msgsBtn.className = 'lc-txt-tab'; msgsBtn.textContent = 'Messages';
    msgsBtn.onclick = function () { switchTab('messages'); };
    E.navMessages = msgsBtn;

    var artsBtn = mk('button'); artsBtn.className = 'lc-txt-tab'; artsBtn.textContent = 'Articles';
    artsBtn.onclick = function () { switchTab('articles'); };
    E.navArticles = artsBtn;

    var minBtn = mk('button', 'border:none;background:none;cursor:pointer;width:30px;height:30px;border-radius:8px;display:flex;align-items:center;justify-content:center;color:#9ca3af;flex-shrink:0;padding:0;margin-left:auto;');
    minBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
    minBtn.onclick = function () { togglePopup(false); };

    tabBar.appendChild(homeIconBtn); tabBar.appendChild(msgsBtn); tabBar.appendChild(artsBtn); tabBar.appendChild(minBtn);
    popup.appendChild(tabBar);

    // ── HOME PANEL ─────────────────────────────────────────────────────────
    var homePanel = mk('div', 'display:flex;flex-direction:column;flex:1;overflow:hidden;');
    homePanel.id = '__lc_tab_home__';

    var compHeader = mk('div', 'padding:16px 16px 14px;background:#fff;text-align:center;flex-shrink:0;border-bottom:1px solid #f0f4f8;');
    var logoCircle = mk('div', 'width:44px;height:44px;border-radius:50%;background:' + color + ';display:flex;align-items:center;justify-content:center;margin:0 auto 8px;overflow:hidden;');
    logoCircle.id = '__lc_logo__';
    logoCircle.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>';
    var compNameEl = mk('div', 'font-size:15px;font-weight:700;color:#1a1a2e;letter-spacing:-.2px;margin-bottom:3px;line-height:1.25;');
    compNameEl.id = '__lc_comp_name__'; compNameEl.textContent = 'Support';
    var taglineEl = mk('div', 'font-size:12px;color:#8b97a2;line-height:1.35;');
    taglineEl.id = '__lc_tagline__'; taglineEl.textContent = 'How can we help?';
    compHeader.appendChild(logoCircle); compHeader.appendChild(compNameEl); compHeader.appendChild(taglineEl);
    homePanel.appendChild(compHeader);

    var homeBody = mk('div', 'flex:1;overflow-y:auto;padding:14px 12px 16px;background:#f0f4f8;');
    homeBody.className = 'lc-scroll';

    var helpLbl = mk('div', 'font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#8b97a2;margin-bottom:8px;padding:0 2px;');
    helpLbl.textContent = 'Get help';
    homeBody.appendChild(helpLbl);

    var msgCard = mk('div'); msgCard.className = 'lc-card';
    msgCard.innerHTML = '<div style="width:34px;height:34px;border-radius:8px;background:#fff4ed;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-right:10px;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ea4e00" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg></div><div style="flex:1;min-width:0;"><div style="font-size:13px;font-weight:600;color:#1a1a2e;line-height:1.25;">Send a message</div><div style="font-size:12px;color:#8b97a2;margin-top:2px;line-height:1.25;">We\'re here to help</div></div>' + chevR();
    msgCard.onclick = function () { switchTab('messages'); };
    homeBody.appendChild(msgCard);

    var artCard = mk('div'); artCard.className = 'lc-card'; artCard.style.background = '#fff4ed';
    artCard.innerHTML = '<div style="width:34px;height:34px;border-radius:8px;background:#ea4e00;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-right:10px;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg></div><div style="flex:1;min-width:0;"><div style="font-size:13px;font-weight:600;color:#1a1a2e;line-height:1.25;">Read our help articles</div><div id="__lc_art_count__" style="font-size:12px;color:#6b7280;margin-top:2px;line-height:1.25;">Browse articles</div></div>' + chevR();
    artCard.onclick = function () { switchTab('articles'); };
    homeBody.appendChild(artCard);

    var recentWrap = mk('div', 'background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.07);margin-bottom:12px;display:none;');
    recentWrap.id = '__lc_recent_arts__';
    homeBody.appendChild(recentWrap);

    var bottomRow = mk('div', 'display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px;');
    var statusCard = mk('div'); statusCard.className = 'lc-mini';
    statusCard.innerHTML = '<div style="font-size:12px;font-weight:700;color:#1a1a2e;margin-bottom:6px;line-height:1.2;">Service status</div><div style="display:flex;align-items:center;gap:5px;"><div style="width:7px;height:7px;border-radius:50%;background:#22c55e;flex-shrink:0;"></div><span style="font-size:12px;color:#16a34a;font-weight:500;">All healthy</span></div>';
    var agentCard = mk('div'); agentCard.className = 'lc-mini'; agentCard.id = '__lc_agent_card__';
    agentCard.innerHTML = '<div style="font-size:12px;font-weight:700;color:#1a1a2e;margin-bottom:6px;line-height:1.2;">Our team</div><div style="display:flex;align-items:center;gap:5px;"><div style="width:7px;height:7px;border-radius:50%;background:#9ca3af;flex-shrink:0;"></div><span style="font-size:12px;color:#6b7280;font-weight:500;">Offline</span></div>';
    bottomRow.appendChild(statusCard); bottomRow.appendChild(agentCard);
    homeBody.appendChild(bottomRow);
    homePanel.appendChild(homeBody);
    popup.appendChild(homePanel);

    // ── MESSAGES PANEL ─────────────────────────────────────────────────────
    var msgsPanel = mk('div', 'display:none;flex-direction:column;flex:1;overflow:hidden;background:#f8f9fb;');
    msgsPanel.id = '__lc_tab_messages__';

    // Agent bar (photo + name + online dot) — shown when an agent is online
    var agentBar = mk('div', 'display:none;align-items:center;gap:10px;padding:10px 14px;background:#fff;border-bottom:1px solid #f0f4f8;flex-shrink:0;');
    agentBar.id = '__lc_agent_bar__';
    msgsPanel.appendChild(agentBar);

    var infoForm = mk('div', 'display:flex;flex-direction:column;flex:1;overflow-y:auto;padding:16px 14px;gap:10px;');
    infoForm.id = '__lc_info_form__'; infoForm.className = 'lc-scroll';
    var welcomeBubble = mk('div', 'background:#fff;border-radius:12px;border-bottom-left-radius:4px;padding:12px 14px;box-shadow:0 1px 4px rgba(0,0,0,.07);font-size:13px;line-height:1.45;color:#374151;');
    welcomeBubble.id = '__lc_welcome_bubble__'; welcomeBubble.textContent = S.widget.welcomeMessage;
    var nameField = mk('div'); nameField.className = 'lc-field';
    var nameLbl = mk('div'); nameLbl.className = 'lc-field-lbl'; nameLbl.textContent = 'Your name';
    var nameWrap = mk('div'); nameWrap.className = 'lc-field-wrap';
    var nameIcon = mk('div'); nameIcon.className = 'lc-field-icon'; nameIcon.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
    var nameIn = mk('input'); nameIn.type = 'text'; nameIn.placeholder = 'John Doe'; nameIn.className = 'lc-inp'; nameIn.oninput = function () { S.name = this.value; }; E.nameInput = nameIn;
    nameWrap.appendChild(nameIcon); nameWrap.appendChild(nameIn);
    nameField.appendChild(nameLbl); nameField.appendChild(nameWrap);

    var emailField = mk('div'); emailField.className = 'lc-field';
    var emailLbl = mk('div'); emailLbl.className = 'lc-field-lbl'; emailLbl.textContent = 'Your email';
    var emailWrap = mk('div'); emailWrap.className = 'lc-field-wrap';
    var emailIcon = mk('div'); emailIcon.className = 'lc-field-icon'; emailIcon.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>';
    var emailIn = mk('input'); emailIn.type = 'email'; emailIn.placeholder = 'you@example.com'; emailIn.className = 'lc-inp'; emailIn.oninput = function () { S.email = this.value; }; E.emailInput = emailIn;
    emailWrap.appendChild(emailIcon); emailWrap.appendChild(emailIn);
    emailField.appendChild(emailLbl); emailField.appendChild(emailWrap);

    infoForm.appendChild(welcomeBubble); infoForm.appendChild(nameField); infoForm.appendChild(emailField);
    msgsPanel.appendChild(infoForm);

    var chatArea = mk('div', 'display:none;flex-direction:column;flex:1;overflow:hidden;');
    chatArea.id = '__lc_chat_area__';
    var msgList = mk('div', 'flex:1;overflow-y:auto;padding:14px 12px;display:flex;flex-direction:column;gap:8px;');
    msgList.id = '__lc_messages__'; msgList.className = 'lc-scroll'; E.msgList = msgList;

    var typingRow = mk('div', 'display:none;align-items:center;gap:6px;');
    typingRow.id = '__lc_typing__';
    var tyA = mk('div', 'width:24px;height:24px;border-radius:50%;background:' + color + ';display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#fff;flex-shrink:0;');
    tyA.textContent = 'A';
    var tyB = mk('div', 'background:#fff;border-radius:12px;border-bottom-left-radius:3px;padding:10px 14px;box-shadow:0 1px 4px rgba(0,0,0,.07);display:flex;align-items:center;gap:4px;');
    for (var di = 0; di < 3; di++) { var d = mk('span'); d.className = 'lc-dot'; tyB.appendChild(d); }
    typingRow.appendChild(tyA); typingRow.appendChild(tyB); msgList.appendChild(typingRow);
    chatArea.appendChild(msgList);

    // Input container
    var inputCon = mk('div', 'position:relative;flex-shrink:0;');
    inputCon.id = '__lc_input_con__';

    // Emoji picker
    var emojiPicker = mk('div'); emojiPicker.id = '__lc_emoji_picker__'; emojiPicker.className = 'lc-picker';
    var emojiSearch = mk('input'); emojiSearch.className = 'lc-psearch'; emojiSearch.placeholder = '🔍  Search emoji…';
    emojiSearch.oninput = function () { renderEmojis(this.value.trim().toLowerCase(), null); };
    var catTabs = mk('div'); catTabs.className = 'lc-cattabs';
    var catIcons = { 'Smileys': '😊', 'Gestures': '👋', 'People': '👨', 'Animals': '🐱', 'Food': '🍔', 'Travel': '✈️', 'Objects': '💡', 'Symbols': '❤️' };
    Object.keys(EMOJIS).forEach(function (cat) {
      var cb = mk('button'); cb.className = 'lc-catbtn' + (cat === 'Smileys' ? ' on' : ''); cb.textContent = catIcons[cat] || cat[0]; cb.title = cat;
      cb.onclick = function () { catTabs.querySelectorAll('.lc-catbtn').forEach(function (b) { b.classList.remove('on'); }); cb.classList.add('on'); renderEmojis('', cat); };
      catTabs.appendChild(cb);
    });
    var emojiGrid = mk('div'); emojiGrid.id = '__lc_emoji_grid__'; emojiGrid.className = 'lc-egrid lc-scroll';
    emojiPicker.appendChild(emojiSearch); emojiPicker.appendChild(catTabs); emojiPicker.appendChild(emojiGrid);
    inputCon.appendChild(emojiPicker);

    // GIF picker
    if (GIPHY_KEY) {
      var gifPicker = mk('div'); gifPicker.id = '__lc_gif_picker__'; gifPicker.className = 'lc-picker';
      var gifSearch = mk('input'); gifSearch.className = 'lc-psearch'; gifSearch.placeholder = '🔍  Search GIFs…';
      var gifTimer; gifSearch.oninput = function () { clearTimeout(gifTimer); var q = this.value.trim(); gifTimer = setTimeout(function () { loadGifs(q); }, 400); };
      var gifGrid = mk('div'); gifGrid.id = '__lc_gif_grid__'; gifGrid.className = 'lc-ggrid lc-scroll';
      gifPicker.appendChild(gifSearch); gifPicker.appendChild(gifGrid);
      inputCon.appendChild(gifPicker); E.gifPicker = gifPicker;
    }

    // Recording UI
    var recordUI = mk('div', 'display:none;align-items:center;gap:10px;padding:12px 14px;background:#fff;border-top:1px solid #f0f4f8;');
    recordUI.id = '__lc_recording_ui__';
    var recRing = mk('div'); recRing.className = 'lc-ring';
    var recTimer = mk('div', 'font-size:13px;font-weight:600;color:#ef4444;flex:1;'); recTimer.id = '__lc_rec_timer__'; recTimer.textContent = '● 0:00';
    var cancelRecBtn = mk('button', 'border:none;background:#fee2e2;color:#ef4444;border-radius:8px;padding:7px 14px;font-size:12px;font-weight:600;font-family:inherit;cursor:pointer;');
    cancelRecBtn.textContent = 'Cancel'; cancelRecBtn.onclick = function () { stopRecording(true); };
    var sendRecBtn = mk('button', 'border:none;border-radius:8px;padding:7px 14px;font-size:12px;font-weight:600;font-family:inherit;cursor:pointer;color:#fff;background:' + color + ';');
    sendRecBtn.textContent = 'Send'; sendRecBtn.onclick = function () { stopRecording(false); };
    recordUI.appendChild(recRing); recordUI.appendChild(recTimer); recordUI.appendChild(cancelRecBtn); recordUI.appendChild(sendRecBtn);
    inputCon.appendChild(recordUI);

    // Main input bar (flex row: composeBox + sendBtn)
    var inputBar = mk('div', 'background:#fff;border-top:1px solid #f0f4f8;padding:8px 10px 10px;display:flex;align-items:flex-end;gap:8px;'); E.inputBar = inputBar;

    // Compose box: unified bordered area containing image previews + textarea + action row
    var composeBox = mk('div'); composeBox.className = 'lc-compose'; composeBox.id = '__lc_compose_box__';

    // Image preview area inside compose box
    var imgPreview = mk('div', 'display:none;flex-wrap:wrap;gap:6px;padding:8px 10px 4px;');
    imgPreview.id = '__lc_img_preview__'; composeBox.appendChild(imgPreview);

    // Textarea inside compose box
    var textarea = mk('textarea'); textarea.id = '__lc_textarea__'; textarea.className = 'lc-ta'; textarea.rows = 1; textarea.placeholder = 'Write a message…';
    textarea.oninput = function () { this.style.height = 'auto'; this.style.height = Math.min(this.scrollHeight, 96) + 'px'; };
    var tyTimer; textarea.addEventListener('input', function () { if (conversationId && S.socket) { S.socket.emit('typing:start', { conversationId: conversationId }); clearTimeout(tyTimer); tyTimer = setTimeout(function () { S.socket.emit('typing:stop', { conversationId: conversationId }); }, 1500); } });
    textarea.onkeydown = function (ev) { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); doSend(); } };
    E.textarea = textarea; composeBox.appendChild(textarea);

    // Action row inside compose box
    var actionBar = mk('div', 'display:flex;align-items:center;gap:0;padding:2px 8px 8px;');
    var fileInput = mk('input'); fileInput.type = 'file'; fileInput.multiple = true; fileInput.style.display = 'none';
    fileInput.accept = 'image/jpeg,image/jpg,image/png,image/webp';
    fileInput.onchange = function () { addFiles(Array.from(this.files)); this.value = ''; };
    E.fileInput = fileInput;
    function aBtn(svg, title, fn) { var b = mk('button'); b.className = 'lc-abtn'; b.title = title; b.innerHTML = svg; b.onclick = fn; return b; }
    var eSVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 13s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>';
    var fSVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
    var mSVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/><path d="M19 10v2a7 7 0 01-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>';
    actionBar.appendChild(aBtn(eSVG, 'Emoji', function (ev) { ev.stopPropagation(); toggleEmoji(); }));
    actionBar.appendChild(aBtn(fSVG, 'Attach image', function () { fileInput.click(); }));
    actionBar.appendChild(aBtn(mSVG, 'Voice message', startRecording));
    if (GIPHY_KEY) { var gSVG = '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="1" y="1" width="18" height="18" rx="3"/><text x="3.5" y="13.5" style="font-size:7.5px;font-weight:800;fill:currentColor;stroke:none;font-family:sans-serif;">GIF</text></svg>'; actionBar.appendChild(aBtn(gSVG, 'GIF', function (ev) { ev.stopPropagation(); toggleGif(); })); }
    actionBar.appendChild(fileInput);

    // Send button inside action bar, right-aligned via margin-left:auto on .lc-sbtn
    var sendBtn = mk('button'); sendBtn.id = '__lc_send_btn__'; sendBtn.className = 'lc-sbtn';
    sendBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>';
    sendBtn.onclick = doSend; E.sendBtn = sendBtn;
    actionBar.appendChild(sendBtn);

    composeBox.appendChild(actionBar);
    inputBar.style.gap = '0';
    inputBar.appendChild(composeBox);
    inputCon.appendChild(inputBar);

    // Closed-chat bar (shown instead of input when conversation is closed)
    var closedBar = mk('div', 'display:none;flex-shrink:0;padding:14px 16px;background:#f9fafb;border-top:1px solid #f0f4f8;text-align:center;');
    closedBar.id = '__lc_closed_bar__';
    closedBar.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;"><button id="__lc_back_btn__" style="border:none;background:none;cursor:pointer;font-size:12px;color:#6b7280;padding:0;display:flex;align-items:center;gap:4px;">' + chevL() + 'Back</button><div style="display:flex;align-items:center;gap:5px;"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg><span style="font-size:12px;color:#6b7280;font-weight:500;">Conversation closed</span></div></div><button id="__lc_new_chat_btn__" style="width:100%;padding:9px 16px;background:var(--lc-c,#ea4e00);color:#fff;border:none;border-radius:10px;font-size:13px;font-weight:600;font-family:inherit;cursor:pointer;">Start new conversation</button>';
    chatArea.appendChild(closedBar);

    msgsPanel.appendChild(chatArea);
    msgsPanel.appendChild(inputCon);

    // ── CLOSED VIEW: "Start a new chat" + "Recent" conversations ───────────
    var closedView = mk('div', 'display:none;flex-direction:column;flex:1;overflow-y:auto;background:#f0f4f8;');
    closedView.id = '__lc_closed_view__'; closedView.className = 'lc-scroll';

    // Start a new chat section
    var cvStart = mk('div', 'padding:16px 14px 12px;');
    var cvTitle = mk('div', 'font-size:14px;font-weight:700;color:#1a1a2e;margin-bottom:10px;');
    cvTitle.textContent = 'Start a new chat';
    var newConvCard = mk('div', 'background:#fff;border:1.5px solid var(--lc-c,#ea4e00);border-radius:12px;padding:12px 14px;cursor:pointer;display:flex;align-items:center;gap:12px;box-shadow:0 1px 4px rgba(0,0,0,.06);transition:box-shadow .15s;');
    newConvCard.id = '__lc_new_conv_card__';
    newConvCard.innerHTML = '<div style="flex:1;min-width:0;"><div style="font-size:13px;font-weight:700;color:#1a1a2e;margin-bottom:3px;line-height:1.25;">New Conversation</div><div style="font-size:12px;color:#6b7280;line-height:1.25;">We typically reply in a few minutes</div></div><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--lc-c,#ea4e00)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>';
    newConvCard.onmouseover = function () { this.style.boxShadow = '0 4px 14px rgba(0,0,0,.1)'; };
    newConvCard.onmouseout = function () { this.style.boxShadow = '0 1px 4px rgba(0,0,0,.06)'; };
    newConvCard.onclick = startNewChat;
    cvStart.appendChild(cvTitle); cvStart.appendChild(newConvCard);
    closedView.appendChild(cvStart);

    // Recent conversations section
    var cvRecent = mk('div', 'padding:4px 14px 14px;');
    var cvRecentTitle = mk('div', 'font-size:13px;font-weight:700;color:#1a1a2e;margin-bottom:8px;');
    cvRecentTitle.textContent = 'Recent';
    var cvRecentList = mk('div', 'background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.07);');
    cvRecentList.id = '__lc_recent_list__';
    cvRecent.appendChild(cvRecentTitle); cvRecent.appendChild(cvRecentList);
    closedView.appendChild(cvRecent);
    msgsPanel.appendChild(closedView);

    popup.appendChild(msgsPanel);

    // ── ARTICLES PANEL ─────────────────────────────────────────────────────
    var artsPanel = mk('div', 'display:none;flex-direction:column;flex:1;overflow:hidden;');
    artsPanel.id = '__lc_tab_articles__';

    // List view
    var artsListView = mk('div', 'display:flex;flex-direction:column;flex:1;overflow:hidden;');
    artsListView.id = '__lc_arts_list__';
    var artsHeader = mk('div', 'padding:14px 14px;background:#fff;border-bottom:1px solid #f0f4f8;flex-shrink:0;');
    artsHeader.innerHTML = '<div style="font-size:14px;font-weight:700;color:#1a1a2e;line-height:1.25;">Help Articles</div><div id="__lc_arts_sub__" style="font-size:12px;color:#8b97a2;margin-top:2px;line-height:1.25;">Browse our knowledge base</div>';
    var artsBody = mk('div', 'flex:1;overflow-y:auto;padding:10px 0 14px;background:#f0f4f8;');
    artsBody.id = '__lc_art_body__'; artsBody.className = 'lc-scroll';
    artsListView.appendChild(artsHeader); artsListView.appendChild(artsBody);
    artsPanel.appendChild(artsListView);

    // Detail view
    var artDetail = mk('div', 'display:none;flex-direction:column;flex:1;overflow:hidden;');
    artDetail.id = '__lc_art_detail__';
    var detailTopBar = mk('div', 'display:flex;align-items:center;gap:8px;padding:10px 14px;background:#fff;border-bottom:1px solid #f0f4f8;flex-shrink:0;');
    var backBtn = mk('button', 'border:none;background:none;cursor:pointer;padding:4px;border-radius:6px;display:flex;align-items:center;color:#8b97a2;flex-shrink:0;');
    backBtn.innerHTML = chevL(); backBtn.onclick = showArticleList;
    var detailTitleEl = mk('div', 'font-size:13px;font-weight:600;color:#1a1a2e;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;');
    detailTitleEl.id = '__lc_detail_title__';
    detailTopBar.appendChild(backBtn); detailTopBar.appendChild(detailTitleEl);
    var detailContent = mk('div', 'flex:1;overflow-y:auto;padding:16px 14px;background:#fff;');
    detailContent.id = '__lc_detail_content__'; detailContent.className = 'lc-scroll';
    artDetail.appendChild(detailTopBar); artDetail.appendChild(detailContent);
    artsPanel.appendChild(artDetail);
    popup.appendChild(artsPanel);

    // ── Launcher ───────────────────────────────────────────────────────────
    var launcherWrap = mk('div', 'position:relative;');
    var badge = mk('div', 'display:none;position:absolute;top:-3px;right:-3px;width:18px;height:18px;border-radius:50%;background:#ef4444;color:#fff;font-size:10px;font-weight:700;align-items:center;justify-content:center;border:2px solid #fff;z-index:1;');
    badge.id = '__lc_badge__'; E.badge = badge;
    var launcher = mk('button'); launcher.id = '__lc_launcher__'; launcher.className = 'lc-launcher';
    launcher.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>';
    launcher.onclick = function () { unlockAudio(); togglePopup(!S.open); }; E.launcher = launcher;
    launcherWrap.appendChild(badge); launcherWrap.appendChild(launcher);
    root.appendChild(popup); root.appendChild(launcherWrap);
    document.body.appendChild(root);

    document.addEventListener('click', function () { closeEmoji(); closeGif(); });
    popup.addEventListener('click', function (ev) { ev.stopPropagation(); });
    renderEmojis('', 'Smileys');
  }

  // ── Tab Switching ──────────────────────────────────────────────────────────
  function switchTab(tab) {
    var panels = { home: '__lc_tab_home__', messages: '__lc_tab_messages__', articles: '__lc_tab_articles__' };
    Object.keys(panels).forEach(function (t) { var p = document.getElementById(panels[t]); if (p) p.style.display = t === tab ? 'flex' : 'none'; });
    if (E.navHome) E.navHome.style.opacity = tab === 'home' ? '1' : '0.5';
    if (E.navMessages) E.navMessages.classList.toggle('lc-on', tab === 'messages');
    if (E.navArticles) E.navArticles.classList.toggle('lc-on', tab === 'articles');
    S.tab = tab;
    if (tab === 'articles') renderArticleList();
    if (tab === 'messages') setTimeout(function () { if (E.msgList) E.msgList.scrollTop = E.msgList.scrollHeight; }, 50);
  }

  function togglePopup(open) {
    S.open = open;
    if (!E.popup) return;
    E.popup.style.display = open ? 'flex' : 'none';
    if (open) { hideBadge(); switchTab(S.tab); if (S.tab === 'messages') setTimeout(function () { if (E.msgList) E.msgList.scrollTop = E.msgList.scrollHeight; }, 50); }
    if (E.launcher) { var closedIcon = S.widget.chatImage ? '<img src="' + BASE_URL + S.widget.chatImage + '" style="width:56px;height:56px;object-fit:cover;"/>' : '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>'; E.launcher.innerHTML = open ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' : closedIcon; }
  }

  // ── Emoji ──────────────────────────────────────────────────────────────────
  function twemojiUrl(em) {
    var pts = []; var i = 0;
    while (i < em.length) { var cp = em.codePointAt(i); pts.push(cp.toString(16)); i += cp > 0xFFFF ? 2 : 1; }
    return 'https://cdn.jsdelivr.net/npm/emoji-datasource-apple/img/apple/64/' + pts.join('-') + '.png';
  }
  // Render text with Apple emoji images instead of OS system glyphs
  function renderEmojiText(el, text) {
    el.innerHTML = '';
    if (!text) return;
    // Match: flag pairs, surrogate-pair emoji (+ optional ZWJ chains/FE0F), BMP symbols
    var re = /\uD83C[\uDDE0-\uDDFF]\uD83C[\uDDE0-\uDDFF]|[\uD800-\uDBFF][\uDC00-\uDFFF](?:‍[\uD800-\uDBFF][\uDC00-\uDFFF]|️)*|[☀-➿]️?/g;
    var last = 0, frag = document.createDocumentFragment(), m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
      frag.appendChild((function (em) {
        var img = document.createElement('img');
        img.src = twemojiUrl(em); img.alt = em;
        img.style.cssText = 'width:18px;height:18px;display:inline-block;vertical-align:-3px;';
        img.onerror = function () { try { this.parentNode.replaceChild(document.createTextNode(em), this); } catch (e) { } };
        return img;
      })(m[0]));
      last = m.index + m[0].length;
    }
    if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    el.appendChild(frag);
  }
  function renderEmojis(query, cat) {
    var grid = document.getElementById('__lc_emoji_grid__'); if (!grid) return; grid.innerHTML = '';
    var list = query ? (function () { var r = []; Object.values(EMOJIS).forEach(function (a) { a.forEach(function (e) { if (r.length < 80) r.push(e); }); }); return r; })() : (EMOJIS[cat || 'Smileys'] || []);
    list.forEach(function (emoji) {
      var b = mk('button'); b.className = 'lc-ebtn'; b.title = emoji;
      var img = document.createElement('img');
      img.src = twemojiUrl(emoji); img.alt = emoji;
      img.style.cssText = 'width:22px;height:22px;display:block;pointer-events:none;';
      img.onerror = function () { this.style.display = 'none'; b.textContent = emoji; b.style.fontSize = '18px'; };
      b.appendChild(img);
      b.onclick = function (ev) { ev.stopPropagation(); insertEmoji(emoji); };
      grid.appendChild(b);
    });
  }
  function insertEmoji(emoji) {
    if (!E.textarea) return; var ta = E.textarea, s = ta.selectionStart, e = ta.selectionEnd;
    ta.value = ta.value.substring(0, s) + emoji + ta.value.substring(e); ta.selectionStart = ta.selectionEnd = s + emoji.length; ta.focus();
    ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 96) + 'px';
  }
  function toggleEmoji() { S.emojiOpen = !S.emojiOpen; S.gifOpen = false; var ep = document.getElementById('__lc_emoji_picker__'), gp = document.getElementById('__lc_gif_picker__'); if (ep) ep.style.display = S.emojiOpen ? 'flex' : 'none'; if (gp) gp.style.display = 'none'; }
  function closeEmoji() { S.emojiOpen = false; var ep = document.getElementById('__lc_emoji_picker__'); if (ep) ep.style.display = 'none'; }

  // ── GIF ────────────────────────────────────────────────────────────────────
  function loadGifs(query) {
    var url = query ? 'https://api.giphy.com/v1/gifs/search?api_key=' + GIPHY_KEY + '&q=' + encodeURIComponent(query) + '&limit=16&rating=g' : 'https://api.giphy.com/v1/gifs/trending?api_key=' + GIPHY_KEY + '&limit=16&rating=g';
    var grid = document.getElementById('__lc_gif_grid__'); if (grid) grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:24px;color:#9ca3af;font-size:12px;">Loading…</div>';
    fetch(url).then(function (r) { return r.json(); }).then(function (data) {
      if (!grid) return; grid.innerHTML = '';
      (data.data || []).forEach(function (gif) { var img = mk('img', 'width:100%;height:80px;object-fit:cover;border-radius:6px;display:block;'); img.src = gif.images.fixed_height_small.url; img.loading = 'lazy'; var w = mk('div'); w.className = 'lc-gitem'; w.appendChild(img); w.onclick = function () { sendGif(gif.images.fixed_height.url, gif.title); closeGif(); }; grid.appendChild(w); });
      if (!data.data || !data.data.length) grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:24px;color:#9ca3af;font-size:12px;">No GIFs found</div>';
    }).catch(function () { if (grid) grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:24px;color:#ef4444;font-size:12px;">Failed to load</div>'; });
  }
  function toggleGif() { S.gifOpen = !S.gifOpen; S.emojiOpen = false; var gp = document.getElementById('__lc_gif_picker__'), ep = document.getElementById('__lc_emoji_picker__'); if (ep) ep.style.display = 'none'; if (gp) { gp.style.display = S.gifOpen ? 'flex' : 'none'; if (S.gifOpen && !S.gifResults.length) loadGifs(''); } }
  function closeGif() { S.gifOpen = false; var gp = document.getElementById('__lc_gif_picker__'); if (gp) gp.style.display = 'none'; }
  function sendGif(gifUrl, title) {
    addLocalMessage({ type: 'gif', gifUrl: gifUrl, content: title || 'GIF', sender: { type: 'visitor', name: S.name } });
    if (!S.infoGiven) { startConversation('GIF: ' + gifUrl); return; }
    if (conversationId) apiFetch('/api/widget/messages/' + conversationId, { method: 'POST', body: JSON.stringify({ content: gifUrl, type: 'gif', visitorId: visitorId }) }).catch(function () { });
  }

  // ── Files ──────────────────────────────────────────────────────────────────
  var ALLOWED_IMG_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  var MAX_IMG_SIZE = 10 * 1024 * 1024;
  function addFiles(files) {
    var valid = [];
    Array.prototype.forEach.call(files, function (f) {
      if (ALLOWED_IMG_TYPES.indexOf(f.type) === -1) { alert(f.name + ': Only JPG, PNG and WebP images are allowed.'); return; }
      if (f.size > MAX_IMG_SIZE) { alert(f.name + ': Image must be under 10 MB.'); return; }
      valid.push(f);
    });
    if (!valid.length) return;
    if (S.pendingFiles.length + valid.length > 5) { alert('Maximum 5 images allowed.'); return; }
    S.pendingFiles = S.pendingFiles.concat(valid);
    renderImagePreviews();
  }
  function renderImagePreviews() {
    var strip = document.getElementById('__lc_img_preview__'); if (!strip) return;
    strip.querySelectorAll('img[data-obj]').forEach(function (img) { try { URL.revokeObjectURL(img.src); } catch (e) { } });
    strip.innerHTML = '';
    if (!S.pendingFiles.length) { strip.style.display = 'none'; return; }
    strip.style.display = 'flex';
    S.pendingFiles.forEach(function (f, i) {
      var wrapper = mk('div', 'position:relative;width:68px;height:68px;border-radius:8px;overflow:hidden;flex-shrink:0;background:#f3f4f6;');
      var objUrl = URL.createObjectURL(f);
      var img = mk('img', 'width:100%;height:100%;object-fit:cover;display:block;');
      img.src = objUrl; img.setAttribute('data-obj', '1'); wrapper.appendChild(img);
      var xBtn = mk('button', 'position:absolute;top:3px;right:3px;width:18px;height:18px;border-radius:50%;background:rgba(0,0,0,.55);color:#fff;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:11px;line-height:1;padding:0;');
      xBtn.innerHTML = '&#215;';
      xBtn.onclick = (function (idx, url) { return function (ev) { ev.stopPropagation(); try { URL.revokeObjectURL(url); } catch (e) { } S.pendingFiles.splice(idx, 1); renderImagePreviews(); }; })(i, objUrl);
      wrapper.appendChild(xBtn); strip.appendChild(wrapper);
    });
  }

  // ── Audio ──────────────────────────────────────────────────────────────────
  var recInterval, recSeconds = 0;
  function startRecording() {
    if (!navigator.mediaDevices) { alert('Audio recording not supported'); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      S.audioChunks = []; S.mediaRecorder = new MediaRecorder(stream);
      S.mediaRecorder.ondataavailable = function (ev) { if (ev.data.size) S.audioChunks.push(ev.data); };
      S.mediaRecorder.start(); S.recording = true; recSeconds = 0; showRecordingUI(true);
      recInterval = setInterval(function () { recSeconds++; var m = Math.floor(recSeconds / 60), s = recSeconds % 60; var t = document.getElementById('__lc_rec_timer__'); if (t) t.textContent = '● ' + m + ':' + (s < 10 ? '0' : '') + s; }, 1000);
    }).catch(function () { alert('Microphone access denied'); });
  }
  function stopRecording(cancel) {
    clearInterval(recInterval); showRecordingUI(false); S.recording = false; if (!S.mediaRecorder) return;
    S.mediaRecorder.onstop = function () {
      if (S.mediaRecorder.stream) S.mediaRecorder.stream.getTracks().forEach(function (t) { t.stop(); });
      if (!cancel && S.audioChunks.length) { var blob = new Blob(S.audioChunks, { type: 'audio/webm' }); S.pendingFiles = [new File([blob], 'voice_' + Date.now() + '.webm', { type: 'audio/webm' })]; doSend(); }
    };
    S.mediaRecorder.stop();
  }
  function showRecordingUI(show) {
    var ru = document.getElementById('__lc_recording_ui__'); if (ru) ru.style.display = show ? 'flex' : 'none';
    if (E.inputBar) E.inputBar.style.display = show ? 'none' : 'flex';
  }

  // ── Sending ────────────────────────────────────────────────────────────────
  function doSend() {
    if (S.chatClosed) return;
    var text = E.textarea ? E.textarea.value.trim() : '', files = S.pendingFiles.slice();
    if (!text && !files.length) return;
    if (!S.infoGiven) {
      S.name = E.nameInput ? E.nameInput.value.trim() : S.name; S.email = E.emailInput ? E.emailInput.value.trim() : S.email;
      if (!S.name) { if (E.nameInput) E.nameInput.focus(); return; } if (!S.email) { if (E.emailInput) E.emailInput.focus(); return; }
      startConversation(text, files); return;
    }
    if (E.textarea) { E.textarea.value = ''; E.textarea.style.height = 'auto'; }
    S.pendingFiles = []; renderImagePreviews(); closeEmoji(); closeGif();
    if (files.length) {
      var fd = new FormData(); if (text) fd.append('content', text); fd.append('visitorId', visitorId); files.forEach(function (f) { fd.append('files', f); });
      addLocalMessage({ type: files[0].type.startsWith('audio') ? 'audio' : 'file', content: text, files: files, sender: { type: 'visitor', name: S.name } });
      fetch(BASE_URL + '/api/widget/messages/' + conversationId, { method: 'POST', body: fd }).catch(function () { });
    } else {
      addLocalMessage({ type: 'text', content: text, sender: { type: 'visitor', name: S.name } });
      apiFetch('/api/widget/messages/' + conversationId, { method: 'POST', body: JSON.stringify({ content: text, visitorId: visitorId }) }).catch(function () { });
    }
  }
  function startConversation(message, files) {
    apiFetch('/api/widget/conversation', { method: 'POST', body: JSON.stringify({ companyId: COMPANY_ID, visitorId: visitorId, name: S.name, email: S.email, message: message || '(attachment)' }) })
      .then(function (res) {
        if (!res.success) return;
        conversationId = res.data.conversationId; S.infoGiven = true;
        if (S.socket) S.socket.emit('conversation:join', conversationId);
        showChatArea(); if (message) addLocalMessage({ type: 'text', content: message, sender: { type: 'visitor', name: S.name } });
        if (E.textarea) { E.textarea.value = ''; E.textarea.style.height = 'auto'; } S.pendingFiles = []; renderImagePreviews();
        if (files && files.length) { var fd = new FormData(); fd.append('visitorId', visitorId); files.forEach(function (f) { fd.append('files', f); }); addLocalMessage({ type: 'file', files: files, sender: { type: 'visitor', name: S.name } }); fetch(BASE_URL + '/api/widget/messages/' + conversationId, { method: 'POST', body: fd }).catch(function () { }); }
      }).catch(function () { alert('Failed to start conversation. Please try again.'); });
  }
  function addLocalMessage(msg) { msg._id = 'local_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6); msg.createdAt = new Date(); S.messages.push(msg); renderMessages(); }

  // ── Render Messages ────────────────────────────────────────────────────────
  function renderMessages() {
    var list = document.getElementById('__lc_messages__'); if (!list) return;
    var existing = {}; list.querySelectorAll('[data-id]').forEach(function (n) { existing[n.getAttribute('data-id')] = true; });
    S.messages.forEach(function (msg) {
      if (existing[msg._id]) return;
      var row = mk('div'); row.setAttribute('data-id', msg._id);
      if (msg.sender && msg.sender.type === 'system') {
        row.style.cssText = 'text-align:center;padding:4px 0;'; var sp = mk('span', 'font-size:11px;color:#9ca3af;background:#f3f4f6;padding:3px 12px;border-radius:20px;display:inline-block;'); sp.textContent = msg.content; row.appendChild(sp); list.insertBefore(row, document.getElementById('__lc_typing__')); return;
      }
      var isV = msg.sender && msg.sender.type === 'visitor', color = S.widget.color || '#ea4e00';
      row.style.cssText = 'display:flex;align-items:flex-end;gap:6px;' + (isV ? 'flex-direction:row-reverse;' : '');
      var avatar = mk('div', 'width:26px;height:26px;border-radius:50%;flex-shrink:0;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;');
      avatar.style.background = isV ? '#e0e7ff' : color; avatar.style.color = isV ? '#4338ca' : '#fff';
      var agentAvatar = !isV && S.agent && S.agent.avatar;
      if (agentAvatar) {
        var agImg = mk('img', 'width:100%;height:100%;object-fit:cover;');
        agImg.src = agentAvatar.startsWith('http') ? agentAvatar : BASE_URL + agentAvatar;
        avatar.appendChild(agImg);
      } else {
        avatar.textContent = ((msg.sender && msg.sender.name ? msg.sender.name[0] : (isV ? 'Y' : 'A')) + '').toUpperCase();
      }
      var wrap = mk('div', 'max-width:230px;display:flex;flex-direction:column;gap:2px;');

      if (msg.type === 'gif' && msg.gifUrl) { var gi = mk('img', 'max-width:200px;border-radius:12px;display:block;'); gi.src = msg.gifUrl; wrap.appendChild(gi); }
      else if (msg.type === 'audio' || (msg.files && msg.files[0] && msg.files[0].type && msg.files[0].type.startsWith('audio'))) { var ab = mk('div', 'display:flex;align-items:center;gap:8px;border-radius:12px;padding:10px 14px;'); ab.style.background = isV ? color : '#f3f4f6'; ab.innerHTML = '<span style="font-size:18px;">🎤</span><span style="font-size:12px;color:' + (isV ? '#fff' : '#374151') + ';">Voice message</span>'; wrap.appendChild(ab); }
      else if (msg.attachments && msg.attachments.length) {
        msg.attachments.forEach(function (att) {
          if (att.mimeType && att.mimeType.startsWith('image/')) { var i2 = mk('img', 'max-width:200px;border-radius:12px;cursor:pointer;display:block;'); i2.src = BASE_URL + att.url; i2.onclick = function () { window.open(BASE_URL + att.url, '_blank'); }; wrap.appendChild(i2); }
          else if (att.mimeType && att.mimeType.startsWith('audio/')) { var ae = document.createElement('audio'); ae.controls = true; ae.src = BASE_URL + att.url; ae.style.cssText = 'max-width:200px;border-radius:8px;'; wrap.appendChild(ae); }
          else { var fl = mk('a', 'display:flex;align-items:center;gap:8px;border-radius:12px;padding:10px 14px;text-decoration:none;'); fl.href = BASE_URL + att.url; fl.target = '_blank'; fl.style.background = isV ? color : '#f3f4f6'; fl.innerHTML = '<span style="font-size:18px;">📎</span><span style="font-size:12px;font-weight:600;color:' + (isV ? '#fff' : '#111') + ';max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + att.name + '</span>'; wrap.appendChild(fl); }
        });
      } else if (msg.files && msg.files.length) {
        msg.files.forEach(function (f) {
          if (f.type && f.type.startsWith('image/')) {
            var objUrl = URL.createObjectURL(f);
            var pi = mk('img', 'max-width:200px;max-height:160px;border-radius:12px;display:block;object-fit:cover;cursor:pointer;');
            pi.src = objUrl; pi.onclick = function () { window.open(objUrl, '_blank'); };
            wrap.appendChild(pi);
          } else if (f.type && f.type.startsWith('audio/')) {
            var ab2 = mk('div', 'display:flex;align-items:center;gap:8px;border-radius:12px;padding:10px 14px;'); ab2.style.background = isV ? color : '#f3f4f6'; ab2.innerHTML = '<span style="font-size:18px;">🎤</span><span style="font-size:12px;color:' + (isV ? '#fff' : '#374151') + ';">Voice message</span>'; wrap.appendChild(ab2);
          } else {
            var fc = mk('div', 'display:flex;align-items:center;gap:6px;border-radius:12px;padding:10px 14px;'); fc.style.background = isV ? color : '#f3f4f6'; fc.innerHTML = '<span style="font-size:16px;">📎</span><span style="font-size:12px;font-weight:500;color:' + (isV ? '#fff' : '#374151') + ';max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + f.name + '</span>'; wrap.appendChild(fc);
          }
        });
      }
      if (msg.content && msg.type !== 'gif') {
        var bubble = mk('div', 'padding:10px 13px;border-radius:14px;font-size:13px;line-height:1.5;word-break:break-word;white-space:pre-wrap;');
        bubble.style.borderBottomRightRadius = isV ? '3px' : '14px'; bubble.style.borderBottomLeftRadius = isV ? '14px' : '3px';
        if (isV) { bubble.style.background = color; bubble.style.color = '#fff'; } else { bubble.style.background = '#fff'; bubble.style.color = '#1f2937'; bubble.style.boxShadow = '0 1px 4px rgba(0,0,0,.07)'; }
        renderEmojiText(bubble, msg.content); wrap.appendChild(bubble);
      }
      if (wrap.children.length) { var te = mk('div', 'font-size:10px;color:#9ca3af;margin-top:1px;' + (isV ? 'text-align:right;' : '')); te.textContent = timeAgo(msg.createdAt); wrap.appendChild(te); row.appendChild(avatar); row.appendChild(wrap); list.insertBefore(row, document.getElementById('__lc_typing__')); }
    });
    list.scrollTop = list.scrollHeight;
  }
  function showChatArea() { var inf = document.getElementById('__lc_info_form__'), cha = document.getElementById('__lc_chat_area__'); if (inf) inf.style.display = 'none'; if (cha) cha.style.display = 'flex'; }
  function showClosedChat() {
    S.chatClosed = true;
    // Hide infoForm and chatArea; show the closed view panel
    var inf = document.getElementById('__lc_info_form__'); if (inf) inf.style.display = 'none';
    var cha = document.getElementById('__lc_chat_area__'); if (cha) cha.style.display = 'none';
    var ic = document.getElementById('__lc_input_con__'); if (ic) ic.style.display = 'none';
    var cv = document.getElementById('__lc_closed_view__'); if (cv) cv.style.display = 'flex';
    populateRecentList();
  }
  function populateRecentList() {
    var list = document.getElementById('__lc_recent_list__'); if (!list) return; list.innerHTML = '';
    // Find the last non-system message for preview
    var lastMsg = null;
    for (var i = S.messages.length - 1; i >= 0; i--) { var m = S.messages[i]; if (m.content && m.sender && m.sender.type !== 'system') { lastMsg = m; break; } }
    if (!lastMsg && !S.messages.length) { list.parentElement && (list.parentElement.style.display = 'none'); return; }
    // Prefer assigned agent → last agent message sender → generic fallback
    var agentName = (S.assignedAgent && S.assignedAgent.name) ? S.assignedAgent.name : null;
    if (!agentName) { for (var j = S.messages.length - 1; j >= 0; j--) { var am = S.messages[j]; if (am.sender && am.sender.type === 'agent' && am.sender.name) { agentName = am.sender.name; break; } } }
    if (!agentName) agentName = 'Support';
    var preview = (lastMsg && lastMsg.content) ? lastMsg.content.substring(0, 60) : '';
    var ts = lastMsg ? timeAgo(lastMsg.createdAt) : '';
    var item = mk('div', 'display:flex;align-items:center;gap:8px;padding:12px 12px;cursor:pointer;transition:background .1s;');
    item.onmouseover = function () { this.style.background = '#f8fafc'; };
    item.onmouseout = function () { this.style.background = ''; };
    item.innerHTML = '<div style="flex:1;min-width:0;"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:3px;"><span style="font-size:13px;font-weight:600;color:#1a1a2e;line-height:1.25;">' + agentName + '</span><span style="font-size:11px;color:#9ca3af;flex-shrink:0;margin-left:8px;">' + ts + '</span></div><div style="font-size:12px;color:#6b7280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.25;">' + preview + '</div></div>' + chevR();
    item.onclick = showReadOnlyChat;
    list.appendChild(item);
  }
  function showReadOnlyChat() {
    // Show old messages read-only (no input, locked bar at bottom)
    var cv = document.getElementById('__lc_closed_view__'); if (cv) cv.style.display = 'none';
    var cha = document.getElementById('__lc_chat_area__'); if (cha) cha.style.display = 'flex';
    var ic = document.getElementById('__lc_input_con__'); if (ic) ic.style.display = 'block';
    if (E.inputBar) E.inputBar.style.display = 'none';
    var cb = document.getElementById('__lc_closed_bar__'); if (cb) cb.style.display = 'block';
    var nb = document.getElementById('__lc_new_chat_btn__'); if (nb) nb.onclick = startNewChat;
    var bb = document.getElementById('__lc_back_btn__'); if (bb) bb.onclick = function () { if (cha) cha.style.display = 'none'; if (cb) cb.style.display = 'none'; var cv2 = document.getElementById('__lc_closed_view__'); if (cv2) cv2.style.display = 'flex'; };
    if (E.msgList) E.msgList.scrollTop = E.msgList.scrollHeight;
  }
  function startNewChat() {
    conversationId = null;
    S.chatClosed = false; S.infoGiven = false; S.messages = []; S.assignedAgent = null;
    updateAgentBar();
    // Hide all panels
    var cv = document.getElementById('__lc_closed_view__'); if (cv) cv.style.display = 'none';
    var cha = document.getElementById('__lc_chat_area__'); if (cha) cha.style.display = 'none';
    var cb = document.getElementById('__lc_closed_bar__'); if (cb) cb.style.display = 'none';
    var ic = document.getElementById('__lc_input_con__'); if (ic) ic.style.display = 'block';
    if (E.inputBar) E.inputBar.style.display = 'flex';
    // Clear old messages DOM
    var ml = document.getElementById('__lc_messages__');
    if (ml) { ml.innerHTML = ''; var tr = mk('div', 'display:none;align-items:center;gap:6px;'); tr.id = '__lc_typing__'; ml.appendChild(tr); }
    // Show info form (pre-filled)
    var inf = document.getElementById('__lc_info_form__');
    if (inf) { inf.style.display = 'flex'; if (E.nameInput) E.nameInput.value = S.name; if (E.emailInput) E.emailInput.value = S.email; }
  }
  function addSystemMessage(text) { S.messages.push({ _id: 'sys_' + Date.now(), sender: { type: 'system' }, content: text, createdAt: new Date() }); renderMessages(); }

  // ── Articles ───────────────────────────────────────────────────────────────
  function loadArticles() {
    apiFetch('/api/articles/public?companyId=' + COMPANY_ID).then(function (res) {
      if (!res.success) return;
      S.articles = res.data || []; S.groupedArticles = res.grouped || {};
      var cnt = S.articles.length, txt = cnt + ' article' + (cnt !== 1 ? 's' : '');
      var ac = document.getElementById('__lc_art_count__'); if (ac) ac.textContent = txt;
      var sub = document.getElementById('__lc_arts_sub__'); if (sub) sub.textContent = txt + ' available';
      renderRecentArticles(); updateAgentCard();
    }).catch(function () { });
  }
  function renderRecentArticles() {
    var wrap = document.getElementById('__lc_recent_arts__'); if (!wrap) return;
    var recent = S.articles.slice(0, 3); if (!recent.length) { wrap.style.display = 'none'; return; }
    wrap.style.display = 'block'; wrap.innerHTML = '';
    recent.forEach(function (a) { var item = mk('div'); item.className = 'lc-alink'; item.textContent = a.title; item.onclick = function () { switchTab('articles'); openArticleDetail(a); }; wrap.appendChild(item); });
  }
  function updateAgentCard() {
    var card = document.getElementById('__lc_agent_card__'); if (!card) return; var on = S.agentOnline;
    card.innerHTML = '<div style="font-size:12px;font-weight:700;color:#1a1a2e;margin-bottom:6px;line-height:1.2;">Our team</div><div style="display:flex;align-items:center;gap:5px;"><div style="width:7px;height:7px;border-radius:50%;background:' + (on ? '#22c55e' : '#9ca3af') + ';flex-shrink:0;"></div><span style="font-size:12px;color:' + (on ? '#16a34a' : '#6b7280') + ';font-weight:500;">' + (on ? 'Online now' : 'Offline') + '</span></div>';
  }
  function updateAgentBar() {
    var bar = document.getElementById('__lc_agent_bar__'); if (!bar) return;
    if (!S.assignedAgent) { bar.style.display = 'none'; return; }
    bar.style.display = 'flex';
    var ag = S.assignedAgent;
    var online = !!ag.isOnline;
    var dotColor = online ? '#22c55e' : '#9ca3af';
    var statusColor = online ? '#22c55e' : '#6b7280';
    var statusText = online ? 'Online' : 'Offline';
    var avatarInner = ag.avatar
      ? '<img src="' + (ag.avatar.startsWith('http') ? ag.avatar : BASE_URL + ag.avatar) + '" style="width:100%;height:100%;object-fit:cover;" />'
      : '<span style="font-size:12px;font-weight:700;color:#ea4e00;">' + (ag.name ? ag.name[0].toUpperCase() : 'A') + '</span>';
    bar.innerHTML = '<div style="position:relative;flex-shrink:0;"><div style="width:30px;height:30px;border-radius:50%;overflow:hidden;background:#ffe6d5;display:flex;align-items:center;justify-content:center;">' + avatarInner + '</div><div style="position:absolute;bottom:0px;right:0px;width:8px;height:8px;border-radius:50%;background:' + dotColor + ';border:1.5px solid #fff;"></div></div><div style="flex:1;min-width:0;"><div style="font-size:12px;font-weight:600;color:#1a1a2e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2;">' + (ag.name || 'Support Agent') + '</div><div style="font-size:11px;font-weight:500;margin-top:1px;color:' + statusColor + ';line-height:1.2;">' + statusText + '</div></div>';
  }
  function renderArticleList() {
    var lv = document.getElementById('__lc_arts_list__'), dv = document.getElementById('__lc_art_detail__');
    if (lv) lv.style.display = 'flex'; if (dv) dv.style.display = 'none';
    var body = document.getElementById('__lc_art_body__'); if (!body) return; body.innerHTML = '';
    if (!S.articles.length) { body.innerHTML = '<div style="text-align:center;padding:48px 20px;color:#9ca3af;font-size:13px;">No articles yet</div>'; return; }
    Object.keys(S.groupedArticles).forEach(function (cat) {
      var arts = S.groupedArticles[cat];
      var section = mk('div', 'background:#fff;margin:8px 10px;border-radius:10px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.07);');
      var catHead = mk('div', 'padding:10px 14px 6px;');
      catHead.innerHTML = '<div style="font-size:12px;font-weight:700;color:#1a1a2e;line-height:1.25;">' + cat + '</div><div style="font-size:11px;color:#8b97a2;margin-top:2px;line-height:1.25;">' + arts.length + ' article' + (arts.length !== 1 ? 's' : '') + '</div>';
      section.appendChild(catHead);
      arts.forEach(function (a) {
        var item = mk('div'); item.className = 'lc-artitem';
        item.innerHTML = '<div style="flex:1;min-width:0;"><div style="font-size:13px;font-weight:600;color:#1f2937;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.25;">' + a.title + '</div>' + (a.excerpt ? '<div style="font-size:12px;color:#6b7280;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.25;">' + a.excerpt + '</div>' : '') + '</div>' + chevR();
        item.onclick = function () { openArticleDetail(a); }; section.appendChild(item);
      });
      body.appendChild(section);
    });
  }
  function openArticleDetail(article) {
    var lv = document.getElementById('__lc_arts_list__'), dv = document.getElementById('__lc_art_detail__'), titleEl = document.getElementById('__lc_detail_title__'), contentEl = document.getElementById('__lc_detail_content__');
    if (lv) lv.style.display = 'none'; if (dv) dv.style.display = 'flex';
    if (titleEl) titleEl.textContent = article.title;
    // Show loading state while fetching full content
    if (contentEl) contentEl.innerHTML = '<h2 style="font-size:15px;font-weight:700;color:#111827;margin:0 0 6px;line-height:1.3;">' + article.title + '</h2><div style="font-size:12px;color:#9ca3af;margin-bottom:12px;padding-bottom:12px;border-bottom:1px solid #f3f4f6;">' + (article.category || '') + '</div><div style="font-size:13px;color:#c0c0c0;line-height:1.5;">Loading…</div>';
    S.openArticle = article;
    apiFetch('/api/articles/public/' + article._id).then(function (res) {
      if (!res || !res.success || !res.data) return;
      var full = res.data;
      var el = document.getElementById('__lc_detail_content__');
      if (!el) return;
      el.innerHTML = '<h2 style="font-size:15px;font-weight:700;color:#111827;margin:0 0 6px;line-height:1.3;">' + full.title + '</h2><div style="font-size:12px;color:#9ca3af;margin-bottom:12px;padding-bottom:12px;border-bottom:1px solid #f3f4f6;">' + (full.category || '') + '</div><div style="font-size:13px;line-height:1.65;color:#374151;white-space:pre-wrap;">' + (full.content || '') + '</div>';
    }).catch(function () {
      var el = document.getElementById('__lc_detail_content__');
      if (el) el.innerHTML += '<div style="color:#ef4444;font-size:12px;margin-top:8px;">Failed to load article.</div>';
    });
  }
  function showArticleList() { var lv = document.getElementById('__lc_arts_list__'), dv = document.getElementById('__lc_art_detail__'); if (lv) lv.style.display = 'flex'; if (dv) dv.style.display = 'none'; S.openArticle = null; }

  // ── Badge & Sound ──────────────────────────────────────────────────────────
  var _ac = null;
  function unlockAudio() { try { if (!_ac) _ac = new (window.AudioContext || window.webkitAudioContext)(); if (_ac.state === 'suspended') _ac.resume(); } catch (_) { } }
  function showBadge(n) { if (!E.badge) return; E.badge.style.display = 'flex'; E.badge.textContent = n > 9 ? '9+' : '' + n; }
  function hideBadge() { if (E.badge) E.badge.style.display = 'none'; }
  function playSound() {
    if (S.widget && S.widget.soundEnabled === false) return;
    try {
      if (!_ac) _ac = new (window.AudioContext || window.webkitAudioContext)();
      function doBeep() { try { var osc = _ac.createOscillator(), gain = _ac.createGain(); osc.connect(gain); gain.connect(_ac.destination); osc.type = 'sine'; osc.frequency.setValueAtTime(880, _ac.currentTime); gain.gain.setValueAtTime(0.05, _ac.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, _ac.currentTime + 0.3); osc.start(); osc.stop(_ac.currentTime + 0.3); } catch (_) { } }
      if (_ac.state === 'suspended') { _ac.resume().then(doBeep); } else { doBeep(); }
    } catch (_) { }
  }

  // ── Font Loader ────────────────────────────────────────────────────────────
  function loadGoogleFont(fontFamily) {
    var name = fontFamily.split(',')[0].trim().replace(/['"]/g, '');
    var systemFonts = ['-apple-system', 'BlinkMacSystemFont', 'Arial', 'Helvetica', 'Georgia', 'Courier New', 'Verdana', 'Times New Roman'];
    for (var i = 0; i < systemFonts.length; i++) { if (systemFonts[i].toLowerCase() === name.toLowerCase()) return; }
    var existing = document.querySelector('link[data-lc-font]');
    if (existing && existing.getAttribute('data-lc-font') === name) return;
    if (existing) existing.remove();
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.setAttribute('data-lc-font', name);
    link.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(name) + ':wght@400;500;600;700&display=swap';
    document.head.appendChild(link);
  }

  // ── Init & Socket ──────────────────────────────────────────────────────────
  function init() {
    apiFetch('/api/widget/init', { method: 'POST', body: JSON.stringify({ companyId: COMPANY_ID, visitorId: visitorId, page: location.href, referrer: document.referrer, device: { browser: detectBrowser(), os: detectOS(), device: /Mobile|Android|iPhone/.test(navigator.userAgent) ? 'mobile' : 'desktop', language: navigator.language } }) })
      .then(function (res) {
        if (!res.success) return;
        S.widget = Object.assign({}, S.widget, res.data.widget || {});
        if (res.data.company && res.data.company.name) S.widget.companyName = res.data.company.name;
        S.agentOnline = !!res.data.isOnline;
        S.agent = res.data.agent || null;
        var color = S.widget.color || '#ea4e00';
        if (E.root) E.root.style.setProperty('--lc-c', color);
        if (E.launcher) E.launcher.style.background = color;
        if (E.navHome) E.navHome.style.background = color;
        if (E.sendBtn) E.sendBtn.style.color = color;
        var logo = document.getElementById('__lc_logo__'); if (logo && !logo.querySelector('img')) logo.style.background = color;
        var ne = document.getElementById('__lc_comp_name__'); if (ne) ne.textContent = S.widget.companyName || 'Support';
        var te = document.getElementById('__lc_tagline__'); if (te) te.textContent = S.widget.welcomeMessage || 'How can we help?';
        var wb = document.getElementById('__lc_welcome_bubble__'); if (wb) wb.textContent = S.widget.welcomeMessage || 'Hi! How can we help?';
        if (res.data.company && res.data.company.logo) { var l2 = document.getElementById('__lc_logo__'); if (l2) { l2.style.width = '40px'; l2.style.height = '40px'; l2.innerHTML = '<img src="' + BASE_URL + res.data.company.logo + '" style="width:100%;height:100%;object-fit:cover;"/>'; } }
        // Apply font via CSS variable so it cascades through all widget children
        var fontVal = S.widget.font && S.widget.font !== 'system' ? S.widget.font : 'Poppins,sans-serif';
        if (E.root) E.root.style.setProperty('--lc-font', fontVal);
        loadGoogleFont(fontVal);
        // Apply padding/position
        var padB2 = S.widget.paddingBottom != null ? S.widget.paddingBottom : 20;
        var padS2 = S.widget.paddingSide != null ? S.widget.paddingSide : 20;
        var isRt = S.widget.position !== 'bottom-left';
        if (E.root) { E.root.style.bottom = padB2 + 'px'; if (isRt) { E.root.style.right = padS2 + 'px'; E.root.style.left = ''; } else { E.root.style.left = padS2 + 'px'; E.root.style.right = ''; } }
        // Apply chatImage to launcher button
        if (S.widget.chatImage && E.launcher && !S.open) { E.launcher.innerHTML = '<img src="' + BASE_URL + S.widget.chatImage + '" style="width:56px;height:56px;object-fit:cover;"/>'; }
        updateAgentCard();
        if (res.data.conversation) {
          conversationId = res.data.conversation._id;
          S.infoGiven = true;
          if (res.data.conversation.assignedAgent) { S.assignedAgent = res.data.conversation.assignedAgent; }
          updateAgentBar();
          loadMessages();
        }
        connectSocket();
      }).catch(function () { });
    loadArticles();
  }
  function loadMessages() {
    if (!conversationId) return;
    apiFetch('/api/widget/messages/' + conversationId).then(function (res) {
      if (!res.success) return;
      S.messages = res.data || [];
      if (res.assignedAgent) { S.assignedAgent = res.assignedAgent; updateAgentBar(); }
      if (res.status === 'closed') {
        showClosedChat();
        renderMessages();
      } else {
        showChatArea();
        renderMessages();
      }
    }).catch(function () { });
  }
  function emitPageView() {
    if (S.socket && S.socket.connected) S.socket.emit('visitor:pageview', { page: location.href, title: document.title });
  }
  function installNavTracking() {
    // SPA: intercept pushState / replaceState
    var _push = history.pushState.bind(history);
    history.pushState = function () { _push.apply(history, arguments); setTimeout(emitPageView, 100); };
    var _replace = history.replaceState.bind(history);
    history.replaceState = function () { _replace.apply(history, arguments); setTimeout(emitPageView, 100); };
    // Browser back/forward & hash changes
    window.addEventListener('popstate', emitPageView);
    window.addEventListener('hashchange', emitPageView);
  }
  function connectSocket() { if (!window.io) { var s = document.createElement('script'); s.src = BASE_URL + '/socket.io/socket.io.js'; s.onload = setupSocket; document.head.appendChild(s); } else { setupSocket(); } }
  function setupSocket() {
    try {
      S.socket = window.io(BASE_URL, { auth: { visitorId: visitorId, companyId: COMPANY_ID }, transports: ['websocket', 'polling'], reconnection: true });
      installNavTracking();
      S.socket.on('connect', function () { S.socket.emit('visitor:pageview', { page: location.href, title: document.title }); if (conversationId) S.socket.emit('conversation:join', conversationId); });
      S.socket.on('message:new', function (msg) { if (!msg || !msg.sender || msg.sender.type === 'visitor') return; if (S.messages.find(function (m) { return m._id === msg._id; })) return; S.messages.push(msg); renderMessages(); if (!S.open || S.tab !== 'messages') { showBadge(1); playSound(); } });
      S.socket.on('typing:agent', function (data) { var row = document.getElementById('__lc_typing__'); if (row) row.style.display = data.typing ? 'flex' : 'none'; if (data.typing) { var l = document.getElementById('__lc_messages__'); if (l) l.scrollTop = l.scrollHeight; } });
      S.socket.on('agent:online', function (data) { S.agentOnline = true; if (data && data.agent) S.agent = data.agent; updateAgentCard(); });
      S.socket.on('agent:offline', function () { S.agentOnline = false; updateAgentCard(); });
      S.socket.on('conversation:assigned', function (data) { if (data && data.agent) { S.assignedAgent = data.agent; updateAgentBar(); } });
      S.socket.on('chat:closed', function () { showClosedChat(); });
    } catch (e) { console.warn('[LiveChat] Socket error:', e); }
  }

  function boot() { loadGoogleFont('Poppins'); buildWidget(); init(); }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
})();
