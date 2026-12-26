/* EVOREZ circular liquid wordmark — additive to the existing particle hero. */
(() => {
  'use strict';

  const hero = document.getElementById('evzHero');
  if (!hero || !window.HTMLCanvasElement || !window.requestAnimationFrame) return;
  if (hero.querySelector('.evz-orbit-canvas')) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'evz-orbit-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  let ctx;
  try { ctx = canvas.getContext('2d'); } catch {}
  if (!ctx) return;
  hero.appendChild(canvas);
  hero.dataset.evzOrbit = 'ready';

  const TAU = Math.PI * 2;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const lite = () => document.documentElement.dataset.lite === 'true';
  const pointer = { energy: 0 };
  let W = 0, H = 0, viewW = 0, viewH = 0;
  let cx = 0, cy = 0, rx = 0, ry = 0, padX = 0, padY = 0;
  let fontSize = 14, dpr = 1;
  let particles = [], letters = [];
  let rotation = 0, time = 0, pulse = 0;
  let tilt = .42, targetTilt = .42;
  let rgb = [124, 58, 237], targetRGB = rgb.slice();
  let raf = 0, last = 0, visible = true, resizeTimer = 0;
  let lastLite = lite();

  function parseColor(value) {
    const hex = value.match(/^#([\da-f]{6})$/i);
    if (hex) {
      const n = parseInt(hex[1], 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    const match = value.match(/rgba?\(([^)]+)\)/);
    if (match) {
      const parts = match[1].split(',').map(Number);
      if (parts.length >= 3 && parts.slice(0, 3).every(Number.isFinite)) {
        return parts.slice(0, 3).map(v => clamp(v, 0, 255));
      }
    }
    return null;
  }

  function readColor() {
    const value = getComputedStyle(document.documentElement).getPropertyValue('--status-text').trim();
    const parsed = parseColor(value);
    if (parsed) targetRGB = parsed;
  }

  function color(alpha) {
    const c = rgb.map(v => Math.round(v)).join(',');
    return `rgba(${c},${alpha})`;
  }

  function makeParticles() {
    const count = Math.round((lite() ? 70 : 150) * clamp(W / 420, .7, 1.25));
    particles = Array.from({ length: count }, () => ({
      angle: Math.random() * TAU,
      radial: (Math.random() - .5) * 18,
      size: .7 + Math.random() * 2.1,
      speed: .35 + Math.random() * .8,
      phase: Math.random() * TAU,
      alpha: .35 + Math.random() * .65
    }));
  }

  function makeLetters() {
    const repeats = W >= 560 ? 4 : 3;
    const text = 'EVOREZ · '.repeat(repeats);
    letters = Array.from(text, char => ({ char }));
  }

  function resize() {
    W = hero.clientWidth || 320;
    H = hero.clientHeight || 120;
    dpr = Math.min(window.devicePixelRatio || 1, lite() ? 1.25 : 2);
    fontSize = clamp(H * .14, 12, 22);
    rx = clamp(W * .46, 60, 340);
    ry = rx * tilt;
    padX = Math.max(18, fontSize);
    // Leave room for the deepest part of the tilted circular ring.
    padY = Math.max(52, rx * .55 + fontSize * 1.5);
    viewW = W + padX * 2;
    viewH = H + padY * 2;
    canvas.width = Math.max(1, Math.round(viewW * dpr));
    canvas.height = Math.max(1, Math.round(viewH * dpr));
    canvas.style.width = `${viewW}px`;
    canvas.style.height = `${viewH}px`;
    canvas.style.left = `${-padX}px`;
    canvas.style.top = `${-padY}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = padX + W / 2;
    cy = padY + H / 2;
    makeParticles();
    makeLetters();
    readColor();
    if (!raf) draw();
  }

  function ringPoint(angle, radial = 0, phase = 0) {
    const depth = Math.sin(angle);
    const wobble = Math.sin(time * 1.7 + angle * 3 + phase) * 1.4;
    const r = radial + wobble + pulse * 7;
    const scale = 1 + depth * .16 + pulse * .035;
    return {
      x: cx + Math.cos(angle) * (rx + r),
      y: cy + Math.sin(angle) * (ry + r * (ry / Math.max(rx, 1))),
      depth,
      scale
    };
  }

  function drawRing() {
    ctx.save();
    ctx.strokeStyle = color(.16 + pulse * .12);
    ctx.lineWidth = 1 + pulse * .8;
    ctx.setLineDash([2, 8]);
    ctx.lineDashOffset = -rotation * 24;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const drift = Math.sin(time * p.speed + p.phase) * .025;
      const point = ringPoint(p.angle + rotation + drift, p.radial, p.phase);
      const depthScale = .72 + (point.depth + 1) * .22;
      const radius = p.size * depthScale;
      const alpha = p.alpha * (.18 + (point.depth + 1) * .2);
      if (i % 3 === 0) {
        ctx.fillStyle = color(alpha * .2);
        ctx.beginPath();
        ctx.arc(point.x, point.y, radius * 2.8, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = color(alpha);
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius, 0, TAU);
      ctx.fill();
    }
  }

  function drawLetters() {
    const items = letters.map((letter, index) => {
      const angle = rotation + (index / letters.length) * TAU;
      const point = ringPoint(angle);
      return {
        ...point,
        char: letter.char,
        tangent: Math.atan2(ry * Math.cos(angle), -rx * Math.sin(angle))
      };
    });
    // Back letters render first, giving the ring a real depth order.
    items.sort((a, b) => a.depth - b.depth);
    ctx.font = `500 ${fontSize}px "Times New Roman", Times, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const item of items) {
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(item.tangent);
      ctx.scale(item.scale, item.scale);
      const alpha = .25 + (item.depth + 1) * .34;
      ctx.fillStyle = color(alpha);
      if (item.depth > .25) {
        ctx.shadowColor = color(.22);
        ctx.shadowBlur = 7;
      }
      ctx.fillText(item.char, 0, 0);
      ctx.restore();
    }
  }

  function draw() {
    if (!W || !H) return;
    ctx.clearRect(0, 0, viewW, viewH);
    drawRing();
    drawLetters();
  }

  function update(dt) {
    time += dt;
    rotation = (rotation + dt * (.18 + pointer.energy * .22 + pulse * .35)) % TAU;
    pointer.energy *= Math.exp(-dt * 3.2);
    pulse *= Math.exp(-dt * 4);
    tilt += (targetTilt - tilt) * Math.min(1, dt * 5);
    ry = rx * tilt;
    const blend = 1 - Math.exp(-dt * 7);
    for (let i = 0; i < 3; i++) rgb[i] += (targetRGB[i] - rgb[i]) * blend;
  }

  function frame(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = last ? Math.min((now - last) / 1000, .05) : 1 / 60;
    last = now;
    update(dt);
    draw();
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (raf || !visible || document.hidden || reduced.matches) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function pointerMove(event) {
    const bounds = hero.getBoundingClientRect();
    const y = bounds.height ? (event.clientY - bounds.top) / bounds.height : .5;
    pointer.energy = 1;
    targetTilt = clamp(.42 + (y - .5) * .16, .32, .54);
  }

  function pointerLeave() {
    targetTilt = .42;
  }

  function pointerDown() {
    pointer.energy = 1;
    pulse = 1;
    start();
  }

  hero.addEventListener('pointermove', pointerMove, { passive: true });
  hero.addEventListener('pointerdown', pointerDown, { passive: true });
  hero.addEventListener('pointerleave', pointerLeave, { passive: true });
  hero.addEventListener('pointercancel', pointerLeave, { passive: true });
  hero.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      pulse = 1;
      start();
    }
  });

  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 120);
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });

  new MutationObserver(() => {
    readColor();
    if (lastLite !== lite()) {
      lastLite = lite();
      resize();
    }
  }).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-accent', 'data-base', 'data-lite']
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      if (visible) start();
      else stop();
    }, { threshold: 0 }).observe(hero);
  }

  const onMotionChange = () => {
    if (reduced.matches) {
      stop();
      draw();
    } else start();
  };
  if (reduced.addEventListener) reduced.addEventListener('change', onMotionChange);
  else if (reduced.addListener) reduced.addListener(onMotionChange);

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  resize();
  start();
})();
