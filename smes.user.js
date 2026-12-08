// ==UserScript==
// @name         smes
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
    for (const k of kids.flat()) {
      if (k == null || k === false) continue;
      e.appendChild(typeof k === 'string' || typeof k === 'number' ? document.createTextNode(String(k)) : k);
    }
    return e;
  };
  const mount = (parent, ...kids) => { while (parent.firstChild) parent.removeChild(parent.firstChild); kids.flat().forEach(k => { if (k == null || k === false) return; parent.appendChild(typeof k === 'string' || typeof k === 'number' ? document.createTextNode(String(k)) : k); }); };

  // ---------- icons (24px, stroked) ----------
  const ICONS = {
    today: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    work: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="M3.5 6l1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17"/>',
    grades: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
    refresh: '<path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 4v5h-5"/>',
    moon: '<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.6 6.6 0 0 0 9.7 9.7z"/>',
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
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    half: '<circle cx="12" cy="12" r="7.5"/><path d="M12 4.5a7.5 7.5 0 0 1 0 15z" fill="currentColor"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    doc: '<path d="M7 3.5h7l4.5 4.5v12.5H7z"/><path d="M14 3.5V8h4.5M10 13h5M10 16.5h5"/>',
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
  head.appendChild(h('title', null, 'smes'));
  head.appendChild(h('link', { rel: 'icon', href: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="#ff5a3c"/></svg>') }));

  const CSS = `
  :root{
    --bg:#09090b;--ink:#f4f4f6;--mid:#a3a3ad;--soft:#6c6c76;--line:rgba(255,255,255,.07);
    --glass:rgba(255,255,255,.055);--glass-hi:rgba(255,255,255,.11);--glass-b:rgba(255,255,255,.10);
    --solid:#f4f4f6;--on-solid:#0b0b0d;--red:#ff5a3c;--red-glass:rgba(255,90,60,.14);
    --glow1:rgba(124,92,255,.22);--glow2:rgba(255,90,60,.14);--glow3:rgba(40,170,255,.12);
    --shadow:0 10px 40px rgba(0,0,0,.35);--topbg:rgba(9,9,11,.72);
    --ease:cubic-bezier(.2,.8,.2,1);
  }
  html[data-theme=light]{
    --bg:#f3f3f6;--ink:#111114;--mid:#5c5c66;--soft:#9a9aa3;--line:rgba(0,0,0,.06);
    --glass:rgba(255,255,255,.55);--glass-hi:rgba(255,255,255,.85);--glass-b:rgba(0,0,0,.07);
    --solid:#111114;--on-solid:#fff;--red:#e2421f;--red-glass:rgba(226,66,31,.10);
    --glow1:rgba(124,92,255,.18);--glow2:rgba(255,120,80,.16);--glow3:rgba(40,170,255,.14);
    --shadow:0 10px 30px rgba(20,20,40,.08);--topbg:rgba(243,243,246,.75);
  }
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{background:var(--bg);min-height:100%}
  body{font:15px/1.5 ui-sans-serif,-apple-system,"SF Pro Text","Segoe UI",Inter,Roboto,sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased;transition:background .4s,color .4s}
  a{color:inherit;text-decoration:none}
  button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;padding:0}
  ::selection{background:var(--red);color:#fff}
  .bgfx{position:fixed;inset:-20%;z-index:-1;pointer-events:none;filter:blur(40px);
    background:radial-gradient(38% 30% at 18% 12%,var(--glow1),transparent 70%),radial-gradient(32% 28% at 88% 8%,var(--glow2),transparent 70%),radial-gradient(40% 35% at 70% 90%,var(--glow3),transparent 70%);
    animation:drift 24s ease-in-out infinite alternate}
  @keyframes drift{to{transform:translate3d(-3%,4%,0) rotate(6deg) scale(1.06)}}
  .glass{background:var(--glass);border:1px solid var(--glass-b);-webkit-backdrop-filter:blur(18px) saturate(140%);backdrop-filter:blur(18px) saturate(140%)}
  .wrap{max-width:800px;margin:0 auto;padding:0 24px}

  /* nav */
  .top{position:sticky;top:0;z-index:10;padding:16px 0;background:var(--topbg);-webkit-backdrop-filter:blur(16px) saturate(140%);backdrop-filter:blur(16px) saturate(140%);border-bottom:1px solid var(--line)}
  .top .wrap{display:flex;align-items:center;gap:10px}
  .mark{font-weight:700;letter-spacing:-.03em;font-size:17px;margin-right:auto;display:flex;align-items:center;gap:8px}
  .mark i{width:10px;height:10px;border-radius:50%;background:var(--red);box-shadow:0 0 16px var(--red);display:block}
  .tabs{position:relative;display:flex;gap:2px;padding:4px;border-radius:999px;box-shadow:var(--shadow)}
  .ind{position:absolute;top:4px;left:0;height:calc(100% - 8px);border-radius:999px;background:var(--glass-hi);border:1px solid var(--glass-b);
    transition:transform .45s var(--ease),width .45s var(--ease);pointer-events:none}
  .tab{position:relative;z-index:1;display:flex;align-items:center;gap:7px;height:38px;padding:0 15px;border-radius:999px;color:var(--mid);font-size:14px;transition:color .25s}
  .tab:hover,.tab.on{color:var(--ink)}
  .tab svg{transition:transform .35s var(--ease)}
  .tab:hover svg{transform:scale(1.12) rotate(-6deg)}
  .ibtn{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;color:var(--mid);box-shadow:var(--shadow);
    transition:transform .3s var(--ease),color .2s,background .2s}
  .ibtn:hover{color:var(--ink);background:var(--glass-hi);transform:translateY(-2px) scale(1.05)}
  .ibtn:active{transform:scale(.92)}
  .ibtn.spin svg{animation:spin .8s var(--ease)}
  @keyframes spin{to{transform:rotate(360deg)}}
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
  a.chip:hover{transform:translateY(-2px);background:var(--glass-hi)}
  .chip .n{font-weight:650;font-variant-numeric:tabular-nums}
  .chip.red{background:var(--red-glass);border-color:rgba(255,90,60,.25);color:var(--red)}
  .chip svg{opacity:.8}

  .cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:22px;padding-bottom:40px;align-items:start}
  .label{font-size:12px;color:var(--soft);margin:0 6px 10px;display:flex;justify-content:space-between;align-items:center;letter-spacing:.02em}
  .label a{display:inline-flex;align-items:center;gap:2px;transition:color .2s,gap .25s var(--ease)}
  .label a:hover{color:var(--ink);gap:6px}
  .card{border-radius:24px;padding:6px;box-shadow:var(--shadow)}
  .row{display:flex;gap:14px;align-items:center;padding:11px 12px;border-radius:18px;transition:background .2s,transform .3s var(--ease)}
  a.row:hover{background:var(--glass-hi)}
  a.row:active{transform:scale(.985)}
  .bub{width:38px;height:38px;flex:none;border-radius:50%;display:grid;place-items:center;background:var(--glass);border:1px solid var(--glass-b);color:var(--mid);
    font-size:13px;font-weight:650;transition:transform .35s var(--ease)}
  a.row:hover .bub{transform:scale(1.08) rotate(-8deg);color:var(--ink)}
  .main{flex:1;min-width:0}
  .t{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}
  .sub{color:var(--soft);font-size:13px;margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .end{color:var(--soft);font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap;text-align:right}
  .row.past{opacity:.38}
  .row.now{background:var(--glass-hi)}
  .row.now .bub{background:var(--red);color:#fff;border-color:transparent;box-shadow:0 0 0 0 var(--red);animation:pulse 2s infinite}
  @keyframes pulse{0%{box-shadow:0 0 0 0 rgba(255,90,60,.55)}70%{box-shadow:0 0 0 12px rgba(255,90,60,0)}100%{box-shadow:0 0 0 0 rgba(255,90,60,0)}}
  .row.late .end{color:var(--red)}
  .row.late .bub{color:var(--red);background:var(--red-glass)}
  .quiet{color:var(--soft);padding:28px 14px;text-align:center}

  /* pages */
  .page-h{padding-top:48px;padding-bottom:22px}
  .page-h h1{font-size:44px;font-weight:680;letter-spacing:-.045em;line-height:1}
  .filters{display:flex;flex-wrap:wrap;gap:8px;margin-top:22px}
  .pill{height:36px;padding:0 15px;border-radius:999px;font-size:13px;color:var(--mid);transition:background .25s,color .25s,transform .3s var(--ease)}
  .pill:hover{color:var(--ink);transform:translateY(-1px)}
  .pill.on{background:var(--solid);color:var(--on-solid);border-color:transparent}
  .day{margin-top:26px}
  .work{padding-bottom:40px}
  .more{margin-top:12px}

  .gcard{border-radius:24px;box-shadow:var(--shadow);margin-bottom:10px;overflow:hidden;transition:background .25s}
  .grade{display:flex;align-items:center;gap:16px;padding:16px 18px;width:100%;text-align:left}
  button.grade:hover{background:var(--glass)}
  .ring{position:relative;width:52px;height:52px;flex:none}
  .ring svg{transform:rotate(-90deg)}
  .ring .trk{stroke:var(--line)}
  .ring .arc{stroke:var(--ink);transition:stroke-dashoffset 1.2s var(--ease)}
  .ring.na .arc{display:none}
  .ring b{position:absolute;inset:0;display:grid;place-items:center;font-size:11px;color:var(--soft);font-weight:600}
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
  /* status toggle */
  .bub.tog{cursor:pointer;position:relative}
  .bub.tog:active{transform:scale(.86)!important}
  .bub.st-prog{color:#f5b942;border-color:rgba(245,185,66,.35);background:rgba(245,185,66,.12)}
  .bub.st-done{background:var(--solid);color:var(--on-solid);border-color:transparent}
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
  .seg button.on.prog{background:#f5b942;color:#1a1305}
  .sh-sec{margin-top:22px}
  .sh-sec .label{margin-left:2px}
  .desc{white-space:pre-wrap;color:var(--ink);font-size:15px;line-height:1.55;border-radius:20px;padding:14px 16px}
  .gradebox{display:flex;align-items:baseline;gap:10px;border-radius:20px;padding:14px 16px}
  .gradebox .v{font-size:30px;font-weight:650;letter-spacing:-.04em}
  .comment{color:var(--mid);font-size:14px;margin-top:6px;white-space:pre-wrap}
  .sh-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:24px}
  /* announcement */
  .ann{display:flex;gap:12px;align-items:flex-start;border-radius:20px;padding:14px 16px;margin-top:22px;color:var(--mid);font-size:14px;max-width:620px}
  .ann svg{flex:none;margin-top:2px;color:var(--ink)}
  /* week */
  .wide{max-width:1120px}
  .wkhead{display:flex;align-items:flex-end;justify-content:space-between;gap:16px}
  .wkhead .range{color:var(--soft);font-size:15px;margin-top:8px}
  .wknav{display:flex;gap:8px}
  .wknav .ibtn{width:42px;height:42px}
  .wk{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;padding-bottom:30px}
  .dcol{border-radius:22px;padding:10px 8px 12px;box-shadow:var(--shadow);min-height:180px}
  .dcol.today{background:var(--glass-hi)}
  .dh{display:flex;align-items:baseline;gap:8px;padding:2px 8px 10px}
  .dh .dn{font-size:26px;font-weight:650;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
  .dh .dw{color:var(--soft);font-size:13px}
  .dcol.today .dn{color:var(--red)}
  .tag{display:block;font-size:12px;padding:6px 10px;border-radius:12px;margin:0 2px 6px;background:var(--red-glass);color:var(--red);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .tag.ev{background:rgba(124,92,255,.14);color:#a995ff}
  html[data-theme=light] .tag.ev{color:#6a4cff}
  .slot{display:flex;gap:8px;align-items:baseline;padding:6px 8px;border-radius:12px;font-size:13px}
  .slot .tm{color:var(--soft);font-size:11.5px;width:40px;flex:none;font-variant-numeric:tabular-nums}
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
  @media(max-width:700px){.cols{grid-template-columns:minmax(0,1fr)}.hero h1{font-size:46px}.tab span{display:none}.tab{padding:0 12px}.ibtn.portal{display:none}}
  @media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
  `;
  head.appendChild(h('style', null, CSS));

  // theme
  const getTheme = () => { try { return localStorage.getItem('smes:theme') || 'dark'; } catch { return 'dark'; } };
  const setTheme = t => { root.setAttribute('data-theme', t); try { localStorage.setItem('smes:theme', t); } catch {} };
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
  const tShort = d => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?(AM|PM)/i, m => m.trim().toLowerCase()[0]);
  const dayName = (d, now = new Date()) => same(d, now) ? 'Today' : same(d, addDays(now, 1)) ? 'Tomorrow' : same(d, addDays(now, -1)) ? 'Yesterday'
    : d.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
  const yearLabel = d => { const y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; return `${y} - ${y + 1}`; };

  // ---------- data helpers ----------
  const clean = n => (n || '').replace(/\s*\([^)]*\)\s*$/, '').replace(/\s+-\s+[^-]+$/, '').replace(/\s+-\s+Athletics$/i, '').trim();
  const blockOf = n => ((/\(([^)]*)\)\s*$/.exec(n || '') || [])[1] || '');
  const text = s => (new DOMParser().parseFromString(s || '', 'text/html').body.textContent || '').trim();
  const api = async p => {
    const r = await fetch(p, { credentials: 'include', headers: { Accept: 'application/json' } });
    if (r.status === 401 || r.status === 403 || r.redirected) throw Object.assign(new Error('signed out'), { signedOut: true });
    if (!r.ok) throw new Error(`${r.status}`);
    const ct = r.headers.get('content-type') || '';
    if (!ct.includes('json')) throw Object.assign(new Error('signed out'), { signedOut: true });
    return r.json();
  };
  const isDone = a => a.assignment_status === 1 || a.assignment_status === 4;
  const isLate = a => !isDone(a) && (a.assignment_status === 2 || a.missing_ind || (a._due && a._due < new Date()));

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
      .map(s => ({ name: clean(s.CourseTitle), room: s.RoomNumber, teacher: s.Contact, block: s.Block, start: clock(s.MyDayStartTime, d), end: clock(s.MyDayEndTime, d) }))
      .filter(s => s.start)
      .sort((a, b) => a.start - b.start);
  }

  async function load() {
    S.err = null;
    try {
      const ctx = await api('/api/webapp/context');
      const uid = ctx.UserInfo.UserId;
      const now = new Date();
      const yl = encodeURIComponent(yearLabel(now));
      const terms = await api(`/api/DataDirect/StudentGroupTermList/?studentUserId=${uid}&schoolYearLabel=${yl}&personaId=2`);
      const dur = terms.filter(t => t.CurrentInd === 1 && t.OfferingType === 1).map(t => t.DurationId);
      const from = addDays(now, -30), to = addDays(now, 40);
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

      const asg = asgRaw.map(a => ({
        ...a, _due: parseBB(a.date_due), _title: text(a.short_description) || a.assignment_type,
        _class: nameOf.get(a.section_id) || clean(a.groupname)
      }));
      asg.forEach(a => { a._lateOrig = isLate(a); });

      const [att, rc, ann] = await Promise.all([
        api(`/api/datadirect/ParentStudentUserAttendance/?userId=${uid}&personaId=2&schoolYearLabel=${yl}`).catch(() => []),
        api(`/api/Grading/StudentReportCardTemplateList?studentId=${uid}&schoolYearLabel=${yl}`).catch(() => []),
        api(`/api/schedule/ScheduleCurrentDayAnnouncmentParentStudent/?mydayDate=&viewerId=${uid}&viewerPersonaId=2`).catch(() => [])
      ]);
      const annText = (ann || []).map(x => text(x.Announcement)).filter(Boolean).join(' ');
      S.data = { uid, yl: decodeURIComponent(yl), first: ctx.UserInfo.NickName || ctx.UserInfo.FirstName || '', cls, asg, sched, schedDay, att: (att || []).sort((a, b) => a.sort_order - b.sort_order), rc: (rc || []).filter(r => !r.OnHold), ann: annText, at: new Date() };
      S.week = null;
    } catch (e) {
      S.err = e;
    }
    render();
  }

  async function loadDetail(c) {
    if (S.detail.has(c.id)) return;
    S.detail.set(c.id, 'loading');
    try {
      let mp = c.mp;
      if (!mp) {
        const list = encodeURIComponent(JSON.stringify([{ DurationId: c.duration, LeadSectionList: [{ LeadSectionId: c.id }] }]));
        const mps = await api(`/api/gradebook/GradeBookMyDayMarkingPeriods?durationSectionList=${list}&userId=${S.data.uid}&personaId=2`);
        mp = (mps.find(m => m.CurrentMarkingPeriod) || mps[0] || {}).MarkingPeriodId;
      }
      const rows = await api(`/api/datadirect/GradeBookPerformanceAssignmentStudentList/?sectionId=${c.id}&markingPeriodId=${mp}&studentUserId=${S.data.uid}`);
      S.detail.set(c.id, rows.filter(r => r.Points != null && r.Points !== '').sort((a, b) => (parseBB(b.DateDue) || 0) - (parseBB(a.DateDue) || 0)));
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
      const opts = [[-1, 'To do', 'dot'], [0, 'In progress', 'half'], [1, 'Done', 'check']];
      const paint = () => mount(seg, opts.map(([st, label, ic]) => h('button', {
        class: ((a.assignment_status === st || (st === -1 && a.assignment_status === 2)) ? 'on' : '') + (st === 0 ? ' prog' : ''),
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
    // actions
    parts.push(h('div', { class: 'sh-actions' },
      h('a', { class: 'chip glass', href: asgLink(a) }, icon('out', 16), det.DropboxInd ? 'Submit in portal' : 'Open in portal')));
    mount(body, parts);
  }
  window.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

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
        return { title: (e.Title || '').trim(), desc: text(e.BriefDescription), where: (e.Location || '').replace(/\s-\s\d+$/, ''), group: e.GroupName, st, en, allDay };
      }).filter(e => { const k = e.title + '|' + (e.st && e.st.getTime()); if (!e.st || seen.has(k)) return false; seen.add(k); return true; })
        .sort((a, b) => a.st - b.st);
    })().catch(() => []);
    const [scheds, events] = await Promise.all([Promise.all(days.map(d => loadDay(d).catch(() => []))), evP]);
    if (!S.week || S.week.key !== key) return;
    S.week.days = days.map((d, i) => ({ d, sched: scheds[i] }));
    S.week.events = events;
    if (route() === 'week') render();
  }

  // ---------- views ----------
  const route = () => (location.hash.replace(/^#\/?/, '') || 'today');
  const portalLink = (id, idx) => `/app/student?svcid=edu#assignmentdetail/${id}/${idx}/0/studentmyday--assignment-center`;
  const asgLink = a => portalLink(a.assignment_id, a.assignment_index_id);
  let iCounter = 0;
  const rise = el => { el.classList.add('rise'); el.style.setProperty('--i', iCounter++); return el; };

  // persistent shell (so the tab pill can slide between pages)
  const tabs = h('div', { class: 'tabs glass' });
  const ind = h('span', { class: 'ind' });
  tabs.appendChild(ind);
  const tabEls = {};
  for (const [id, label] of [['today', 'Today'], ['work', 'Work'], ['week', 'Week'], ['grades', 'Grades']]) {
    tabEls[id] = h('a', { class: 'tab', href: '#/' + (id === 'today' ? '' : id) }, icon(id, 17), h('span', null, label));
    tabs.appendChild(tabEls[id]);
  }
  const themeBtn = h('button', { class: 'ibtn glass', title: 'Theme' });
  const paintTheme = () => mount(themeBtn, icon(getTheme() === 'dark' ? 'sun' : 'moon', 18));
  paintTheme();
  themeBtn.addEventListener('click', () => {
    setTheme(getTheme() === 'dark' ? 'light' : 'dark'); paintTheme();
    themeBtn.classList.remove('flip'); void themeBtn.offsetWidth; themeBtn.classList.add('flip');
  });
  const refreshBtn = h('button', { class: 'ibtn glass', title: 'Refresh (R)' }, icon('refresh', 18));
  const doRefresh = () => { refreshBtn.classList.remove('spin'); void refreshBtn.offsetWidth; refreshBtn.classList.add('spin'); S.detail.clear(); load(); };
  refreshBtn.addEventListener('click', doRefresh);
  const portalBtn = h('a', { class: 'ibtn glass portal', href: '/app/student', title: 'Open the real portal' }, icon('out', 18));

  const main = h('main');
  const footEl = h('div', { class: 'foot wrap' });
  body.appendChild(h('div', { class: 'bgfx' }));
  body.appendChild(h('header', { class: 'top' }, h('div', { class: 'wrap' },
    h('a', { class: 'mark', href: '#/' }, h('i'), 'smes'), tabs, themeBtn, refreshBtn, portalBtn)));
  body.appendChild(main);
  body.appendChild(footEl);

  const moveInd = () => {
    const on = tabEls[route()] || tabEls.today;
    Object.values(tabEls).forEach(t => t.classList.toggle('on', t === on));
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
    const cls = 'row' + (isDone(a) ? ' done' : '') + (isLate(a) ? ' late' : '');
    const when = a._due ? (showDay ? dayName(a._due) + ' · ' : '') + tShort(a._due) : '';
    const bub = h('div', { class: 'bub tog', role: 'button', title: 'Tap: to do → in progress → done' });
    const row = h('a', { class: cls, href: asgLink(a) }, bub,
      h('div', { class: 'main' },
        h('div', { class: 't', title: a._title }, a._title),
        h('div', { class: 'sub' }, [a._class, a.assignment_type, a.major ? 'major' : null].filter(Boolean).join(' · '))),
      h('div', { class: 'end' }, when));
    bub.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); cycleStatus(a, bub, row); });
    row.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); openSheet(a, bub, row); });
    paintRow(a, bub, row);
    return rise(row);
  }

  function paintRow(a, bub, row, animate) {
    const st = a.assignment_status;
    const done = st === 1 || st === 4;
    bub.classList.toggle('st-done', done);
    bub.classList.toggle('st-prog', st === 0);
    mount(bub, icon(done ? 'check' : st === 0 ? 'half' : typeIcon(a.assignment_type), 16));
    bub.title = st === 4 ? 'Graded' : done ? 'Done (tap to reset)' : st === 0 ? 'In progress (tap for done)' : 'To do (tap for in progress)';
    row.classList.toggle('done', done);
    if (animate) { bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); }
  }

  function todayView() {
    const d = S.data, now = new Date();
    const open = d.asg.filter(a => !isDone(a));
    const late = open.filter(isLate);
    const upcoming = d.asg.filter(a => (!isDone(a) || a._touched) && !a._lateOrig).sort((a, b) => a._due - b._due);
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
    if (late.length) chips.appendChild(rise(h('a', { class: 'chip glass red', href: '#/work', onclick: () => { S.showLate = true; } }, icon('bolt', 16), h('span', { class: 'n' }, late.length), 'overdue')));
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
          return rise(h('div', { class: 'row' + state },
            h('div', { class: 'bub' }, blockLetter(s)),
            h('div', { class: 'main' }, h('div', { class: 't' }, s.name), h('div', { class: 'sub' }, [s.room && 'Rm ' + s.room, s.teacher].filter(Boolean).join(' · '))),
            h('div', { class: 'end' }, tShort(s.start))));
        })
        : h('div', { class: 'quiet' }, 'Nothing scheduled.'))));

    const dueNext = h('div', null,
      rise(h('div', { class: 'label' }, h('span', null, 'Due next'), h('a', { href: '#/work' }, 'All work', icon('chev', 14)))),
      rise(h('div', { class: 'card glass' }, upcoming.length ? upcoming.slice(0, 6).map(a => asgRow(a, { showDay: true })) : h('div', { class: 'quiet' }, 'You’re clear.'))));

    return [hero, h('section', { class: 'cols wrap' }, sched, dueNext)];
  }

  function workView() {
    const d = S.data, now = new Date();
    const classes = [...new Set(d.asg.map(a => a._class))].sort();
    const pass = a => S.filter === 'all' || a._class === S.filter;
    const open = d.asg.filter(a => (!isDone(a) || a._touched) && pass(a));
    const late = open.filter(a => a._lateOrig).sort((a, b) => b._due - a._due);
    const upcoming = open.filter(a => !a._lateOrig).sort((a, b) => a._due - b._due);
    const groups = new Map();
    for (const a of upcoming) { const k = day0(a._due || now).getTime(); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(a); }

    const filters = h('div', { class: 'filters' },
      ['all', ...classes].map(c => rise(h('button', { class: 'pill glass' + (S.filter === c ? ' on' : ''), onclick: () => { S.filter = c; render(); } }, c === 'all' ? 'All classes' : c))));

    const list = h('div', { class: 'work wrap' });
    if (!groups.size && !late.length) list.appendChild(rise(h('div', { class: 'card glass' }, h('div', { class: 'quiet' }, 'Nothing here.'))));
    for (const [k, items] of groups) {
      list.appendChild(h('div', { class: 'day' },
        rise(h('div', { class: 'label' }, h('span', null, dayName(new Date(k))), h('span', null, String(items.length)))),
        rise(h('div', { class: 'card glass' }, items.map(a => asgRow(a))))));
    }
    if (late.length) {
      const sec = h('div', { class: 'day' }, rise(h('div', { class: 'label', style: 'color:var(--red)' }, h('span', null, 'Overdue'), h('span', null, String(late.length)))));
      if (S.showLate) sec.appendChild(rise(h('div', { class: 'card glass' }, late.map(a => asgRow(a, { showDay: true })))));
      sec.appendChild(rise(h('button', { class: 'chip glass red more', onclick: () => { S.showLate = !S.showLate; render(); } }, icon('bolt', 16), S.showLate ? 'Hide overdue' : `Show ${late.length} overdue`)));
      list.appendChild(sec);
    }
    return [h('section', { class: 'page-h wrap' }, rise(h('h1', null, 'Work')), filters), list];
  }

  function detailContent(det) {
    if (!det || det === 'loading') return h('div', { class: 'quiet' }, 'Loading…');
    if (det === 'error') return h('div', { class: 'quiet' }, 'Couldn’t load scores.');
    if (!det.length) return h('div', { class: 'quiet' }, 'No graded work yet.');
    return det.map((r, i) => {
      const row = h('a', { class: 'row rise', style: `--i:${i}`, href: portalLink(r.AssignmentId, r.AssignmentIndexId), onclick: e => { e.preventDefault(); openSheet({ assignment_id: r.AssignmentId, assignment_index_id: r.AssignmentIndexId, _title: text(r.AssignmentShortDescription), assignment_type: r.AssignmentType, _class: '', _due: parseBB(r.DateDue), assignment_status: 4 }); } },
        h('div', { class: 'bub' }, icon(typeIcon(r.AssignmentType || ''), 15)),
        h('div', { class: 'main' }, h('div', { class: 't' }, text(r.AssignmentShortDescription)), h('div', { class: 'sub' }, r.AssignmentType || '')),
        h('div', { class: 'end' }, `${r.Points}/${r.MaxPoints}`),
        h('div', { class: 'pct' }, r.AssignmentPercentage != null ? Math.round(r.AssignmentPercentage) + '%' : ''));
      return row;
    });
  }

  function gradesView() {
    const d = S.data;
    const sorted = [...d.cls].sort((a, b) => (b.grade != null) - (a.grade != null) || a.name.localeCompare(b.name));
    const wrap = h('div', { class: 'wrap', style: 'padding-bottom:40px' });
    const C = 2 * Math.PI * 22;
    const after = [];
    const inners = new Map();
    S.onDetail = c => { const el = inners.get(c.id); if (el && route() === 'grades') mount(el, detailContent(S.detail.get(c.id))); };
    for (const c of sorted) {
      const has = c.grade != null;
      const isOpen = S.open.has(c.id);
      // ring
      const ring = h('div', { class: 'ring' + (has ? '' : ' na') });
      const svg = document.createElementNS(SVGNS, 'svg');
      svg.setAttribute('viewBox', '0 0 52 52'); svg.setAttribute('width', 52); svg.setAttribute('height', 52);
      svg.innerHTML = `<circle class="trk" cx="26" cy="26" r="22" fill="none" stroke-width="4"/><circle class="arc" cx="26" cy="26" r="22" fill="none" stroke-width="4" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}"/>`;
      ring.appendChild(svg);
      if (!has) ring.appendChild(h('b', null, '–'));
      if (has) after.push(() => { svg.querySelector('.arc').style.strokeDashoffset = C * (1 - Math.min(100, c.grade) / 100); });

      const num = has ? h('div', { class: 'num' }, '0.0', h('small', null, '%')) : h('div', { class: 'num na' }, 'not posted');
      if (has) after.push(() => countUp(num, c.grade));

      const card = h('div', { class: 'gcard glass' + (isOpen ? ' open' : '') });
      card.appendChild(h(has ? 'button' : 'div', {
        class: 'grade',
        onclick: has ? () => {
          if (S.open.has(c.id)) { S.open.delete(c.id); card.classList.remove('open'); }
          else { S.open.add(c.id); card.classList.add('open'); if (!S.detail.has(c.id)) loadDetail(c); }
        } : null
      },
        ring,
        h('div', { class: 'main' }, h('div', { class: 't' }, c.name), h('div', { class: 'sub' }, c.teacher || '')),
        num,
        has ? h('span', { class: 'chev' }, icon('chev', 16)) : null));

      const inner = h('div', { class: 'inner' }, detailContent(S.detail.get(c.id)));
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

  function weekView() {
    const w = S.week, now = new Date();
    const start = w ? w.start : addDays(monday(now), S.weekOff * 7);
    const end = addDays(start, 4);
    const fmtR = d => d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    const nav = h('div', { class: 'wknav' },
      h('button', { class: 'ibtn glass', title: 'Previous week', onclick: () => { S.weekOff--; S.week = null; render(); } }, icon('back', 18)),
      S.weekOff ? h('button', { class: 'pill glass', onclick: () => { S.weekOff = 0; S.week = null; render(); } }, 'This week') : null,
      h('button', { class: 'ibtn glass', title: 'Next week', onclick: () => { S.weekOff++; S.week = null; render(); } }, icon('chev', 18)));
    const head = h('section', { class: 'page-h wrap wide' }, h('div', { class: 'wkhead' },
      h('div', null, rise(h('h1', null, S.weekOff === 0 ? 'This week' : S.weekOff === 1 ? 'Next week' : S.weekOff === -1 ? 'Last week' : 'Week')),
        rise(h('div', { class: 'range' }, `${fmtR(start)} – ${fmtR(end)}`))), nav));
    if (!w || !w.days) { loadWeek(); return [head, h('div', { class: 'wrap wide' }, h('div', { class: 'quiet' }, 'Loading…'))]; }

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
          : h('div', { class: 'none' }, allDay.length ? '' : 'No classes')));
    }));

    const upcoming = w.events.filter(e => e.en >= day0(now)).slice(0, 14);
    const list = h('div', { class: 'wrap wide', style: 'padding-bottom:40px' },
      rise(h('div', { class: 'label' }, h('span', null, 'Coming up'), h('span', null, 'events & days off'))),
      rise(h('div', { class: 'card glass' }, upcoming.length ? upcoming.map(e => rise(h('div', { class: 'row' },
        h('div', { class: 'bub datebub' }, String(e.st.getDate()), h('small', null, e.st.toLocaleDateString([], { month: 'short' }))),
        h('div', { class: 'main' }, h('div', { class: 't', title: e.title }, e.title),
          h('div', { class: 'sub' }, [e.allDay ? (same(e.st, e.en) ? 'All day' : `Through ${fmtR(e.en)}`) : tShort(e.st), e.where, e.desc].filter(Boolean).join(' · '))),
        h('div', { class: 'end' }, dayName(e.st).replace(/,.*$/, ''))))) : h('div', { class: 'quiet' }, 'Nothing on the calendar.'))));

    return [head, h('div', { class: 'wrap wide' }, grid), list];
  }

  function render() {
    iCounter = 0;
    moveInd();
    if (S.err) {
      const out = S.err.signedOut;
      mount(main, h('section', { class: 'hero wrap' },
        rise(h('h1', null, out ? 'Signed out.' : 'Hmm.')),
        rise(h('p', null, out ? 'Sign in to the portal, then come back.' : 'Couldn’t load your stuff.')),
        h('div', { class: 'chips' }, out
          ? rise(h('a', { class: 'chip glass', href: '/app/student' }, icon('out', 16), 'Sign in'))
          : rise(h('button', { class: 'chip glass', onclick: doRefresh }, icon('refresh', 16), 'Try again')))));
      mount(footEl);
      return;
    }
    if (!S.data) { mount(main, h('section', { class: 'hero wrap' }, rise(h('h1', null, h('span', null, '…'))))); return; }
    const r = route();
    mount(main, r === 'work' ? workView() : r === 'grades' ? gradesView() : r === 'week' ? weekView() : todayView());
    mount(footEl, `Updated ${tShort(S.data.at)} · 1 2 3 4 to switch · R to refresh · tap a circle to mark progress`);
  }

  window.addEventListener('hashchange', () => { render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return;
    if (e.key === '1') location.hash = '#/';
    if (e.key === '2') location.hash = '#/work';
    if (e.key === '3') location.hash = '#/week';
    if (e.key === '4') location.hash = '#/grades';
    if (e.key === 'r') doRefresh();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && S.data && Date.now() - S.data.at > 10 * 60 * 1000) load();
  });

  render();
  load();
  requestAnimationFrame(moveInd);
})();
