/* =========================================================
   لوح الكتابة: تتبّع الحرف أو كتابته حرّاً وتقييم الخط
   ========================================================= */
(function () {
  'use strict';
  const FONT = "'Andika', 'Comic Sans MS', 'Arial Rounded MT Bold', Arial, sans-serif";
  const G = 96; // دقة شبكة التقييم

  function layout(W, H) {
    return { size: H * 0.6, base: H * 0.74, top: H * 0.2, mid: H * 0.47, x: W / 2 };
  }

  function drawTemplate(ctx, text, W, H, color, stroke) {
    const l = layout(W, H);
    ctx.save();
    ctx.font = `700 ${l.size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    if (stroke) {
      ctx.setLineDash([l.size * 0.05, l.size * 0.05]);
      ctx.lineWidth = Math.max(2, l.size * 0.015);
      ctx.strokeStyle = stroke;
      ctx.strokeText(text, l.x, l.base);
    }
    ctx.fillStyle = color;
    ctx.fillText(text, l.x, l.base);
    ctx.restore();
  }

  function mask(canvas) {
    const c = document.createElement('canvas'); c.width = G; c.height = G;
    const x = c.getContext('2d');
    x.drawImage(canvas, 0, 0, G, G);
    const d = x.getImageData(0, 0, G, G).data;
    const m = new Uint8Array(G * G);
    for (let i = 0; i < G * G; i++) m[i] = d[i * 4 + 3] > 60 ? 1 : 0;
    return m;
  }
  function dilate(m, r) {
    const o = new Uint8Array(G * G);
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
      if (!m[y * G + x]) continue;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const yy = y + dy, xx = x + dx;
        if (yy >= 0 && yy < G && xx >= 0 && xx < G) o[yy * G + xx] = 1;
      }
    }
    return o;
  }
  const count = m => { let n = 0; for (let i = 0; i < m.length; i++) n += m[i]; return n; };
  const inter = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) n += a[i] & b[i]; return n; };
  function bbox(m) {
    let x0 = G, y0 = G, x1 = -1, y1 = -1;
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) if (m[y * G + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return x1 < 0 ? null : { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
  // يقص الشكل ويضعه في المنتصف بحجم موحد (للكتابة الحرة)
  function normalize(m) {
    const b = bbox(m); if (!b) return m;
    const box = 70, s = box / Math.max(b.w, b.h);
    const o = new Uint8Array(G * G);
    const ox = (G - b.w * s) / 2, oy = (G - b.h * s) / 2;
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
      const sx = Math.floor((x - ox) / s) + b.x0, sy = Math.floor((y - oy) / s) + b.y0;
      if (sx >= b.x0 && sx <= b.x1 && sy >= b.y0 && sy <= b.y1 && m[sy * G + sx]) o[y * G + x] = 1;
    }
    return o;
  }
  const clamp = v => Math.max(0, Math.min(1, v));

  /**
   * ينشئ لوح كتابة
   * @param {string} text الحرف
   * @param {boolean} guide هل يظهر الحرف المرشد
   */
  function create(text, guide) {
    const wrap = document.createElement('div');
    wrap.className = 'writer' + (guide ? ' guided' : '');
    const bg = document.createElement('canvas'), fg = document.createElement('canvas');
    bg.className = 'w-bg'; fg.className = 'w-fg';
    wrap.append(bg, fg);
    let W = 0, H = 0, dpr = 1, drawing = false, strokes = 0, last = null, inked = false;
    const fctx = fg.getContext('2d'), bctx = bg.getContext('2d');

    function paintBg() {
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bctx.clearRect(0, 0, W, H);
      const l = layout(W, H);
      // سطور الكتابة الأربعة
      const lines = [[l.top, '#c7d2fe', []], [l.mid, '#e0e7ff', [8, 8]], [l.base, '#f87171', []], [l.base + l.size * 0.25, '#e0e7ff', [8, 8]]];
      for (const [y, c, dash] of lines) {
        bctx.beginPath(); bctx.setLineDash(dash); bctx.strokeStyle = c; bctx.lineWidth = 2;
        bctx.moveTo(12, y); bctx.lineTo(W - 12, y); bctx.stroke();
      }
      bctx.setLineDash([]);
      if (guide) drawTemplate(bctx, text, W, H, 'rgba(124,92,255,0.16)', 'rgba(124,92,255,0.55)');
    }
    function resize() {
      const r = wrap.getBoundingClientRect();
      if (!r.width) return;
      W = r.width; H = r.height; dpr = Math.min(2, window.devicePixelRatio || 1);
      for (const c of [bg, fg]) { c.width = W * dpr; c.height = H * dpr; }
      fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintBg();
      inked = false; strokes = 0;
    }
    const pos = e => { const r = fg.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const lw = () => layout(W, H).size * 0.11;
    fg.addEventListener('pointerdown', e => {
      e.preventDefault(); fg.setPointerCapture(e.pointerId);
      drawing = true; last = pos(e); strokes++;
      fctx.fillStyle = '#4f46e5'; fctx.beginPath(); fctx.arc(last.x, last.y, lw() / 2, 0, Math.PI * 2); fctx.fill();
      inked = true; wrap.dispatchEvent(new Event('ink'));
    });
    fg.addEventListener('pointermove', e => {
      if (!drawing) return; e.preventDefault();
      const p = pos(e);
      fctx.strokeStyle = '#4f46e5'; fctx.lineWidth = lw(); fctx.lineCap = 'round'; fctx.lineJoin = 'round';
      fctx.beginPath(); fctx.moveTo(last.x, last.y); fctx.lineTo(p.x, p.y); fctx.stroke();
      last = p;
    });
    const up = () => { drawing = false; };
    fg.addEventListener('pointerup', up); fg.addEventListener('pointercancel', up); fg.addEventListener('pointerleave', up);

    const api = {
      el: wrap,
      mount() {
        const go = () => requestAnimationFrame(resize);
        if (document.fonts && document.fonts.load) document.fonts.load(`700 40px Andika`).then(go, go); else go();
        api._ro = new ResizeObserver(() => { if (!inked) resize(); });
        api._ro.observe(wrap);
      },
      clear() { fctx.clearRect(0, 0, W, H); inked = false; strokes = 0; },
      isEmpty() { return !inked; },
      showAnswer() { drawTemplate(fctx, text, W, H, 'rgba(16,185,129,0.35)'); },
      score() {
        if (!inked || !W || !H) return 0;
        const t = document.createElement('canvas'); t.width = W; t.height = H;
        drawTemplate(t.getContext('2d'), text, W, H, '#000');
        let T = mask(t), U = mask(fg);
        if (!count(U)) return 0;
        if (guide) {
          const cov = inter(T, dilate(U, 3)) / Math.max(1, count(T));
          const prec = inter(U, dilate(T, 4)) / Math.max(1, count(U));
          return clamp(clamp((cov - 0.25) / 0.5) * 0.6 + clamp((prec - 0.45) / 0.4) * 0.4);
        }
        const bt = bbox(T), bu = bbox(U);
        T = normalize(T); U = normalize(U);
        const cov = inter(T, dilate(U, 4)) / Math.max(1, count(T));
        const prec = inter(U, dilate(T, 5)) / Math.max(1, count(U));
        let f = (2 * cov * prec) / Math.max(0.001, cov + prec);
        // نسبة الطول للعرض
        const ar1 = bt.w / bt.h, ar2 = bu.w / bu.h;
        const ratio = Math.max(ar1, ar2) / Math.min(ar1, ar2);
        if (ratio > 1.9) f *= 0.75;
        return clamp((f - 0.42) / 0.4);
      },
      destroy() { if (api._ro) api._ro.disconnect(); },
    };
    return api;
  }

  window.Writer = { create };
})();
