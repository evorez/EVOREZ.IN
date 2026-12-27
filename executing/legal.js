// Executing theme depends on the home page choices (same keys), incl. Auto cycling.
(() => {
  const de = document.documentElement;
  const store = { get(k){try{return localStorage.getItem(k)}catch{return null}}, set(k,v){try{localStorage.setItem(k,v)}catch{}} };
  de.dataset.animations = de.dataset.particlesOnly === 'true' ? 'off' : (store.get('evorez-animations') === '0' ? 'off' : 'on');
  if (!location.pathname.startsWith('/executing/')) return;
  const validBase = ['white','black'];
  const validAccent = ['neutral','red','green','blue','purple','golden','chocolate'];
  const order = ['red','blue','green','purple','golden','chocolate'];
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  function resolvedBase(){
    const appearance = store.get('evorez-appearance');
    if (appearance === 'system') return systemDark.matches ? 'black' : 'white';
    if (appearance === 'dark') return 'black';
    if (appearance === 'light') return 'white';
    const base = store.get('evorez-base');
    return validBase.includes(base) ? base : 'white';
  }
  // Match the home page: fixed accent by default, with an opt-in Auto afterwards.
  if (!store.get('evorez-fixed-accent-v1')) {
    const previousAuto = store.get('evorez-auto') === '1';
    store.set('evorez-auto', '0');
    store.set('evorez-fixed-accent-v1', '1');
    if (previousAuto) store.set('evorez-accent', 'purple');
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let timer = null;
  function applyFromStore(){
    de.dataset.animations = store.get('evorez-animations') === '0' ? 'off' : 'on';
    const b = resolvedBase(), a = store.get('evorez-accent');
    if (store.get('evorez-base') !== b) store.set('evorez-base', b);
    de.dataset.base = validBase.includes(b) ? b : 'white';
    de.dataset.accent = validAccent.includes(a) ? a : 'purple';
    if (store.get('evorez-lite') === '1') de.dataset.lite = 'true'; else delete de.dataset.lite;
  }
  function stopAuto(){ if (timer){clearInterval(timer); timer=null;} de.removeAttribute('data-auto-wave'); }
  function startAuto(){
    stopAuto();
    if (store.get('evorez-animations') === '0' || document.hidden || reduced.matches) return;
    de.setAttribute('data-auto-wave','');
    timer = setInterval(() => {
      const idx = (order.indexOf(de.dataset.accent) + 1) % order.length;
      de.dataset.accent = order[idx];
      store.set('evorez-accent', de.dataset.accent);
      store.set('evorez-theme', de.dataset.accent);
    }, 4000);
  }
  let waveTimer = null;
  function sync(doWave){
    const autoOn = store.get('evorez-auto') === '1';
    if (doWave && !autoOn && !reduced.matches && store.get('evorez-animations') !== '0'){
      de.setAttribute('data-wave','');
      clearTimeout(waveTimer);
      waveTimer = setTimeout(()=>de.removeAttribute('data-wave'), 750);
    }
    applyFromStore();
    if (autoOn && store.get('evorez-animations') !== '0') startAuto(); else stopAuto();
  }
  sync();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && store.get('evorez-auto') === '1') startAuto(); });
  reduced.addEventListener?.('change', () => sync());
  systemDark.addEventListener?.('change', () => {
    if (store.get('evorez-appearance') !== 'system') return;
    store.set('evorez-base', resolvedBase());
    sync(true);
  });
  window.addEventListener('storage', (e) => {
    if (!e.key || ['evorez-base','evorez-accent','evorez-appearance','evorez-animations','evorez-auto','evorez-lite','evorez-theme'].includes(e.key)) sync(true);
  });
})();
// Keep policy HTML readable without JS and use it as the only source of policy text.
(() => {
  const particlesOnly = document.documentElement.dataset.particlesOnly === 'true';
  const nav = document.querySelector('nav[aria-label="Executing"]');
  if (!nav || !window.fetch) return;
  const home = nav.classList.contains('executing-links');
  const lite = () => document.documentElement.dataset.lite === 'true';
  const motionOff = () => particlesOnly || document.documentElement.dataset.animations === 'off';
  const links = Array.from(nav.querySelectorAll('a'));
  const paths = links.map(a => a.pathname);
  const main = home ? document.createElement('div') : document.querySelector('main');
  if (home) {
    main.className = 'policy-preview';
    main.hidden = true;
    nav.after(main);
  }
  const style = document.createElement('style');
  style.textContent = `
    body:has(> header .exec-tabs):has(main article){max-width:1040px}
    .exec-tabs {
      --fg:var(--ink,var(--text)); --edge:var(--line,var(--projects-border));
      display:grid;grid-template-columns:repeat(${links.length},minmax(0,1fr));gap:0;
      width:min(100%,310px);position:relative;isolation:isolate;
      padding:4px;border-radius:40px;border:1px solid var(--edge);
      background:var(--glass,var(--status-bg,var(--panel)));backdrop-filter:blur(18px)
    }
    .exec-tabs.executing-links{width:100%;scroll-margin-top:24px}
    .exec-tabs.executing-links a{font-size:12px}
    .exec-tabs::before {
      content:"";position:absolute;inset:4px auto 4px 4px;width:calc((100% - 8px)/${links.length});
      border-radius:40px;background:var(--fg);box-shadow:0 3px 12px #0002;
      transform:translateX(var(--position));z-index:-1
    }
    nav.exec-tabs a,nav.exec-tabs a[aria-current] {
      display:grid;place-items:center;padding:0;min-height:44px;border:0;border-radius:40px;
      font:650 13px system-ui;background:transparent;box-shadow:none;color:var(--fg)
    }
    nav.exec-tabs a[aria-current]{color:var(--bg)}
    .policy-preview{grid-column:1/-1;min-width:0;max-height:58vh;overflow:auto;scrollbar-width:thin;scroll-padding:8px}
    .policy-preview[hidden],main[hidden]{display:none}
    .policy-view {
      --fg:var(--ink,var(--text));--edge:var(--line,var(--projects-border));
      --tint:var(--accent,var(--fg));color:var(--fg);text-align:left;
      max-width:760px;margin:auto;font:16px/1.68 system-ui;overflow-wrap:anywhere;
    }
    .policy-view h1{font-size:clamp(34px,6vw,62px);letter-spacing:-.055em;line-height:1.08;margin:20px 0 8px}
    .policy-view small{color:var(--muted,inherit);opacity:1;font-size:.9rem}
    .policy-view p{margin:.8em 0 0}
    .policy-view a{color:inherit;text-decoration:underline;text-decoration-color:var(--tint);text-underline-offset:4px}
    .policy-block {
      margin-top:16px;border:1px solid var(--edge);border-radius:24px;
      background:linear-gradient(125deg,color-mix(in srgb,var(--tint) 6%,transparent),transparent 55%),var(--glass,var(--panel,var(--status-bg)));
      padding:clamp(18px,4vw,30px);box-shadow:inset 0 1px #ffffff0d,0 12px 32px #00000009
    }
    .policy-block h2{margin:0;display:flex;align-items:center;gap:12px;font-size:1.22em;line-height:1.25;letter-spacing:-.03em}
    .policy-block h2::before{content:attr(data-number);font:650 13px system-ui;letter-spacing:0;display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:12px;color:var(--tint);background:color-mix(in srgb,var(--tint) 12%,transparent)}
    .policy-block :last-child{margin-bottom:0}
    .policy-block ul,.policy-block ol{padding-left:1.25em}
    .policy-preview article{font-size:15px}
    .policy-preview h1{font-size:26px;margin-top:8px}
    .policy-preview .policy-block{padding:14px;border-radius:18px}
    @media(max-width:540px){body:has(.exec-tabs) header{justify-content:space-between;gap:8px}header:has(.exec-tabs) .back{width:auto}header .exec-tabs{flex:1 1 100%;width:100%}}
    @media(prefers-reduced-motion:no-preference){
      .exec-tabs::before{transition:transform .4s cubic-bezier(.22,1.08,.36,1)}
      nav.exec-tabs a{transition:color .18s ease}
      .policy-block{transition:border-color .25s ease,transform .4s cubic-bezier(.16,1,.3,1)}
      .policy-block:hover{border-color:color-mix(in srgb,var(--tint) 40%,var(--edge));transform:translateY(-2px)}
    }

    /* A thin bright rim and a second inset reflection define the curved edge. */
    body :is(.hero figure,.features>div,.policy-view .policy-block){
      --surface:var(--panel,var(--bg));--shine:var(--accent,var(--text));
      position:relative;isolation:isolate;
      background:linear-gradient(135deg,#ffffff15,transparent 36%,#ffffff04 73%,#ffffff12),
        color-mix(in srgb,var(--surface) 63%,transparent);
      -webkit-backdrop-filter:blur(22px) saturate(155%);backdrop-filter:blur(22px) saturate(155%);
      border:1px solid color-mix(in srgb,var(--ink,var(--text)) 13%,transparent);
      box-shadow:inset 0 1px 1px #ffffff42,inset 0 -2px 5px #ffffff0c,0 18px 48px #0002;
      transition:transform .45s cubic-bezier(.16,1,.3,1),box-shadow .3s ease;
    }
    body :is(.hero figure,.features>div,.policy-view .policy-block)::before,
    body :is(.hero figure,.features>div,.policy-view .policy-block)::after{
      content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none
    }
    body :is(.hero figure,.features>div,.policy-view .policy-block)::before{
      inset:-1px;padding:1.4px;
      background:linear-gradient(132deg,#ffffffce,transparent 27%,transparent 60%,color-mix(in srgb,var(--shine) 55%,transparent) 85%,#ffffff91);
      -webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);
      -webkit-mask-composite:xor;mask-composite:exclude
    }
    body :is(.hero figure,.features>div,.policy-view .policy-block)::after{
      background:radial-gradient(210px circle at var(--px,20%) var(--py,0%),#ffffff23,transparent 85%);
      opacity:0;transition:opacity .45s ease-out
    }
    body .policy-view .policy-block{--surface:var(--panel,var(--bg));background-color:color-mix(in srgb,var(--surface) 78%,transparent)}
    body .exec-tabs{box-shadow:inset 0 1px 1px #ffffff42,0 6px 24px #0001;-webkit-backdrop-filter:blur(20px) saturate(160%)}
    body .exec-tabs::before{box-shadow:inset 0 1px 2px #ffffff75,inset 0 -3px 6px #0002,0 3px 10px #0003}
    @media(prefers-reduced-motion:no-preference){
      body :is(.hero figure,.features>div,.policy-view .policy-block).lit::after{opacity:1;transition-duration:.1s}
      body :is(.hero figure,.features>div,.policy-view .policy-block).pressed{transform:scale(.985);transition-duration:.14s}
    }
    @media(prefers-reduced-transparency:reduce),(forced-colors:active){
      body :is(.hero figure,.features>div,.policy-view .policy-block){background:var(--surface);backdrop-filter:none}
      body .scene,body :is(.hero figure,.features>div,.policy-view .policy-block)::before{display:none}
    }
    @media(forced-colors:active){nav.exec-tabs a[aria-current]{outline:2px solid Highlight}}
  `;
  document.head.append(style);
  nav.classList.add('exec-tabs');
  if (!home && !document.querySelector('.scene')) {
    const sky = document.createElement('div');
    sky.className = 'scene';
    sky.setAttribute('aria-hidden','true');
    sky.innerHTML = '<i></i><i></i><i></i>';
    document.body.prepend(sky);
  }
  // No play/pause button: motion follows Lite, Animations, and reduced-motion preferences.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active, frame;
  function release(){
    cancelAnimationFrame(frame);
    active?.classList.remove('lit','pressed');
    active = null;
  }
  function reflect(e){
    if (lite() || motionOff() || reduced.matches || !e.isPrimary || (e.pointerType === 'touch' && e.type === 'pointermove')) return;
    const card = e.target.closest(home ? '.policy-block' : 'figure,.features>div,.policy-block');
    if (card !== active) release();
    if (!card) return;
    active = card;
    if (e.type === 'pointerdown') card.classList.add('pressed');
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--px', (e.clientX - rect.left) + 'px');
      card.style.setProperty('--py', (e.clientY - rect.top) + 'px');
      card.classList.add('lit');
    });
  }
  for (const type of ['pointermove','pointerdown']) document.addEventListener(type,reflect,{passive:true});
  for (const type of ['pointerup','pointercancel','pointerleave']) document.addEventListener(type,release);
  window.addEventListener('blur',release);
  const overview = !home && main.querySelector('.hero') ? main : null;
  const reader = overview ? document.createElement('main') : main;
  if (overview) {reader.hidden = true; overview.after(reader)}
  const brand = main.querySelector('.brand')?.cloneNode(true);
  const cache = new Map();
  let current = home ? 0 : Math.max(0,paths.indexOf(location.pathname));
  let revision = 0;
  nav.addEventListener('animationend', e => {
    if (e.animationName === 'ev-stretch') nav.classList.remove('travelling');
  });
  function select(index) {
    if (current !== index && !lite() && !motionOff() && !reduced.matches) nav.classList.add('travelling');
    nav.style.setProperty('--position', index * 100 + '%');
    links.forEach((a,i) => {
      if (i === index) a.setAttribute('aria-current',home ? 'true' : 'page');
      else a.removeAttribute('aria-current');
    });
    current = index;
  }
  function cards(article) {
    article.className = 'policy-view';
    // Headline/intro reveal immediately (CSS hides them only until .in).
    article.querySelectorAll(':scope > h1, :scope > small').forEach(el => {
      el.classList.add('in');
    });
    let block, n = 0;
    for (const el of Array.from(article.children)) {
      if (el.matches('h2')) {
        block = document.createElement('section');
        block.className = 'policy-block';
        block.style.setProperty('--order', Math.min(n, 5));
        el.before(block);
        el.dataset.number = String(++n).padStart(2,'0');
        const label = document.createElement('span');
        label.append(...el.childNodes);
        el.append(label);
      }
      if (block) block.append(el);
    }
    return article;
  }
  const entrances = new Set();
  function stopEntrances(){
    release();
    nav.classList.remove('travelling');
    for (const animation of entrances) animation.cancel();
    entrances.clear();
  }
  reduced.addEventListener?.('change',stopEntrances);
  new MutationObserver(stopEntrances).observe(document.documentElement,{attributes:true,attributeFilter:['data-lite','data-animations']});
  function paint(index, hash, initial = false) {
    stopEntrances();
    const direction = index < current ? -1 : 1;
    select(index);
    document.body.classList.toggle('reading-policy',!home && index !== 0);
    if (overview) overview.hidden = index !== 0;
    reader.hidden = !index;
    if (index) {
      const article = cache.get(index).article;
      reader.replaceChildren(...(brand ? [brand] : []), article);
      reader.querySelectorAll('.policy-block').forEach(b => b.classList.add('in'));
      reader.scrollTop = 0;
    }
    if (!home) {
      const page = cache.get(index);
      document.title = page.title;
      document.querySelector('link[rel=canonical]').href = page.canonical;
      document.querySelector('meta[name=description]').content = page.description;
    }
    if (!initial) {
      if (home) nav.scrollIntoView({block:'start',behavior:'instant'});
      else window.scrollTo({top:0,behavior:'instant'});
    }
    if (hash === '#delete') document.getElementById('delete')?.scrollIntoView({behavior:'instant'});
    if (!lite() && !motionOff() && !matchMedia('(prefers-reduced-motion: reduce)').matches && main.animate && !hash) {
      const items = index ? reader.querySelectorAll('h1,.policy-block') : overview?.querySelectorAll('.hero > *, .features > div, .app-preview') || [];
      Array.from(items).slice(0,6).forEach((el,i) => {
        const animation = el.animate([
          {opacity:0,translate:(direction*14)+'px 10px',scale:.97},
          {opacity:1,translate:'0 0',scale:1}
        ],{duration:440,delay:i*45,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'});
        entrances.add(animation);
        animation.onfinish = () => entrances.delete(animation);
      });
    }
  }
  function remember(index,doc) {
    cache.set(index,{
      article:index ? cards(doc.querySelector('article')) : null,
      title:doc.title,canonical:doc.querySelector('link[rel=canonical]').href,
      description:doc.querySelector('meta[name=description]').content
    });
  }
  if (!home) remember(current,document);
  if (current) paint(current,location.hash,true);
  else select(0);
  // Load/scroll reveals. CSS (lite.css) hides targets only under
  // .can-reveal (set in <head> when motion is allowed), so lite and
  // reduced-motion users always see content immediately. Observer
  // adds .in; a fallback timer guarantees nothing stays hidden.
  // Keep this selector list in sync with the reveal list in lite.css.
  try {
    const targets = Array.from(document.querySelectorAll(
      '.topbar,.card h1,.card .intro,.links a,#projects,#about,#about + .projects,header:not(.topbar),.app-preview,.hero figure,.hero .brand,.hero h1,.hero p,.hero .action,.hero .controls,.features > div,#account,article > h1,article > small,.policy-block,footer'
    )).filter(el => !el.closest('.policy-preview'));
    const perParent = new Map();
    targets.forEach(el => {
      const parent = el.parentElement;
      const count = perParent.get(parent) || 0;
      perParent.set(parent, count + 1);
      el.style.setProperty('--order', Math.min(count, 6));
    });
    const showAll = () => targets.forEach(el => el.classList.add('in'));
    if (!particlesOnly && 'IntersectionObserver' in window && !reduced.matches) {
      const io = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        }
      }, {threshold:.08, rootMargin:'0px 0px -6% 0px'});
      targets.forEach(el => io.observe(el));
      setTimeout(showAll, 1800);
    } else {
      showAll();
    }
  } catch {}
  async function open(index,url,restore) {
    const ticket = ++revision;
    if (!index && !overview && !home) return location.assign(url.href);
    try {
      if (index && !cache.has(index)) {
        nav.setAttribute('aria-busy','true');
        const response = await fetch(paths[index]);
        if (!response.ok) throw Error();
        const doc = new DOMParser().parseFromString(await response.text(),'text/html');
        if (ticket !== revision) return;
        remember(index,doc);
      }
      if (ticket !== revision) return;
      if (!restore && !home && url.href !== location.href) history.pushState(null,'',url);
      paint(index,url.hash);
    } catch {
      if (ticket === revision) location.assign(url.href);
    } finally {
      if (ticket === revision) nav.removeAttribute('aria-busy');
    }
  }
  document.addEventListener('click',e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a');
    if (!a || a.target || a.origin !== location.origin) return;
    const index = paths.indexOf(a.pathname);
    if (index < 0 || (home && !index)) return;
    e.preventDefault();
    if (!nav.contains(a)) links[index].focus({preventScroll:true});
    open(index,a,false);
  });
  if (!home) window.addEventListener('popstate',() => {
    const index = paths.indexOf(location.pathname);
    if (index >= 0) open(index,new URL(location.href),true);
  });
})();