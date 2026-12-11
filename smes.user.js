// ==UserScript==
// @name         smes but better
// @description  Clean standalone site for your SMES schedule, work, and grades
// @match        https://smes.myschoolapp.com/max*
// @run-at       document-start
// @grant        none
// @inject-into  content
// ==/UserScript==
(() => {
  // Take over the blank page at smes.myschoolapp.com/max and turn it into our own site.
  window.stop();
  const root = document.documentElement || document.appendChild(document.createElement('html'));
  while (root.firstChild) root.removeChild(root.firstChild);
  root.setAttribute('lang', 'en');
  const head = document.createElement('head');
  const body = document.createElement('body');
  root.appendChild(head);
  root.appendChild(body);

  // ---------- tiny DOM helper ----------
  const SVGNS = 'http://www.w3.org/2000/svg';
  const h = (tag, props, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'style') e.style.cssText = v;
      else e.setAttribute(k, v);
    }
    // anything that leaves the site (real portal, files, links) opens in a new tab
    if (tag === 'a' && !e.hasAttribute('target') && /^(\/app\/|\/lms-|\/ftpimages\/|https?:)/.test(e.getAttribute('href') || '')) { e.target = '_blank'; e.rel = 'noopener'; }
    for (const k of kids.flat(Infinity)) {
      if (k == null || k === false) continue;
      e.appendChild(typeof k === 'string' || typeof k === 'number' ? document.createTextNode(String(k)) : k);
    }
    return e;
  };
  const mount = (parent, ...kids) => { while (parent.firstChild) parent.removeChild(parent.firstChild); kids.flat(Infinity).forEach(k => { if (k == null || k === false) return; parent.appendChild(typeof k === 'string' || typeof k === 'number' ? document.createTextNode(String(k)) : k); }); };

  // ---------- icons (24px, stroked) ----------
  const ICONS = {
    today: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    work: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="M3.5 6l1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17"/>',
    grades: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
    refresh: '<path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 4v5h-5"/>',
    moon: '<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.6 6.6 0 0 0 9.7 9.7z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16.6A4.4 4.4 0 0 0 21 10.8C21 6.5 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.1"/><circle cx="10" cy="7" r="1.1"/><circle cx="14.5" cy="7" r="1.1"/><circle cx="17" cy="10.5" r="1.1"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    out: '<path d="M7 17L17 7M9 7h8v8"/>',
    bolt: '<path d="M13 2.5L4.5 13.5h6.5l-1 8 8.5-11h-6.5z"/>',
    pencil: '<path d="M4 20h4L19.5 8.5l-4-4L4 16z"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/>',
    layers: '<path d="M12 3.5l8.5 4.7-8.5 4.7-8.5-4.7z"/><path d="M3.5 13l8.5 4.7 8.5-4.7"/>',
    book: '<path d="M5 4.5h10a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3z"/><path d="M5 16.5a3 3 0 0 1 3-3h10"/>',
    dot: '<circle cx="12" cy="12" r="3.2"/>',
    chev: '<path d="M9 6l6 6-6 6"/>',
    back: '<path d="M15 6l-6 6 6 6"/>',
    week: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    ydot: '<circle cx="12" cy="12" r="4.5" fill="currentColor" stroke="none"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    half: '<circle cx="12" cy="12" r="7.5"/><path d="M12 4.5a7.5 7.5 0 0 1 0 15z" fill="currentColor"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    doc: '<path d="M7 3.5h7l4.5 4.5v12.5H7z"/><path d="M14 3.5V8h4.5M10 13h5M10 16.5h5"/>',
    desk: '<path d="M3.5 9.5h17M5.5 9.5v10M18.5 9.5v10"/><rect x="8" y="4" width="8" height="5.5" rx="1.2"/>',
    classes: '<path d="M5 4.5h10a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3z"/><path d="M5 16.5a3 3 0 0 1 3-3h10"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>',
    pin2: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'
  };
  const icon = (name, size = 18) => {
    const s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
    s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.8');
    s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
    s.innerHTML = ICONS[name] || ICONS.dot;
    return s;
  };
  const typeIcon = t => /test|quiz|exam|assessment/i.test(t) ? 'bolt' : /extra/i.test(t) ? 'star' : /project/i.test(t) ? 'layers' : /read|book/i.test(t) ? 'book' : /home|hw|assign|classwork/i.test(t) ? 'pencil' : 'dot';

  head.appendChild(h('meta', { charset: 'utf-8' }));
  head.appendChild(h('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1' }));
  head.appendChild(h('meta', { name: 'color-scheme', content: 'dark light' }));
  head.appendChild(h('title', null, 'smes but better'));
  head.appendChild(h('link', { rel: 'icon', href: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="#ff5a3c"/></svg>') }));

  const CSS = `
  :root{
    --bg:#09090b;--ink:#f4f4f6;--mid:#a3a3ad;--soft:#6c6c76;--line:rgba(255,255,255,.07);
    --glass:rgba(255,255,255,.055);--glass-hi:rgba(255,255,255,.11);--glass-b:rgba(255,255,255,.10);
    --solid:#f4f4f6;--on-solid:#0b0b0d;--red:#ff5a3c;--red-glass:rgba(255,90,60,.14);
    --glow1:rgba(124,92,255,.22);--glow2:rgba(255,90,60,.14);--glow3:rgba(40,170,255,.12);
    --shadow:0 10px 40px rgba(0,0,0,.35);--topbg:rgba(9,9,11,.72);
    --ease:cubic-bezier(.2,.8,.2,1);
    --acc:#ff5a3c;--acc-glass:color-mix(in srgb,var(--acc) 15%,transparent);
    --panel:var(--bg);--tshadow:none;
  }
  html[data-ink=dark][data-ink]{
    --ink:#111114;--mid:#3f3f48;--soft:#6a6a74;--line:rgba(0,0,0,.08);
    --glass:rgba(255,255,255,.5);--glass-hi:rgba(255,255,255,.75);--glass-b:rgba(0,0,0,.08);
    --solid:#111114;--on-solid:#fff;--panel:#f3f3f6;--shadow:0 10px 30px rgba(20,20,40,.12);
    --tshadow:0 1px 14px rgba(255,255,255,.55);
  }
  html[data-ink=light][data-ink]{
    --ink:#f6f6f8;--mid:#d2d2da;--soft:#a5a5b0;--line:rgba(255,255,255,.1);
    --glass:rgba(10,10,14,.38);--glass-hi:rgba(10,10,14,.5);--glass-b:rgba(255,255,255,.12);
    --solid:#f4f4f6;--on-solid:#0b0b0d;--panel:#0b0b0e;--shadow:0 10px 40px rgba(0,0,0,.35);
    --tshadow:0 1px 14px rgba(0,0,0,.5);
  }
  /* photo wallpapers: photos are busy, so everything gets a solid-enough surface and loose text gets a halo */
  html[data-photo]{--glass:color-mix(in srgb,var(--panel) 66%,transparent);--glass-hi:color-mix(in srgb,var(--panel) 80%,transparent);--glass-b:color-mix(in srgb,var(--ink) 14%,transparent)}
  html[data-photo=light]{--tshadow:0 1px 2px rgba(0,0,0,.55),0 0 22px rgba(0,0,0,.55)}
  html[data-photo=dark]{--tshadow:0 1px 2px rgba(255,255,255,.6),0 0 22px rgba(255,255,255,.65)}
  html[data-photo] .glass{-webkit-backdrop-filter:blur(26px) saturate(150%);backdrop-filter:blur(26px) saturate(150%)}
  html[data-photo] h1,html[data-photo] h1 *,html[data-photo] .hero p,html[data-photo] .label,html[data-photo] .label *,html[data-photo] .foot,html[data-photo] .foot *,html[data-photo] .mark,html[data-photo] .wkhead,html[data-photo] .quiet{text-shadow:var(--tshadow)}
  html[data-photo] .top{background:color-mix(in srgb,var(--panel) 70%,transparent)}
  html[data-photo] .label,html[data-photo] .foot{color:var(--mid)}
  html[data-acc]{--glow2:color-mix(in srgb,var(--acc) 16%,transparent)}
  html[data-theme=light]{
    --bg:#f3f3f6;--ink:#111114;--mid:#5c5c66;--soft:#9a9aa3;--line:rgba(0,0,0,.06);
    --glass:rgba(255,255,255,.55);--glass-hi:rgba(255,255,255,.85);--glass-b:rgba(0,0,0,.07);
    --solid:#111114;--on-solid:#fff;--red:#e2421f;--red-glass:rgba(226,66,31,.10);
    --glow1:rgba(124,92,255,.18);--glow2:rgba(255,120,80,.16);--glow3:rgba(40,170,255,.14);
    --shadow:0 10px 30px rgba(20,20,40,.08);--topbg:rgba(243,243,246,.75);
  }
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{background:var(--bg);min-height:100%;overscroll-behavior-y:none}
  body{font:15px/1.5 ui-sans-serif,-apple-system,"SF Pro Text","Segoe UI",Inter,Roboto,sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased;transition:background .4s,color .4s}
  a{color:inherit;text-decoration:none}
  button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;padding:0}
  ::selection{background:var(--acc);color:#fff}
  .bgfx{position:fixed;inset:-20%;z-index:-1;pointer-events:none;filter:blur(40px);
    background:radial-gradient(38% 30% at 18% 12%,var(--glow1),transparent 70%),radial-gradient(32% 28% at 88% 8%,var(--glow2),transparent 70%),radial-gradient(40% 35% at 70% 90%,var(--glow3),transparent 70%);
    animation:drift 24s ease-in-out infinite alternate}
  .wall{position:fixed;inset:0;z-index:-2;pointer-events:none;transition:opacity .4s}
  .wall video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .wl.photo video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:10px;pointer-events:none}
  .wall::after{content:"";position:absolute;inset:0;background:var(--bg);opacity:var(--dim,0);transition:opacity .3s}
  html:not([data-wall]) .wall{display:none}
  html[data-wall] body{background:transparent}
  html[data-wall] .bgfx{display:none}
  html[data-wall] .top{background:color-mix(in srgb,var(--panel) 55%,transparent)}
  @keyframes drift{to{transform:translate3d(-3%,4%,0) rotate(6deg) scale(1.06)}}
  .glass{background:var(--glass);border:1px solid var(--glass-b);-webkit-backdrop-filter:blur(18px) saturate(140%);backdrop-filter:blur(18px) saturate(140%)}
  .wrap{max-width:800px;margin:0 auto;padding:0 24px}

  /* nav */
  .top{position:sticky;top:0;z-index:10;padding:16px 0;background:var(--topbg);-webkit-backdrop-filter:blur(16px) saturate(140%);backdrop-filter:blur(16px) saturate(140%);border-bottom:1px solid var(--line)}
  .top .wrap{display:flex;align-items:center;gap:8px}
  .mark{font-weight:700;letter-spacing:-.03em;font-size:17px;margin-right:auto;display:flex;align-items:center;gap:8px;white-space:nowrap}
  .mark .but{color:var(--soft);font-weight:600;margin-left:-3px}
  .mark i{width:10px;height:10px;border-radius:50%;background:var(--acc);box-shadow:0 0 16px var(--acc);display:block}
  .tabs{position:relative;display:flex;gap:2px;padding:4px;border-radius:999px;box-shadow:var(--shadow)}
  .ind{position:absolute;top:4px;left:0;height:calc(100% - 8px);border-radius:999px;background:var(--glass-hi);border:1px solid var(--glass-b);
    transition:transform .45s var(--ease),width .45s var(--ease);pointer-events:none}
  .tab{position:relative;z-index:1;display:flex;align-items:center;gap:7px;height:38px;padding:0 12px;border-radius:999px;color:var(--mid);font-size:14px;transition:color .25s}
  .tab:hover,.tab.on{color:var(--ink)}
  .tab svg{transition:transform .35s var(--ease)}
  .ibtn{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;color:var(--mid);box-shadow:var(--shadow);
    transition:transform .3s var(--ease),color .2s,background .2s}
  .ibtn:active{transform:scale(.92)}
  .ibtn.spin svg{animation:spin .8s var(--ease)}
  .ibtn.spinning svg{animation:spin .9s linear infinite}
  .ibtn.spinning{color:var(--ink)}
  @keyframes spin{to{transform:rotate(360deg)}}
  .look{position:fixed;z-index:60;width:306px;padding:14px 16px 12px;border-radius:22px;box-shadow:var(--shadow);background:color-mix(in srgb,var(--panel) 82%,transparent)!important;-webkit-backdrop-filter:blur(24px) saturate(1.4);backdrop-filter:blur(24px) saturate(1.4);animation:lkin .22s var(--ease);transform-origin:top center}
  .look.out{opacity:0;transform:scale(.96) translateY(-4px);transition:.18s var(--ease)}
  @keyframes lkin{from{opacity:0;transform:scale(.94) translateY(-6px)}}
  .lk-h{font-size:12px;color:var(--soft);margin:10px 0 8px}
  .lk-h:first-child{margin-top:0}
  .look .lk-seg{display:flex;width:100%;margin-top:0}
  .look .lk-seg button{flex:1;display:flex;align-items:center;justify-content:center;gap:6px}
  .sw-row{display:flex;flex-wrap:wrap;gap:8px}
  .sw{position:relative;width:26px;height:26px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);transition:transform .2s var(--ease)}
  .sw::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:2px solid transparent;transition:border-color .2s}
  .sw.on::after{border-color:var(--ink)}
  .sw:active{transform:scale(.9)}
  .bgsw{box-shadow:inset 0 0 0 1px var(--glass-b)}
  .sw.custom{background:var(--c,conic-gradient(#ff5a3c,#f5a524,#2fbf71,#22b8cf,#4c7dff,#a46bff,#ff3b7f,#ff5a3c));cursor:pointer;overflow:visible}
  .sw.custom input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;border:0;padding:0}
  .lk-reset{font-size:12.5px;color:var(--soft)}
  .lk-foot{display:flex;align-items:center;gap:14px;margin-top:14px}
  .lk-acct{margin-left:auto;font-size:11.5px;color:var(--soft);opacity:.75}
  .wl-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  .wl{position:relative;width:38px;height:30px;border-radius:10px;box-shadow:inset 0 0 0 1px var(--glass-b);background-size:cover;transition:transform .2s var(--ease);display:grid;place-items:center;color:var(--soft);font-size:11px;cursor:pointer;overflow:visible}
  .wl::after{content:"";position:absolute;inset:-4px;border-radius:13px;border:2px solid transparent;transition:border-color .2s}
  .wl.on::after{border-color:var(--ink)}
  .wl:active{transform:scale(.92)}
  .wl.none{background:var(--glass)}
  .wl.photo{background:var(--glass);margin:0}
  .wl.photo input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
  .wl.busy{opacity:.5}
  .lk-dim{display:flex;align-items:center;gap:12px;margin-top:12px;font-size:12px;color:var(--soft)}
  .lk-dim input{flex:1;accent-color:var(--acc)}
  .lk-val{width:34px;text-align:right;font-variant-numeric:tabular-nums;color:var(--mid)}
  .ibtn.on{color:var(--ink);background:var(--glass-hi)}
  @media(hover:hover){.sw:hover{transform:scale(1.1)}.lk-reset:hover{color:var(--ink)}}
  .ibtn.flip svg{animation:flip .5s var(--ease)}
  @keyframes flip{from{transform:rotate(-90deg) scale(.4);opacity:0}}

  /* entrance */
  .rise{animation:rise .6s var(--ease) backwards;animation-delay:calc(var(--i,0) * 45ms)}
  @keyframes rise{from{opacity:0;transform:translateY(14px);filter:blur(4px)}}

  /* hero */
  .hero{padding-top:56px;padding-bottom:44px}
  .hero h1{font-size:64px;line-height:.96;font-weight:680;letter-spacing:-.05em}
  .hero h1 span{color:var(--soft)}
  .hero p{font-size:18px;color:var(--mid);margin-top:20px;letter-spacing:-.012em}
  .hero p b{color:var(--ink);font-weight:560}
  .chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:22px}
  .chip{display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 16px 0 12px;border-radius:999px;font-size:14px;color:var(--ink);
    transition:transform .3s var(--ease),background .2s}
  .chip .n{font-weight:650;font-variant-numeric:tabular-nums}
  .chip.red{background:var(--red-glass);border-color:rgba(255,90,60,.25);color:var(--red)}
  .chip svg{opacity:.8}

  .cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:22px;padding-bottom:40px;align-items:start}
  .label{font-size:12px;color:var(--soft);margin:0 6px 10px;display:flex;justify-content:space-between;align-items:center;letter-spacing:.02em}
  .label a{display:inline-flex;align-items:center;gap:2px;transition:color .2s,gap .25s var(--ease)}
  .card{border-radius:24px;padding:6px;box-shadow:var(--shadow)}
  .row{display:flex;gap:14px;align-items:center;padding:11px 12px;border-radius:18px;transition:background .2s,transform .3s var(--ease)}
  a.row:active{transform:scale(.985)}
  .bub{width:38px;height:38px;flex:none;border-radius:50%;display:grid;place-items:center;background:var(--glass);border:1px solid var(--glass-b);color:var(--mid);
    font-size:13px;font-weight:650;transition:transform .35s var(--ease)}
  .main{flex:1;min-width:0}
  .t{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}
  .sub{color:var(--soft);font-size:13px;margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .end{color:var(--soft);font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap;text-align:right}
  .row.past{opacity:.38}
  .row.now{background:var(--glass-hi)}
  .row.now .bub{background:var(--acc);color:#fff;border-color:transparent;box-shadow:0 0 0 0 var(--acc);animation:pulse 2s infinite}
  @keyframes pulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--acc) 55%,transparent)}70%{box-shadow:0 0 0 12px transparent}100%{box-shadow:0 0 0 0 transparent}}
  .row.late .end{color:var(--red)}
  .row.late .bub{color:var(--red);background:var(--red-glass)}
  .quiet{color:var(--soft);padding:28px 14px;text-align:center}

  /* pages */
  .page-h{padding-top:48px;padding-bottom:22px}
  .page-h h1{font-size:44px;font-weight:680;letter-spacing:-.045em;line-height:1}
  .filters{display:flex;flex-wrap:wrap;gap:8px;margin-top:22px}
  .pill{height:36px;padding:0 15px;border-radius:999px;font-size:13px;color:var(--mid);transition:background .25s,color .25s,transform .3s var(--ease)}
  .pill.on{background:var(--solid);color:var(--on-solid);border-color:transparent}
  .day{margin-top:26px}
  .work{padding-bottom:40px}
  .more{margin-top:12px}

  .gchart{border-radius:24px;box-shadow:var(--shadow);padding:18px 18px 16px;margin-bottom:18px}
  .ghead{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:12px}
  .gname{font-size:13px;color:var(--soft)}
  .gval{font-size:30px;font-weight:650;letter-spacing:-.02em;font-variant-numeric:tabular-nums;display:flex;align-items:baseline;gap:2px;flex-wrap:wrap}
  .gval small{font-size:15px;color:var(--soft);margin-right:10px}
  .gval .dl{font-size:12.5px;letter-spacing:0}
  .dl.flat{color:var(--soft)}
  .gplot{position:relative;height:190px;margin:0 40px 0 2px;touch-action:pan-y;cursor:crosshair}
  .gsvg{position:absolute;inset:0;width:100%;height:100%;color:var(--ink);overflow:visible}
  .gline{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round}
  .gcut{stroke:var(--glass-b);stroke-width:1;stroke-dasharray:3 5}
  .gcl{position:absolute;left:4px;transform:translateY(-120%);font-size:10.5px;color:var(--soft);pointer-events:none}
  .gyl{position:absolute;right:-40px;width:34px;text-align:right;transform:translateY(-50%);font-size:10.5px;color:var(--soft);opacity:.7;pointer-events:none;font-variant-numeric:tabular-nums}
  .gtick{stroke:var(--line);stroke-width:1}
  .gdot{position:absolute;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:var(--ink);opacity:.55;pointer-events:none}
  .gdot.hot{width:12px;height:12px;margin:-6px 0 0 -6px;opacity:0;background:var(--ink);box-shadow:0 0 0 4px var(--glass-hi);transition:opacity .15s}
  .gtip{position:absolute;opacity:0;pointer-events:none;padding:9px 12px;background:color-mix(in srgb,var(--panel) 90%,transparent)!important;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-radius:14px;font-size:12px;color:var(--mid);max-width:min(260px,60%);transition:opacity .15s;z-index:2}
  .gtip b{color:var(--ink);font-size:14px;margin-right:8px}
  .gw{margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .gpicks{margin-top:14px}
  .gcard{border-radius:24px;box-shadow:var(--shadow);margin-bottom:10px;overflow:hidden;transition:background .25s}
  .grade{display:flex;align-items:center;gap:16px;padding:16px 18px;width:100%;text-align:left}
  .lg{width:44px;flex:none;font-size:24px;font-weight:700;letter-spacing:-.04em;text-align:center;color:var(--soft)}
  .lg.na{font-size:16px}
  .lg.band-A{color:#3ddc97}.lg.band-B{color:#f5b942}.lg.band-C{color:#ff9a3c}.lg.band-D,.lg.band-F{color:var(--red)}
  .ring{position:relative;width:52px;height:52px;flex:none}
  .ring svg{transform:rotate(-90deg)}
  .ring .trk{stroke:var(--line)}
  .ring .arc{stroke:var(--ink);transition:stroke-dashoffset 1.2s var(--ease)}
  .ring.band-A .arc{stroke:#3ddc97}.ring.band-B .arc{stroke:#f5b942}.ring.band-C .arc{stroke:#ff9a3c}.ring.band-D .arc,.ring.band-F .arc{stroke:var(--red)}
  .ring.band-A b{color:#3ddc97}.ring.band-B b{color:#f5b942}.ring.band-C b{color:#ff9a3c}.ring.band-D b,.ring.band-F b{color:var(--red)}
  .ring.na .arc{display:none}
  .ring b{position:absolute;inset:0;display:grid;place-items:center;font-size:15px;color:var(--soft);font-weight:700;letter-spacing:-.02em}
  .ring.na b{font-size:11px;font-weight:600}
  .sub .nx{color:var(--mid)}
  .numwrap{text-align:right}
  .dl{font-size:11.5px;font-weight:650;margin-top:2px;font-variant-numeric:tabular-nums}
  .dl.up{color:#3ddc97}.dl.down{color:var(--red)}
  .grade .t{font-size:16px}
  .num{font-size:30px;font-weight:620;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
  .num small{font-size:14px;color:var(--soft);font-weight:400;margin-left:1px}
  .num.na{font-size:13px;color:var(--soft);font-weight:400;letter-spacing:0}
  .chev{color:var(--soft);transition:transform .4s var(--ease)}
  .gcard.open .chev{transform:rotate(90deg)}
  .detail{display:grid;grid-template-rows:0fr;transition:grid-template-rows .5s var(--ease)}
  .gcard.open .detail{grid-template-rows:1fr}
  .detail > div{overflow:hidden}
  .detail .inner{padding:0 8px 10px}
  .detail .row{padding:9px 10px}
  .pct{width:48px;text-align:right;font-variant-numeric:tabular-nums;font-weight:550}

  .foot{color:var(--soft);font-size:12px;padding-bottom:40px;text-align:center}
  .foot .copy{margin-top:6px;opacity:.7;font-size:11px}
  .foot .copy a{color:inherit;text-decoration:underline;text-underline-offset:2px}
  /* status toggle */
  .bub.tog{cursor:pointer;position:relative}
  .bub.tog:active{transform:scale(.86)!important}
  .bub.st-prog{color:#f5b942;border-color:rgba(245,185,66,.6);background:rgba(245,185,66,.24)}
  .bub.st-done{background:rgba(61,220,151,.16);color:#3ddc97;border-color:rgba(61,220,151,.45)}
  .bub.st-done svg{stroke-width:2.4}
  .bub.pop{animation:pop .45s var(--ease)}
  @keyframes pop{0%{transform:scale(.6)}60%{transform:scale(1.15)}100%{transform:scale(1)}}
  .bub.shake{animation:shake .4s}
  @keyframes shake{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
  .row.done .t{text-decoration:line-through;text-decoration-color:var(--soft);color:var(--soft)}
  .row.done .sub,.row.done .end{opacity:.6}
  .row.done.late .end{color:var(--soft)}
  /* sheet */
  .scrimx{position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center;animation:fade .25s ease}
  @media(min-width:700px){.scrimx{align-items:center}}
  .scrimx.out{animation:fade .2s ease reverse forwards}
  @keyframes fade{from{opacity:0}}
  .sheet{width:min(600px,100%);max-height:88vh;overflow:auto;border-radius:30px 30px 0 0;padding:22px 22px 28px;background:var(--bg);border:1px solid var(--glass-b);box-shadow:0 30px 80px rgba(0,0,0,.5);animation:up .45s var(--ease)}
  @media(min-width:700px){.sheet{border-radius:30px}}
  .scrimx.out .sheet{animation:up .25s var(--ease) reverse forwards}
  @keyframes up{from{transform:translateY(40px);opacity:0}}
  .sh-top{display:flex;align-items:flex-start;gap:12px}
  .sh-top h2{font-size:26px;line-height:1.1;font-weight:650;letter-spacing:-.03em;flex:1}
  .sh-top .ibtn{width:40px;height:40px;flex:none}
  .sh-meta{color:var(--soft);font-size:14px;margin-top:8px}
  .seg{display:flex;gap:6px;margin-top:18px;padding:4px;border-radius:999px;width:max-content;max-width:100%}
  .seg button{height:36px;padding:0 14px;border-radius:999px;font-size:13px;color:var(--mid);display:flex;align-items:center;gap:6px;transition:background .25s,color .25s}
  .seg button.on{background:var(--solid);color:var(--on-solid)}
  .worktabs{margin-top:20px}
  .segbtn{height:38px;padding:0 15px;border-radius:999px;font-size:14px;color:var(--mid);display:flex;align-items:center;gap:7px;text-decoration:none;transition:background .25s,color .25s}
  .segbtn:hover{color:var(--ink)}
  .segbtn.on{background:var(--solid);color:var(--on-solid)}
  .segbtn.on.miss{background:var(--red);color:#fff}
  .segbtn .cnt{font-size:12px;font-weight:650;padding:1px 7px;border-radius:999px;background:var(--glass-hi);font-variant-numeric:tabular-nums}
  .segbtn .cnt.red{background:var(--red-glass);color:var(--red)}
  .segbtn.on .cnt{background:rgba(0,0,0,.12);color:inherit}
  .seg button.on.prog{background:#f5b942;color:#1a1305}
  .seg button.on.fin{background:#3ddc97;color:#06170f}
  .sh-sec{margin-top:22px}
  .sh-sec .label{margin-left:2px}
  .desc{white-space:pre-wrap;color:var(--ink);font-size:15px;line-height:1.55;border-radius:20px;padding:14px 16px}
  .gradebox{display:flex;align-items:baseline;gap:10px;border-radius:20px;padding:14px 16px}
  .gradebox .v{font-size:30px;font-weight:650;letter-spacing:-.04em}
  .comment{color:var(--mid);font-size:14px;margin-top:6px;white-space:pre-wrap}
  .sh-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:24px}
  /* new grades + calc + bulk */
  .newtag{display:inline-block;margin-left:8px;font-size:11px;font-weight:650;padding:2px 8px;border-radius:999px;background:var(--acc);color:#fff;vertical-align:2px;animation:pop .5s var(--ease)}
  .row.isnew .t::after{content:"NEW";display:inline-block;font-size:10px;font-weight:700;letter-spacing:.06em;padding:2px 7px;border-radius:999px;background:var(--acc);color:#fff;margin-left:8px;vertical-align:2px}
  .bub.score{font-size:13px;font-weight:700;font-variant-numeric:tabular-nums}
  .bub.score.hi{color:#3ddc97;border-color:rgba(61,220,151,.3);background:rgba(61,220,151,.1)}
  .bub.score.mid{color:#f5b942;border-color:rgba(245,185,66,.3);background:rgba(245,185,66,.1)}
  .bub.score.lo{color:var(--red);background:var(--red-glass)}
  .linkbtn{display:inline-flex;align-items:center;gap:5px;color:var(--soft);font-size:12px;transition:color .2s}
  .linkbtn:hover{color:var(--ink)}
  .calc{border-radius:20px;margin:4px 2px 12px;overflow:hidden}
  .calc-h{display:flex;align-items:center;gap:7px;font-weight:600;font-size:14px;width:100%;padding:12px 14px;text-align:left;color:var(--mid);transition:color .2s}
  .calc-h:hover,.calc.open .calc-h{color:var(--ink)}
  .calc-chev{margin-left:auto;display:grid;transition:transform .4s var(--ease)}
  .calc.open .calc-chev{transform:rotate(90deg)}
  .calc-body{display:grid;grid-template-rows:0fr;transition:grid-template-rows .45s var(--ease)}
  .calc.open .calc-body{grid-template-rows:1fr}
  .calc-body > div{overflow:hidden}
  .calc-in{padding:0 14px 16px}
  .pills{display:flex;flex-wrap:wrap;gap:6px}
  .pills .pill{height:32px;font-size:12.5px}
  .calc-row{display:flex;gap:10px;margin-top:12px;flex-wrap:wrap}
  .calc-row label{display:flex;flex-direction:column;gap:5px;font-size:12px;color:var(--soft)}
  .calc-row input{width:120px;height:38px;border-radius:12px;border:1px solid var(--glass-b);background:var(--glass);color:var(--ink);font:inherit;font-size:15px;padding:0 12px;outline:none}
  .calc-row input:focus{border-color:var(--ink)}
  .need{margin-top:14px;font-size:15px;color:var(--mid)}
  .need b{color:var(--ink)}
  .slide{margin-top:14px}
  .slide input[type=range]{width:100%;accent-color:var(--acc)}
  .res-row{display:flex;justify-content:space-between;align-items:baseline;margin-top:6px;font-variant-numeric:tabular-nums}
  .res{font-weight:600}
  .delta{font-size:13px;font-weight:600}
  .delta.up{color:#3ddc97}.delta.down{color:var(--red)}
  .bulk{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  .confirm{color:var(--mid);font-size:14px;margin-right:4px}
  .outbar-w{padding-top:14px}
  .outbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 8px 8px 18px;border-radius:999px;font-size:14px;color:var(--mid)}
  .outbar b{color:var(--ink);font-weight:600}
  .toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:60;padding:12px 18px;border-radius:999px;font-size:14px;animation:up .35s var(--ease);transition:opacity .3s}
  .toast.out{opacity:0}
  .online{display:inline-flex;align-items:center;gap:3px;margin-left:8px;font-size:11px;font-weight:600;color:#a995ff;vertical-align:1px}
  /* class pages */
  .back{display:inline-flex;align-items:center;gap:4px;color:var(--soft);font-size:13px;text-decoration:none;margin-bottom:14px;transition:color .2s}
  .back:hover{color:var(--ink)}
  .page-h .range{color:var(--soft);font-size:15px;margin-top:10px}
  .lgs{font-size:15px;font-weight:700}
  .lgs.band-A{color:#3ddc97}.lgs.band-B{color:#f5b942}.lgs.band-C{color:#ff9a3c}.lgs.band-D,.lgs.band-F{color:var(--red)}
  .post{border-radius:22px;padding:16px 18px;box-shadow:var(--shadow);margin-bottom:10px}
  .post-h{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-bottom:8px}
  .post-h b{font-size:16px;font-weight:620;letter-spacing:-.01em}
  .post-h span{color:var(--soft);font-size:12.5px;white-space:nowrap}
  .rich{font-size:14.5px;line-height:1.6;color:var(--mid);overflow-wrap:anywhere}
  .rich > *:first-child{margin-top:0}
  .rich p,.rich ul,.rich ol,.rich blockquote{margin:.5em 0}
  .rich ul,.rich ol{padding-left:1.3em}
  .rich b,.rich strong,.rich h1,.rich h2,.rich h3,.rich h4{color:var(--ink)}
  .rich h1,.rich h2,.rich h3,.rich h4{font-size:15.5px;margin:.8em 0 .3em}
  .rich a{color:#a995ff;text-decoration:underline;text-underline-offset:2px}
  html[data-theme=light] .rich a{color:#6a4cff}
  .rich img{max-width:100%;height:auto;border-radius:12px;margin:6px 0}
  .rich hr{border:0;border-top:1px solid var(--line);margin:12px 0}
  .tblwrap{overflow-x:auto;margin:8px 0;border-radius:14px;border:1px solid var(--line)}
  .rich table{border-collapse:collapse;width:100%;font-size:13.5px}
  .rich td,.rich th{border:1px solid var(--line);padding:8px 10px;vertical-align:top;text-align:left}
  .rich tr:first-child td,.rich th{color:var(--ink);background:var(--glass)}
  .vid{display:inline-flex;align-items:center;gap:6px;margin:6px 0;padding:8px 14px;border-radius:999px;background:var(--glass-hi);color:var(--ink)!important;text-decoration:none!important;font-weight:600;font-size:13.5px}
  .embed{width:100%;height:460px;border:0;border-radius:14px;background:#fff;display:block;margin-bottom:10px}
  .media{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}
  .mitem{border-radius:18px;overflow:hidden;text-decoration:none;display:flex;flex-direction:column}
  .mitem img,.mitem .mph{width:100%;aspect-ratio:16/10;object-fit:cover;display:grid;place-items:center;color:var(--soft)}
  .mitem span{padding:8px 12px;font-size:13px;color:var(--mid);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .rich td,.rich th{min-width:48px}
  .photo{border-radius:22px;overflow:hidden;margin:12px 0 0;box-shadow:var(--shadow)}
  .photo img{display:block;width:100%;height:auto}
  .photo figcaption{padding:10px 16px;color:var(--soft);font-size:13px}
  .top .ibtn,.top .tabs,.top .mark{flex:none}
  .top.compact .tab:not(.on) span{display:none}
  .top.compact .tabs{flex:1 1 auto;justify-content:space-between;margin-left:6px}
  .ti-status{display:flex;align-items:center;gap:7px;font-size:14.5px;color:var(--mid)}
  .ti-status span{color:var(--soft)}
  .ti-status.ok{color:#3ddc97}
  .ti-status.draft{color:#f5b942}
  .ti-err{color:var(--red);font-size:13.5px;margin-top:10px}
  .xbtn{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;color:var(--soft);background:var(--glass);border:1px solid var(--glass-b)}
  .xbtn:active{transform:scale(.9)}
  .chip.solidbtn{background:var(--solid);color:var(--on-solid);border-color:transparent;font-weight:600}
  .searchbox{display:flex;align-items:center;gap:10px;border-radius:999px;padding:0 16px;height:46px;margin-bottom:12px;color:var(--soft)}
  .search{flex:1;background:none;border:0;outline:none;color:var(--ink);font:inherit;font-size:15px;height:100%}
  .search::placeholder{color:var(--soft)}
  .bub.num{font-size:16px;font-weight:700;color:var(--ink)}
  /* announcement */
  .ann{display:flex;gap:12px;align-items:flex-start;border-radius:20px;padding:14px 16px;margin-top:22px;color:var(--mid);font-size:14px;max-width:620px}
  .ann svg{flex:none;margin-top:2px;color:var(--ink)}
  /* week */
  .wide{max-width:1120px}
  .wkhead{display:flex;align-items:flex-end;justify-content:space-between;gap:16px}
  .wkhead .range{color:var(--soft);font-size:15px;margin-top:8px}
  .wknav{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end}
  .wknav .ibtn{width:42px;height:42px}
  .wk{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;padding-bottom:30px}
  .dcol{border-radius:22px;padding:10px 8px 12px;box-shadow:var(--shadow);min-height:180px}
  .dcol.today{background:var(--glass-hi)}
  .dh{display:flex;align-items:baseline;gap:8px;padding:2px 8px 10px}
  .dh .dn{font-size:26px;font-weight:650;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
  .dh .dw{color:var(--soft);font-size:13px}
  .dcol.today .dn{color:var(--acc)}
  .tag{display:block;font-size:12px;padding:6px 10px;border-radius:12px;margin:0 2px 6px;background:var(--acc-glass);color:var(--acc);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .tag.ev{background:rgba(124,92,255,.14);color:#a995ff}
  html[data-theme=light] .tag.ev{color:#6a4cff}
  .slot{display:flex;gap:8px;align-items:baseline;padding:6px 8px;border-radius:12px;font-size:13px}
  .slot .tm{color:var(--soft);font-size:11.5px;width:50px;flex:none;font-variant-numeric:tabular-nums}
  .slot .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .slot.ev .nm{color:#a995ff}
  html[data-theme=light] .slot.ev .nm{color:#6a4cff}
  .dcol .none{color:var(--soft);font-size:13px;padding:6px 8px}
  .datebub{display:flex;align-items:center;justify-content:center;flex-direction:column;line-height:1;font-size:14px}
  .datebub small{font-size:9px;font-weight:600;color:var(--soft);text-transform:uppercase;margin-top:2px}
  /* stats */
  .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:10px}
  .stat{border-radius:22px;padding:16px 18px;box-shadow:var(--shadow)}
  .stat .v{font-size:32px;font-weight:650;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
  .stat .k{color:var(--soft);font-size:13px;margin-top:2px}
  .sec{margin-top:28px}
  @media(max-width:900px){.wk{grid-auto-flow:column;grid-template-columns:none;grid-auto-columns:minmax(210px,72%);overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:20px}.dcol{scroll-snap-align:start}}
  @media(max-width:700px){.mark .but{display:none}.cols{grid-template-columns:minmax(0,1fr)}.hero h1{font-size:46px}.tab span{display:none}.tab{padding:0 12px}.ibtn.portal{display:none}}
  @media(hover:hover){
    .tab:hover svg{transform:scale(1.12) rotate(-6deg)}
    .ibtn:hover{color:var(--ink);background:var(--glass-hi);transform:translateY(-2px) scale(1.05)}
    a.chip:hover{transform:translateY(-2px);background:var(--glass-hi)}
    .label a:hover{color:var(--ink);gap:6px}
    a.row:hover{background:var(--glass-hi)}
    a.row:hover .bub{transform:scale(1.08) rotate(-8deg);color:var(--ink)}
    .pill:hover{color:var(--ink);transform:translateY(-1px)}
    button.grade:hover{background:var(--glass)}
  }
  .ibtn:active,.chip:active,.pill:active{transform:scale(.92)}
  .pill.on,.pill.on:hover{color:var(--on-solid)}
  .segbtn.on:hover{color:var(--on-solid)}
  .segbtn.on.miss:hover{color:#fff}
  @media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
  `;
  head.appendChild(h('style', null, CSS));

  // theme
  const getTheme = () => { try { return localStorage.getItem('smes:theme') || 'dark'; } catch { return 'dark'; } };
  const setTheme = t => { root.setAttribute('data-theme', t); try { localStorage.setItem('smes:theme', t); } catch {} applyLook(); };
  // colors: accent + background tint, saved per device
  const ACCENTS = [['#ff5a3c', 'Ember'], ['#ff3b7f', 'Pink'], ['#a46bff', 'Violet'], ['#4c7dff', 'Blue'], ['#22b8cf', 'Teal'], ['#2fbf71', 'Green'], ['#f5a524', 'Gold']];
  const TINTS = [
    ['plain', 'Plain', '#09090b', '#f3f3f6'], ['night', 'Navy', '#070b16', '#edf2fb'], ['plum', 'Plum', '#0f0914', '#f4f0fa'],
    ['forest', 'Forest', '#070e0b', '#eef6f1'], ['cocoa', 'Cocoa', '#110c09', '#f7f2ec'], ['black', 'Black', '#000000', '#ffffff']];
  // saved per school account (keyed by user id), falling back to the device's last choice
  const LOOK0 = { acc: '#ff5a3c', tint: 'plain', wall: 'none', op: 80 };
  const lookUid = () => ((() => { try { return S.data && S.data.uid; } catch { return null; } })()) || (() => { try { return localStorage.getItem('smes:last'); } catch { return null; } })() || 'anon';
  const getLook = () => {
    try { const raw = localStorage.getItem('smes:look:' + lookUid()) || localStorage.getItem('smes:look') || '{}'; return { ...LOOK0, ...JSON.parse(raw) }; }
    catch { return { ...LOOK0 }; }
  };
  const setLook = l => { try { localStorage.setItem('smes:look:' + lookUid(), JSON.stringify(l)); } catch {} applyLook(); };
  // photos live in IndexedDB (room for full 4K); older ones saved in localStorage still work
  const IDB = (() => { let p; return () => p || (p = new Promise((ok, no) => {
    const r = indexedDB.open('smes', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('walls');
    r.onsuccess = () => ok(r.result); r.onerror = () => { p = null; no(r.error); };
  })); })();
  const idb = async (mode, fn) => { const db = await IDB(); return new Promise((ok, no) => { const tx = db.transaction('walls', mode); const q = fn(tx.objectStore('walls')); tx.oncomplete = () => ok(q && q.result); tx.onerror = tx.onabort = () => no(tx.error); }); };
  const legacyWall = uid => { try { return localStorage.getItem('smes:wall:' + uid); } catch { return null; } };
  let wallCache = { uid: null, url: null, loading: false };
  const dropUrl = u => { if (u && u.startsWith('blob:')) URL.revokeObjectURL(u); };
  async function loadWall(uid) {
    let blob = null; try { blob = await idb('readonly', st => st.get(uid)); } catch {}
    dropUrl(wallCache.url);
    wallCache = { uid, url: blob ? URL.createObjectURL(blob) : legacyWall(uid), video: !!(blob && /^video\//.test(blob.type)), loading: false };
    applyLook();
  }
  const getWallImg = () => {
    const uid = String(lookUid());
    if (wallCache.uid === uid) return wallCache.url;
    if (!wallCache.loading) { wallCache.loading = true; loadWall(uid); }
    return null;
  };
  async function saveWall(blob) {
    const uid = String(lookUid());
    await idb('readwrite', st => blob ? st.put(blob, uid) : st.delete(uid));
    try { localStorage.removeItem('smes:wall:' + uid); } catch {}
    dropUrl(wallCache.url);
    wallCache = { uid, url: blob ? URL.createObjectURL(blob) : null, video: !!(blob && /^video\//.test(blob.type)), loading: false };
  }
  // built-in wallpapers: [id, name, dark, light]
  const WALLS = [
    ['aurora', 'Aurora',
      'radial-gradient(55% 45% at 18% 18%,color-mix(in srgb,var(--acc) 55%,transparent),transparent 70%),radial-gradient(50% 50% at 85% 25%,rgba(106,76,255,.45),transparent 70%),radial-gradient(60% 55% at 60% 95%,rgba(34,184,207,.35),transparent 70%),#07070c',
      'radial-gradient(55% 45% at 18% 18%,color-mix(in srgb,var(--acc) 35%,transparent),transparent 70%),radial-gradient(50% 50% at 85% 25%,rgba(106,76,255,.25),transparent 70%),radial-gradient(60% 55% at 60% 95%,rgba(34,184,207,.25),transparent 70%),#f6f6fa'],
    ['dusk', 'Dusk', 'linear-gradient(165deg,#120c2a 0%,#361844 45%,#8a3a2c 100%)', 'linear-gradient(165deg,#e5e9ff 0%,#f6dcef 50%,#ffe3cf 100%)'],
    ['ocean', 'Ocean', 'linear-gradient(180deg,#030d18 0%,#0a2540 55%,#0d4a58 100%)', 'linear-gradient(180deg,#eef6fd 0%,#d6ebf7 55%,#c6e7ea 100%)'],
    ['dots', 'Dots', 'radial-gradient(circle,rgba(255,255,255,.13) 1px,transparent 1.6px) 0 0/22px 22px,#09090b', 'radial-gradient(circle,rgba(0,0,0,.13) 1px,transparent 1.6px) 0 0/22px 22px,#f3f3f6']];
  let wallEl = null;
  const hexLum = hex => { const n = parseInt(hex.slice(1), 16); return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; };
  // average brightness of an image, weighting the top of the screen (where most text sits) a bit more
  const imgLum = (src, video) => new Promise(ok => {
    const i = video ? document.createElement('video') : new Image();
    const done = () => {
      const c = document.createElement('canvas'); c.width = 24; c.height = 24;
      const g = c.getContext('2d'); try { g.drawImage(i, 0, 0, 24, 24); } catch { return ok(null); }
      const d = g.getImageData(0, 0, 24, 24).data; let sum = 0, wsum = 0;
      for (let p = 0; p < d.length; p += 4) {
        const y = Math.floor(p / 4 / 24), w = y < 14 ? 1.5 : 1;
        sum += w * (0.2126 * d[p] + 0.7152 * d[p + 1] + 0.0722 * d[p + 2]) / 255; wsum += w;
      }
      ok(sum / wsum);
    };
    i.onerror = () => ok(null);
    if (video) {
      // average a few frames so one dark/bright moment doesn't decide it
      i.muted = true; i.playsInline = true; i.preload = 'auto';
      const vals = []; let k = 0;
      i.onloadedmetadata = () => { i.currentTime = Math.min(0.3, i.duration / 2 || 0); };
      i.onseeked = () => {
        const c = document.createElement('canvas'); c.width = 24; c.height = 24; const g = c.getContext('2d');
        try { g.drawImage(i, 0, 0, 24, 24); const d = g.getImageData(0, 0, 24, 24).data; let sum = 0, ws = 0;
          for (let p = 0; p < d.length; p += 4) { const w = Math.floor(p / 96) < 14 ? 1.5 : 1; sum += w * (0.2126 * d[p] + 0.7152 * d[p + 1] + 0.0722 * d[p + 2]) / 255; ws += w; }
          vals.push(sum / ws); } catch {}
        if (++k < 4 && i.duration > 1) i.currentTime = (i.duration * k) / 4;
        else ok(vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null);
      };
      setTimeout(() => ok(null), 8000);
    } else i.onload = done;
    i.src = src;
  });
  const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  let lookFor = null;
  // keep photos up to 4K as-is; only bigger ones get scaled down to 3840px
  const WALL_MAX = 3840;
  async function prepImage(f) {
    if (/^video\//.test(f.type)) {
      if (f.size > 400e6) throw new Error('video too big');
      return f;
    }
    const url = URL.createObjectURL(f);
    try {
      const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
      const big = Math.max(im.naturalWidth, im.naturalHeight);
      if (big <= WALL_MAX && /^image\/(jpeg|png|webp)$/.test(f.type) && f.size < 25e6) return f;
      const k = Math.min(1, WALL_MAX / big);
      const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
      return await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('encode')), 'image/jpeg', .92));
    } finally { URL.revokeObjectURL(url); }
  }
  function applyLook() {
    const l = getLook(), dark = (root.getAttribute('data-theme') || 'dark') === 'dark';
    const t = TINTS.find(x => x[0] === l.tint) || TINTS[0], bg = dark ? t[2] : t[3];
    const st = root.style;
    st.setProperty('--acc', l.acc);
    if (l.acc.toLowerCase() !== '#ff5a3c') root.setAttribute('data-acc', ''); else root.removeAttribute('data-acc');
    if (t[0] === 'plain') { st.removeProperty('--bg'); st.removeProperty('--topbg'); }
    else { st.setProperty('--bg', bg); st.setProperty('--topbg', hexA(bg, dark ? .72 : .75)); }
    // wallpaper
    if (!wallEl) wallEl = h('div', { class: 'wall' });
    if (document.body && wallEl.parentNode !== document.body) document.body.prepend(wallEl);
    const w = WALLS.find(x => x[0] === l.wall), img = l.wall === 'photo' ? getWallImg() : null;
    if (l.wall === 'photo' && !img && wallCache.loading) return; // loadWall re-runs this when the photo is ready
    const on = !!(w || img);
    root.toggleAttribute('data-wall', on);
    if (wallEl) {
      const vid = img && wallCache.video;
      wallEl.style.background = img && !vid ? `center/cover no-repeat url("${img}")` : w ? (dark ? w[2] : w[3]) : '';
      let v = wallEl.querySelector('video');
      if (vid) {
        if (!v) {
          v = h('video', { muted: '', loop: '', playsinline: '', autoplay: '', 'webkit-playsinline': '', 'aria-hidden': 'true' });
          v.muted = true; v.defaultMuted = true;
          wallEl.prepend(v);
        }
        if (v.getAttribute('src') !== img) { v.src = img; }
        const p = v.play(); if (p && p.catch) p.catch(() => {});
      } else if (v) { v.pause(); v.remove(); }
      wallEl.style.setProperty('--dim', on ? 1 - l.op / 100 : 0);
    }
    // text + panels follow how bright the photo actually looks (photo mixed with the background by opacity)
    let ink = null;
    if (img) {
      if (typeof l.lum !== 'number') imgLum(img, wallCache.video).then(v => { if (v != null) setLook({ ...getLook(), lum: v }); });
      else {
        const eff = (l.op / 100) * l.lum + (1 - l.op / 100) * hexLum(bg);
        ink = eff > 0.52 ? 'dark' : 'light';
        if ((ink === 'dark') === !dark) ink = null; // already matches the mode
      }
    }
    if (ink) root.setAttribute('data-ink', ink); else root.removeAttribute('data-ink');
    // which way the text goes on a photo (decides the halo color)
    if (img) root.setAttribute('data-photo', ink ? ink : dark ? 'light' : 'dark'); else root.removeAttribute('data-photo');
    lookFor = lookUid();
    const fav = document.querySelector('link[rel=icon]');
    if (fav) fav.href = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="${l.acc}"/></svg>`);
  }
  setTheme(getTheme());

  // ---------- date helpers ----------
  const mdY = d => `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const day0 = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const same = (a, b) => day0(a).getTime() === day0(b).getTime();
  const parseBB = s => {
    const m = /(\d+)\/(\d+)\/(\d+)\s+(\d+):(\d+)\s*(AM|PM)/i.exec(s || '');
    if (!m) return null;
    let hr = +m[4] % 12; if (/pm/i.test(m[6])) hr += 12;
    return new Date(+m[3], +m[1] - 1, +m[2], hr, +m[5]);
  };
  const clock = (s, d) => {
    const m = /(\d+):(\d+)\s*(AM|PM)/i.exec(s || '');
    if (!m) return null;
    let hr = +m[1] % 12; if (/pm/i.test(m[3])) hr += 12;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), hr, +m[2]);
  };
  const tShort = d => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?(AM|PM)/i, m => m.trim().toLowerCase());
  const dayName = (d, now = new Date()) => same(d, now) ? 'Today' : same(d, addDays(now, 1)) ? 'Tomorrow' : same(d, addDays(now, -1)) ? 'Yesterday'
    : d.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
  // Today / Tomorrow / Friday (this week) / Next Thursday / In 2 weeks
  const relDay = (d, now = new Date()) => {
    if (day0(d) < day0(now)) return 'Ongoing';
    if (same(d, now)) return 'Today';
    if (same(d, addDays(now, 1))) return 'Tomorrow';
    const mon = x => addDays(day0(x), -((x.getDay() + 6) % 7));
    const wks = Math.round((mon(d) - mon(now)) / 6048e5);
    const wd = d.toLocaleDateString([], { weekday: 'long' });
    return wks === 0 ? wd : wks === 1 ? 'Next ' + wd : `In ${wks} weeks`;
  };
  const yearLabel = d => { const y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; return `${y} - ${y + 1}`; };

  // ---------- data helpers ----------
  const clean = n => (n || '').replace(/\s*\([^)]*\)\s*$/, '').replace(/\s+-\s+[^-]+$/, '').replace(/\s+-\s+Athletics$/i, '').trim();
  const blockOf = n => ((/\(([^)]*)\)\s*$/.exec(n || '') || [])[1] || '');
  const text = s => (new DOMParser().parseFromString(s || '', 'text/html').body.textContent || '').trim();
  const api = async p => {
    const r = await fetch(p, { credentials: 'include', cache: 'no-store', headers: { Accept: 'application/json' } });
    if (r.status === 401 || r.status === 403 || r.redirected) throw Object.assign(new Error('signed out'), { signedOut: true });
    if (!r.ok) throw new Error(`${r.status}`);
    const ct = r.headers.get('content-type') || '';
    if (!ct.includes('json')) throw Object.assign(new Error('signed out'), { signedOut: true });
    return r.json();
  };
  const isDone = a => a.assignment_status === 1 || a.assignment_status === 4;
  // grade entries teachers log for in-class stuff (PE games, participation): nothing to do or turn in
  const isBookkeeping = a => /^(game|participation|responsibilit(y|ies)|attendance|practice)$/i.test((a.assignment_type || '').trim());
  const isLate = a => !!a.missing_ind; // teacher marked it missing (counts against your grade)

  // ---------- state ----------
  const S = { data: null, err: null, filter: 'all', showLate: false, open: new Set(), detail: new Map(), week: null, weekOff: 0 };

  async function loadDay(d) {
    const items = await api(`/api/schedule/MyDayCalendarStudentList/?scheduleDate=${encodeURIComponent(mdY(d))}&personaId=2`);
    const seen = new Map();
    for (const s of items || []) {
      if (s.CanceledInd) continue;
      const k = s.MyDayStartTime + '|' + s.Block;
      const p = seen.get(k);
      if (!p || (p.AttendanceDisplay === 'N/A' && s.AttendanceDisplay !== 'N/A')) seen.set(k, s);
    }
    return [...seen.values()]
      .map(s => ({ sid: s.SectionId, name: clean(s.CourseTitle), room: s.RoomNumber, teacher: s.Contact, block: s.Block, start: clock(s.MyDayStartTime, d), end: clock(s.MyDayEndTime, d) }))
      .filter(s => s.start)
      .sort((a, b) => a.start - b.start);
  }

  // ---------- local cache (instant load) ----------
  const DATE_KEYS = new Set(['_due', 'start', 'end', 'schedDay', 'at']);
  const readCache = uid => {
    try {
      const raw = localStorage.getItem('smes:cache:' + uid);
      if (!raw) return null;
      const d = JSON.parse(raw, (k, v) => DATE_KEYS.has(k) && typeof v === 'string' ? new Date(v) : v);
      return d && d.uid === uid ? d : null;
    } catch { return null; }
  };
  const writeCache = d => { try { localStorage.setItem('smes:cache:' + d.uid, JSON.stringify(d)); localStorage.setItem('smes:last', String(d.uid)); } catch {} };
  const lastUid = () => { try { return localStorage.getItem('smes:last'); } catch { return null; } };
  const getSeen = uid => { try { const v = localStorage.getItem('smes:seen:' + uid); return v ? new Set(JSON.parse(v)) : null; } catch { return null; } };
  const setSeen = (uid, set) => { try { localStorage.setItem('smes:seen:' + uid, JSON.stringify([...set])); } catch {} };

  // Every graded assignment for a class, plus how the class is weighted
  const KEEP = ['AssignmentIndexId', 'AssignmentId', 'AssignmentShortDescription', 'AssignmentType', 'AssignmentTypeId', 'Points', 'MaxPoints', 'AssignmentPercentage', 'DateDue', 'ExtraCredit', 'IncludeCumulativeGrade', 'Exempt', 'Missing', 'TotalPoints', 'TotalMaxPoints'];
  async function loadPerf(c, uid) {
    let mp = c.mp;
    if (!mp) {
      const list = encodeURIComponent(JSON.stringify([{ DurationId: c.duration, LeadSectionList: [{ LeadSectionId: c.id }] }]));
      const mps = await api(`/api/gradebook/GradeBookMyDayMarkingPeriods?durationSectionList=${list}&userId=${uid}&personaId=2`);
      mp = (mps.find(m => m.CurrentMarkingPeriod) || mps[0] || {}).MarkingPeriodId;
    }
    const [rows, setup] = await Promise.all([
      api(`/api/gradebook/AssignmentPerformanceStudent?sectionId=${c.id}&markingPeriodId=${mp}&studentId=${uid}`),
      api(`/api/gradebook/SetupGet?sectionId=${c.id}&setupBy=1`).catch(() => [])
    ]);
    const st = (setup || []).filter(x => x.MarkingPeriodId === mp);
    const cats = {};
    for (const r of rows) {
      if (!r.IncludeCumulativeGrade || r.TotalMaxPoints == null) continue;
      const w = (st.find(x => x.AssignmentTypeId === r.AssignmentTypeId) || {}).Weight;
      cats[r.AssignmentTypeId] = { name: r.AssignmentType, p: +r.TotalPoints || 0, m: +r.TotalMaxPoints || 0, ec: /extra credit/i.test(r.AssignmentType), w: w > 0 ? w : 0 };
    }
    for (const x of st) if (!cats[x.AssignmentTypeId] && x.InUse !== false) cats[x.AssignmentTypeId] = { name: x.AssignmentType.replace(/\s*\([^)]*\)$/, ''), p: 0, m: 0, ec: /extra credit/i.test(x.AssignmentType), w: x.Weight > 0 ? x.Weight : 0 };
    return {
      mp, method: (st[0] || {}).CalcMethod || 1, cats,
      rows: rows.filter(r => r.Points != null && r.Points !== '').map(r => Object.fromEntries(KEEP.map(k => [k, r[k]])))
        .sort((a, b) => (parseBB(b.DateDue) || 0) - (parseBB(a.DateDue) || 0))
    };
  }

  // grade math, matches the portal (checked against every class)
  function calcGrade(perf, addCat, addPts, addMax) {
    const cats = Object.entries(perf.cats).map(([id, c]) => {
      const x = { ...c };
      if (String(id) === String(addCat)) { x.p += addPts; if (!x.ec) x.m += addMax; }
      return x;
    });
    if (perf.method === 3) {
      let ws = 0, acc = 0;
      for (const c of cats) { if (!c.w || !c.m) continue; ws += c.w; acc += c.w * c.p / c.m; }
      return ws ? acc / ws * 100 : null;
    }
    let p = 0, m = 0;
    for (const c of cats) { p += c.p; if (!c.ec) m += c.m; }
    return m ? p / m * 100 : null;
  }

  async function load() {
    S.err = null;
    S.loading = true;
    if (!S.data) { const lu = lastUid(); const c = lu && readCache(+lu); if (c) { S.data = c; render(); } }
    try {
      const ctx = await api('/api/webapp/context');
      if (!(ctx && ctx.UserInfo && ctx.UserInfo.UserId > 0)) throw Object.assign(new Error('signed out'), { signedOut: true });
      if (S.out) { S.out = false; render(); }
      const uid = ctx.UserInfo.UserId;
      if (!S.data) { const cached = readCache(uid); if (cached) { S.data = cached; S.noAnim = false; render(); } }
      if (S.data && S.data.uid !== uid) S.data = null;
      const shown = !!S.data;
      const now = new Date();
      const yl = encodeURIComponent(yearLabel(now));
      const terms = await api(`/api/DataDirect/StudentGroupTermList/?studentUserId=${uid}&schoolYearLabel=${yl}&personaId=2`);
      const dur = terms.filter(t => t.CurrentInd === 1 && t.OfferingType === 1).map(t => t.DurationId);
      const from = new Date(now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1, 7, 1), to = addDays(now, 40);
      const [classes, asgRaw, today] = await Promise.all([
        api(`/api/datadirect/ParentStudentUserClassesGet?userId=${uid}&schoolYearLabel=${yl}&memberLevel=3&persona=2&durationList=${encodeURIComponent(dur.join(','))}&markingPeriodId=`),
        api(`/api/DataDirect/AssignmentCenterAssignments/?format=json&filter=2&dateStart=${encodeURIComponent(mdY(from))}&dateEnd=${encodeURIComponent(mdY(to))}&persona=2&statusList=&sectionList=`),
        loadDay(now)
      ]);

      // Schedule to show: today, or the next school day once today is over.
      let sched = today, schedDay = day0(now);
      if (!today.length || today[today.length - 1].end < now) {
        for (let i = 1; i <= 5; i++) {
          const d = addDays(day0(now), i);
          const s = await loadDay(d).catch(() => []);
          if (s.length) { sched = s; schedDay = d; break; }
        }
      }

      // Grades only come back when you ask for a specific marking period (quarter/semester),
      // and middle and upper school sections can be on different ones. Ask for each.
      try {
        const byDur = new Map();
        for (const c of classes) {
          if (!byDur.has(c.DurationId)) byDur.set(c.DurationId, []);
          byDur.get(c.DurationId).push({ LeadSectionId: c.leadsectionid || c.sectionid });
        }
        const dsl = encodeURIComponent(JSON.stringify([...byDur].map(([DurationId, LeadSectionList]) => ({ DurationId, LeadSectionList }))));
        const mps = await api(`/api/gradebook/GradeBookMyDayMarkingPeriods?durationSectionList=${dsl}&userId=${uid}&personaId=2`);
        const cur = mps.filter(m => m.CurrentMarkingPeriod);
        const ids = [...new Set((cur.length ? cur : mps).map(m => m.MarkingPeriodId).filter(Boolean))];
        const graded = await Promise.all(ids.map(id =>
          api(`/api/datadirect/ParentStudentUserClassesGet?userId=${uid}&schoolYearLabel=${yl}&memberLevel=3&persona=2&durationList=${encodeURIComponent(dur.join(','))}&markingPeriodId=${id}`)
            .then(list => list.map(x => ({ ...x, _mp: id }))).catch(() => [])));
        const bySection = new Map();
        for (const g of graded.flat()) if (g.cumgrade != null && g.cumgrade !== '') bySection.set(g.sectionid, g);
        for (const c of classes) {
          const g = bySection.get(c.sectionid);
          if (g) { c.cumgrade = g.cumgrade; c._mp = g._mp; }
        }
      } catch {}

      // Classes, minus duplicate shadow sections
      const byKey = new Map();
      for (const c of classes) {
        if (c.publishgrouptouser === false) continue;
        const k = c.OwnerId + '|' + blockOf(c.sectionidentifier);
        const score = x => (x.cumgrade != null ? 10 : 0) + (x.OverdueCount || 0) + (x.UpcomingCount || 0);
        if (!byKey.has(k) || score(c) > score(byKey.get(k))) byKey.set(k, c);
      }
      const nameOf = new Map(classes.map(c => [c.sectionid, clean(c.sectionidentifier)]));
      const cls = [...byKey.values()].map(c => ({
        id: c.leadsectionid || c.sectionid, duration: c.DurationId, mp: c._mp, name: clean(c.sectionidentifier), teacher: c.groupownername,
        grade: c.cumgrade != null && !isNaN(parseFloat(c.cumgrade)) ? parseFloat(c.cumgrade) : null
      }));

      await Promise.all(cls.filter(c => c.grade != null).map(c => loadPerf(c, uid).then(p => { c.perf = p; }).catch(() => {})));
      try {
        const hk = 'smes:gh:' + uid, hist = JSON.parse(localStorage.getItem(hk) || '{}'), nowMs = Date.now();
        for (const c of cls) {
          if (c.grade == null) continue;
          const hcur = hist[c.id];
          if (!hcur) hist[c.id] = { g: c.grade };
          else if (Math.abs(hcur.g - c.grade) > 0.004) hist[c.id] = { g: c.grade, prev: hcur.g, at: nowMs };
          const hh = hist[c.id];
          if (hh.prev != null && nowMs - hh.at < 14 * 864e5) { c.delta = +(c.grade - hh.prev).toFixed(2); c.deltaAt = hh.at; }
        }
        localStorage.setItem(hk, JSON.stringify(hist));
      } catch {}

      const asg = asgRaw.map(a => ({
        assignment_status: a.assignment_status, assignment_index_id: a.assignment_index_id, assignment_id: a.assignment_id,
        assignment_type: a.assignment_type, major: a.major, missing_ind: a.missing_ind, section_id: a.section_id,
        online: !!(a.assessment_ind || a.new_assessment_ind || a.lti_ind),
        _due: parseBB(a.date_due), _title: text(a.short_description) || a.assignment_type,
        _class: nameOf.get(a.section_id) || clean(a.groupname)
      }));
      asg.forEach(a => { a._lateOrig = isLate(a); });

      const [att, rc, ann] = await Promise.all([
        api(`/api/datadirect/ParentStudentUserAttendance/?userId=${uid}&personaId=2&schoolYearLabel=${yl}`).catch(() => []),
        api(`/api/Grading/StudentReportCardTemplateList?studentId=${uid}&schoolYearLabel=${yl}`).catch(() => []),
        api(`/api/schedule/ScheduleCurrentDayAnnouncmentParentStudent/?mydayDate=&viewerId=${uid}&viewerPersonaId=2`).catch(() => [])
      ]);
      const annText = (ann || []).map(x => text(x.Announcement)).filter(Boolean).join(' ');
      // new grades since last visit
      const graded = cls.flatMap(c => (c.perf ? c.perf.rows : []).map(r => ({ ...r, _class: c.name, _cid: c.id })));
      let seen = getSeen(uid);
      if (!seen) { seen = new Set(graded.map(r => r.AssignmentIndexId)); setSeen(uid, seen); }
      const fresh = graded.filter(r => !seen.has(r.AssignmentIndexId)).sort((a, b) => (parseBB(b.DateDue) || 0) - (parseBB(a.DateDue) || 0));
      // when each grade first showed up, so anything from the last 24h gets a NEW label
      let firstSeen = {};
      try { firstSeen = JSON.parse(localStorage.getItem('smes:gfirst:' + uid) || 'null'); } catch {}
      const nowMs = Date.now();
      if (!firstSeen) { firstSeen = {}; for (const r of graded) firstSeen[r.AssignmentIndexId] = 0; }
      for (const r of graded) if (!(r.AssignmentIndexId in firstSeen)) firstSeen[r.AssignmentIndexId] = nowMs;
      try { localStorage.setItem('smes:gfirst:' + uid, JSON.stringify(firstSeen)); } catch {}
      const recent = graded.filter(r => firstSeen[r.AssignmentIndexId] > nowMs - 864e5).map(r => r.AssignmentIndexId);

      S.data = { uid, yl: decodeURIComponent(yl), first: ctx.UserInfo.NickName || ctx.UserInfo.FirstName || '', cls, asg, sched, schedDay, recent, att: (att || []).sort((a, b) => a.sort_order - b.sort_order), rc: (rc || []).filter(r => !r.OnHold), ann: annText, fresh, at: new Date() };
      S.week = null;
      S.detail.clear();
      writeCache(S.data);
      S.noAnim = shown;
    } catch (e) {
      if (e.signedOut) S.out = true;
      if (!S.data) S.err = e; else S.staleErr = true;
    }
    S.loading = false;
    render();
    S.noAnim = false;
  }

  function markSeen() {
    const seen = getSeen(S.data.uid) || new Set();
    for (const r of S.data.fresh || []) seen.add(r.AssignmentIndexId);
    setSeen(S.data.uid, seen);
    S.data.fresh = [];
    writeCache(S.data);
    S.noAnim = true; render(); S.noAnim = false;
  }

  async function loadDetail(c) {
    if (S.detail.has(c.id)) return;
    S.detail.set(c.id, 'loading');
    try {
      if (!c.perf) c.perf = await loadPerf(c, S.data.uid);
      S.detail.set(c.id, c.perf.rows);
    } catch {
      S.detail.set(c.id, 'error');
    }
    S.onDetail ? S.onDetail(c) : render();
  }

  // ---------- writes ----------
  let csrf = null;
  const post = async (p, body) => {
    if (!csrf) csrf = await api('/api/security/csrftoken');
    const go = () => fetch(p, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', Accept: 'application/json', RequestVerificationToken: csrf }, body: JSON.stringify(body) });
    let r = await go();
    if (r.status === 400 || r.status === 403) { csrf = await api('/api/security/csrftoken'); r = await go(); }
    if (!r.ok) throw new Error(String(r.status));
    return r.json().catch(() => ({}));
  };
  // To do -> In progress -> Done -> To do
  const nextStatus = st => st === 0 ? 1 : st === 1 ? -1 : 0;
  async function setStatus(a, st, bub, row) {
    if (a.assignment_status === st || a.assignment_status === 4) return true;
    const prev = a.assignment_status;
    a._touched = true; a.assignment_status = st;
    if (bub) paintRow(a, bub, row, true);
    try { await post('/api/assignment2/assignmentstatusupdate', { assignmentIndexId: a.assignment_index_id, assignmentStatus: st }); return true; }
    catch { a.assignment_status = prev; if (bub) paintRow(a, bub, row); return false; }
  }
  async function cycleStatus(a, bub, row) {
    if (a.assignment_status === 4) return; // graded, teacher owns it
    const prev = a.assignment_status;
    a._touched = true;
    a.assignment_status = nextStatus(prev);
    paintRow(a, bub, row, true);
    try { await post('/api/assignment2/assignmentstatusupdate', { assignmentIndexId: a.assignment_index_id, assignmentStatus: a.assignment_status }); }
    catch { a.assignment_status = prev; paintRow(a, bub, row); bub.classList.remove('shake'); void bub.offsetWidth; bub.classList.add('shake'); }
  }

  const alertBar = msg => { const t = h('div', { class: 'toast glass' }, msg); document.body.appendChild(t); setTimeout(() => t.classList.add('out'), 3200); setTimeout(() => t.remove(), 3600); };

  // ---------- assignment sheet ----------
  const richText = html => {
    const d = new DOMParser().parseFromString((html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h\d)>/gi, '\n').replace(/<li[^>]*>/gi, '• '), 'text/html');
    return (d.body.textContent || '').replace(/[ \t]+\n/g, '\n').replace(/\n\s*\n(?=•)/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  };
  let sheetEl = null;
  const closeSheet = () => { if (!sheetEl) return; const el = sheetEl; sheetEl = null; el.classList.add('out'); setTimeout(() => el.remove(), 260); };
  async function openSheet(a, bub, row) {
    closeSheet();
    const body = h('div', { class: 'sheet-body' }, h('div', { class: 'quiet' }, 'Loading…'));
    const closeBtn = h('button', { class: 'ibtn glass', title: 'Close', onclick: closeSheet }, icon('x', 18));
    const meta = [a._class, a.assignment_type, a._due ? 'Due ' + dayName(a._due) + ' ' + tShort(a._due) : null].filter(Boolean).join(' · ');
    const sheet = h('div', { class: 'sheet' }, h('div', { class: 'sh-top' }, h('h2', null, a._title), closeBtn), h('div', { class: 'sh-meta' }, meta), body);
    sheetEl = h('div', { class: 'scrimx', onclick: e => { if (e.target === sheetEl) closeSheet(); } }, sheet);
    document.body.appendChild(sheetEl);
    let det;
    try { det = await api(`/api/assignment2/UserAssignmentDetailsGetAllStudentData?assignmentIndexId=${a.assignment_index_id}&studentUserId=${S.data.uid}&personaId=2`); }
    catch { mount(body, h('div', { class: 'quiet' }, 'Couldn’t load this assignment.'), h('div', { class: 'sh-actions' }, h('a', { class: 'chip glass', href: asgLink(a) }, icon('out', 16), 'Open in portal'))); return; }
    if (!sheetEl || !sheetEl.contains(sheet)) return;
    if (!a._class) mount(sheet.querySelector('.sh-meta'), [clean(det.GroupName), det.AssignmentType, det.DueDate ? 'Due ' + dayName(parseBB(det.DueDate)) + ' ' + tShort(parseBB(det.DueDate)) : null].filter(Boolean).join(' · '));
    const g = det.AssignmentGrade || {};
    const parts = [];

    // status
    if (S.data.asg.includes(a) && a.assignment_status !== 4) {
      const seg = h('div', { class: 'seg glass' });
      const opts = [[-1, 'To do', 'dot'], [0, 'In progress', 'ydot'], [1, 'Done', 'check']];
      const paint = () => mount(seg, opts.map(([st, label, ic]) => h('button', {
        class: ((a.assignment_status === st || (st === -1 && a.assignment_status === 2)) ? 'on' : '') + (st === 0 ? ' prog' : st === 1 ? ' fin' : ''),
        onclick: async () => { const ok = await setStatus(a, st, bub, row); paint(); if (!ok) seg.classList.add('shake'); }
      }, icon(ic, 15), label)));
      paint();
      parts.push(seg);
    }
    // grade
    const hasGrade = g.HasGrade && (g.GradebookGrade != null || g.Grade);
    if (hasGrade || g.GradedComment) {
      const v = g.Grade || (g.GradebookGrade != null && g.GradebookGrade > -1e9 ? `${g.GradebookGrade}/${det.MaxPoints}` : '');
      parts.push(h('div', { class: 'sh-sec' }, h('div', { class: 'label' }, h('span', null, 'Grade')),
        h('div', { class: 'gradebox glass' }, h('div', null,
          v ? h('div', { class: 'v' }, v) : null,
          g.GradedComment ? h('div', { class: 'comment' }, richText(g.GradedComment)) : null))));
    }
    const flags = [g.Missing && 'Missing', g.Late && 'Late', g.Exempt && 'Exempt', g.Incomplete && 'Incomplete', g.LastSubmitDate && 'Submitted ' + dayName(parseBB(g.LastSubmitDate)) + ' ' + tShort(parseBB(g.LastSubmitDate))].filter(Boolean);
    if (flags.length) parts.push(h('div', { class: 'sh-meta' }, flags.join(' · ')));
    // description
    const desc = richText(det.LongDescription);
    if (desc) parts.push(h('div', { class: 'sh-sec' }, h('div', { class: 'label' }, h('span', null, 'Details')), h('div', { class: 'desc glass' }, desc)));
    // links + files
    const res = [
      ...(det.LinkItems || []).filter(l => l.Url).map(l => ({ name: l.ShortDescription || l.UrlDisplay, url: l.Url, ic: 'out' })),
      ...(det.DownloadItems || []).filter(f => f.DownloadUrl).map(f => ({ name: f.FriendlyFileName || f.ShortDescription, url: f.DownloadUrl, ic: 'doc' }))
    ];
    if (res.length) parts.push(h('div', { class: 'sh-sec' }, h('div', { class: 'label' }, h('span', null, 'Links & files')),
      h('div', { class: 'card glass' }, res.map(r => h('a', { class: 'row', href: r.url, target: '_blank', rel: 'noopener' },
        h('div', { class: 'bub' }, icon(r.ic, 16)), h('div', { class: 'main' }, h('div', { class: 't' }, r.name)))))));
    if (!desc && !res.length && !hasGrade) parts.push(h('div', { class: 'quiet', style: 'text-align:left;padding:18px 2px 0' }, 'No details from your teacher.'));
    // turn in
    if (det.DropboxInd && !det.AssessmentInd) parts.push(turnInSection(a, det));
    // actions
    parts.push(h('div', { class: 'sh-actions' },
      h('a', { class: 'chip glass', href: asgLink(a) }, icon('out', 16), 'Open in portal')));
    mount(body, parts);
  }
  window.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

  // ---------- turning in work ----------
  let fileTypes = null;
  const getFileTypes = async () => fileTypes || (fileTypes = await api('/api/datadirect/GetValidFileTypes/?format=json').catch(() => []));
  const extOf = n => '.' + (n.split('.').pop() || '').toLowerCase();
  async function uploadTemp(file) {
    if (!csrf) csrf = await api('/api/security/csrftoken');
    const fd = new FormData();
    fd.append('files', file, file.name);
    const r = await fetch('/app/utilities/FileTransferHandler.ashx', { method: 'POST', body: fd, credentials: 'include', headers: { RequestVerificationToken: csrf } });
    if (!r.ok) throw new Error('upload ' + r.status);
    const j = await r.json();
    if (!j || !j[0] || j[0].error) throw new Error((j && j[0] && j[0].error) || 'upload failed');
    return j[0];
  }
  const dropBoxBase = (det, uid) => {
    const sr = det.SubmissionResults || [];
    return { AssignmentId: det.AssignmentId, AssignmentIndexId: det.AssignmentIndexId, Detail: sr[0] ? sr[0].Detail || '' : '', DropBoxId: sr[0] ? sr[0].DropBoxId : 0, Files: [], ReadyInd: false, StudentUserId: uid };
  };

  function turnInSection(a, det) {
    const box = h('div', { class: 'sh-sec turnin' });
    let state = { det, busy: '', confirm: false, err: '' };
    const uid = S.data.uid;
    const reload = async () => {
      state.det = await api(`/api/assignment2/UserAssignmentDetailsGetAllStudentData?assignmentIndexId=${a.assignment_index_id}&studentUserId=${uid}&personaId=2`);
      paint();
    };
    const paint = () => {
      const d = state.det;
      const sr = d.SubmissionResults || [];
      const files = sr.filter(r => r.FileName || r.GoogleExternalUrl);
      const submitted = !!(sr[0] && sr[0].ReadyInd);
      const resub = !!d.DropBoxResub && !d.PastDue;
      const editable = !d.CourseEnded && (!submitted || resub);
      const max = d.DropboxNumFiles || 1;
      const when = sr[0] && sr[0].LastSubmitDate ? parseBB(sr[0].LastSubmitDate) : null;
      const status = submitted
        ? h('div', { class: 'ti-status ok' }, icon('check', 15), `Turned in${when ? ' ' + dayName(when) + ' ' + tShort(when) : ''}`, resub ? h('span', null, ' · you can resubmit until it’s due') : null)
        : files.length ? h('div', { class: 'ti-status draft' }, icon('ydot', 15), `${files.length} file${files.length > 1 ? 's' : ''} attached · not turned in yet`)
          : h('div', { class: 'ti-status' }, 'Nothing turned in yet');

      const input = h('input', { type: 'file', multiple: max > 1 ? 'multiple' : null, style: 'display:none', onchange: e => addFiles([...e.target.files]) });
      const fileRows = files.map(f => h('div', { class: 'row' },
        h('div', { class: 'bub' }, icon('doc', 15)),
        h('a', { class: 'main', href: f.DownloadUrl || f.GoogleExternalUrl || '#', style: 'text-decoration:none;color:inherit' }, h('div', { class: 't' }, f.FileName || 'Google file'), h('div', { class: 'sub' }, f.LastSavedDate ? 'Added ' + dayName(parseBB(f.LastSavedDate)) : '')),
        editable && !state.busy ? h('button', { class: 'xbtn', title: 'Remove', onclick: () => removeFile(f) }, icon('x', 14)) : null));

      const actions = h('div', { class: 'sh-actions', style: 'margin-top:12px' });
      if (state.busy) actions.appendChild(h('span', { class: 'chip glass' }, icon('refresh', 15), state.busy));
      else if (state.confirm) {
        actions.appendChild(h('div', { class: 'confirm', style: 'width:100%;margin-bottom:4px' }, resub
          ? `You can resubmit until it’s due. Turn in ${files.length} file${files.length > 1 ? 's' : ''} now?`
          : `Once you turn it in, you can’t change it. Turn in ${files.length} file${files.length > 1 ? 's' : ''}?`));
        actions.appendChild(h('button', { class: 'chip glass solidbtn', onclick: submit }, icon('check', 15), 'Yes, turn it in'));
        actions.appendChild(h('button', { class: 'chip glass', onclick: () => { state.confirm = false; paint(); } }, 'Cancel'));
      } else if (editable) {
        if (files.length < max) actions.appendChild(h('button', { class: 'chip glass', onclick: () => input.click() }, icon('doc', 15), files.length ? 'Add another file' : 'Add file'));
        if (files.length && (!submitted || resub)) actions.appendChild(h('button', { class: 'chip glass solidbtn', onclick: () => { state.confirm = true; paint(); } }, icon('check', 15), submitted ? 'Resubmit' : 'Turn in'));
      }
      mount(box,
        h('div', { class: 'label' }, h('span', null, 'Turn in'), h('span', null, max > 1 ? `up to ${max} files` : '1 file')),
        h('div', { class: 'post glass' }, status,
          fileRows.length ? h('div', { class: 'card', style: 'box-shadow:none;margin-top:10px;padding:0' }, fileRows) : null,
          state.err ? h('div', { class: 'ti-err' }, state.err) : null,
          actions, input));
    };
    const addFiles = async list => {
      const d = state.det;
      const sr = d.SubmissionResults || [];
      const existing = sr.filter(r => r.FileName).map(r => r.FileName.toLowerCase());
      const room = (d.DropboxNumFiles || 1) - existing.length;
      const types = await getFileTypes();
      state.err = '';
      const ok = [];
      for (const f of list.slice(0, Math.max(0, room))) {
        const t = types.find(x => (x.Extension || '').toLowerCase() === extOf(f.name));
        if (!t) { state.err = `${extOf(f.name)} files aren’t allowed.`; continue; }
        ok.push({ f, typeId: t.fileTypeId });
      }
      if (list.length > room) state.err = `Only ${d.DropboxNumFiles} file${d.DropboxNumFiles > 1 ? 's' : ''} allowed.`;
      if (!ok.length) return paint();
      const db = dropBoxBase(d, uid);
      try {
        let n = 0;
        for (const { f, typeId } of ok) {
          state.busy = `Uploading ${++n}/${ok.length}…`; paint();
          const up = await uploadTemp(f);
          let name = up.original_name || f.name, i = 1;
          const base = name.replace(/(\.[^.]+)$/, ''), ext = (name.match(/(\.[^.]+)$/) || [''])[0];
          while (existing.includes(name.toLowerCase())) name = `${base} (${i++})${ext}`;
          existing.push(name.toLowerCase());
          db.Files.push({ Id: 0, Name: up.name, FullPath: name, Size: up.size || f.size, Type: typeId });
        }
        state.busy = 'Attaching…'; paint();
        await post('/api/assignment2/dropboxsavespa', { dropBox: db });
        state.busy = ''; await reload();
      } catch (e) { state.busy = ''; state.err = 'Upload failed. Try again or use the portal.'; paint(); }
    };
    const removeFile = async f => {
      const d = state.det;
      state.busy = 'Removing…'; paint();
      try {
        await post('/api/assignment2/dropboxfileremove', { fileId: f.DropBoxFileId, dropBoxId: f.DropBoxId || (d.SubmissionResults[0] || {}).DropBoxId, studentId: uid, assignmentIndexId: d.AssignmentIndexId });
        state.busy = ''; await reload();
      } catch { state.busy = ''; state.err = 'Couldn’t remove that file.'; paint(); }
    };
    const submit = async () => {
      const d = state.det;
      state.confirm = false; state.busy = 'Turning in…'; paint();
      try {
        const db = dropBoxBase(d, uid); db.ReadyInd = true;
        await post('/api/assignment2/dropboxsavespa', { dropBox: db });
        state.busy = ''; await reload();
        alertBar('Turned in ✓');
      } catch { state.busy = ''; state.err = 'Couldn’t turn it in. Try again or use the portal.'; paint(); }
    };
    paint();
    return box;
  }

  // ---------- week ----------
  const monday = d => { const x = day0(d); const wd = x.getDay(); return addDays(x, wd === 0 ? 1 : wd === 6 ? 2 : 1 - wd); };
  async function loadWeek() {
    const start = addDays(monday(new Date()), S.weekOff * 7);
    const key = start.getTime();
    if (S.week && S.week.key === key && !S.week.err) return;
    S.week = { key, start, days: null, events: null };
    const days = Array.from({ length: 5 }, (_, i) => addDays(start, i));
    const evEnd = addDays(start, 26);
    const evP = (async () => {
      const fmt = d => `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`;
      const list = await api(`/api/mycalendar/list/?startDate=${encodeURIComponent(fmt(start))}&endDate=${encodeURIComponent(fmt(evEnd))}&settingsTypeId=1&calendarSetId=1&recentFilterSave=false`);
      const want = /^(All School Calendar|School Schedules|Middle School|Class Events|Group Events|Games\/Practices|The Arts)$/;
      const fs = list.filter(c => want.test(c.Calendar)).flatMap(c => (c.Filters || []).filter(f => f.Selected).map(f => f.CalendarId)).join(',');
      const ev = await post('/api/mycalendar/events', { bulkURL: 'mycalendar/events', startDate: fmt(start), endDate: fmt(evEnd), filterString: fs, showPractice: true, recentSave: false });
      const seen = new Set();
      return (ev || []).filter(e => !e.Cancelled).map(e => {
        const st = parseBB(e.StartDate), en = parseBB(e.EndDate) || st;
        const allDay = e.AllDay || (st && st.getHours() === 0 && st.getMinutes() === 0);
        const game = /^game$/i.test(e.EventType || '') || /\bgame\b/i.test(e.Title || '');
        // after-school stuff (clubs, rehearsals, concerts, practices); games don't count
        const after = !allDay && !game && st && (st.getHours() * 60 + st.getMinutes()) >= 15 * 60;
        return { title: (e.Title || '').trim(), desc: text(e.BriefDescription), where: (e.Location || '').replace(/\s-\s\d+$/, ''), group: e.GroupName, st, en, allDay, game, after };
      })
        .filter(e => { const k = e.title + '|' + (e.st && e.st.getTime()); if (!e.st || seen.has(k)) return false; seen.add(k); return true; })
        .sort((a, b) => a.st - b.st);
    })().catch(() => []);
    let failed = 0;
    const [scheds, events] = await Promise.all([Promise.all(days.map(d => loadDay(d).catch(() => { failed++; return null; }))), evP]);
    if (!S.week || S.week.key !== key) return;
    S.week.days = days.map((d, i) => ({ d, sched: scheds[i] || [], err: scheds[i] === null }));
    S.week.err = failed === days.length;
    S.week.events = events;
    if (route() === 'week') render();
  }

  // ---------- letter grades ----------
  // St. Margaret's grade translation table (from the report card)
  const SCALE = [['A', 92.46], ['A-', 89.46], ['B+', 86.46], ['B', 82.46], ['B-', 79.46], ['C+', 76.46], ['C', 72.46], ['C-', 69.46], ['D+', 66.46], ['D', 62.46], ['D-', 59.46], ['F', 0]];
  const gap = x => (x < 1 ? x.toFixed(2) : x.toFixed(1));
  const letterInfo = g => {
    const i = SCALE.findIndex(([, min]) => g >= min);
    const [letter, lo] = SCALE[i];
    const up = i > 0 ? SCALE[i - 1] : null;               // next letter up
    const hi = up ? up[1] : 100;
    const fill = Math.max(0.04, Math.min(1, (g - lo) / (hi - lo)));
    const band = letter[0];
    return { letter, lo, up, fill, band, toNext: up ? up[1] - g : null, cushion: g - lo };
  };

  // ---------- grade history ----------
  // Replays graded assignments in date order through the same math as calcGrade.
  // Returns [{t, g, what}] for one class; the last point is pinned to the real grade.
  function gradeHistory(c) {
    const perf = c.perf;
    if (!perf || c.grade == null) return [];
    const today = day0(new Date());
    const rows = perf.rows.map(r => { const t = parseBB(r.DateDue); return { r, t: t && t > today ? today : t, p: parseFloat(r.Points), m: parseFloat(r.MaxPoints) }; })
      .filter(x => x.t && !isNaN(x.p) && !x.r.Exempt && x.r.IncludeCumulativeGrade !== false)
      .sort((a, b) => a.t - b.t);
    const cats = {};
    for (const [id, k] of Object.entries(perf.cats)) cats[id] = { ...k, p: 0, m: 0 };
    const out = [];
    for (const x of rows) {
      const k = cats[x.r.AssignmentTypeId] || (cats[x.r.AssignmentTypeId] = { name: x.r.AssignmentType, w: 0, ec: false, p: 0, m: 0 });
      k.p += x.p; if (!k.ec && !x.r.ExtraCredit && !isNaN(x.m)) k.m += x.m;
      const g = calcGrade({ method: perf.method, cats }, null, 0, 0);
      if (g == null) continue;
      const what = `${text(x.r.AssignmentShortDescription)} · ${+x.p.toFixed(2)}/${isNaN(x.m) ? '?' : +x.m.toFixed(2)}`;
      const last = out[out.length - 1];
      if (last && same(last.t, x.t)) { last.g = g; last.what.push(what); } else out.push({ t: day0(x.t), g, what: [what] });
    }
    if (!out.length) return [];
    // nudge so it ends exactly on the portal's number (drops/rounding the replay can't see)
    const off = c.grade - out[out.length - 1].g;
    if (Math.abs(off) > 0.005) out.forEach(o => { o.g += off; });
    return out;
  }

  // ---------- views ----------
  const route = () => (location.hash.replace(/^#\/?/, '').split('/')[0] || 'today');
  const subroute = () => location.hash.replace(/^#\/?/, '').split('/')[1] || '';
  const hashParts = () => location.hash.replace(/^#\/?/, '').split('/');
  const portalLink = (id, idx) => `/app/student?svcid=edu#assignmentdetail/${id}/${idx}/0/studentmyday--assignment-center`;
  const asgLink = a => portalLink(a.assignment_id, a.assignment_index_id);
  let iCounter = 0;
  const rise = el => { if (S.noAnim) return el; el.classList.add('rise'); el.style.setProperty('--i', iCounter++); return el; };

  // persistent shell (so the tab pill can slide between pages)
  const tabs = h('div', { class: 'tabs glass' });
  const ind = h('span', { class: 'ind' });
  tabs.appendChild(ind);
  const tabEls = {};
  for (const [id, label] of [['today', 'Today'], ['work', 'Work'], ['week', 'Week'], ['classes', 'Classes'], ['grades', 'Grades']]) {
    tabEls[id] = h('a', { class: 'tab', href: '#/' + (id === 'today' ? '' : id) }, icon(id, 17), h('span', null, label));
    tabs.appendChild(tabEls[id]);
  }
  const themeBtn = h('button', { class: 'ibtn glass', title: 'Colors' }, icon('palette', 18));
  const paintTheme = () => {};
  let lookPop = null;
  const closeLook = () => { if (!lookPop) return; const p = lookPop; lookPop = null; p.classList.add('out'); setTimeout(() => p.remove(), 180); themeBtn.classList.remove('on'); };
  const openLook = () => {
    if (lookPop) return closeLook();
    const pop = h('div', { class: 'look glass' });
    const paint = () => {
      const l = getLook(), dark = getTheme() === 'dark';
      const custom = !ACCENTS.some(a => a[0] === l.acc.toLowerCase());
      const picker = h('input', { type: 'color', value: l.acc, 'aria-label': 'Custom color' });
      picker.addEventListener('input', () => { setLook({ ...getLook(), acc: picker.value }); });
      picker.addEventListener('change', paint);
      mount(pop,
        h('div', { class: 'lk-h' }, 'Mode'),
        h('div', { class: 'seg glass lk-seg' }, ['dark', 'light'].map(m => h('button', { class: getTheme() === m ? 'on' : '', onclick: () => { setTheme(m); paint(); } }, icon(m === 'dark' ? 'moon' : 'sun', 15), m === 'dark' ? 'Dark' : 'Light'))),
        h('div', { class: 'lk-h' }, 'Accent'),
        h('div', { class: 'sw-row' },
          ACCENTS.map(([c, n]) => h('button', { class: 'sw' + (l.acc.toLowerCase() === c ? ' on' : ''), title: n, style: `--c:${c}`, onclick: () => { setLook({ ...getLook(), acc: c }); paint(); } })),
          h('label', { class: 'sw custom' + (custom ? ' on' : ''), title: 'Pick any color', style: custom ? `--c:${l.acc}` : '' }, picker)),
        h('div', { class: 'lk-h' }, 'Background'),
        h('div', { class: 'sw-row' }, TINTS.map(([k, n, d, li]) => h('button', { class: 'sw bgsw' + (l.tint === k ? ' on' : ''), title: n, style: `--c:${dark ? d : li}`, onclick: () => { setLook({ ...getLook(), tint: k, wall: 'none' }); paint(); } }))),
        h('div', { class: 'lk-h' }, 'Wallpaper'),
        h('div', { class: 'wl-row' },
          h('button', { class: 'wl none' + (l.wall === 'none' ? ' on' : ''), title: 'None', onclick: () => { setLook({ ...getLook(), wall: 'none' }); paint(); } }, 'Off'),
          WALLS.map(([k, n, d, li]) => h('button', { class: 'wl' + (l.wall === k ? ' on' : ''), title: n, style: `background:${dark ? d : li}`, onclick: () => { setLook({ ...getLook(), wall: k }); paint(); } })),
          (() => {
            const img = getWallImg();
            const file = h('input', { type: 'file', accept: 'image/*,video/*' });
            file.addEventListener('change', async () => {
              const f = file.files && file.files[0]; if (!f) return;
              tile.classList.add('busy');
              try { const b = await prepImage(f); await saveWall(b); setLook({ ...getLook(), wall: 'photo', lum: await imgLum(wallCache.url, wallCache.video) }); paint(); }
              catch (e) { tile.classList.remove('busy'); alertBar(e && e.name === 'QuotaExceededError' ? 'Not enough space to save that.' : e && e.message === 'video too big' ? 'That video is over 400 MB. Try a shorter one.' : 'Couldn’t use that file.'); }
            });
            const isVid = img && wallCache.video;
            const prev = isVid ? (() => { const v = h('video', { muted: '', loop: '', playsinline: '', autoplay: '', src: img }); v.muted = true; return v; })() : null;
            const tile = h('label', { class: 'wl photo' + (l.wall === 'photo' && img ? ' on' : ''), title: img ? 'Change photo or video' : 'Your photo or video', style: img && !isVid ? `background:center/cover url("${img}")` : '',
              onclick: e => { if (img && l.wall !== 'photo') { e.preventDefault(); setLook({ ...getLook(), wall: 'photo' }); paint(); } } }, img ? prev : icon('plus', 16), file);
            return tile;
          })()),
        l.wall !== 'none' ? (() => {
          const val = h('span', { class: 'lk-val' }, l.op + '%');
          const r = h('input', { type: 'range', min: 10, max: 100, value: l.op });
          r.addEventListener('input', () => { val.textContent = r.value + '%'; setLook({ ...getLook(), op: +r.value }); });
          return h('label', { class: 'lk-dim' }, h('span', null, 'Opacity'), r, val);
        })() : null,
        h('div', { class: 'lk-foot' },
          h('button', { class: 'lk-reset', onclick: () => { setLook({ ...LOOK0 }); paint(); } }, 'Reset'),
          l.wall === 'photo' && getWallImg() ? h('button', { class: 'lk-reset', onclick: async () => { try { await saveWall(null); } catch {} setLook({ ...getLook(), wall: 'none' }); paint(); } }, wallCache.video ? 'Remove video' : 'Remove photo') : null,
          h('span', { class: 'lk-acct' }, 'Saved to this account')));
    };
    paint();
    document.body.appendChild(pop);
    const r = themeBtn.getBoundingClientRect(), w = pop.offsetWidth;
    pop.style.top = (r.bottom + 10) + 'px';
    pop.style.left = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2)) + 'px';
    lookPop = pop; themeBtn.classList.add('on');
  };
  themeBtn.addEventListener('click', e => { e.stopPropagation(); openLook(); });
  document.addEventListener('pointerdown', e => { if (lookPop && !lookPop.contains(e.target) && !themeBtn.contains(e.target)) closeLook(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLook(); });
  addEventListener('resize', closeLook);
  const refreshBtn = h('button', { class: 'ibtn glass', title: 'Refresh (R)' }, icon('refresh', 18));
  const doRefresh = async () => {
    if (S.loading) return;
    refreshBtn.classList.add('spinning');
    mount(footEl, 'Updating…');
    S.detail.clear();
    await load();
    refreshBtn.classList.remove('spinning');
    alertBar(S.staleErr ? 'Couldn’t refresh. Check you’re signed in.' : `Up to date · ${tShort(new Date())}`);
    S.staleErr = false;
  };
  refreshBtn.addEventListener('click', doRefresh);
  const portalBtn = h('a', { class: 'ibtn glass portal', href: '/app/student', title: 'Open the real portal' }, icon('out', 18));
  const deskBtn = h('a', { class: 'ibtn glass desk', href: 'https://snoozingmax.github.io/Study-Desk/', title: 'Study Desk' }, icon('desk', 18));

  const main = h('main');
  const footEl = h('div', { class: 'foot wrap' });
  body.appendChild(h('div', { class: 'bgfx' }));
  // video wallpaper: iPads in Low Power Mode block autoplay, so start it on the first tap; resume after switching back
  const kickWall = () => { const v = wallEl && wallEl.querySelector('video'); if (v && v.paused) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } };
  addEventListener('pointerdown', kickWall, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kickWall(); });
  // stop Safari's pull-to-refresh: block a downward drag only when the page (and whatever you're touching) is already at the top
  let tY = 0;
  addEventListener('touchstart', e => { tY = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', e => {
    if (e.touches.length !== 1 || e.touches[0].clientY <= tY || scrollY > 0) return;
    for (let n = e.target; n && n !== document.body; n = n.parentElement) {
      if (n.scrollTop > 0) return;                                   // inner list scrolled down: let it scroll up
      if (n.tagName === 'INPUT' && n.type === 'range') return;       // sliders
    }
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  applyLook();
  body.appendChild(h('header', { class: 'top' }, h('div', { class: 'wrap' },
    h('a', { class: 'mark', href: '#/' }, h('i'), 'smes', h('span', { class: 'but' }, 'but better')), tabs, deskBtn, themeBtn, refreshBtn, portalBtn)));
  body.appendChild(main);
  body.appendChild(footEl);

  // show every tab label when they fit; otherwise only the active one, and stretch the bar to fill the gap
  const fitHeader = () => {
    const top = document.querySelector('.top'), w = top && top.firstChild;
    if (!w) return;
    top.classList.remove('compact');
    if (w.scrollWidth > w.clientWidth + 1) top.classList.add('compact');
  };
  const moveInd = () => {
    const on = tabEls[route()] || tabEls.today;
    Object.values(tabEls).forEach(t => t.classList.toggle('on', t === on));
    fitHeader();
    ind.style.width = on.offsetWidth + 'px';
    ind.style.transform = `translateX(${on.offsetLeft}px)`;
  };
  window.addEventListener('resize', moveInd);

  const countUp = (el, to, ms = 900) => {
    const t0 = performance.now();
    const step = t => { const p = Math.min(1, (t - t0) / ms); const e = 1 - Math.pow(1 - p, 3); el.firstChild.nodeValue = (to * e).toFixed(1); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };

  function asgRow(a, { showDay = false } = {}) {
    const cls = 'row' + (isDone(a) && !isLate(a) ? ' done' : '') + (isLate(a) ? ' late' : '');
    const when = a._due ? (showDay ? dayName(a._due) + ' · ' : '') + tShort(a._due) : '';
    const bub = h('div', { class: 'bub tog', role: 'button', title: 'Tap: to do → in progress → done' });
    const row = h('a', { class: cls, href: asgLink(a) }, bub,
      h('div', { class: 'main' },
        h('div', { class: 't', title: a._title }, a._title),
        h('div', { class: 'sub' }, [a._class, a.assignment_type, a.major ? 'major' : null].filter(Boolean).join(' · '), a.online ? h('span', { class: 'online' }, icon('out', 11), 'Online · opens portal') : null)),
      h('div', { class: 'end' }, when));
    bub.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); cycleStatus(a, bub, row); });
    // online tests/quizzes open in the official portal so nothing looks off to teachers
    if (!a.online) row.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); openSheet(a, bub, row); });
    paintRow(a, bub, row);
    return rise(row);
  }

  function paintRow(a, bub, row, animate) {
    const st = a.assignment_status;
    const done = st === 1 || (st === 4 && !a.missing_ind);
    bub.classList.toggle('st-done', done);
    bub.classList.toggle('st-prog', st === 0);
    mount(bub, icon(done ? 'check' : typeIcon(a.assignment_type), done ? 18 : 16));
    bub.title = st === 4 ? 'Graded' : done ? 'Done (tap to reset)' : st === 0 ? 'In progress (tap for done)' : 'To do (tap for in progress)';
    row.classList.toggle('done', done);
    if (animate) { bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); }
  }

  function todayView() {
    const d = S.data, now = new Date();
    const open = d.asg.filter(a => !isDone(a));
    const late = d.asg.filter(isLate);
    const upcoming = d.asg.filter(a => (!isDone(a) || a._touched) && !a._lateOrig && !isBookkeeping(a) && a._due >= day0(now)).sort((a, b) => a._due - b._due);
    const tmr = upcoming.filter(a => !isDone(a) && same(a._due, addDays(now, 1))).length;
    const tdy = upcoming.filter(a => !isDone(a) && same(a._due, now)).length;

    const onToday = same(d.schedDay, now);
    const cur = onToday && d.sched.find(s => s.start <= now && now < s.end);
    const next = onToday && d.sched.find(s => s.start > now);
    const lead = cur ? [h('b', null, cur.name), ` until ${tShort(cur.end)}${cur.room ? ', room ' + cur.room : ''}.`]
      : next ? ['Next up ', h('b', null, next.name), ` at ${tShort(next.start)}${next.room ? ', room ' + next.room : ''}.`]
        : [d.sched.length ? 'Done for today.' : 'No class today.'];

    const chips = h('div', { class: 'chips' });
    if (tdy) chips.appendChild(rise(h('a', { class: 'chip glass', href: '#/work' }, icon('today', 16), h('span', { class: 'n' }, tdy), 'due today')));
    if (tmr) chips.appendChild(rise(h('a', { class: 'chip glass', href: '#/work' }, icon('work', 16), h('span', { class: 'n' }, tmr), 'due tomorrow')));
    if (late.length) chips.appendChild(rise(h('a', { class: 'chip glass red', href: '#/work/missing' }, icon('bolt', 16), h('span', { class: 'n' }, late.length), 'missing')));
    if (!tdy && !tmr && !late.length) chips.appendChild(rise(h('span', { class: 'chip glass' }, icon('star', 16), 'Nothing due soon')));

    const hero = h('section', { class: 'hero wrap' },
      rise(h('h1', null, now.toLocaleDateString([], { weekday: 'long' }), h('br'), h('span', null, now.toLocaleDateString([], { month: 'long', day: 'numeric' })))),
      rise(h('p', null, lead)), chips,
      d.ann ? rise(h('div', { class: 'ann glass' }, icon('bell', 18), h('div', null, d.ann))) : null);

    const blockLetter = s => (/^([A-Z])\s*Block/i.exec(s.block || '') || [])[1] || (s.name[0] || '•');
    const schedLabel = onToday ? 'Classes' : `Classes · ${dayName(d.schedDay)}`;
    const sched = h('div', null,
      rise(h('div', { class: 'label' }, h('span', null, schedLabel))),
      rise(h('div', { class: 'card glass' }, d.sched.length
        ? d.sched.map(s => {
          const state = onToday ? (s.end < now ? ' past' : s.start <= now ? ' now' : '') : '';
          const known = d.cls.some(c => c.id === s.sid);
          return rise(h(known ? 'a' : 'div', { class: 'row' + state, href: known ? '#/classes/' + s.sid : null },
            h('div', { class: 'bub' }, blockLetter(s)),
            h('div', { class: 'main' }, h('div', { class: 't' }, s.name), h('div', { class: 'sub' }, [s.room && 'Rm ' + s.room, s.teacher].filter(Boolean).join(' · '))),
            h('div', { class: 'end' }, tShort(s.start))));
        })
        : h('div', { class: 'quiet' }, 'Nothing scheduled.'))));

    const dueNext = h('div', null,
      rise(h('div', { class: 'label' }, h('span', null, 'Due next'), h('a', { href: '#/work' }, 'All work', icon('chev', 14)))),
      rise(h('div', { class: 'card glass' }, upcoming.length ? upcoming.slice(0, 6).map(a => asgRow(a, { showDay: true })) : h('div', { class: 'quiet' }, 'You’re clear.'))));

    const fresh = d.fresh || [];
    const newCard = fresh.length ? h('section', { class: 'wrap', style: 'padding-bottom:22px' },
      rise(h('div', { class: 'label' }, h('span', null, `New grades · ${fresh.length}`), h('button', { class: 'linkbtn', onclick: markSeen }, 'Mark seen', icon('check', 14)))),
      rise(h('div', { class: 'card glass newgrades' }, fresh.slice(0, 8).map(r => {
        const pct = r.AssignmentPercentage != null ? Math.round(r.AssignmentPercentage) : (r.MaxPoints ? Math.round(r.Points / r.MaxPoints * 100) : null);
        return rise(h('a', { class: 'row' + ((d.recent || []).includes(r.AssignmentIndexId) ? ' isnew' : ''), href: portalLink(r.AssignmentId, r.AssignmentIndexId), onclick: e => { e.preventDefault(); openSheet({ assignment_id: r.AssignmentId, assignment_index_id: r.AssignmentIndexId, _title: text(r.AssignmentShortDescription), assignment_type: r.AssignmentType, _class: r._class, _due: parseBB(r.DateDue), assignment_status: 4 }); } },
          h('div', { class: 'bub score ' + (pct >= 90 ? 'hi' : pct >= 80 ? 'mid' : 'lo') }, pct != null ? String(pct) : '–'),
          h('div', { class: 'main' }, h('div', { class: 't' }, text(r.AssignmentShortDescription)), h('div', { class: 'sub' }, [r._class, r.AssignmentType].filter(Boolean).join(' · '))),
          h('div', { class: 'end' }, `${r.Points}/${r.MaxPoints}`)));
      })))) : null;
    return [hero, newCard, h('section', { class: 'cols wrap' }, sched, dueNext)];
  }

  function workView() {
    const d = S.data, now = new Date();
    const missingMode = subroute() === 'missing';
    const today0 = day0(now);
    const classes = [...new Set(d.asg.filter(a => !isBookkeeping(a) || isLate(a)).map(a => a._class))].sort();
    const pass = a => S.filter === 'all' || a._class === S.filter;
    const allMissing = d.asg.filter(isLate);
    const allUpcoming = d.asg.filter(a => (!isDone(a) || a._touched) && !a._lateOrig && !isBookkeeping(a) && a._due >= today0);
    const late = allMissing.filter(pass).sort((a, b) => b._due - a._due);
    const upcoming = allUpcoming.filter(pass).sort((a, b) => a._due - b._due);

    const seg = h('div', { class: 'seg glass worktabs' },
      h('a', { class: 'segbtn' + (!missingMode ? ' on' : ''), href: '#/work' }, icon('work', 15), 'Upcoming', h('span', { class: 'cnt' }, allUpcoming.filter(a => !isDone(a)).length)),
      h('a', { class: 'segbtn' + (missingMode ? ' on miss' : ''), href: '#/work/missing' }, icon('bolt', 15), 'Missing', h('span', { class: 'cnt' + (allMissing.length ? ' red' : '') }, allMissing.length)));

    const filters = h('div', { class: 'filters' },
      ['all', ...classes].map(c => rise(h('button', { class: 'pill glass' + (S.filter === c ? ' on' : ''), onclick: () => { S.filter = c; render(); } }, c === 'all' ? 'All classes' : c))));

    const list = h('div', { class: 'work wrap' });
    if (missingMode) {
      if (!late.length) list.appendChild(rise(h('div', { class: 'card glass' }, h('div', { class: 'quiet' }, S.filter === 'all' ? 'Nothing missing. Nice.' : 'Nothing missing in this class.'))));
      else list.appendChild(h('div', { class: 'day' },
        rise(h('div', { class: 'label' }, h('span', null, 'Marked missing by your teacher'), h('span', null, String(late.length)))),
        rise(h('div', { class: 'card glass' }, late.map(a => asgRow(a, { showDay: true }))))));
    } else {
      const groups = new Map();
      for (const a of upcoming) { const k = day0(a._due || now).getTime(); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(a); }
      if (!groups.size) list.appendChild(rise(h('div', { class: 'card glass' }, h('div', { class: 'quiet' }, 'Nothing coming up.'))));
      for (const [k, items] of groups) {
        list.appendChild(h('div', { class: 'day' },
          rise(h('div', { class: 'label' }, h('span', null, dayName(new Date(k))), h('span', null, String(items.length)))),
          rise(h('div', { class: 'card glass' }, items.map(a => asgRow(a))))));
      }
    }
    return [h('section', { class: 'page-h wrap' }, rise(h('h1', null, 'Work')), rise(seg), filters), list];
  }

  function detailContent(det) {
    if (!det || det === 'loading') return h('div', { class: 'quiet' }, 'Loading…');
    if (det === 'error') return h('div', { class: 'quiet' }, 'Couldn’t load scores.');
    if (!det.length) return h('div', { class: 'quiet' }, 'No graded work yet.');
    return det.map((r, i) => {
      const isNew = (S.data.recent || []).includes(r.AssignmentIndexId);
      const row = h('a', { class: 'row rise' + (isNew ? ' isnew' : ''), style: `--i:${i}`, href: portalLink(r.AssignmentId, r.AssignmentIndexId), onclick: e => { e.preventDefault(); openSheet({ assignment_id: r.AssignmentId, assignment_index_id: r.AssignmentIndexId, _title: text(r.AssignmentShortDescription), assignment_type: r.AssignmentType, _class: '', _due: parseBB(r.DateDue), assignment_status: 4 }); } },
        h('div', { class: 'bub' }, icon(typeIcon(r.AssignmentType || ''), 15)),
        h('div', { class: 'main' }, h('div', { class: 't' }, text(r.AssignmentShortDescription)), h('div', { class: 'sub' }, r.AssignmentType || '')),
        h('div', { class: 'end' }, `${r.Points}/${r.MaxPoints}`),
        h('div', { class: 'pct' }, r.AssignmentPercentage != null ? Math.round(r.AssignmentPercentage) + '%' : ''));
      return row;
    });
  }

  function whatIf(c) {
    const perf = c.perf;
    const cats = Object.entries(perf.cats).filter(([, x]) => !x.ec && (perf.method !== 3 || x.w));
    if (!cats.length) return null;
    if (!S.calc) S.calc = {};
    const st = S.calc[c.id] || (S.calc[c.id] = {
      cat: (cats.find(([, x]) => /test|exam/i.test(x.name)) || cats[0])[0],
      max: null, target: Math.max(60, Math.floor(c.grade / 10) * 10), score: null
    });
    const typicalMax = id => {
      const ms = perf.rows.filter(r => String(r.AssignmentTypeId) === String(id) && !r.ExtraCredit).map(r => +r.MaxPoints).filter(x => x > 0).sort((a, b) => a - b);
      return ms.length ? ms[Math.floor(ms.length / 2)] : 100;
    };
    if (st.max == null) st.max = typicalMax(st.cat);
    if (st.score == null) st.score = Math.round(st.max * 0.9 * 2) / 2;

    if (!S.calcOpen) S.calcOpen = new Set();
    const box = h('div', { class: 'calc glass' + (S.calcOpen.has(c.id) ? ' open' : '') });
    const inner = h('div', { class: 'calc-in' });
    const toggle = h('button', { class: 'calc-h', onclick: () => {
      if (S.calcOpen.has(c.id)) { S.calcOpen.delete(c.id); box.classList.remove('open'); }
      else { S.calcOpen.add(c.id); box.classList.add('open'); }
    } }, icon('grades', 16), 'What if', h('span', { class: 'calc-chev' }, icon('chev', 15)));
    const fmt = x => (Math.round(x * 2) / 2).toString();
    let showRes = () => {};
    const paint = () => {
      const cur = calcGrade(perf, null, 0, 0);
      const withScore = calcGrade(perf, st.cat, st.score, st.max);
      const at = x => calcGrade(perf, st.cat, x, st.max);
      let need;
      if (at(0) >= st.target) need = h('span', null, 'Even a ', h('b', null, '0'), ` keeps you at ${st.target}%+.`);
      else if (at(st.max) < st.target) need = h('span', null, `Can’t reach ${st.target}% with this one. A perfect score gets you `, h('b', null, at(st.max).toFixed(1) + '%'), '.');
      else {
        let lo = 0, hi = st.max;
        for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (at(mid) >= st.target) hi = mid; else lo = mid; }
        const x = Math.ceil(hi * 2) / 2;
        need = h('span', null, `To stay at ${st.target}%+, you need `, h('b', null, `${fmt(x)}/${fmt(st.max)}`), ` (${Math.round(x / st.max * 100)}%).`);
      }
      const delta = withScore - cur;
      showRes = () => {
        const g = calcGrade(perf, st.cat, st.score, st.max), dd = g - cur;
        box.querySelector('.res').textContent = `${fmt(st.score)}/${fmt(st.max)} → ${g.toFixed(2)}% class grade`;
        const dl = box.querySelector('.delta'); dl.textContent = `${dd >= 0 ? '+' : ''}${dd.toFixed(2)}`; dl.className = 'delta ' + (dd >= 0 ? 'up' : 'down');
      };
      mount(inner,
        h('div', { class: 'pills' }, cats.map(([id, x]) => h('button', {
          class: 'pill glass' + (String(id) === String(st.cat) ? ' on' : ''),
          onclick: () => { st.cat = id; st.max = typicalMax(id); st.score = Math.round(st.max * 0.9 * 2) / 2; paint(); }
        }, x.name + (perf.method === 3 ? ` · ${x.w}%` : '')))),
        h('div', { class: 'calc-row' },
          h('label', null, 'Out of', h('input', { type: 'number', min: '1', step: '0.5', inputmode: 'decimal', value: fmt(st.max), onchange: e => { const v = parseFloat(e.target.value); if (v > 0) { st.max = v; st.score = Math.min(st.score, v); } paint(); } })),
          h('label', null, 'Class grade goal %', h('input', { type: 'number', min: '0', max: '100', step: '1', inputmode: 'numeric', value: String(st.target), onchange: e => { const v = parseFloat(e.target.value); if (v >= 0) st.target = v; paint(); } })),
          h('label', null, 'You got', h('input', { class: 'got', type: 'number', min: '0', step: '0.5', inputmode: 'decimal', value: fmt(st.score), oninput: e => {
            const v = parseFloat(e.target.value);
            if (isNaN(v) || v < 0) return;
            st.score = Math.min(v, st.max * 2);
            box.querySelector('input[type=range]').value = String(Math.min(st.score, st.max));
            showRes();
          } }))),
        h('div', { class: 'need' }, need),
        h('div', { class: 'slide' },
          h('input', { type: 'range', min: '0', max: String(st.max), step: '0.5', value: String(Math.min(st.score, st.max)), oninput: e => {
            st.score = parseFloat(e.target.value);
            box.querySelector('input.got').value = fmt(st.score);
            showRes();
          } }),
          h('div', { class: 'res-row' }, h('span', { class: 'res' }, `${fmt(st.score)}/${fmt(st.max)} → ${withScore.toFixed(2)}% class grade`), h('span', { class: 'delta ' + (delta >= 0 ? 'up' : 'down') }, `${delta >= 0 ? '+' : ''}${delta.toFixed(2)}`))));
    };
    paint();
    mount(box, toggle, h('div', { class: 'calc-body' }, h('div', null, inner)));
    return box;
  }

  const RANGES = [['2w', '2 weeks', 14], ['1m', 'Month', 31], ['all', 'Term', 0]];
  function gradeChart(d) {
    const graded = d.cls.filter(c => c.grade != null && c.perf);
    if (!graded.length) return null;
    const hist = new Map(graded.map(c => [c.id, gradeHistory(c)]));
    const now = new Date();
    let pick = S.gpick || 'avg', range = S.grange || '1m';
    if (pick !== 'avg' && !hist.has(pick)) pick = 'avg';

    // average: at each date, mean of every class that has a grade by then
    const avgSeries = () => {
      const days = [...new Set([...hist.values()].flat().map(p => +p.t))].sort((a, b) => a - b);
      return days.map(t => {
        const vals = [], what = [];
        for (const [id, hs] of hist) {
          let v = null;
          for (const p of hs) { if (+p.t <= t) v = p; else break; }
          if (v) { vals.push(v.g); if (+v.t === t) what.push(graded.find(c => c.id === id).name + ': ' + v.what[0]); }
        }
        return { t: new Date(t), g: vals.reduce((a, b) => a + b, 0) / vals.length, what };
      });
    };

    const box = h('div', { class: 'gchart glass' });
    const draw = () => {
      const all = pick === 'avg' ? avgSeries() : hist.get(pick);
      const days = (RANGES.find(r => r[0] === range) || RANGES[1])[2];
      const from = days ? addDays(day0(now), -days) : (all[0] ? all[0].t : day0(now));
      // carry the value from before the window in as the starting point
      const before = all.filter(p => p.t < from).pop();
      let pts = all.filter(p => p.t >= from);
      if (before && !(pts[0] && same(pts[0].t, from))) pts = [{ t: from, g: before.g, what: [], carry: true }, ...pts];
      const cur = pick === 'avg' ? (all.length ? all[all.length - 1].g : null) : graded.find(c => c.id === pick).grade;
      if (pts.length) pts.push({ t: now, g: pts[pts.length - 1].g, what: [], carry: true });
      const start = pts.length ? pts[0].g : cur;
      const delta = cur != null && start != null ? cur - start : 0;

      const W = 600, H = 190, PT = 14, PB = 14;
      const gs = pts.map(p => p.g);
      let lo = Math.min(...gs), hi = Math.max(...gs);
      if (hi - lo < 2) { const mid = (hi + lo) / 2; lo = mid - 1; hi = mid + 1; }
      const pad = (hi - lo) * 0.25; lo -= pad; hi += pad;
      const step = [0.25, 0.5, 1, 2, 5, 10, 20].find(s => (hi - lo) / s <= 4) || 25;
      const ticks = []; for (let v = Math.ceil(lo / step) * step; v < hi; v += step) ticks.push(+v.toFixed(2));
      const t0 = +(pts[0] || { t: from }).t, t1 = Math.max(+now, ...pts.map(p => +p.t));
      const X = t => ((+t - t0) / Math.max(1, t1 - t0)) * W;
      const Y = g => PT + (1 - (g - lo) / (hi - lo)) * (H - PT - PB);
      const line = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)},${Y(p.g).toFixed(1)}`).join('');
      const area = pts.length ? `${line}L${W},${H}L0,${H}Z` : '';
      const ns = 'http://www.w3.org/2000/svg';
      const sv = (tag, at) => { const e = document.createElementNS(ns, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
      const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', class: 'gsvg' });
      const defs = sv('defs', {}), grad = sv('linearGradient', { id: 'gfill', x1: 0, y1: 0, x2: 0, y2: 1 });
      grad.append(sv('stop', { offset: '0', 'stop-color': 'currentColor', 'stop-opacity': '.16' }), sv('stop', { offset: '1', 'stop-color': 'currentColor', 'stop-opacity': '0' }));
      defs.appendChild(grad); svg.appendChild(defs);
      // letter cutoffs inside the visible range
      const cuts = SCALE.filter(([, v]) => v > lo && v < hi);
      for (const v of ticks) svg.appendChild(sv('line', { x1: 0, x2: W, y1: Y(v), y2: Y(v), class: 'gtick', 'vector-effect': 'non-scaling-stroke' }));
      for (const [, v] of cuts) svg.appendChild(sv('line', { x1: 0, x2: W, y1: Y(v), y2: Y(v), class: 'gcut', 'vector-effect': 'non-scaling-stroke' }));
      if (area) svg.appendChild(sv('path', { d: area, fill: 'url(#gfill)' }));
      if (line) svg.appendChild(sv('path', { d: line, class: 'gline', 'vector-effect': 'non-scaling-stroke' }));

      const plot = h('div', { class: 'gplot' }, svg,
        ticks.map(v => h('span', { class: 'gyl', style: `top:${(Y(v) / H * 100).toFixed(2)}%` }, `${v}%`)),
        cuts.map(([L, v]) => h('span', { class: 'gcl', style: `top:${(Y(v) / H * 100).toFixed(2)}%` }, `${L} cutoff`)),
        pts.filter(p => !p.carry).map(p => h('i', { class: 'gdot', style: `left:${(X(p.t) / W * 100).toFixed(2)}%;top:${(Y(p.g) / H * 100).toFixed(2)}%` })));
      const tip = h('div', { class: 'gtip glass' }), cursor = h('i', { class: 'gdot hot' });
      plot.append(cursor, tip);
      const real = pts.filter(p => !p.carry);
      const show = ev => {
        if (!real.length) return;
        const r = plot.getBoundingClientRect(), fx = (ev.clientX - r.left) / r.width;
        const p = real.reduce((a, b) => Math.abs(X(b.t) / W - fx) < Math.abs(X(a.t) / W - fx) ? b : a);
        const px = X(p.t) / W, py = Y(p.g) / H;
        cursor.style.cssText = `left:${(px * 100).toFixed(2)}%;top:${(py * 100).toFixed(2)}%;opacity:1`;
        mount(tip, h('b', null, `${p.g.toFixed(2)}%`), h('span', null, p.t.toLocaleDateString([], { month: 'short', day: 'numeric' })),
          p.what.slice(0, 3).map(w => h('div', { class: 'gw' }, w)), p.what.length > 3 ? h('div', { class: 'gw' }, `+${p.what.length - 3} more`) : null);
        tip.style.cssText = `opacity:1;top:${py > 0.5 ? 8 : 'auto'}px;bottom:${py > 0.5 ? 'auto' : '8px'};${px > 0.55 ? 'right:' + ((1 - px) * 100 + 2).toFixed(1) + '%' : 'left:' + (px * 100 + 2).toFixed(1) + '%'}`;
      };
      const hide = () => { tip.style.opacity = 0; cursor.style.opacity = 0; };
      plot.addEventListener('pointermove', show);
      plot.addEventListener('pointerdown', show);
      plot.addEventListener('pointerleave', hide);

      const sinceTxt = days ? (range === '2w' ? 'in 2 weeks' : 'in a month') : 'this term';
      const label = pick === 'avg' ? 'Average' : graded.find(c => c.id === pick).name;
      mount(box,
        h('div', { class: 'ghead' },
          h('div', null, h('div', { class: 'gname' }, label),
            h('div', { class: 'gval' }, cur != null ? cur.toFixed(2) : '–', h('small', null, '%'),
              Math.abs(delta) >= 0.005 ? h('span', { class: 'dl ' + (delta > 0 ? 'up' : 'down') }, `${delta > 0 ? '▲' : '▼'} ${Math.abs(delta).toFixed(2)} ${sinceTxt}`) : h('span', { class: 'dl flat' }, `No change ${sinceTxt}`))),
          h('div', { class: 'pills' }, RANGES.map(([k, txt]) => h('button', { class: 'pill glass' + (k === range ? ' on' : ''), onclick: () => { range = S.grange = k; draw(); } }, txt)))),
        real.length || pts.length ? plot : h('div', { class: 'quiet' }, 'No grades yet.'),
        h('div', { class: 'pills gpicks' },
          [['avg', 'Average'], ...graded.map(c => [c.id, c.name])].map(([k, txt]) =>
            h('button', { class: 'pill glass' + (k === pick ? ' on' : ''), onclick: () => { pick = S.gpick = k; draw(); } }, txt))));
    };
    draw();
    return rise(box);
  }

  function gradesView() {
    const d = S.data;
    const sorted = [...d.cls].sort((a, b) => (b.grade != null) - (a.grade != null) || a.name.localeCompare(b.name));
    const wrap = h('div', { class: 'wrap', style: 'padding-bottom:40px' });
    const C = 2 * Math.PI * 22;
    const after = [];
    const inners = new Map();
    S.onDetail = c => { const el = inners.get(c.id); if (el && route() === 'grades') mount(el, c.perf ? [whatIf(c), detailContent(c.perf.rows)] : detailContent(S.detail.get(c.id))); };
    const chart = gradeChart(d);
    if (chart) wrap.appendChild(chart);
    for (const c of sorted) {
      const has = c.grade != null;
      const isOpen = S.open.has(c.id);
      // ring
      const L = has ? letterInfo(c.grade) : null;
      const ring = h('div', { class: 'lg' + (has ? ' band-' + L.band : ' na') }, has ? L.letter : '–');

      const num = has ? h('div', { class: 'num' }, S.noAnim ? c.grade.toFixed(1) : '0.0', h('small', null, '%')) : h('div', { class: 'num na' }, 'not posted');
      if (has && !S.noAnim) after.push(() => countUp(num, c.grade));
      const nNew = c.perf ? c.perf.rows.filter(r => (d.recent || []).includes(r.AssignmentIndexId)).length : 0;

      const card = h('div', { class: 'gcard glass' + (isOpen ? ' open' : '') });
      card.appendChild(h(has ? 'button' : 'div', {
        class: 'grade',
        onclick: has ? () => {
          if (S.open.has(c.id)) { S.open.delete(c.id); card.classList.remove('open'); }
          else { S.open.add(c.id); card.classList.add('open'); if (!c.perf && !S.detail.has(c.id)) loadDetail(c); }
        } : null
      },
        ring,
        h('div', { class: 'main' }, h('div', { class: 't' }, c.name, nNew ? h('span', { class: 'newtag' }, `${nNew} new`) : null),
          h('div', { class: 'sub' }, has
            ? [L.up ? h('span', { class: 'nx' }, `${gap(L.toNext)}% to ${L.up[0]}`) : h('span', { class: 'nx' }, 'Top grade'),
               L.letter !== 'F' ? ` · ${gap(L.cushion)}% above ${L.letter}` : '']
            : (c.teacher || ''))),
        h('div', { class: 'numwrap' }, num, c.delta ? h('div', { class: 'dl ' + (c.delta > 0 ? 'up' : 'down'), title: 'Since ' + dayName(new Date(c.deltaAt)) }, (c.delta > 0 ? '▲ ' : '▼ ') + Math.abs(c.delta).toFixed(2)) : null),
        has ? h('span', { class: 'chev' }, icon('chev', 16)) : null));

      const inner = h('div', { class: 'inner' }, c.perf ? [whatIf(c), detailContent(c.perf.rows)] : detailContent(S.detail.get(c.id)));
      inners.set(c.id, inner);
      card.appendChild(h('div', { class: 'detail' }, h('div', null, inner)));
      wrap.appendChild(rise(card));
    }
    if (d.att && d.att.length) {
      wrap.appendChild(h('div', { class: 'sec' },
        rise(h('div', { class: 'label' }, h('span', null, 'Attendance'), h('span', null, 'this year'))),
        h('div', { class: 'stats' }, d.att.map(x => rise(h('div', { class: 'stat glass' }, h('div', { class: 'v' }, x.excuse_count), h('div', { class: 'k' }, x.category_description)))))));
    }
    if (d.rc && d.rc.length) {
      wrap.appendChild(h('div', { class: 'sec' },
        rise(h('div', { class: 'label' }, h('span', null, 'Report cards'), h('span', null, String(d.rc.length)))),
        rise(h('div', { class: 'card glass' }, [...d.rc].reverse().map(r => rise(h('a', { class: 'row', href: `/app/student#activereportgenerator/${r.ReportCardTemplateId}/|${d.yl}|1|${d.uid}|0|1|1/pdf/0` },
          h('div', { class: 'bub' }, icon('doc', 16)),
          h('div', { class: 'main' }, h('div', { class: 't' }, r.Name.replace(/^(Middle|Upper) School Grade Report\s*/i, '') || r.Name), h('div', { class: 'sub' }, r.Name)),
          h('div', { class: 'end' }, icon('out', 14)))))))));
    }
    requestAnimationFrame(() => requestAnimationFrame(() => after.forEach(f => f())));
    return [h('section', { class: 'page-h wrap' }, rise(h('h1', null, 'Grades'))), wrap];
  }

  const getShowAfter = () => { try { return localStorage.getItem('smes:showAfter') === '1'; } catch { return false; } };
  function weekView() {
    const w0 = S.week, now = new Date();
    const showAfter = getShowAfter();
    const w = w0 && w0.events ? { ...w0, events: w0.events.filter(e => showAfter || !e.after) } : w0;
    const start = w ? w.start : addDays(monday(now), S.weekOff * 7);
    const end = addDays(start, 4);
    const fmtR = d => d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    const nav = h('div', { class: 'wknav' },
      h('button', { class: 'ibtn glass', title: 'Previous week', onclick: () => { S.weekOff--; S.week = null; render(); } }, icon('back', 18)),
      h('button', { class: 'pill glass' + (showAfter ? ' on' : ''), title: 'Clubs, rehearsals, concerts, practices', onclick: () => { try { localStorage.setItem('smes:showAfter', showAfter ? '0' : '1'); } catch {} S.noAnim = true; render(); S.noAnim = false; } }, showAfter ? 'After-school: on' : 'After-school: off'),
      S.weekOff ? h('button', { class: 'pill glass', onclick: () => { S.weekOff = 0; S.week = null; render(); } }, 'This week') : null,
      h('button', { class: 'ibtn glass', title: 'Next week', onclick: () => { S.weekOff++; S.week = null; render(); } }, icon('chev', 18)));
    const head = h('section', { class: 'page-h wrap wide' }, h('div', { class: 'wkhead' },
      h('div', null, rise(h('h1', null, S.weekOff === 0 ? 'This week' : S.weekOff === 1 ? 'Next week' : S.weekOff === -1 ? 'Last week' : 'Week')),
        rise(h('div', { class: 'range' }, `${fmtR(start)} – ${fmtR(end)}`))), nav));
    if (!w || !w.days) { loadWeek(); return [head, h('div', { class: 'wrap wide' }, h('div', { class: 'quiet' }, 'Loading…'))]; }
    if (w.err) return [head, h('div', { class: 'wrap wide' }, h('div', { class: 'card glass' }, h('div', { class: 'quiet' }, 'Couldn’t load this week’s schedule. You might be signed out.'),
      h('div', { style: 'display:flex;gap:8px;justify-content:center;padding:0 0 22px' },
        h('button', { class: 'chip glass', onclick: () => { S.week = null; render(); } }, icon('refresh', 16), 'Try again'),
        signBtn())))];

    const onDay = (e, d) => day0(e.st) <= day0(d) && day0(d) <= day0(e.en);
    const grid = h('div', { class: 'wk' }, w.days.map(({ d, sched }) => {
      const isToday = same(d, now);
      const allDay = w.events.filter(e => e.allDay && onDay(e, d));
      const taken = new Set(sched.map(x => x.start.getTime()));
      const timed = w.events.filter(e => !e.allDay && same(e.st, d) && !taken.has(e.st.getTime()));
      const items = [...sched.map(s => ({ t: s.start, name: s.name, ev: false })), ...timed.map(e => ({ t: e.st, name: e.title, ev: true }))].sort((a, b) => a.t - b.t);
      return rise(h('div', { class: 'dcol glass' + (isToday ? ' today' : '') },
        h('div', { class: 'dh' }, h('span', { class: 'dn' }, d.getDate()), h('span', { class: 'dw' }, d.toLocaleDateString([], { weekday: 'short' }))),
        allDay.map(e => h('span', { class: 'tag', title: e.title + (e.desc ? '\n' + e.desc : '') }, e.title)),
        items.length ? items.map(it => h('div', { class: 'slot' + (it.ev ? ' ev' : ''), title: it.name }, h('span', { class: 'tm' }, tShort(it.t)), h('span', { class: 'nm' }, it.name)))
          : h('div', { class: 'none' }, allDay.length ? '' : (w.days.find(x => x.d === d) || {}).err ? 'Couldn’t load' : 'No classes')));
    }));

    const upcoming = w.events.filter(e => e.en >= day0(now)).slice(0, 14);
    const list = h('div', { class: 'wrap wide', style: 'padding-bottom:40px' },
      rise(h('div', { class: 'label' }, h('span', null, 'Coming up'), h('span', null, 'events & days off'))),
      rise(h('div', { class: 'card glass' }, upcoming.length ? upcoming.map(e => rise(h('div', { class: 'row' },
        h('div', { class: 'bub datebub' }, String(e.st.getDate()), h('small', null, e.st.toLocaleDateString([], { month: 'short' }))),
        h('div', { class: 'main' }, h('div', { class: 't', title: e.title }, e.title),
          h('div', { class: 'sub' }, [e.allDay ? (same(e.st, e.en) ? 'All day' : `Through ${fmtR(e.en)}`) : tShort(e.st), e.where, e.desc].filter(Boolean).join(' · '))),
        h('div', { class: 'end' }, relDay(e.st, now))))) : h('div', { class: 'quiet' }, 'Nothing on the calendar.'))));

    return [head, h('div', { class: 'wrap wide' }, grid), list];
  }

  // ---------- class pages ----------
  // teacher-written HTML -> safe, restyled DOM
  const OK_TAGS = new Set(['P', 'DIV', 'SPAN', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'UL', 'OL', 'LI', 'A', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'IMG', 'BLOCKQUOTE', 'HR', 'SUB', 'SUP', 'S', 'CODE', 'PRE']);
  const safeUrl = u => { u = (u || '').trim(); if (/^\/\//.test(u)) u = 'https:' + u; return /^(https?:|\/(?!\/)|mailto:)/i.test(u) ? u : null; };
  const ytId = u => (/(?:youtube\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]{6,})/.exec(u || '') || [])[1];
  function rich(html) {
    const src = new DOMParser().parseFromString(html || '', 'text/html').body;
    const out = h('div', { class: 'rich' });
    const walk = (node, into) => {
      for (const n of [...node.childNodes]) {
        if (n.nodeType === 3) { into.appendChild(document.createTextNode(n.nodeValue)); continue; }
        if (n.nodeType !== 1) continue;
        const tag = n.tagName;
        if (tag === 'IFRAME') {
          const u = safeUrl(n.getAttribute('src'));
          if (u) into.appendChild(h('a', { class: 'vid', href: ytId(u) ? 'https://www.youtube.com/watch?v=' + ytId(u) : u }, icon('play', 15), n.getAttribute('title') || 'Watch video'));
          continue;
        }
        if (/^(SCRIPT|STYLE|OBJECT|EMBED|FORM|INPUT|BUTTON|SELECT|TEXTAREA|LINK|META)$/.test(tag)) continue;
        if (!OK_TAGS.has(tag)) { walk(n, into); continue; }
        const el = document.createElement(tag);
        if (tag === 'A') { const u = safeUrl(n.getAttribute('href')); if (u) { el.href = u; el.target = '_blank'; el.rel = 'noopener'; } }
        if (tag === 'IMG') { const u = safeUrl(n.getAttribute('src')); if (!u) continue; el.src = u; el.loading = 'lazy'; el.alt = n.getAttribute('alt') || ''; }
        if (tag === 'TD' || tag === 'TH') { for (const k of ['colspan', 'rowspan']) if (n.getAttribute(k)) el.setAttribute(k, n.getAttribute(k)); }
        if (tag === 'TABLE') { const wrap = h('div', { class: 'tblwrap' }); wrap.appendChild(el); walk(n, el); into.appendChild(wrap); continue; }
        walk(n, el);
        into.appendChild(el);
      }
    };
    walk(src, out);
    return out;
  }
  const hasText = html => !!(new DOMParser().parseFromString(html || '', 'text/html').body.textContent || '').trim() || /<(img|iframe)/i.test(html || '');

  S.cpage = S.cpage || {};
  async function loadClassPage(id) {
    if (S.cpage[id] && !S.cpage[id].err) return;
    S.cpage[id] = { loading: true };
    const g = (p, d = []) => api(p).catch(() => d);
    const q = '?format=json&editMode=false&active=true&future=false&expired=false&contextLabelId=2';
    try {
      const today = new Date(); const fd = `${String(today.getMonth() + 1).padStart(2, '0')}/${String(today.getDate()).padStart(2, '0')}/${today.getFullYear()}`;
      const [info, ann, txt, news, links, dls, syl, exp, topics, widget, photos, videos, events] = await Promise.all([
        g(`/api/datadirect/SectionInfoView/?format=json&sectionId=${id}&associationId=1`),
        g(`/api/announcement/forsection/${id}/${q}`),
        g(`/api/text/forsection/${id}/?format=json&contextLabelId=2`),
        g(`/api/news/forsection/${id}/${q}`),
        g(`/api/link/forsection/${id}/?format=json&editMode=false&active=false&future=false&expired=false&contextLabelId=2`),
        g(`/api/download/forsection/${id}/?format=json&editMode=false&active=false&future=false&expired=false&contextLabelId=2`),
        g(`/api/syllabus/forsection/${id}/?format=json&active=true&future=false&expired=false`),
        g(`/api/expectation/forsection/${id}/?format=json&active=true&future=false&expired=false`),
        g(`/api/datadirect/sectiontopicsget/${id}/?format=json&active=true&future=false&expired=false&sharedTopics=false`),
        g(`/api/widget/WidgetGet/?contextLabelId=2&contextValue=${id}`, {}),
        g(`/api/media/sectionmediaget/${id}/?format=json&contentId=31&editMode=false&active=true&future=false&expired=false&contextLabelId=2`),
        g(`/api/media/sectionmediaget/${id}/?format=json&contentId=167&editMode=false&active=true&future=false&expired=false&contextLabelId=2`),
        g(`/api/event/forsection/${id}/?format=json&editMode=false&fromDate=${encodeURIComponent(fd)}&toDate=&contextLabelId=2`)
      ]);
      S.cpage[id] = { info: (info || []).find(x => x.Id === id || x.LeadSectionId === id) || (info || [])[0] || {}, ann: (ann || []).sort((a, b) => (parseBB(b.PublishDate) || 0) - (parseBB(a.PublishDate) || 0)), txt, news, links, dls, syl, exp, topics: topics || [], widget: widget && widget.LongDescription ? widget : null, media: [...(photos || []), ...(videos || [])], events: events || [] };
    } catch { S.cpage[id] = { err: true }; }
    const p = hashParts();
    if (p[0] === 'classes' && String(p[1]) === String(id)) { S.noAnim = true; render(); S.noAnim = false; }
  }
  S.topic = S.topic || {};
  async function loadTopic(tid, idx) {
    const k = tid + '/' + idx;
    if (S.topic[k] && !S.topic[k].err) return;
    S.topic[k] = { loading: true };
    try {
      const [info, items] = await Promise.all([
        api(`/api/datadirect/topicget/${tid}/?format=json`).catch(() => null),
        api(`/api/datadirect/topiccontentget/${tid}/?format=json&index_id=${idx}&id=${idx}`)
      ]);
      S.topic[k] = { info: Array.isArray(info) ? info[0] : info, items: items.sort((a, b) => ((+a.RowIndex || 0) - (+b.RowIndex || 0)) || ((+a.ColumnIndex || 0) - (+b.ColumnIndex || 0)) || ((+a.CellIndex || 0) - (+b.CellIndex || 0))) };
    } catch { S.topic[k] = { err: true }; }
    const p = hashParts();
    if (p[0] === 'classes' && p[3] === String(tid)) { S.noAnim = true; render(); S.noAnim = false; }
  }

  function classesRoute() {
    const p = hashParts();
    if (!p[1]) return classesList();
    const id = +p[1];
    if (p[2] === 'topics' && p[3]) return topicView(id, p[3], p[4]);
    return classView(id, p[2] === 'topics' ? 'topics' : 'board');
  }

  function classesList() {
    const d = S.data;
    const list = [...d.cls].sort((a, b) => a.name.localeCompare(b.name));
    return [h('section', { class: 'page-h wrap' }, rise(h('h1', null, 'Classes'))),
      h('div', { class: 'wrap', style: 'padding-bottom:40px' }, rise(h('div', { class: 'card glass' }, list.map(c => {
        return rise(h('a', { class: 'row', href: '#/classes/' + c.id },
          h('div', { class: 'bub' }, icon('classes', 16)),
          h('div', { class: 'main' }, h('div', { class: 't' }, c.name), h('div', { class: 'sub' }, c.teacher || '')),
          h('span', { class: 'chev' }, icon('chev', 16))));
      }))))];
  }

  const backBtn = (href, label) => rise(h('a', { class: 'back', href }, icon('back', 15), label));

  function classView(id, tab) {
    const c = S.data.cls.find(x => x.id === id) || { name: 'Class', teacher: '' };
    const pg = S.cpage[id];
    if (!pg) loadClassPage(id);
    const info = (pg && pg.info) || {};
    const head = h('section', { class: 'page-h wrap' },
      backBtn('#/classes', 'Classes'),
      rise(h('h1', null, c.name)),
      rise(h('div', { class: 'range' }, [info.Teacher || c.teacher, info.Block, info.Room].filter(Boolean).join(' · '))),
      rise(h('div', { class: 'seg glass worktabs' },
        h('a', { class: 'segbtn' + (tab === 'board' ? ' on' : ''), href: '#/classes/' + id }, icon('bell', 15), 'Bulletin board'),
        h('a', { class: 'segbtn' + (tab === 'topics' ? ' on' : ''), href: '#/classes/' + id + '/topics' }, icon('layers', 15), 'Topics', pg && pg.topics ? h('span', { class: 'cnt' }, pg.topics.length) : null))),
      rise(h('a', { class: 'chip glass', style: 'margin-top:14px', href: `/app/student?svcid=edu#academicclass/${id}/0/${tab === 'topics' ? 'topics' : 'bulletinboard'}` }, icon('out', 14), 'Open in portal')));
    const body = h('div', { class: 'wrap', style: 'padding-bottom:40px' });
    if (!pg || pg.loading) body.appendChild(h('div', { class: 'quiet' }, 'Loading…'));
    else if (pg.err) body.appendChild(h('div', { class: 'card glass' }, h('div', { class: 'quiet' }, 'Couldn’t load this class.')));
    else if (tab === 'topics') body.appendChild(topicsList(id, pg));
    else boardInto(body, pg);
    return [head, body];
  }

  function boardInto(body, pg) {
    const sec = (title, kids, count) => kids && (!Array.isArray(kids) || kids.length) ? rise(h('div', { class: 'sec' }, h('div', { class: 'label' }, h('span', null, title), count != null ? h('span', null, String(count)) : null), kids)) : null;
    let any = false;
    // announcements: newest open, older collapsed
    const anns = (pg.ann || []).filter(a => a.Name || hasText(a.Description));
    if (anns.length) {
      any = true;
      const showAll = S.annAll === pg;
      const shown = showAll ? anns : anns.slice(0, 3);
      body.appendChild(sec('Announcements', [
        ...shown.map(a => h('div', { class: 'post glass' },
          h('div', { class: 'post-h' }, h('b', null, a.Name || 'Announcement'), a.PublishDate ? h('span', null, dayName(parseBB(a.PublishDate)).replace(/^(Today|Yesterday|Tomorrow)$/, x => x)) : null),
          hasText(a.Description) ? rich(a.Description) : null)),
        anns.length > 3 ? h('button', { class: 'chip glass more', onclick: () => { S.annAll = showAll ? null : pg; S.noAnim = true; render(); S.noAnim = false; } }, showAll ? 'Show fewer' : `Show ${anns.length - 3} older`) : null
      ], anns.length));
    }
    if (pg.widget) {
      const m = /src=\\?["']([^"'\\]+)/i.exec(pg.widget.LongDescription); const u = m && safeUrl(m[1].replace(/&amp;/g, '&'));
      if (u) {
        any = true;
        const embed = /^https:\/\/(docs\.google\.com|www\.youtube\.com|calendar\.google\.com)\//.test(u);
        body.appendChild(sec(pg.widget.ShortDescription || 'Widget', h('div', { class: 'post glass' },
          embed ? h('iframe', { class: 'embed', src: u, loading: 'lazy', referrerpolicy: 'no-referrer', sandbox: 'allow-scripts allow-same-origin allow-popups' }) : null,
          h('a', { class: 'vid', href: u }, icon('out', 14), 'Open full size'))));
      }
    }
    const evs = (pg.events || []).filter(e => e.Title || e.BriefDescription);
    if (evs.length) { any = true; body.appendChild(sec('Upcoming', h('div', { class: 'card glass' }, evs.slice(0, 8).map(e => { const st = parseBB(e.StartDate || e.EventDate); return h('div', { class: 'row' },
      h('div', { class: 'bub datebub' }, st ? String(st.getDate()) : '•', st ? h('small', null, st.toLocaleDateString([], { month: 'short' })) : null),
      h('div', { class: 'main' }, h('div', { class: 't' }, e.Title || text(e.BriefDescription)), h('div', { class: 'sub' }, [st && !e.AllDay ? tShort(st) : null, e.Location].filter(Boolean).join(' · ')))); })), evs.length)); }
    const media = (pg.media || []).filter(m => m.AlbumName || m.CoverFilename);
    if (media.length) { any = true; body.appendChild(sec('Photos & videos', h('div', { class: 'media' }, media.map(m => {
      const cover = safeUrl((m.CoverFilePath || m.FilePath || '') + (m.CoverFilename || ''));
      return h('a', { class: 'mitem glass', href: `/app/student?svcid=edu#academicclass/${pg.info.LeadSectionId || pg.info.Id}/0/bulletinboard` },
        cover ? h('img', { src: cover, loading: 'lazy', alt: '' }) : h('div', { class: 'mph' }, icon(m.ContentId === 167 ? 'play' : 'doc', 22)),
        h('span', null, m.ContentId === 167 ? '▶ ' : '', m.AlbumName || 'Album'));
    })), media.length)); }
    const texts = [...(pg.txt || []), ...(pg.syl || []), ...(pg.exp || [])].filter(t => hasText(t.LongText || t.LongDescription || t.Description));
    if (texts.length) { any = true; body.appendChild(sec('About this class', texts.map(t => h('div', { class: 'post glass' }, t.Description && (t.LongText || t.LongDescription) ? h('div', { class: 'post-h' }, h('b', null, text(t.Description))) : null, rich(t.LongText || t.LongDescription || t.Description))))); }
    const news = (pg.news || []).filter(n => n.Name || hasText(n.BriefDescription) || hasText(n.Description));
    if (news.length) { any = true; body.appendChild(sec('News', news.map(n => h('div', { class: 'post glass' }, h('div', { class: 'post-h' }, h('b', null, n.Name || '')), hasText(n.BriefDescription) ? rich(n.BriefDescription) : null, hasText(n.Description) ? rich(n.Description) : null)))); }
    const links = (pg.links || []).filter(l => safeUrl(l.Url));
    if (links.length) { any = true; body.appendChild(sec('Links', h('div', { class: 'card glass' }, links.map(l => h('a', { class: 'row', href: safeUrl(l.Url) },
      h('div', { class: 'bub' }, icon(ytId(l.Url) ? 'play' : 'out', 15)), h('div', { class: 'main' }, h('div', { class: 't' }, l.ShortDescription || l.UrlDisplay), l.Description ? h('div', { class: 'sub' }, text(l.Description)) : null)))), links.length)); }
    const dls = (pg.dls || []).filter(f => f.DownloadUrl);
    if (dls.length) { any = true; body.appendChild(sec('Files', h('div', { class: 'card glass' }, dls.map(f => h('a', { class: 'row', href: f.DownloadUrl },
      h('div', { class: 'bub' }, icon('doc', 15)), h('div', { class: 'main' }, h('div', { class: 't' }, f.Description || f.FileName), h('div', { class: 'sub' }, [f.GroupName, f.PublishDateDisplay].filter(Boolean).join(' · ')))))), dls.length)); }
    if (!any) body.appendChild(h('div', { class: 'card glass' }, h('div', { class: 'quiet' }, 'Nothing on the bulletin board.')));
  }

  // topic numbers ("Unit 3: Polynomials" -> 3, "Polynomials")
  const topicNum = name => { const m = /(?:unit|chapter|ch\.?|module|topic|week|lesson|part)\s*#?\s*(\d+)/i.exec(name) || /^\s*(\d+)\b/.exec(name); return m ? +m[1] : null; };
  const topicTitle = name => name.replace(/^\s*(?:unit|chapter|ch\.?|module|topic|week|lesson|part)\s*#?\s*\d+\s*[:.\-–—]?\s*/i, '').replace(/^\s*\d+\s*[:.\-–—]\s*/, '').trim() || name;
  const ytOrVid = u => !!ytId(u) || /vimeo\.com|loom\.com|edpuzzle/i.test(u || '');
  function topicCounts(items) {
    const c = { files: 0, links: 0, videos: 0, photos: 0, notes: 0 };
    for (const it of items || []) {
      const cid = +it.ContentId;
      if (cid === 3 && it.FileName) c.files++;
      else if (cid === 2 && it.Url) ytOrVid(it.Url) ? c.videos++ : c.links++;
      else if (cid === 387) c.videos++;
      else if (cid === 31) c.photos++;
      else if (cid === 1 && hasText(it.LongDescription)) c.notes++;
    }
    const p = (n, w) => n ? `${n} ${w}${n > 1 ? 's' : ''}` : null;
    return [p(c.files, 'file'), p(c.links, 'link'), p(c.videos, 'video'), p(c.photos, 'photo'), p(c.notes, 'note')].filter(Boolean).join(' · ') || 'Empty';
  }
  // load every topic's contents for counts + search, render once when done
  async function loadAllTopics(id, topics) {
    const key = 'all:' + id;
    if (S.topic[key]) return;
    S.topic[key] = 'loading';
    await Promise.all(topics.map(async tp => {
      const k = tp.TopicID + '/' + tp.TopicIndexID;
      if (S.topic[k] && S.topic[k].items) return;
      try {
        const items = await api(`/api/datadirect/topiccontentget/${tp.TopicID}/?format=json&index_id=${tp.TopicIndexID}&id=${tp.TopicIndexID}`);
        S.topic[k] = { items: items.sort((a, b) => ((+a.RowIndex || 0) - (+b.RowIndex || 0)) || ((+a.ColumnIndex || 0) - (+b.ColumnIndex || 0)) || ((+a.CellIndex || 0) - (+b.CellIndex || 0))) };
      } catch {}
    }));
    S.topic[key] = 'done';
    const p = hashParts();
    if (p[0] === 'classes' && String(p[1]) === String(id) && p[2] === 'topics' && !p[3]) { if (S.topicsRefresh) S.topicsRefresh(); }
  }

  function topicsList(id, pg) {
    const t0 = [...(pg.topics || [])];
    const numbered = t0.filter(tp => topicNum(text(tp.Name)) != null).length;
    const useNums = numbered >= Math.ceil(t0.length * 0.6);
    const t = useNums ? t0.map((tp, i) => ({ tp, i, n: topicNum(text(tp.Name)) })).sort((a, b) => ((a.n ?? 1e9) - (b.n ?? 1e9)) || (a.i - b.i)).map(x => x.tp) : t0;
    if (!t.length) return h('div', { class: 'card glass' }, h('div', { class: 'quiet' }, 'No topics yet.'));
    loadAllTopics(id, t);
    S.tq = S.tq || {};
    const wrap = h('div');
    const listEl = h('div');
    const href = tp => `#/classes/${id}/topics/${tp.TopicID}/${tp.TopicIndexID}`;
    const contentOf = tp => (S.topic[tp.TopicID + '/' + tp.TopicIndexID] || {}).items;

    const paintList = () => {
      const q = (S.tq[id] || '').trim().toLowerCase();
      if (!q) {
        mount(listEl, h('div', { class: 'card glass' }, t.map(tp => {
          const name = text(tp.Name), n = topicNum(name), items = contentOf(tp);
          return h('a', { class: 'row', href: href(tp) },
            h('div', { class: 'bub' + (n != null ? ' num' : '') }, n != null ? String(n) : icon('layers', 15)),
            h('div', { class: 'main' }, h('div', { class: 't' }, n != null ? topicTitle(name) : name),
              h('div', { class: 'sub' }, items ? topicCounts(items) : (text(tp.Description) || ' '))),
            h('span', { class: 'chev' }, icon('chev', 16)));
        })));
        return;
      }
      // search topic names and everything inside them
      const hits = [];
      for (const tp of t) {
        const name = text(tp.Name);
        if (name.toLowerCase().includes(q) || text(tp.Description).toLowerCase().includes(q)) hits.push({ kind: 'topic', tp });
        for (const it of contentOf(tp) || []) {
          const cid = +it.ContentId;
          const label = it.ShortDescription || it.FriendlyFileName || '';
          const hay = [label, it.FriendlyFileName, text(it.LongDescription || '')].join(' ').toLowerCase();
          if (!hay.includes(q) || cid === 405 || cid === 408) continue;
          let url = null, ic = 'doc', title = label;
          if (cid === 3 && it.FileName) url = (it.FilePath || '/ftpimages/892/download/') + it.FileName;
          else if (cid === 2 && safeUrl(it.Url)) { url = safeUrl(it.Url); ic = ytOrVid(it.Url) ? 'play' : 'out'; }
          else if (cid === 387) { const m = /src=["']([^"']+)["']/i.exec(it.LongDescription || ''); const u = m && safeUrl(m[1]); url = u && (ytId(u) ? 'https://www.youtube.com/watch?v=' + ytId(u) : u); ic = 'play'; }
          else if (cid === 1) { url = href(tp); ic = 'classes'; title = title || text(it.LongDescription).slice(0, 80); }
          if (!url) continue;
          hits.push({ kind: 'item', tp, url, ic, title: title || 'Item' });
        }
      }
      const loading = S.topic['all:' + id] !== 'done';
      mount(listEl, hits.length ? h('div', { class: 'card glass' }, hits.slice(0, 60).map(x => {
        const tn = text(x.tp.Name), n = topicNum(tn), where = n != null ? `Unit ${n} · ${topicTitle(tn)}` : tn;
        return x.kind === 'topic'
          ? h('a', { class: 'row', href: href(x.tp) }, h('div', { class: 'bub' + (n != null ? ' num' : '') }, n != null ? String(n) : icon('layers', 15)), h('div', { class: 'main' }, h('div', { class: 't' }, n != null ? topicTitle(tn) : tn), h('div', { class: 'sub' }, 'Topic')), h('span', { class: 'chev' }, icon('chev', 16)))
          : h('a', { class: 'row', href: x.url }, h('div', { class: 'bub' }, icon(x.ic, 15)), h('div', { class: 'main' }, h('div', { class: 't' }, x.title), h('div', { class: 'sub' }, where)));
      })) : h('div', { class: 'card glass' }, h('div', { class: 'quiet' }, loading ? 'Still loading topics…' : `Nothing matches “${S.tq[id]}”.`)));
    };
    S.topicsRefresh = paintList;

    const input = h('input', { class: 'search', type: 'search', placeholder: 'Search topics, files, links…', value: S.tq[id] || '', autocomplete: 'off', oninput: e => { S.tq[id] = e.target.value; paintList(); } });
    wrap.appendChild(rise(h('div', { class: 'searchbox glass' }, icon('search', 16), input)));
    wrap.appendChild(listEl);
    paintList();
    return wrap;
  }

  function topicView(id, tid, idx) {
    const k = tid + '/' + idx;
    const tp = S.topic[k];
    if (!tp) loadTopic(tid, idx);
    const pg = S.cpage[id];
    if (!pg) loadClassPage(id);
    const meta = pg && pg.topics ? pg.topics.find(x => String(x.TopicID) === String(tid)) : null;
    const c = S.data.cls.find(x => x.id === id) || { name: 'Class' };
    const head = h('section', { class: 'page-h wrap' },
      backBtn(`#/classes/${id}/topics`, c.name + ' · Topics'),
      rise(h('h1', null, text((meta && meta.Name) || (tp && tp.info && tp.info.Name) || 'Topic'))),
      meta && hasText(meta.Description) ? rise(h('div', { class: 'range' }, text(meta.Description))) : null,
      rise(h('a', { class: 'chip glass', style: 'margin-top:14px', href: `/app/student?svcid=edu#topicdetail/${tid}/${id}/${id}/${idx}/0/0` }, icon('out', 14), 'Open in portal')));
    const body = h('div', { class: 'wrap', style: 'padding-bottom:40px' });
    if (!tp || tp.loading) { body.appendChild(h('div', { class: 'quiet' }, 'Loading…')); return [head, body]; }
    if (tp.err) { body.appendChild(h('div', { class: 'card glass' }, h('div', { class: 'quiet' }, 'Couldn’t load this topic.'))); return [head, body]; }
    let rowsCard = null;
    const flush = () => { rowsCard = null; };
    const addRow = el => { if (!rowsCard) { rowsCard = rise(h('div', { class: 'card glass', style: 'margin-top:12px' })); body.appendChild(rowsCard); } rowsCard.appendChild(el); };
    for (const it of tp.items) {
      const cid = +it.ContentId;
      if (cid === 405 || cid === 408) { if (cid === 405 && it.ShortDescription && it.ShortDescription !== (meta && meta.Name)) { flush(); body.appendChild(rise(h('div', { class: 'label', style: 'margin-top:22px' }, h('span', null, it.ShortDescription)))); } continue; }
      if (cid === 1) { if (hasText(it.LongDescription)) { flush(); body.appendChild(rise(h('div', { class: 'post glass', style: 'margin-top:12px' }, it.ShortDescription ? h('div', { class: 'post-h' }, h('b', null, it.ShortDescription)) : null, rich(it.LongDescription)))); } continue; }
      if (cid === 2 && safeUrl(it.Url)) { addRow(h('a', { class: 'row', href: safeUrl(it.Url) }, h('div', { class: 'bub' }, icon(ytId(it.Url) ? 'play' : 'out', 15)), h('div', { class: 'main' }, h('div', { class: 't' }, it.ShortDescription || it.Url), it.LongDescription ? h('div', { class: 'sub' }, text(it.LongDescription)) : null))); continue; }
      if (cid === 3 && it.FileName) { addRow(h('a', { class: 'row', href: (it.FilePath || '/ftpimages/892/download/') + it.FileName }, h('div', { class: 'bub' }, icon('doc', 15)), h('div', { class: 'main' }, h('div', { class: 't' }, it.ShortDescription || it.FriendlyFileName), h('div', { class: 'sub' }, it.LongDescription ? text(it.LongDescription) : (it.FriendlyFileName || ''))))); continue; }
      if (cid === 387 && it.LongDescription) {
        const m = /src=["']([^"']+)["']/i.exec(it.LongDescription); const u = m && safeUrl(m[1]);
        if (u) addRow(h('a', { class: 'row', href: ytId(u) ? 'https://www.youtube.com/watch?v=' + ytId(u) : u }, h('div', { class: 'bub' }, icon('play', 15)), h('div', { class: 'main' }, h('div', { class: 't' }, it.ShortDescription || 'Video'), h('div', { class: 'sub' }, 'Video'))));
        continue;
      }
      if (cid === 31 && it.FileName) {
        const u = safeUrl((it.FilePath || '') + it.FileName);
        if (u) { flush(); body.appendChild(rise(h('figure', { class: 'photo glass' }, h('img', { src: u, loading: 'lazy', alt: it.AlbumDescription || '' }), it.AlbumDescription ? h('figcaption', null, it.AlbumDescription) : null))); }
        continue;
      }
    }
    if (!body.childNodes.length) body.appendChild(h('div', { class: 'card glass' }, h('div', { class: 'quiet' }, 'This topic is empty.')));
    return [head, body];
  }

  // ---------- staying signed in ----------
  // Opens the portal sign-in in its own tab and watches for the session; closes it and reloads when you're back in.
  let signWin = null, signPoll = null;
  // The portal answers /context even when you're signed out, so check for a real user and make a call only a signed-in user can.
  const alive = async () => {
    try {
      const ctx = await api('/api/webapp/context');
      const uid = ctx && ctx.UserInfo && ctx.UserInfo.UserId;
      if (!(uid > 0) || (S.data && S.data.uid && uid !== S.data.uid)) return false;
      await api(`/api/DataDirect/StudentGroupTermList/?studentUserId=${uid}&schoolYearLabel=${encodeURIComponent(yearLabel(new Date()))}&personaId=2`);
      return true;
    } catch (e) { return e.signedOut ? false : null; }
  };
  // only close the sign-in tab once it's back on the portal past the login screens
  const signTabDone = () => {
    if (!signWin || signWin.closed) return true;
    try { const u = signWin.location.href; return u.startsWith(location.origin) && !/login|signin|logout|sso/i.test(u); }
    catch { return false; } // still on Microsoft
  };
  const finishSignIn = () => {
    clearInterval(signPoll); signPoll = null;
    try { signWin && signWin.close(); } catch {}
    signWin = null; S.out = false; S.err = null; S.staleErr = false; load();
  };
  const signIn = e => {
    if (e) e.preventDefault();
    signWin = window.open('/app/student', '_blank');
    clearInterval(signPoll);
    const started = Date.now();
    signPoll = setInterval(async () => {
      if (Date.now() - started > 10 * 60 * 1000) { clearInterval(signPoll); signPoll = null; return; }
      if (signTabDone() && await alive()) finishSignIn();
    }, 2000);
  };
  const signBtn = () => h('a', { class: 'chip glass', href: '/app/student', onclick: signIn }, icon('out', 16), 'Sign in');
  // keep the portal session from timing out while this page is open
  setInterval(async () => {
    if (document.hidden || S.out || signPoll) return;
    if (await alive() === false) { S.out = true; S.noAnim = true; render(); S.noAnim = false; }
  }, 8 * 60 * 1000);

  function render() {
    if (lookFor !== lookUid()) applyLook();
    iCounter = 0;
    moveInd();
    if (S.err) {
      const out = S.err.signedOut;
      mount(main, h('section', { class: 'hero wrap' },
        rise(h('h1', null, out ? 'Signed out.' : 'Hmm.')),
        rise(h('p', null, out ? 'Sign in to the portal, then come back.' : 'Couldn’t load your stuff.')),
        h('div', { class: 'chips' }, out
          ? rise(signBtn())
          : rise(h('button', { class: 'chip glass', onclick: doRefresh }, icon('refresh', 16), 'Try again')))));
      mount(footEl);
      return;
    }
    if (!S.data) { mount(main, h('section', { class: 'hero wrap' }, rise(h('h1', null, h('span', null, '…'))))); return; }
    const r = route();
    const view = r === 'work' ? workView() : r === 'grades' ? gradesView() : r === 'week' ? weekView() : r === 'classes' ? classesRoute() : todayView();
    mount(main, S.out ? h('div', { class: 'wrap outbar-w' }, h('div', { class: 'outbar glass' },
      h('span', null, h('b', null, 'Signed out'), ` · showing ${dayName(S.data.at) === 'Today' ? '' : dayName(S.data.at) + ' '}${tShort(S.data.at)}`), signBtn())) : null, view);
    mount(footEl, h('div', null, S.loading ? 'Updating…' : `${S.staleErr ? 'Couldn’t refresh · showing ' : 'Updated '}${tShort(S.data.at)} · 1–5 to switch · R to refresh · tap a circle to mark progress`), h('div', { class: 'copy' }, `© ${new Date().getFullYear()} Max · `, h('a', { href: 'https://github.com/SnoozingMax/Smes', target: '_blank', rel: 'noopener' }, 'SnoozingMax')));
  }

  window.addEventListener('hashchange', () => { render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return;
    if (e.key === '1') location.hash = '#/';
    if (e.key === '2') location.hash = '#/work';
    if (e.key === '3') location.hash = '#/week';
    if (e.key === '4') location.hash = '#/classes';
    if (e.key === '5') location.hash = '#/grades';
    if (e.key === 'r') doRefresh();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (signPoll) { if (signTabDone()) alive().then(ok => ok && finishSignIn()); return; }
    if (S.data && (S.out || Date.now() - S.data.at > 10 * 60 * 1000)) load();
  });

  render();
  load();
  requestAnimationFrame(moveInd);
})();
