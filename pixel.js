// Lift a dark contact sheet a tile at a time. The photograph itself stays in the
// image element, keeping its natural proportions and working on file:// as well.
(() => {
  'use strict';
  const photo = document.getElementById('photo');
  const canvas = document.getElementById('pixelCanvas');
  const stage = photo?.closest('.photo-stage');
  const context = canvas?.getContext('2d');
  const sheet = document.createElement('canvas');
  const ink = sheet.getContext('2d');
  if (!stage || !context || !ink) {
    window.photoReveal = { replay() {}, setSuspended() {} };
    return;
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const originalOpacity = photo.style.opacity;
  const palette = ['#191820', '#211d26', '#25202b', '#2c242f', '#332833'];
  const light = ['#f2c5ad', '#e7bac9', '#d2b8f1', '#fff1cb'];
  const duration = 5100;
  const launch = 0.095;
  const lastArrival = 0.91;
  let elapsed = 0;
  let previousTime = null;
  let frame = 0;
  let src = '';
  let finished = false;
  let suspended = false;
  let inView = !('IntersectionObserver' in window);
  let cells = [];
  let stars = [];
  let revealed = 0;
  let origin = { x: 0, y: 0 };

  function stopClock() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = null;
  }

  function finish(state = 'complete') {
    stopClock();
    finished = true;
    canvas.style.visibility = 'hidden';
    photo.style.opacity = originalOpacity;
    canvas.dataset.state = state;
  }

  function imageSeed() {
    let value = 2166136261;
    for (const char of src) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
    return value >>> 0;
  }

  function prepareSheet() {
    const width = Math.round(canvas.clientWidth);
    const height = Math.round(canvas.clientHeight);
    if (!width || !height || !photo.naturalWidth || !photo.naturalHeight) return false;
    const ratio = Math.min(width / photo.naturalWidth, height / photo.naturalHeight);
    const w = Math.round(photo.naturalWidth * ratio);
    const h = Math.round(photo.naturalHeight * ratio);
    const left = Math.round((width - w) / 2);
    const top = Math.round((height - h) / 2);
    // Keep a consistent grain across tall portraits and landscape frames.
    const block = Math.max(5, Math.ceil(Math.sqrt(w * h / 2800)));
    const cols = Math.ceil(w / block), rows = Math.ceil(h / block);
    let seed = imageSeed();
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1700000 / (width * height)));
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    sheet.width = width;
    sheet.height = height;
    origin = { x: left + w * (0.12 + random() * 0.12), y: top + h * .84 };
    const far = Math.hypot(w, h);
    ink.fillStyle = '#17151b';
    ink.fillRect(left, top, w, h);
    cells = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = left + col * block, y = top + row * block;
        const cw = Math.min(block, left + w - x), ch = Math.min(block, top + h - y);
        const dx = x - origin.x, dy = y - origin.y;
        const curl = .055 * Math.sin(dx / far * 13 + dy / far * 6);
        const order = Math.hypot(dx, dy) / far + curl + random() * .16;
        ink.fillStyle = palette[Math.floor(random() * palette.length)];
        ink.fillRect(x, y, Math.max(1,cw-1), Math.max(1,ch-1));
        cells.push({ x, y, w: cw, h: ch, order });
      }
    }
    cells.sort((a,b) => a.order - b.order);
    stars = [];
    const stride = Math.max(1, Math.ceil(cells.length / 116));
    for (let i = 0; i < cells.length; i += stride) {
      const cell = cells[i];
      stars.push({
        x: cell.x + cell.w / 2, y: cell.y + cell.h / 2,
        arrival: launch + i / cells.length * (lastArrival - launch),
        flight: .09 + random() * .09, bend: (random() - .5) * far * .20,
        color: light[Math.floor(random() * light.length)], size: 1.1 + random() * 1.3
      });
    }
    revealed = 0;
    return true;
  }

  function paint(progress) {
    const count = Math.floor(cells.length * Math.max(0, Math.min(1, (progress - launch) / (lastArrival - launch))));
    while (revealed < count) {
      const cell = cells[revealed++];
      ink.clearRect(cell.x, cell.y, cell.w, cell.h);
    }
    context.clearRect(0, 0, sheet.width, sheet.height);
    context.drawImage(sheet, 0, 0);

    // A small group of sparks leaves one point of light and lands on the wavefront.
    for (const star of stars) {
      const t = (progress - star.arrival) / star.flight + 1;
      if (t <= 0 || t >= 1.23) continue;
      context.fillStyle = context.strokeStyle = star.color;
      if (t < 1) {
        const dx = star.x - origin.x, dy = star.y - origin.y;
        const tail = Math.max(0, t - .055);
        const x = origin.x + dx * t;
        const y = origin.y + dy * t + star.bend * 4 * t * (1-t);
        context.globalAlpha = .5 * Math.min(1, t * 5);
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(origin.x + dx * tail, origin.y + dy * tail + star.bend * 4 * tail * (1-tail));
        context.lineTo(x,y);
        context.stroke();
        context.globalAlpha = .92 * Math.min(1, t * 5);
        context.fillRect(x-1, y-1, star.size, star.size);
      } else {
        const glow = (1.23 - t) / .23;
        context.globalAlpha = .72 * glow;
        context.fillRect(star.x - 3*glow, star.y-.55, 6*glow, 1.1);
        context.fillRect(star.x-.55, star.y - 3*glow, 1.1, 6*glow);
      }
    }
    const strength = Math.min(1, (1-progress) * 5);
    const halo = context.createRadialGradient(origin.x, origin.y, 0, origin.x, origin.y, 16);
    halo.addColorStop(0, '#fff3d4');
    halo.addColorStop(.15, '#f3b284');
    halo.addColorStop(1, 'rgba(255,154,115,0)');
    context.globalAlpha = strength * .76;
    context.fillStyle = halo;
    context.fillRect(origin.x-16, origin.y-16, 32, 32);
    context.globalAlpha = 1;
  }

  function tick(time) {
    frame = 0;
    if (previousTime !== null) elapsed += Math.min(time - previousTime, 100);
    previousTime = time;
    if (elapsed >= duration) { finish(); return; }
    paint(elapsed / duration);
    frame = requestAnimationFrame(tick);
  }

  function schedule() {
    if (finished || !cells.length) return;
    if (suspended || !inView || document.hidden) {
      stopClock();
      canvas.dataset.state = 'paused';
    } else if (!frame) {
      canvas.dataset.state = 'playing';
      frame = requestAnimationFrame(tick);
    }
  }

  function layout() {
    if (finished || !photo.complete) return;
    if (!photo.naturalWidth) { finish('unavailable'); return; }
    if (!prepareSheet()) return;
    paint(elapsed / duration);
    canvas.style.visibility = suspended ? 'hidden' : 'visible';
    photo.style.opacity = originalOpacity;
    schedule();
  }

  function replay() {
    stopClock();
    elapsed = 0;
    cells = [];
    finished = false;
    src = photo.getAttribute('src') || '';
    if (motion.matches || !src) { finish(); return; }
    canvas.style.visibility = 'hidden';
    canvas.dataset.state = 'waiting';
    photo.style.opacity = '0';
    layout();
  }

  function setSuspended(value) {
    suspended = Boolean(value);
    if (!finished && cells.length) canvas.style.visibility = suspended ? 'hidden' : 'visible';
    schedule();
  }

  photo.addEventListener('load', layout);
  photo.addEventListener('error', () => { if (!photo.naturalWidth) finish('unavailable'); });
  new MutationObserver(() => {
    if (src !== photo.getAttribute('src')) replay();
  }).observe(photo, { attributes: true, attributeFilter: ['src'] });
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(stage);
  else window.addEventListener('resize', layout);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      schedule();
    }).observe(stage);
  }
  document.addEventListener('visibilitychange', schedule);
  const updateMotion = () => { if (motion.matches) finish(); };
  if (motion.addEventListener) motion.addEventListener('change', updateMotion);
  else motion.addListener(updateMotion);
  window.photoReveal = { replay, setSuspended };
  replay();
})();
