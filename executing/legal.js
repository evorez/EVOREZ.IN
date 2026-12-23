// Keep the public policy pages as the single source of truth.
(() => {
  if (!window.HTMLDialogElement || !window.fetch) return;
  const host = document.createElement('div');
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `
    <style>
      dialog {
        --fg:var(--ink,var(--text,#fff));
        --tint:var(--tone,#ff556b);
        color:var(--fg); background:var(--bg,#101014);
        background-image:radial-gradient(ellipse at top left,color-mix(in srgb,var(--tint) 13%,transparent),transparent 56%);
        font:16px/1.65 system-ui,sans-serif; letter-spacing:normal; text-align:left;
        border:1px solid color-mix(in srgb,currentColor 17%,transparent);
        box-sizing:border-box; padding:0; border-radius:28px;
        width:min(660px,94vw); height:min(790px,86vh); height:min(790px,86dvh);
        box-shadow:0 24px 90px #0006; overflow:hidden;
      }
      dialog[open]{display:flex;flex-direction:column}
      dialog::backdrop{background:#05050b88;backdrop-filter:blur(12px)}
      header,nav{display:flex;align-items:center;gap:4px}
      header{padding:14px 18px;justify-content:space-between;box-shadow:0 1px color-mix(in srgb,currentColor 11%,transparent)}
      nav,button,nav a{border-radius:99px;background:color-mix(in srgb,currentColor 7%,transparent)}
      nav{padding:3px}
      button,nav a{display:grid;place-items:center;box-sizing:border-box;min-height:44px;color:inherit;border:0;cursor:pointer}
      button{width:44px}
      nav a{padding:0 18px;font:bold 14px system-ui;text-decoration:none;background:none;transition:background .2s}
      nav a[aria-current]{background:var(--fg);color:var(--bg)}
      button:hover,nav a:not([aria-current]):hover{background:color-mix(in srgb,currentColor 15%,transparent)}
      main{overflow:auto;overscroll-behavior:contain;padding:26px clamp(20px,5vw,42px) 48px;overflow-wrap:anywhere;scrollbar-width:thin}
      strong{font-size:15px;letter-spacing:-.04em}
      .brand-x{color:#ec3049}
      h1{font-size:clamp(28px,6vw,40px);line-height:1.12;letter-spacing:-.045em;margin:10px 0 4px}
      small{opacity:.72}
      p,li{color:color-mix(in srgb,currentColor 85%,transparent)}
      h2{font-size:19px;line-height:1.35;letter-spacing:-.02em;margin:26px 0 8px;padding-top:20px;border-top:1px solid color-mix(in srgb,currentColor 14%,transparent)}
      h2+p{margin-top:0}
      main a{color:inherit;text-decoration-color:var(--tint);text-underline-offset:4px}
      @media(max-width:600px){
        dialog{margin:auto auto 0;width:100%;max-width:100%;border-radius:26px 26px 0 0;padding-bottom:env(safe-area-inset-bottom)}
        header{padding:12px}
        nav a{padding:0 14px}
      }
      @media(prefers-reduced-motion:no-preference){
        dialog[open]{animation:rise .36s cubic-bezier(.2,.85,.25,1)}
        dialog[open]::backdrop,article{animation:appear .25s ease}
        dialog.closing{animation:leave .18s ease-in reverse both}
        dialog.closing::backdrop{animation:dim .18s reverse both}
        @keyframes rise{from{opacity:0;transform:translateY(64px) scale(.965)}}
        @keyframes leave{from{opacity:0;transform:translateY(64px) scale(.965)}}
        @keyframes appear{from{opacity:0}}
        @keyframes dim{from{opacity:0}}
      }
    </style>
    <dialog aria-label="Executing policies">
      <header>
        <nav aria-label="Documents">
          <a href="/executing/privacy/">Privacy</a>
          <a href="/executing/terms/">Terms</a>
        </nav>
        <button type="button" aria-label="Close" autofocus><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5L15 15M15 5L5 15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
      </header>
      <main tabindex="0" aria-live="polite"></main>
    </dialog>`;
  document.body.append(host);
  const sheet = root.querySelector('dialog');
  const body = root.querySelector('main');
  const pages = new Map();
  let revision = 0, overflow, trigger;
  function close() {
    if (!sheet.open || sheet.classList.contains('closing')) return;
    revision++;
    sheet.classList.add('closing');
    const finish = () => {
      sheet.close();
      sheet.classList.remove('closing');
      document.documentElement.style.overflow = overflow;
      trigger?.focus({preventScroll:true});
    };
    const animation = sheet.getAnimations?.().find(a => a.animationName === 'leave');
    if (animation) animation.finished.then(finish,finish);
    else finish();
  }
  function dismiss() {
    if (history.state?.executingSheet) history.back();
    else close();
  }
  sheet.addEventListener('cancel', e => {e.preventDefault();dismiss()});
  root.querySelector('button').onclick = dismiss;
  sheet.onclick = e => {
    const r = sheet.getBoundingClientRect();
    if (e.target === sheet && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dismiss();
  };
  async function show(url, link, restoring = false) {
    if (sheet.classList.contains('closing')) return;
    const id = ++revision;
    const path = url.pathname;
    const state = {executingSheet:path + url.hash};
    if (!restoring) history[sheet.open ? 'replaceState' : 'pushState'](state,'',location.href);
    if (!sheet.open) {
      trigger = link;
      overflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
      sheet.showModal();
    }
    root.querySelectorAll('nav a').forEach(a => {
      if (a.pathname === path) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    body.textContent = 'Loading…';
    try {
      if (!pages.has(path)) {
        const response = await fetch(path);
        if (!response.ok) throw Error();
        const article = new DOMParser().parseFromString(await response.text(),'text/html').querySelector('article');
        if (!article) throw Error();
        pages.set(path,article);
      }
      if (id !== revision) return;
      const brand = document.createElement('strong');
      brand.innerHTML = 'E<span class="brand-x">x</span>ecuting';
      body.replaceChildren(brand,pages.get(path).cloneNode(true));
      body.scrollTop = 0;
      if (url.hash === '#delete') root.getElementById('delete')?.scrollIntoView();
    } catch {
      if (id === revision) location.replace(url.href);
    }
  }
  const valid = url => url.origin === location.origin && /^\/executing\/(privacy|terms)\/$/.test(url.pathname);
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.composedPath().find(el => el instanceof HTMLAnchorElement);
    if (!link || link.target || !valid(link)) return;
    e.preventDefault();
    show(new URL(link.href),link);
  });
  function restore() {
    const path = history.state?.executingSheet;
    if (!path) return close();
    const url = new URL(path,location.origin);
    if (valid(url)) show(url,trigger,true);
  }
  window.addEventListener('popstate',restore);
  restore();
})();
