/* =========================================================
   المعلم خالد — التطبيق
   ========================================================= */
(function () {
  'use strict';
  const D = window.DATA, S = window.Store, SP = window.Speech;
  const app = document.getElementById('app');

  /* =================== أدوات عامة =================== */
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'style') el.style.cssText = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat(5)) { if (c == null || c === false) continue; el.append(c.nodeType ? c : document.createTextNode(String(c))); }
    return el;
  }
  const en = (t, cls) => h('span', { class: 'en' + (cls ? ' ' + cls : '') }, t);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rnd = n => Math.floor(Math.random() * n);
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[rnd(a.length)];
  const sample = (a, n) => shuffle(a).slice(0, n);
  const pct = v => v == null ? '—' : Math.round(v * 100) + '%';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clone = o => JSON.parse(JSON.stringify(o));
  const fmtTime = sec => { const m = Math.round(sec / 60); return m < 60 ? `${m} دقيقة` : `${Math.floor(m / 60)} ساعة ${m % 60} دقيقة`; };
  function wsample(arr, n, wf) {
    const pool = arr.map(x => ({ x, w: Math.max(0.05, wf(x)) })), out = [];
    while (out.length < n && pool.length) {
      const tot = pool.reduce((s, p) => s + p.w, 0); let r = Math.random() * tot, i = 0;
      while (i < pool.length - 1 && (r -= pool[i].w) > 0) i++;
      out.push(pool.splice(i, 1)[0].x);
    }
    return out;
  }
  // يكرر العناصر عند الحاجة للوصول للعدد المطلوب
  function takeN(arr, n, wf) { let out = []; while (out.length < n && arr.length) out = out.concat(wsample(arr, Math.min(n - out.length, arr.length), wf)); return out; }

  function toast(msg, ms = 2200) {
    const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms);
  }
  function modal(content, { closable = true } = {}) {
    const bg = h('div', { class: 'modal-bg' }), box = h('div', { class: 'modal' }, content);
    bg.append(box); document.body.append(bg);
    const close = () => bg.remove();
    if (closable) bg.addEventListener('click', e => { if (e.target === bg) close(); });
    return { close, box };
  }
  function confirmBox(text, yes = 'نعم', no = 'إلغاء') {
    return new Promise(res => {
      const m = modal([h('p', { style: 'font-size:1.15em;font-weight:700' }, text),
        h('div', { class: 'btn-row' }, h('button', { class: 'btn', onclick: () => { m.close(); res(true); } }, yes), h('button', { class: 'btn ghost', onclick: () => { m.close(); res(false); } }, no))], { closable: false });
    });
  }

  /* ---------- احتفال ---------- */
  function confetti(ms = 2600) {
    const c = document.getElementById('confetti'), x = c.getContext('2d');
    c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio; x.scale(devicePixelRatio, devicePixelRatio);
    const cols = ['#6d4aff', '#38bdf8', '#fbbf24', '#10b981', '#fb7185', '#a78bfa'];
    const ps = Array.from({ length: 160 }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6 + 4, c: pick(cols), a: Math.random() * 6, va: (Math.random() - .5) * .3, s: Math.random() > .5 }));
    const t0 = performance.now();
    (function fr(t) {
      x.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of ps) {
        p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va;
        x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c;
        if (p.s) x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); else { x.beginPath(); x.arc(0, 0, p.r / 2.4, 0, 7); x.fill(); }
        x.restore();
      }
      if (t - t0 < ms) requestAnimationFrame(fr); else x.clearRect(0, 0, innerWidth, innerHeight);
    })(t0);
  }
  function starFly(fromEl, n = 1) {
    const target = document.querySelector('[data-stars]');
    const r = fromEl ? fromEl.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    const tr = target ? target.getBoundingClientRect() : { left: 30, top: 20 };
    for (let i = 0; i < Math.min(n, 5); i++) {
      const s = h('div', { class: 'star-fly' }, '⭐');
      const x0 = r.left + r.width / 2 - 16, y0 = r.top + r.height / 2 - 16;
      s.style.left = x0 + 'px'; s.style.top = y0 + 'px';
      s.style.setProperty('--tx', (tr.left - x0) + 'px'); s.style.setProperty('--ty', (tr.top - y0) + 'px');
      s.style.animationDelay = (i * 0.12) + 's';
      document.body.append(s); setTimeout(() => s.remove(), 1400 + i * 120);
    }
    SFX.star();
  }

  /* ---------- المعلم خالد (البومة) ---------- */
  const OWL = `<svg class="owl" viewBox="0 0 120 132" aria-hidden="true">
    <ellipse cx="60" cy="127" rx="30" ry="4.5" fill="rgba(30,27,75,.13)"/>
    <g class="body-g">
      <path class="wing-l" d="M26 72 C8 84 10 110 30 115 C27 99 31 85 36 76Z" fill="#5b3df0"/>
      <path class="wing-r" d="M94 72 C112 84 110 110 90 115 C93 99 89 85 84 76Z" fill="#5b3df0"/>
      <path d="M30 42 L25 19 L47 33Z" fill="#7c5cff"/><path d="M90 42 L95 19 L73 33Z" fill="#7c5cff"/>
      <path d="M60 30 C30 30 21 55 21 79 C21 105 38 121 60 121 C82 121 99 105 99 79 C99 55 90 30 60 30Z" fill="#7c5cff"/>
      <ellipse cx="60" cy="94" rx="25" ry="24" fill="#f1ecff"/>
      <path d="M49 88 q5.5 5 11 0 q5.5 5 11 0 M45 99 q7.5 6 15 0 q7.5 6 15 0" stroke="#d9ceff" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <circle cx="44" cy="61" r="15.5" fill="#fff"/><circle cx="76" cy="61" r="15.5" fill="#fff"/>
      <circle class="pupil" cx="46" cy="62" r="7.5" fill="#1e1b4b"/><circle class="pupil" cx="74" cy="62" r="7.5" fill="#1e1b4b"/>
      <circle cx="48.5" cy="58.5" r="2.4" fill="#fff"/><circle cx="76.5" cy="58.5" r="2.4" fill="#fff"/>
      <ellipse class="eyelid" cx="44" cy="61" rx="16.5" ry="16.5" fill="#7c5cff"/><ellipse class="eyelid" cx="76" cy="61" rx="16.5" ry="16.5" fill="#7c5cff"/>
      <circle cx="33" cy="76" r="4.5" fill="#ff9fb8" opacity=".75"/><circle cx="87" cy="76" r="4.5" fill="#ff9fb8" opacity=".75"/>
      <path d="M52.5 71 L67.5 71 L60 79Z" fill="#ffb020"/>
      <path class="beak-low" d="M55 78 L65 78 L60 83Z" fill="#f08c00"/>
      <path d="M48 119 l-4 6 M48 119 l0 7 M48 119 l4 6 M72 119 l-4 6 M72 119 l0 7 M72 119 l4 6" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/>
      <path d="M33 27 L60 15 L87 27 L60 39Z" fill="#1e1b4b"/>
      <path d="M43 31 L43 39 Q60 47 77 39 L77 31 L60 39Z" fill="#312e81"/>
      <g class="tassel"><path d="M84 27 L84 41" stroke="#fbbf24" stroke-width="2.6"/><circle cx="84" cy="43" r="3.8" fill="#fbbf24"/></g>
    </g></svg>`;
  const owl = (cls = '') => h('div', { class: 'owl-wrap ' + cls, html: OWL });
  function mood(m) {
    document.querySelectorAll('.owl').forEach(o => { o.classList.remove('happy', 'think', 'sad'); void o.offsetWidth; if (m) o.classList.add(m); });
    clearTimeout(mood._t); if (m) mood._t = setTimeout(() => document.querySelectorAll('.owl').forEach(o => o.classList.remove(m)), 1800);
  }
  SP.onTalk(on => document.body.classList.toggle('talking', on));

  /* =================== المحتوى =================== */
  const LET = Object.fromEntries(D.letters.map(l => [l.up, l]));
  const PAT = Object.fromEntries(D.patterns.map(p => [p.id, p]));
  const SEN = Object.fromEntries(D.sentences.map(s => [s.id, s]));
  const student = () => D.students.find(s => s.id === S.state.student);
  function resolveS(sn) {
    const st = student();
    return { id: sn.id, emoji: sn.emoji, en: sn.en.replace('{name}', st.en), ar: sn.ar.replace('{nameAr}', st.name), mean: sn.mean.replace('{nameAr}', st.name), ignore: sn.en.includes('{name}') ? [st.en] : [] };
  }
  const allWords = () => {
    const m = new Map();
    D.letters.forEach(l => { m.set(l.word.en.toLowerCase(), l.word); l.words.forEach(w => m.set(w.en, w)); });
    D.patterns.forEach(p => p.words.forEach(w => m.set(w.en, w)));
    return [...m.values()];
  };
  const WORDS = allWords();

  function ranges(word, pats) {
    const lw = word.toLowerCase();
    for (const p of pats) {
      if (p.includes('_')) { const m = lw.match(new RegExp(p[0] + '[^aeiou]e$')); if (m) return [[m.index, 1], [lw.length - 1, 1]]; continue; }
      const i = lw.indexOf(p); if (i >= 0) return [[i, p.length]];
    }
    return [];
  }
  // كلمة مع تلوين النمط
  function hlWord(word, pats, cls = 'hl') {
    const rs = pats ? ranges(word, pats) : [];
    const span = h('span', { class: 'en' });
    let i = 0;
    while (i < word.length) {
      const r = rs.find(r => r[0] === i);
      if (r) { span.append(h('span', { class: cls }, word.substr(i, r[1]))); i += r[1]; }
      else { span.append(word[i]); i++; }
    }
    return span;
  }
  function hlLetter(word, L) {
    const span = h('span', { class: 'en' });
    for (const ch of word) span.append(ch.toLowerCase() === L.low ? h('span', { class: 'hl' }, ch) : ch);
    return span;
  }
  // ثلاثة أسطر: الكلمة/الجملة، النطق، المعنى
  function tri(l1, ar, mean, opts = {}) {
    const showTr = opts.forceTr || S.settings.showTr;
    const box = h('div', { class: 'tri' },
      h('div', { class: 'l1' }, l1),
      h('div', { class: 'l2' }, h('span', { class: 'lbl-mini' }, 'النطق:'), ar),
      h('div', { class: 'l3' + (showTr ? '' : ' hidden') }, h('span', { class: 'lbl-mini' }, 'المعنى:'), mean));
    if (!showTr) box.append(h('button', { class: 'btn ghost', style: 'min-height:40px;font-size:.85em;margin-top:6px', onclick: e => { box.querySelector('.l3').classList.remove('hidden'); e.target.remove(); } }, '👁️ أظهر المعنى'));
    return box;
  }
  // جملة بكلمات يمكن لمسها لمعرفة معناها
  function tapSentence(text, cls = '') {
    const box = h('div', { class: 'words-marked ' + cls });
    text.split(/\s+/).forEach(w => {
      const key = w.toLowerCase().replace(/[^a-z']/g, '');
      const sp = h('span', { class: D.glossary[key] ? 'tap' : '' }, w);
      if (D.glossary[key]) sp.addEventListener('click', e => { e.stopPropagation(); gloss(sp, key); });
      box.append(sp);
    });
    return box;
  }
  function gloss(el, key) {
    document.querySelectorAll('.gloss').forEach(g => g.remove());
    const [ar, mean] = D.glossary[key];
    const g = h('div', { class: 'gloss' }, h('b', null, key), h('div', { style: 'color:var(--violet);font-weight:700' }, ar), h('div', null, mean));
    document.body.append(g);
    const r = el.getBoundingClientRect();
    g.style.left = Math.max(8, Math.min(innerWidth - g.offsetWidth - 8, r.left + r.width / 2 - g.offsetWidth / 2)) + 'px';
    g.style.top = Math.max(8, r.top - g.offsetHeight - 10) + 'px';
    SP.word(key);
    setTimeout(() => document.addEventListener('click', () => g.remove(), { once: true }), 50);
  }
  const speakBtn = (fn, sm) => h('button', { class: 'speak-btn' + (sm ? ' sm' : ''), 'aria-label': 'استمع', onclick: e => { e.stopPropagation(); SFX.click(); fn(); } }, '🔊');

  /* =================== محرّك الأنشطة =================== */
  const SKILL_OF = {
    meetLetter: null, watchLetter: null, patternIntro: null, watchWords: null, watchSentence: null, sentenceShow: null,
    speakLetter: 'speak', speakWord: 'speak', readSentence: 'speak',
    trace: 'write', freeWrite: 'write', spell: 'write', typeWord: 'write', dictation: 'write',
    pickLetter: 'listen', pickSoundLetter: 'listen', pickHeardWord: 'listen', pickHeardSentence: 'listen',
    pickPicture: 'read', pickWordForPic: 'read', meaning: 'read', fillPattern: 'read', cSound: 'read', order: 'read',
  };
  const praiseEn = ['Great job!', 'Excellent!', 'Awesome!', 'Well done!', 'Perfect!', 'Amazing!'];
  let praiseTurn = 0;

  function makeUI(body, foot, tutorBox, mode) {
    const bubbleSlot = tutorBox.querySelector('.bubble-slot');
    const ui = {
      mode, body, foot,
      gen: 0,
      alive(g) { return g === ui.gen; },
      clear() { ui.gen++; body.innerHTML = ''; foot.querySelectorAll('.btn').forEach(b => b.remove()); },
      title(t, kind) { body.append(h('div', { class: 'p-title' }, kind ? h('span', { class: 'kind' }, kind) : null, t)); },
      say(text, cls = '') { bubbleSlot.innerHTML = ''; if (text) bubbleSlot.append(h('div', { class: 'bubble ' + cls }, text)); },
      next(label = 'متابعة ←', cls = 'green') {
        return new Promise(res => {
          foot.querySelectorAll('.btn').forEach(b => b.remove());
          const b = h('button', { class: 'btn big ' + cls, onclick: () => { SFX.click(); b.remove(); ui.gen++; SP.stop(); res(); } }, label);
          foot.append(b);
        });
      },
      good(el, msg) {
        SFX.correct(); mood('happy');
        const t = msg || pick(D.phrases.praise);
        ui.say(t, 'good');
        if (el) starFly(el);
        S.addStars(1); updStars();
        praiseTurn++;
        if (praiseTurn % 2 === 0 && S.settings.arVoice) SP.ar('praise-' + D.phrases.praise.indexOf(t), t);
        else SP.sentence(pick(praiseEn));
      },
      bad(msg) {
        SFX.wrong(); mood('sad');
        const t = msg || pick(D.phrases.retry);
        ui.say(t, 'bad');
      },
      async intro(key) {
        if (!S.settings.arVoice || ui._seen.has(key)) return;
        ui._seen.add(key);
        await SP.ar('step-' + key, D.phrases.stepIntro[key]);
      },
      _seen: new Set(),
    };
    return ui;
  }
  function updStars() { document.querySelectorAll('[data-stars]').forEach(e => e.textContent = '⭐ ' + S.state.stars); }

  // اختيار من متعدد
  function choose(ui, opts, { cls = '', two = false } = {}) {
    return new Promise(res => {
      const grid = h('div', { class: 'options' + (two ? ' two' : '') });
      let tries = 0, done = false;
      opts.forEach(o => {
        const b = h('button', { class: 'opt ' + cls }, o.content);
        b.addEventListener('click', () => {
          if (done) return;
          if (o.onTap) o.onTap();
          tries++;
          if (o.correct) {
            done = true; b.classList.add('right');
            grid.querySelectorAll('.opt').forEach(x => { if (x !== b) x.classList.add('dim'); });
            ui.good(b);
            res(tries === 1 ? 1 : 0);
          } else {
            b.classList.add('wrong');
            if (ui.mode === 'lesson') { ui.bad(); setTimeout(() => b.classList.remove('wrong'), 500); b.disabled = true; }
            else {
              done = true; ui.bad('الإجابة الصحيحة باللون الأخضر 👍');
              grid.querySelectorAll('.opt').forEach((x, i) => { if (opts[i].correct) x.classList.add('right'); else if (x !== b) x.classList.add('dim'); });
              res(0);
            }
          }
        });
        grid.append(b);
      });
      ui.body.append(grid);
    });
  }

  // مهمة النطق بالمايكروفون
  function speakTask(ui, { model, match, maxTries = 3, marksEl }) {
    return new Promise(async resolve => {
      const area = h('div', { class: 'mic-area' });
      const hint = h('div', { class: 'mic-hint' }, 'اضغط على المايكروفون 🎤 ثم انطق بصوت واضح');
      const heard = h('div', { class: 'heard hidden' });
      ui.body.append(area);
      const finishNull = () => resolve(null);
      if (!SP.sttSupported || SP.sttBlocked) {
        area.append(h('div', { class: 'mic-hint' }, 'استمع ثم كرّر بصوت عالٍ 🗣️'), h('button', { class: 'btn sun', onclick: () => { SFX.click(); finishNull(); } }, 'قلتها ✓'));
        await model();
        return;
      }
      let tries = 0, silent = 0, busy = false, best = 0;
      const mic = h('button', { class: 'mic', 'aria-label': 'ابدأ التسجيل' }, '🎤');
      area.append(mic, hint, heard);
      mic.addEventListener('click', async () => {
        if (busy) return; busy = true;
        mic.classList.add('rec'); hint.textContent = 'أنا أسمعك... انطق الآن 👂';
        const r = await SP.listen({ maxMs: marksEl ? 9000 : 5500 });
        mic.classList.remove('rec'); busy = false;
        if (!r.alts.length) {
          if (r.error === 'not-allowed' || r.error === 'service-not-allowed' || r.error === 'unsupported') {
            hint.textContent = 'المايكروفون غير مسموح — استمع وكرّر بصوت عالٍ';
            mic.remove(); area.append(h('button', { class: 'btn sun', onclick: finishNull }, 'قلتها ✓'));
            return;
          }
          silent++;
          hint.textContent = 'لم أسمعك جيداً، اقترب من الجهاز واضغط مرة أخرى 😊';
          if (silent >= 2 && !area.querySelector('.skip')) area.append(h('button', { class: 'btn ghost skip', style: 'min-height:44px;font-size:.85em', onclick: finishNull }, 'المايكروفون لا يعمل؟ تخطَّ'));
          return;
        }
        tries++;
        const m = match(r.alts);
        best = Math.max(best, m.score);
        heard.classList.remove('hidden'); heard.textContent = 'سمعتك تقول: ' + (m.heard || r.alts[0]);
        if (marksEl && m.marks) [...marksEl.children].forEach((sp, i) => { sp.classList.remove('ok', 'no'); sp.classList.add(m.marks[i] ? 'ok' : 'no'); });
        if (m.score >= 0.8) {
          mic.disabled = true; hint.textContent = '';
          ui.good(mic, tries === 1 ? 'نطق ممتاز! 🌟' : null);
          resolve([1, 0.8, 0.6][tries - 1] || 0.6);
        } else if (tries >= maxTries) {
          mic.disabled = true; ui.bad('لا بأس! استمع للنطق الصحيح، وستتقنه بالتدريب 💪');
          await sleep(600); await model();
          resolve(best >= 0.5 ? 0.3 : 0);
        } else {
          ui.bad(marksEl ? 'الكلمات البرتقالية تحتاج تحسيناً، استمع وحاول مرة أخرى' : null);
          hint.textContent = `المحاولة ${tries + 1} من ${maxTries} — استمع ثم اضغط المايكروفون`;
          await sleep(500); await model();
        }
      });
      await model();
    });
  }

  // بلاط (تهجئة الكلمة أو ترتيب الجملة)
  function tilesTask(ui, { pieces, answer, words }) {
    return new Promise(resolve => {
      const slotsBox = words ? h('div', { class: 'answer-line' }) : h('div', { class: 'slots' });
      const tilesBox = h('div', { class: 'tiles' });
      ui.body.append(slotsBox, tilesBox);
      let placed = [], tries = 0;
      const slots = words ? null : answer.map(() => { const s = h('div', { class: 'slot' }); slotsBox.append(s); return s; });
      const tileEls = shuffle(pieces.map((p, i) => ({ p, i }))).map(({ p, i }) => {
        const t = h('button', { class: 'tile' + (words ? ' word' : '') }, p);
        t.addEventListener('click', () => {
          if (t.classList.contains('used') || placed.length >= answer.length) return;
          SFX.pop(); t.classList.add('used'); placed.push({ p, t });
          render(); if (placed.length === answer.length) check();
        });
        tilesBox.append(t); return t;
      });
      function render() {
        if (words) {
          slotsBox.innerHTML = '';
          placed.forEach((x, k) => slotsBox.append(h('button', { class: 'tile word filled', onclick: () => remove(k) }, x.p)));
        } else slots.forEach((s, k) => { s.textContent = placed[k] ? placed[k].p : ''; s.className = 'slot' + (placed[k] ? ' filled' : ''); s.onclick = placed[k] ? () => remove(k) : null; });
      }
      function remove(k) { if (k >= placed.length) return; placed[k].t.classList.remove('used'); placed.splice(k, 1); render(); }
      function check() {
        tries++;
        const ok = placed.map(x => x.p.toLowerCase()).join(' ') === answer.map(a => a.toLowerCase()).join(' ');
        if (ok) {
          if (!words) slots.forEach(s => s.classList.add('ok'));
          tileEls.forEach(t => t.disabled = true);
          ui.good(slotsBox);
          resolve(tries === 1 ? 1 : 0.5);
        } else if (ui.mode === 'lesson' && tries < 3) {
          ui.bad('قريب! رتّبها مرة أخرى');
          slotsBox.classList.add('shake'); setTimeout(() => { slotsBox.classList.remove('shake'); placed.forEach(x => x.t.classList.remove('used')); placed = []; render(); }, 600);
        } else {
          ui.bad('هذا هو الترتيب الصحيح 👇');
          slotsBox.innerHTML = ''; slotsBox.className = words ? 'answer-line' : 'slots';
          answer.forEach(a => slotsBox.append(h('div', { class: (words ? 'tile word' : 'slot') + ' filled ok' }, a)));
          tileEls.forEach(t => t.disabled = true);
          resolve(0);
        }
      }
    });
  }

  // كتابة بلوحة المفاتيح
  function typeTask(ui, { answer, sentence }) {
    return new Promise(resolve => {
      const inp = h('input', { class: 'type-in', type: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', placeholder: sentence ? 'اكتب الجملة هنا' : 'اكتب الكلمة هنا', dir: 'ltr' });
      const out = h('div', { class: 'diff' });
      const btn = h('button', { class: 'btn', style: 'display:flex;margin:6px auto' }, 'تحقّق ✓');
      ui.body.append(inp, btn, out);
      setTimeout(() => inp.focus(), 300);
      const check = () => {
        const v = inp.value.trim(); if (!v) { inp.focus(); return; }
        btn.disabled = true; inp.disabled = true;
        const tw = SP.norm(answer), vw = SP.norm(v);
        let score;
        if (!sentence) {
          const a = tw.join(''), b = vw.join('');
          const d = levD(a, b);
          score = a === b ? 1 : d === 1 && a.length > 3 ? 0.5 : 0;
        } else {
          const ok = tw.map((w, i) => vw.includes(w) && (vw[i] === w || Math.abs(vw.indexOf(w) - i) <= 1));
          score = ok.filter(Boolean).length / tw.length;
          out.innerHTML = answer.split(/\s+/).map((w, i) => `<span class="${ok[i] ? 'ok' : 'no'}">${esc(w)}</span>`).join(' ');
        }
        if (score >= 0.99) ui.good(inp);
        else {
          ui.bad(score >= 0.5 ? 'قريب جداً! انظر للكتابة الصحيحة' : 'هذه هي الكتابة الصحيحة 👇');
          if (!sentence) out.innerHTML = `<span class="ok">${esc(answer)}</span>`;
        }
        resolve(score);
      };
      btn.addEventListener('click', check);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
    });
  }
  function levD(a, b) { const m = a.length, n = b.length; const d = Array.from({ length: m + 1 }, (_, i) => [i]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }

  // لوح الكتابة اليدوية
  function writeTask(ui, text, guide) {
    return new Promise(resolve => {
      const w = Writer.create(text, guide);
      const tools = h('div', { class: 'w-tools' });
      const clr = h('button', { class: 'btn ghost' }, '🧽 امسح');
      const ok = h('button', { class: 'btn', disabled: true }, 'تحقّق ✓');
      tools.append(clr, ok);
      ui.body.append(w.el, tools);
      w.mount();
      w.el.addEventListener('ink', () => ok.disabled = false);
      let tries = 0;
      clr.onclick = () => { w.clear(); ok.disabled = true; };
      ok.onclick = () => {
        tries++;
        const sc = w.score();
        if (sc >= 0.6) {
          ok.disabled = true; clr.disabled = true;
          ui.good(w.el, sc > 0.85 ? 'خط جميل جداً! ✍️' : 'أحسنت الكتابة! ✍️');
          resolve(tries === 1 ? Math.max(0.8, sc) : 0.7);
        } else if (tries < 2) {
          ui.bad(guide ? 'امشِ فوق الخط المنقّط بالضبط، وحاول مرة أخرى' : 'حاول أن تكتبه أوضح وأكبر قليلاً');
          w.showAnswer(); setTimeout(() => { w.clear(); ok.disabled = true; }, 1400);
        } else {
          ok.disabled = true; clr.disabled = true;
          ui.bad('لا بأس، هكذا يُكتب الحرف 👆 سنتدرب عليه أكثر');
          w.showAnswer();
          resolve(Math.min(0.5, sc));
        }
      };
    });
  }

  /* ---------- الأنشطة ---------- */
  const ACT = {
    /* ===== المرحلة الأولى ===== */
    async meetLetter(a, ui) {
      const L = a.L;
      ui.title('تعرّف على الحرف', 'حرف جديد');
      const hero = h('div', { class: 'letter-hero a-drop' }, h('span', { class: 'up' }, L.up), h('span', { class: 'lo' }, L.low));
      const g = h('div', { class: 'info-grid' },
        h('div', { class: 'info' }, speakBtn(() => SP.letterName(L)), h('div', null, h('div', { class: 't' }, 'اسم الحرف'), h('div', { class: 'v' }, L.nameAr))),
        h('div', { class: 'info' }, speakBtn(() => SP.letterSound(L)), h('div', null, h('div', { class: 't' }, 'صوت الحرف في الكلمات'), h('div', { class: 'v' }, L.soundAr))));
      const tip = h('div', { class: 'tip' }, h('span', null, '💡'), h('div', null, h('b', null, 'طريقة النطق: '), L.tip), speakBtn(() => SP.ar('tip-' + L.low, L.tip), true));
      ui.body.append(hero, g, tip);
      ui.say(`هذا حرف ${L.nameAr}، اضغط 🔊 لتسمعه`);
      const g0 = ui.gen;
      (async () => {
        await ui.intro('meet'); if (!ui.alive(g0)) return;
        await SP.letterName(L); await sleep(300); if (!ui.alive(g0)) return;
        await SP.letterName(L); await sleep(350); if (!ui.alive(g0)) return;
        await SP.letterSound(L); if (!ui.alive(g0)) return;
        if (S.settings.arVoice && /ليس في العربية|لا تُكرّر|مثل الجيم المصرية/.test(L.tip)) { await sleep(300); if (ui.alive(g0)) await SP.ar('tip-' + L.low, L.tip); }
      })();
      await ui.next();
      return null;
    },
    async watchLetter(a, ui) {
      const L = a.L, w = L.word;
      ui.title('شاهد المقطع', '🎬 فيديو');
      const scene = h('div', { class: 'scene' });
      for (let i = 0; i < 2; i++) scene.append(h('div', { class: 'cloud', style: `top:${18 + i * 26}%;animation-delay:${-i * 8}s` }));
      scene.append(h('div', { class: 'badge-live' }, 'المعلم خالد'));
      const st = h('div', { class: 'stage-in' }); scene.append(st);
      const rep = h('button', { class: 'icon-btn rep', 'aria-label': 'إعادة' }, '🔁');
      scene.append(rep);
      ui.body.append(scene);
      const caption = h('div', { style: 'margin-top:12px' });
      ui.body.append(caption);
      let run = 0;
      async function play() {
        const my = ++run; st.innerHTML = ''; caption.innerHTML = '';
        const big = h('div', { class: 'letter-hero a-drop', style: 'font-size:.75em' }, h('span', { class: 'up' }, L.up), h('span', { class: 'lo' }, L.low));
        st.append(big);
        await SP.letterName(L); if (my !== run) return;
        await sleep(250);
        big.classList.remove('a-drop'); big.classList.add('a-wiggle');
        await SP.letterSound(L); if (my !== run) return;
        st.innerHTML = '';
        const em = h('div', { class: 'big-emoji a-pop' }, w.emoji);
        const line = h('div', { class: 'word-line' });
        st.append(em, line);
        for (const ch of w.en) {
          const sp = h('span', { class: 'fly-in' + (ch.toLowerCase() === L.low ? ' hl' : '') }, ch);
          line.append(sp); SFX.pop(); await sleep(170); if (my !== run) return;
        }
        em.classList.add('a-wiggle');
        await SP.word(w.en); if (my !== run) return;
        caption.append(tri(hlLetter(w.en, L), w.ar, `${w.mean} ${w.emoji}`, { forceTr: true }));
        await sleep(300); await SP.word(w.en);
      }
      rep.onclick = () => { SP.stop(); play(); };
      await ui.intro('watch');
      play();
      ui.say(`${L.up} مثل ${w.en} ${w.emoji}`);
      await ui.next();
      run++;
      return null;
    },
    async speakLetter(a, ui) {
      const L = a.L;
      ui.title('انطق اسم الحرف', '🎤 نطق');
      ui.body.append(h('div', { class: 'prompt-box' }, h('div', { class: 'letter-hero' }, h('span', { class: 'up', style: 'font-size:clamp(90px,20vw,150px)' }, L.up)), h('div', { class: 'subtle' }, ui.mode === 'lesson' ? `يُنطق: ${L.nameAr}` : 'ما اسم هذا الحرف؟')));
      await ui.intro('speak');
      const sc = await speakTask(ui, { model: () => ui.mode === 'lesson' ? SP.letterName(L) : Promise.resolve(), match: alts => SP.matchLetter(L, alts) });
      await ui.next();
      return sc;
    },
    async speakWord(a, ui) {
      const w = a.w;
      ui.title(ui.mode === 'lesson' ? 'اقرأ الكلمة بصوت عالٍ' : 'اقرأ الكلمة', '🎤 نطق');
      const word = a.pats ? hlWord(w.en, a.pats) : a.L ? hlLetter(w.en, a.L) : en(w.en);
      ui.body.append(h('div', { class: 'prompt-box' }, h('div', { class: 'huge' }, w.emoji), h('div', { class: 'tri' }, h('div', { class: 'l1' }, word), ui.mode === 'lesson' ? h('div', { class: 'l2' }, w.ar) : null, ui.mode === 'lesson' && S.settings.showTr ? h('div', { class: 'l3' }, w.mean) : null)));
      await ui.intro('read');
      const sc = await speakTask(ui, { model: () => ui.mode === 'lesson' ? SP.word(w.en) : Promise.resolve(), match: alts => SP.matchText(w.en, alts) });
      if (ui.mode !== 'lesson') { await sleep(200); SP.word(w.en); }
      await ui.next();
      return sc;
    },
    async trace(a, ui) {
      ui.title(a.text === a.text.toUpperCase() ? 'تتبّع الحرف الكبير بإصبعك' : 'تتبّع الحرف الصغير بإصبعك', '✍️ كتابة');
      ui.say('ابدأ من الأعلى وامشِ فوق الخط المنقّط');
      await ui.intro('trace');
      const sc = await writeTask(ui, a.text, true);
      await ui.next();
      return sc;
    },
    async freeWrite(a, ui) {
      const L = a.L, t = a.upper ? L.up : L.low;
      ui.title(`اكتب الحرف ${a.upper ? 'الكبير' : 'الصغير'} الذي تسمعه`, '✍️ كتابة');
      const row = h('div', { style: 'display:flex;justify-content:center;gap:12px;align-items:center;margin-bottom:6px' }, speakBtn(() => SP.letterName(L)), h('span', { class: 'subtle' }, 'استمع ثم اكتب'));
      ui.body.append(row);
      SP.letterName(L);
      const sc = await writeTask(ui, t, false);
      await ui.next();
      return sc;
    },
    async pickLetter(a, ui) {
      const L = a.L;
      ui.title('استمع واختر الحرف', '👂 استماع');
      ui.body.append(h('button', { class: 'listen-big', onclick: () => SP.letterName(L) }, '🔊'));
      await ui.intro('listen');
      SP.letterName(L);
      const useLow = a.low;
      const sc = await choose(ui, a.opts.map(up => ({ content: en(useLow ? LET[up].low : up), correct: up === L.up, onTap: () => SP.letterName(LET[up]) })), { cls: 'letter' });
      await ui.next();
      return sc;
    },
    async pickSoundLetter(a, ui) {
      const L = a.L;
      ui.title('استمع للصوت: أي حرف يبدأ به؟', '👂 استماع');
      ui.body.append(h('button', { class: 'listen-big', onclick: () => SP.word(L.word.en) }, '🔊'));
      SP.word(L.word.en);
      const sc = await choose(ui, a.opts.map(up => ({ content: en(up), correct: up === L.up })), { cls: 'letter' });
      ui.body.append(h('div', { class: 'tri a-fade', style: 'margin-top:12px' }, h('div', { class: 'l1', style: 'font-size:1.6em' }, hlLetter(L.word.en, L)), h('div', { class: 'l3' }, L.word.mean + ' ' + L.word.emoji)));
      await ui.next();
      return sc;
    },
    async pickPicture(a, ui) {
      const w = a.w;
      ui.title('اقرأ الكلمة واختر الصورة المناسبة', '📖 قراءة');
      ui.body.append(h('div', { class: 'prompt-box' }, h('div', { class: 'tri' }, h('div', { class: 'l1' }, a.L ? hlLetter(w.en, a.L) : en(w.en)), ui.mode === 'lesson' ? h('div', { class: 'l2' }, w.ar) : null)));
      await ui.intro('read');
      const sc = await choose(ui, shuffle([w, ...a.others]).map(o => ({ content: o.emoji, correct: o.en === w.en })), { cls: 'pic' });
      SP.word(w.en);
      ui.body.append(h('div', { class: 'tri a-fade', style: 'margin-top:10px' }, h('div', { class: 'l3' }, `${w.en} = ${w.mean}`)));
      await ui.next();
      return sc;
    },
    async pickWordForPic(a, ui) {
      const w = a.w;
      ui.title('ما الكلمة المناسبة للصورة؟', '📖 قراءة');
      ui.body.append(h('div', { class: 'prompt-box' }, h('div', { class: 'huge' }, w.emoji)));
      const sc = await choose(ui, shuffle([w, ...a.others]).map(o => ({ content: en(o.en), correct: o.en === w.en })));
      SP.word(w.en);
      ui.body.append(h('div', { class: 'tri a-fade', style: 'margin-top:10px' }, h('div', { class: 'l2' }, w.ar), h('div', { class: 'l3' }, w.mean)));
      await ui.next();
      return sc;
    },
    async spell(a, ui) {
      const w = a.w, letters = w.en.toLowerCase().split('');
      ui.title('استمع ورتّب الحروف لتكتب الكلمة', '✍️ كتابة');
      ui.body.append(h('div', { class: 'prompt-box', style: 'display:flex;align-items:center;justify-content:center;gap:18px' }, h('div', { class: 'huge' }, w.emoji), speakBtn(() => SP.word(w.en)), ui.mode === 'lesson' && S.settings.showTr ? h('div', { class: 'subtle' }, w.mean) : null));
      SP.word(w.en);
      const extra = sample('abcdefghijklmnoprstuwy'.split('').filter(c => !letters.includes(c)), letters.length > 4 ? 1 : 2);
      const sc = await tilesTask(ui, { pieces: [...letters, ...extra], answer: letters });
      SP.word(w.en);
      await ui.next();
      return sc;
    },
    async meaning(a, ui) {
      ui.title(a.kind === 'sentence' ? 'ما معنى هذه الجملة؟' : 'ما معنى هذه الكلمة؟', '🧠 فهم');
      const top = h('div', { class: 'prompt-box' }, h('div', { style: 'display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap' }, speakBtn(() => a.kind === 'sentence' ? SP.sentence(a.en) : SP.word(a.en)), a.kind === 'sentence' ? tapSentence(a.en) : h('div', { class: 'tri' }, h('div', { class: 'l1' }, en(a.en)))));
      ui.body.append(top);
      await ui.intro('meaning');
      a.kind === 'sentence' ? SP.sentence(a.en) : SP.word(a.en);
      const sc = await choose(ui, shuffle([a.mean, ...a.others]).map(m => ({ content: h('span', null, m), correct: m === a.mean })), { cls: 'sm-text', two: a.kind !== 'sentence' });
      await ui.next();
      return sc;
    },

    /* ===== المرحلة الثانية ===== */
    async patternIntro(a, ui) {
      const p = a.p;
      ui.title(`صوت جديد: ${p.title}`, '🧩 حروف مركبة');
      const scene = h('div', { class: 'scene' });
      scene.append(h('div', { class: 'cloud', style: 'top:15%' }), h('div', { class: 'badge-live' }, 'المعلم خالد'));
      const st = h('div', { class: 'stage-in' }); scene.append(st);
      const rep = h('button', { class: 'icon-btn rep' }, '🔁'); scene.append(rep);
      ui.body.append(scene);
      const info = h('div');
      ui.body.append(info);
      let run = 0;
      async function play() {
        const my = ++run; st.innerHTML = ''; info.innerHTML = '';
        const isMerge = !['c', 'g', 'e'].includes(p.id);
        if (isMerge) {
          const m = h('div', { class: 'merge' });
          const b1 = h('span', { class: 'blk', style: 'transform:translateX(-60px);opacity:0;transition:all .6s cubic-bezier(.3,1.4,.5,1)' }, p.parts[0]);
          const b2 = h('span', { class: 'blk b2', style: 'transform:translateX(60px);opacity:0;transition:all .6s cubic-bezier(.3,1.4,.5,1)' }, p.parts[1]);
          m.append(b1, h('span', { style: 'align-self:center;font-size:.5em;color:#64748b' }, '+'), b2);
          st.append(m);
          await sleep(120); b1.style.cssText += ';transform:none;opacity:1'; b2.style.cssText += ';transform:none;opacity:1'; SFX.pop();
          await sleep(1100); if (my !== run) return;
          m.innerHTML = ''; m.classList.add('joined');
          m.append(h('span', { class: 'blk a-pop' }, p.pattern.join(' / ').replace(/_/g, '‿')));
          for (let i = 0; i < 14; i++) { const s = h('div', { class: 'spark', style: `left:50%;top:45%;--x:${Math.cos(i / 14 * 6.28) * 130}px;--y:${Math.sin(i / 14 * 6.28) * 100}px;background:${pick(['#fbbf24', '#fb7185', '#38bdf8', '#a78bfa'])}` }); scene.append(s); setTimeout(() => s.remove(), 900); }
          SFX.star();
        } else {
          st.append(h('div', { class: 'merge joined' }, h('span', { class: 'blk a-pop' }, p.id === 'e' ? 'a_e' : p.id.toUpperCase())));
        }
        st.append(h('div', { class: 'a-fade', style: 'font-size:2em;font-weight:800;color:#4c1d95;margin-top:10px' }, 'الصوت: ' + p.soundAr));
        info.append(h('div', { class: 'tip', style: 'background:#f5f3ff;border-color:#c4b5fd' }, h('span', null, '📘'), h('div', null, p.rule), speakBtn(() => SP.ar('rule-' + p.id, p.rule), true)),
          h('div', { class: 'tip' }, h('span', null, '💡'), h('div', null, p.tip)));
        await sleep(400); if (my !== run) return;
        if (S.settings.arVoice) await SP.ar('rule-' + p.id, p.rule);
        if (my !== run) return;
        await SP.word(p.words[0].en);
      }
      rep.onclick = () => { SP.stop(); play(); };
      await ui.intro('pattern');
      play();
      await ui.next();
      run++;
      return null;
    },
    async watchWords(a, ui) {
      const p = a.p;
      ui.title(`كلمات فيها ${p.title}`, '🎬 فيديو');
      const scene = h('div', { class: 'scene', style: 'min-height:300px' });
      scene.append(h('div', { class: 'cloud', style: 'top:12%' }), h('div', { class: 'badge-live' }, 'المعلم خالد'));
      const st = h('div', { class: 'stage-in' }); scene.append(st);
      const rep = h('button', { class: 'icon-btn rep' }, '🔁'); scene.append(rep);
      const grid = h('div', { class: 'options', style: 'margin-top:14px' });
      ui.body.append(scene, grid);
      let run = 0;
      p.words.forEach(w => grid.append(h('button', { class: 'opt sm-text', onclick: () => SP.word(w.en) }, h('span', { style: 'font-size:1.8em' }, w.emoji), h('span', { style: 'font-size:1.3em' }, hlWord(w.en, p.pattern)), h('small', { style: 'color:var(--violet)' }, w.ar), S.settings.showTr ? h('small', { class: 'subtle' }, w.mean) : null)));
      async function play() {
        const my = ++run;
        for (const w of p.words) {
          st.innerHTML = '';
          st.append(h('div', { class: 'big-emoji a-pop' }, w.emoji), h('div', { class: 'word-line fly-in' }, hlWord(w.en, p.pattern)), h('div', { class: 'a-fade', style: 'font-weight:700;color:#4c1d95;font-size:1.3em' }, w.ar + (S.settings.showTr ? '  =  ' + w.mean : '')));
          await SP.word(w.en); if (my !== run) return;
          await sleep(500); await SP.word(w.en); if (my !== run) return;
          await sleep(700); if (my !== run) return;
        }
      }
      rep.onclick = () => { SP.stop(); play(); };
      await ui.intro('watch');
      play();
      ui.say('المس أي كلمة لتسمعها مرة أخرى');
      await ui.next();
      run++;
      return null;
    },
    async pickHeardWord(a, ui) {
      const w = a.w;
      ui.title('استمع واختر الكلمة الصحيحة', '👂 استماع');
      ui.body.append(h('button', { class: 'listen-big', onclick: () => SP.word(w.en) }, '🔊'));
      await ui.intro('listen');
      SP.word(w.en);
      const sc = await choose(ui, shuffle([w, ...a.others]).map(o => ({ content: a.pats ? hlWord(o.en, a.pats, 'x') : en(o.en), correct: o.en === w.en })));
      ui.body.append(h('div', { class: 'tri a-fade', style: 'margin-top:10px' }, h('div', { class: 'l3' }, `${w.emoji} ${w.en} = ${w.mean}`)));
      await ui.next();
      return sc;
    },
    async fillPattern(a, ui) {
      const w = a.w;
      ui.title('اختر الحروف الناقصة', '🧩 قراءة');
      const shown = w.en.slice(0, a.at) + '＿' + w.en.slice(a.at + a.seg.length);
      const word = h('div', { class: 'tri' }, h('div', { class: 'l1' }, en(shown)));
      ui.body.append(h('div', { class: 'prompt-box', style: 'display:flex;align-items:center;justify-content:center;gap:16px;flex-wrap:wrap' }, h('div', { class: 'huge' }, w.emoji), word, speakBtn(() => SP.word(w.en))));
      await ui.intro('fill');
      SP.word(w.en);
      const sc = await choose(ui, a.opts.map(o => ({ content: en(o), correct: o === a.seg })), { cls: 'letter' });
      word.querySelector('.l1').innerHTML = ''; word.querySelector('.l1').append(hlWord(w.en, [a.seg]));
      word.append(h('div', { class: 'l2' }, w.ar), h('div', { class: 'l3' }, w.mean));
      SP.word(w.en);
      await ui.next();
      return sc;
    },
    async cSound(a, ui) {
      const w = a.w, L = a.letter;
      ui.title(`كيف يُنطق حرف ${L.toUpperCase()} في هذه الكلمة؟`, '🧩 قراءة');
      const i = w.en.toLowerCase().indexOf(L);
      ui.body.append(h('div', { class: 'prompt-box' }, h('div', { class: 'huge' }, w.emoji), h('div', { class: 'tri' }, h('div', { class: 'l1' }, hlWord(w.en, [w.en.substr(i, 2)])))));
      const sc = await choose(ui, a.opts.map(o => ({ content: h('span', { style: 'font-size:1.6em' }, o), correct: o === a.answer })), { two: true });
      ui.say(`بعد ${L.toUpperCase()} جاء حرف ${w.en[i + 1] || '—'}، لذلك نقرأها: ${a.answer}`, 'good');
      SP.word(w.en);
      await ui.next();
      return sc;
    },
    async typeWord(a, ui) {
      const w = a.w;
      ui.title('استمع واكتب الكلمة', '⌨️ كتابة');
      ui.body.append(h('div', { class: 'prompt-box', style: 'display:flex;align-items:center;justify-content:center;gap:18px' }, h('div', { class: 'huge' }, w.emoji), speakBtn(() => SP.word(w.en)), ui.mode === 'lesson' ? h('div', null, h('div', { style: 'color:var(--violet);font-weight:700' }, w.ar), S.settings.showTr ? h('div', { class: 'subtle' }, w.mean) : null) : null));
      await ui.intro('write');
      SP.word(w.en);
      const sc = await typeTask(ui, { answer: w.en });
      await ui.next();
      return sc;
    },
    async sentenceShow(a, ui) {
      const s = a.s;
      ui.title('اقرأ الجملة وافهم معناها', '💬 جملة');
      const words = tapSentence(s.en);
      if (a.pats) [...words.children].forEach(sp => { const t = sp.textContent; if (ranges(t, a.pats).length) { sp.innerHTML = ''; sp.append(hlWord(t, a.pats)); } });
      ui.body.append(h('div', { class: 'scene', style: 'min-height:220px' }, h('div', { class: 'stage-in' }, h('div', { class: 'big-emoji a-pop', style: 'font-size:90px' }, s.emoji || '💬'))),
        h('div', { class: 'card', style: 'margin-top:12px' }, words, h('div', { class: 'tri', style: 'margin-top:8px' }, h('div', { class: 'l2' }, h('span', { class: 'lbl-mini' }, 'النطق:'), s.ar), h('div', { class: 'l3' }, h('span', { class: 'lbl-mini' }, 'المعنى:'), s.mean)), h('div', { class: 'center', style: 'margin-top:10px' }, speakBtn(() => SP.sentence(s.en)))));
      ui.say('المس أي كلمة لتعرف معناها 👆');
      SP.sentence(s.en);
      await ui.next();
      return null;
    },
    async readSentence(a, ui) {
      const s = a.s;
      ui.title('اقرأ الجملة بصوت عالٍ', '🎤 نطق');
      const marks = h('div', { class: 'words-marked' }, s.en.split(/\s+/).map(w => h('span', null, w)));
      ui.body.append(h('div', { class: 'card' }, h('div', { class: 'center', style: 'font-size:2.6em' }, s.emoji || '💬'), marks, ui.mode === 'lesson' ? h('div', { class: 'tri', style: 'margin-top:8px' }, h('div', { class: 'l2' }, s.ar), S.settings.showTr ? h('div', { class: 'l3' }, s.mean) : null) : null));
      await ui.intro('speak');
      const sc = await speakTask(ui, { model: () => ui.mode === 'lesson' ? SP.sentence(s.en) : Promise.resolve(), match: alts => SP.matchText(s.en, alts, s.ignore || []), marksEl: marks });
      if (ui.mode !== 'lesson') { ui.body.append(h('div', { class: 'tri a-fade' }, h('div', { class: 'l2' }, s.ar), h('div', { class: 'l3' }, s.mean))); SP.sentence(s.en); }
      await ui.next();
      return sc;
    },

    /* ===== المرحلة الثالثة ===== */
    async watchSentence(a, ui) {
      const s = a.s;
      ui.title('شاهد واستمع للجملة', '🎬 فيديو');
      const scene = h('div', { class: 'scene' });
      for (let i = 0; i < 2; i++) scene.append(h('div', { class: 'cloud', style: `top:${14 + i * 22}%;animation-delay:${-i * 9}s` }));
      scene.append(h('div', { class: 'badge-live' }, 'المعلم خالد'));
      const st = h('div', { class: 'stage-in' }); scene.append(st);
      const rep = h('button', { class: 'icon-btn rep' }, '🔁'); scene.append(rep);
      const under = h('div', { class: 'card', style: 'margin-top:12px' });
      ui.body.append(scene, under);
      let run = 0;
      const words = s.en.split(/\s+/);
      async function play() {
        const my = ++run; st.innerHTML = ''; under.innerHTML = '';
        const em = h('div', { class: 'big-emoji a-drop' }, s.emoji); st.append(em);
        const line = h('div', { class: 'words-marked' }); st.append(line);
        await sleep(500);
        for (const w of words) {
          const sp = h('span', { class: 'fly-in now' }, w); line.append(sp);
          const key = w.replace(/[^A-Za-z']/g, '');
          await SP.word(key); if (my !== run) return;
          sp.classList.remove('now'); await sleep(120);
        }
        em.classList.add('a-wiggle');
        await sleep(250);
        [...line.children].forEach(x => x.classList.add('ok'));
        await SP.sentence(s.en); if (my !== run) return;
        under.append(tapSentence(s.en), h('div', { class: 'tri a-fade', style: 'margin-top:8px' }, h('div', { class: 'l2' }, h('span', { class: 'lbl-mini' }, 'النطق:'), s.ar), h('div', { class: 'l3' }, h('span', { class: 'lbl-mini' }, 'المعنى:'), s.mean)));
        ui.say('المس أي كلمة لتعرف معناها 👆');
      }
      rep.onclick = () => { SP.stop(); play(); };
      await ui.intro('watch');
      play();
      await ui.next();
      run++;
      return null;
    },
    async order(a, ui) {
      const s = a.s;
      ui.title('استمع ورتّب الكلمات لتكوين الجملة', '🧩 ترتيب');
      ui.body.append(h('div', { class: 'prompt-box', style: 'display:flex;align-items:center;justify-content:center;gap:16px' }, h('span', { style: 'font-size:3em' }, s.emoji), speakBtn(() => SP.sentence(s.en)), S.settings.showTr && ui.mode === 'lesson' ? h('span', { class: 'subtle' }, s.mean) : null));
      await ui.intro('order');
      SP.sentence(s.en);
      const ws = s.en.split(/\s+/);
      const sc = await tilesTask(ui, { pieces: ws, answer: ws, words: true });
      SP.sentence(s.en);
      await ui.next();
      return sc;
    },
    async dictation(a, ui) {
      const s = a.s;
      ui.title('إملاء: استمع واكتب الجملة', '⌨️ كتابة');
      ui.body.append(h('div', { class: 'prompt-box', style: 'display:flex;align-items:center;justify-content:center;gap:16px' }, h('span', { style: 'font-size:3em' }, s.emoji), speakBtn(() => SP.sentence(s.en)), h('button', { class: 'btn ghost', style: 'min-height:44px;font-size:.85em', onclick: () => SP.words(s.en.split(/\s+/).map(w => w.replace(/[^A-Za-z']/g, '')), 350) }, '🐢 كلمة كلمة')));
      await ui.intro('write');
      SP.sentence(s.en);
      const sc = await typeTask(ui, { answer: s.en, sentence: true });
      ui.body.append(h('div', { class: 'tri a-fade', style: 'margin-top:8px' }, h('div', { class: 'l3' }, s.mean)));
      await ui.next();
      return sc;
    },
    async pickHeardSentence(a, ui) {
      const s = a.s;
      ui.title('استمع واختر الجملة التي سمعتها', '👂 استماع');
      ui.body.append(h('button', { class: 'listen-big', onclick: () => SP.sentence(s.en) }, '🔊'));
      SP.sentence(s.en);
      const sc = await choose(ui, shuffle([s, ...a.others]).map(o => ({ content: h('span', { class: 'en', style: 'font-size:1.05em' }, o.en), correct: o.en === s.en })), { cls: 'sm-text' });
      ui.body.append(h('div', { class: 'tri a-fade', style: 'margin-top:10px' }, h('div', { class: 'l3' }, s.mean)));
      await ui.next();
      return sc;
    },
  };

  /* =================== بناء الدروس والاختبارات =================== */
  const otherLetters = (L, n) => sample(D.letters.filter(x => x.up !== L.up), n);
  const otherWords = (w, n, pool = WORDS) => sample(pool.filter(x => x.en.toLowerCase() !== w.en.toLowerCase() && x.emoji !== w.emoji), n);
  const otherMeanings = (mean, n, pool) => sample([...new Set(pool.filter(m => m !== mean))], n);
  const allMeanings = () => WORDS.map(w => w.mean);
  const id = { L: L => 'L:' + L.up, w: w => 'w:' + w.en.toLowerCase(), p: p => 'p:' + p.id, s: s => 's:' + s.id };

  function fillAct(w, p) {
    if (p.id === 'c' || p.id === 'g') {
      const i = w.en.toLowerCase().indexOf(p.id); const nx = w.en[i + 1] || '';
      const soft = /[eiy]/.test(nx);
      const answer = p.id === 'c' ? (soft ? 'س' : 'ك') : (soft ? 'ج' : 'ق');
      return { t: 'cSound', w, letter: p.id, answer, opts: p.id === 'c' ? ['س', 'ك'] : ['ج', 'ق'], ids: [id.w(w), id.p(p)] };
    }
    let seg, at;
    if (p.id === 'e') { seg = 'e'; at = w.en.length - 1; }
    else { const r = ranges(w.en, p.pattern)[0]; at = r[0]; seg = w.en.substr(r[0], r[1]).toLowerCase(); }
    const pool = p.id === 'e' ? ['a', 'i', 'y'] : p.distract.concat(p.pattern.filter(x => !x.includes('_')));
    const opts = shuffle([seg, ...sample([...new Set(pool.filter(x => x !== seg))], 2)]);
    return { t: 'fillPattern', w, seg, at, opts, ids: [id.w(w), id.p(p)] };
  }

  function lessonActs(u) {
    if (u.stage === 1) {
      const L = LET[u.ref], ws = L.words, o3 = otherLetters(L, 3).map(x => x.up);
      return [
        { t: 'meetLetter', L },
        { t: 'watchLetter', L },
        { t: 'speakLetter', L, ids: [id.L(L)] },
        { t: 'trace', text: L.up, ids: [id.L(L)] },
        { t: 'trace', text: L.low, ids: [id.L(L)] },
        { t: 'pickLetter', L, opts: shuffle([L.up, ...o3]), ids: [id.L(L)] },
        { t: 'pickPicture', L, w: ws[0], others: otherWords(ws[0], 2), ids: [id.w(ws[0])] },
        { t: 'speakWord', L, w: ws[1], ids: [id.w(ws[1])] },
        { t: 'spell', w: ws[2], ids: [id.w(ws[2])] },
        { t: 'meaning', kind: 'word', en: L.word.en, mean: L.word.mean, others: otherMeanings(L.word.mean, 3, allMeanings()), ids: [id.w(L.word)] },
      ];
    }
    if (u.stage === 2) {
      const p = PAT[u.ref], ws = p.words, pats = p.pattern;
      const others = otherWords(ws[0], 2, D.patterns.filter(x => x.id !== p.id).flatMap(x => x.words));
      return [
        { t: 'patternIntro', p },
        { t: 'watchWords', p },
        { t: 'pickHeardWord', w: ws[0], others, pats, ids: [id.w(ws[0]), id.p(p)] },
        fillAct(ws[1], p),
        fillAct(ws[2], p),
        { t: 'speakWord', w: ws[0], pats, ids: [id.w(ws[0]), id.p(p)] },
        { t: 'speakWord', w: ws[3], pats, ids: [id.w(ws[3]), id.p(p)] },
        { t: 'typeWord', w: ws[1], ids: [id.w(ws[1])] },
        { t: 'sentenceShow', s: { ...p.sentence, id: p.id }, pats },
        { t: 'readSentence', s: { ...p.sentence, id: p.id }, ids: [id.p(p)] },
        { t: 'meaning', kind: 'word', en: ws[2].en, mean: ws[2].mean, others: otherMeanings(ws[2].mean, 3, allMeanings()), ids: [id.w(ws[2])] },
      ];
    }
    const s = resolveS(SEN[u.ref]);
    const pool = D.sentences.filter(x => x.id !== s.id).map(resolveS);
    const content = s.en.replace(/[.,!?]/g, '').split(/\s+/).map(w => w.toLowerCase()).filter(w => D.glossary[w] && w.length > 2 && !['the', 'and', 'with', 'this'].includes(w));
    const gw = content.length ? content[content.length - 1] : 'love';
    return [
      { t: 'watchSentence', s },
      { t: 'meaning', kind: 'sentence', en: s.en, mean: s.mean, others: sample(pool, 2).map(x => x.mean), ids: [id.s(s)] },
      { t: 'pickHeardSentence', s, others: sample(pool, 2), ids: [id.s(s)] },
      { t: 'order', s, ids: [id.s(s)] },
      { t: 'readSentence', s, ids: [id.s(s)] },
      { t: 'dictation', s, ids: [id.s(s)] },
      { t: 'meaning', kind: 'word', en: gw, mean: D.glossary[gw][1], others: otherMeanings(D.glossary[gw][1], 3, Object.values(D.glossary).map(g => g[1])), ids: ['w:' + gw] },
    ];
  }

  function quizActs(u) {
    const W = S.weakness;
    const isTest = u.type === 'test';
    if (u.stage === 1) {
      const Ls = isTest ? D.letters : D.stage1Groups.find(g => g.id === u.ref).letters.map(x => LET[x]);
      const wl = L => W(id.L(L));
      const plan = isTest ? { pl: 3, ps: 2, wp: 3, mn: 2, sl: 3, sw: 1, fw: 3, sp: 3 } : { pl: 3, ps: 1, wp: 2, mn: 1, sl: 2, sw: 0, fw: 2, sp: 1 };
      const acts = [];
      takeN(Ls, plan.pl, wl).forEach((L, i) => acts.push({ t: 'pickLetter', L, low: i % 2 === 1, opts: shuffle([L.up, ...otherLetters(L, 3).map(x => x.up)]), ids: [id.L(L)] }));
      takeN(Ls, plan.ps, wl).forEach(L => acts.push({ t: 'pickSoundLetter', L, opts: shuffle([L.up, ...otherLetters(L, 2).map(x => x.up)]), ids: [id.L(L)] }));
      const lw = Ls.flatMap(L => [L.word, ...L.words]);
      takeN(lw, plan.wp, w => W(id.w(w))).forEach(w => acts.push({ t: 'pickWordForPic', w, others: otherWords(w, 2, lw.length > 6 ? lw : WORDS), ids: [id.w(w)] }));
      takeN(lw, plan.mn, w => W(id.w(w))).forEach(w => acts.push({ t: 'meaning', kind: 'word', en: w.en, mean: w.mean, others: otherMeanings(w.mean, 3, allMeanings()), ids: [id.w(w)] }));
      takeN(Ls, plan.sl, wl).forEach(L => acts.push({ t: 'speakLetter', L, ids: [id.L(L)] }));
      takeN(lw, plan.sw, w => W(id.w(w))).forEach(w => acts.push({ t: 'speakWord', w, ids: [id.w(w)] }));
      takeN(Ls, plan.fw, wl).forEach((L, i) => acts.push({ t: 'freeWrite', L, upper: i % 2 === 0, ids: [id.L(L)] }));
      takeN(lw.filter(w => w.en.length <= 5 && /^[a-z]+$/i.test(w.en)), plan.sp, w => W(id.w(w))).forEach(w => acts.push({ t: 'spell', w, ids: [id.w(w)] }));
      return interleave(acts);
    }
    if (u.stage === 2) {
      const Ps = isTest ? D.patterns : D.stage2Groups.find(g => g.id === u.ref).items.map(x => PAT[x]);
      const pw = Ps.flatMap(p => p.words.map(w => ({ w, p })));
      const ww = x => W(id.w(x.w)) + W(id.p(x.p)) / 2;
      const plan = isTest ? { ph: 5, fill: 3, mn: 3, sw: 3, rs: 2, ty: 4 } : { ph: 3, fill: 2, mn: 2, sw: 2, rs: 1, ty: 2 };
      const acts = [];
      const allPW = D.patterns.flatMap(p => p.words);
      takeN(pw, plan.ph, ww).forEach(({ w, p }) => acts.push({ t: 'pickHeardWord', w, others: otherWords(w, 2, allPW), ids: [id.w(w), id.p(p)] }));
      takeN(pw, plan.fill, ww).forEach(({ w, p }) => acts.push(fillAct(w, p)));
      takeN(pw, plan.mn, ww).forEach(({ w }) => acts.push({ t: 'meaning', kind: 'word', en: w.en, mean: w.mean, others: otherMeanings(w.mean, 3, allMeanings()), ids: [id.w(w)] }));
      takeN(pw, plan.sw, ww).forEach(({ w, p }) => acts.push({ t: 'speakWord', w, pats: p.pattern, ids: [id.w(w), id.p(p)] }));
      takeN(Ps, plan.rs, p => W(id.p(p))).forEach(p => acts.push({ t: 'readSentence', s: { ...p.sentence, id: p.id }, ids: [id.p(p)] }));
      takeN(pw, plan.ty, ww).forEach(({ w }) => acts.push({ t: 'typeWord', w, ids: [id.w(w)] }));
      return interleave(acts);
    }
    const Ss = (isTest ? D.sentences : D.stage3Groups.find(g => g.id === u.ref).items.map(x => SEN[x])).map(resolveS);
    const pool = D.sentences.map(resolveS);
    const ws = s => W(id.s(s));
    const plan = isTest ? { ph: 4, mn: 3, or: 1, rs: 4, dc: 4 } : { ph: 2, mn: 2, or: 1, rs: 3, dc: 2 };
    const acts = [];
    takeN(Ss, plan.ph, ws).forEach(s => acts.push({ t: 'pickHeardSentence', s, others: sample(pool.filter(x => x.id !== s.id), 2), ids: [id.s(s)] }));
    takeN(Ss, plan.mn, ws).forEach(s => acts.push({ t: 'meaning', kind: 'sentence', en: s.en, mean: s.mean, others: sample(pool.filter(x => x.id !== s.id), 2).map(x => x.mean), ids: [id.s(s)] }));
    takeN(Ss, plan.or, ws).forEach(s => acts.push({ t: 'order', s, ids: [id.s(s)] }));
    takeN(Ss, plan.rs, ws).forEach(s => acts.push({ t: 'readSentence', s, ids: [id.s(s)] }));
    takeN(Ss, plan.dc, ws).forEach(s => acts.push({ t: 'dictation', s, ids: [id.s(s)] }));
    return interleave(acts);
  }
  // خلط بحيث لا يتكرر نفس النوع متتالياً قدر الإمكان
  function interleave(acts) {
    const a = shuffle(acts);
    for (let i = 1; i < a.length; i++) if (a[i].t === a[i - 1].t) { const j = a.findIndex((x, k) => k > i && x.t !== a[i].t); if (j > 0) [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // تدريب على نقاط الضعف (لا يؤثر على فتح المراحل)
  function practiceActs(stage) {
    const weak = S.weakList(8);
    const acts = [];
    for (const k of weak) {
      const [type, ref] = [k.split(':')[0], k.slice(k.indexOf(':') + 1)];
      if (type === 'L' && LET[ref] && stage === 1) { const L = LET[ref]; acts.push({ t: 'meetLetter', L }, { t: 'speakLetter', L, ids: [k] }, { t: 'trace', text: pick([L.up, L.low]), ids: [k] }); }
      if (type === 'p' && PAT[ref] && stage === 2) { const p = PAT[ref]; acts.push({ t: 'patternIntro', p }, fillAct(pick(p.words), p), { t: 'speakWord', w: pick(p.words), pats: p.pattern, ids: [k] }); }
      if (type === 's' && SEN[ref] && stage === 3) { const s = resolveS(SEN[ref]); acts.push({ t: 'watchSentence', s }, { t: 'readSentence', s, ids: [k] }, { t: 'order', s, ids: [k] }); }
      if (type === 'w') { const w = WORDS.find(x => x.en.toLowerCase() === ref); if (w) acts.push({ t: 'pickWordForPic', w, others: otherWords(w, 2), ids: [k] }, { t: 'typeWord', w, ids: [k] }); }
      if (acts.length >= 12) break;
    }
    if (!acts.length) {
      const u = S.stageUnits(stage).filter(x => x.type === 'lesson'); return lessonActs(pick(u)).slice(2);
    }
    return acts.slice(0, 12);
  }

  /* =================== مشغّل الدروس =================== */
  let tick = null;
  function startTimer() { stopTimer(); tick = setInterval(() => { if (document.visibilityState === 'visible') { S.addTime(15); S.persist(); } }, 15000); }
  function stopTimer() { clearInterval(tick); }

  async function runUnit(key, { practice = false, practiceStage = 1 } = {}) {
    const u = practice ? { key: 'PRACTICE', stage: practiceStage, type: 'practice', label: 'تدريب على نقاط الضعف' } : S.UNIT[key];
    let acts, step = 0, results = [];
    const r = S.state.resume;
    if (!practice && r && r.key === key && r.acts) { acts = r.acts; step = r.step; results = r.results || []; }
    else {
      acts = practice ? practiceActs(practiceStage) : u.type === 'lesson' ? lessonActs(u) : quizActs(u);
      if (!practice) { S.state.resume = { key, acts: clone(acts), step: 0, results: [] }; S.persist(); }
    }
    if (!practice && u.type !== 'lesson' && step === 0) {
      const ok = await quizIntro(u, acts.length);
      if (!ok) { S.state.resume = null; S.persist(); return showStage(u.stage); }
    }
    const mode = u.type === 'lesson' || practice ? 'lesson' : 'quiz';
    app.innerHTML = '';
    const bar = h('i');
    const closeBtn = h('button', { class: 'icon-btn', 'aria-label': 'خروج' }, '✕');
    const top = h('div', { class: 'p-top' }, closeBtn, h('div', { class: 'p-progress' }, bar), h('span', { class: 'pill', 'data-stars': '' }, '⭐ ' + S.state.stars));
    const body = h('div', { class: 'p-body screen-in' });
    const tutorBox = h('div', { class: 'tutor' }, owl(), h('div', { class: 'bubble-slot' }));
    const foot = h('div', { class: 'p-foot' }, tutorBox);
    app.append(h('div', { class: 'player' }, top, body, foot));
    const ui = makeUI(body, foot, tutorBox, mode);
    let aborted = false;
    closeBtn.onclick = async () => {
      SP.stop();
      const leave = await confirmBox(practice ? 'هل تريد إنهاء التدريب؟' : 'سأحفظ مكانك لتكمل لاحقاً من نفس الخطوة. هل تريد الخروج؟', 'نعم، احفظ واخرج', 'أكمل التعلم');
      if (leave) { aborted = true; SP.stop(); stopTimer(); showHome(); }
    };
    startTimer();
    for (; step < acts.length; step++) {
      if (aborted) return;
      bar.style.width = (step / acts.length * 100) + '%';
      ui.clear(); ui.say('');
      body.classList.remove('screen-in'); void body.offsetWidth; body.classList.add('screen-in');
      const a = acts[step];
      let sc = null;
      try { sc = await ACT[a.t](a, ui); } catch (e) { console.error(e); sc = null; }
      if (aborted) return;
      const skill = SKILL_OF[a.t];
      if (skill && sc != null) (a.ids || []).forEach(k => S.stat(k, sc >= 0.75));
      results.push({ skill, score: skill ? sc : null });
      if (!practice) { S.state.resume.step = step + 1; S.state.resume.results = results; }
      S.persist();
    }
    stopTimer();
    bar.style.width = '100%';
    if (!practice) S.state.resume = null;
    finishUnit(u, results, practice);
  }

  function quizIntro(u, n) {
    return new Promise(res => {
      app.innerHTML = '';
      const isTest = u.type === 'test';
      app.append(h('div', { class: 'wrap screen-in' }, h('div', { class: 'card center', style: 'margin-top:8vh;padding:30px' },
        owl('a-bob'), h('div', { class: 'title-xl' }, isTest ? '👑 ' + u.label : '🏆 ' + u.label),
        h('p', { style: 'font-size:1.1em' }, `${n} سؤالاً في الاستماع والنطق والقراءة والكتابة.`),
        h('p', { class: 'subtle' }, isTest ? 'للانتقال للمرحلة التالية تحتاج 80% أو أكثر في كل مهارة. خذ وقتك، أنت جاهز! 💪' : 'تحتاج 80% أو أكثر لفتح المجموعة التالية. بالتوفيق يا بطل! 🌟'),
        h('div', { class: 'btn-row' }, h('button', { class: 'btn big green', onclick: () => res(true) }, 'ابدأ الاختبار'), h('button', { class: 'btn ghost', onclick: () => res(false) }, 'لاحقاً')))));
      mood('happy');
      if (S.settings.arVoice) SP.ar('step-quiz', D.phrases.stepIntro.quiz);
    });
  }

  function summarize(results) {
    const acc = {};
    for (const r of results) if (r.skill && r.score != null) (acc[r.skill] = acc[r.skill] || []).push(r.score);
    const skills = {};
    for (const s of S.SKILLS) skills[s] = acc[s] ? acc[s].reduce((a, b) => a + b, 0) / acc[s].length : null;
    const all = results.filter(r => r.skill && r.score != null).map(r => r.score);
    const score = all.length ? all.reduce((a, b) => a + b, 0) / all.length : 1;
    return { skills, score };
  }

  function badgesFor(st) {
    const items = st.items, done = k => items[k] && (items[k].done || items[k].passed);
    const lettersDone = D.letters.filter(l => done('S1:L:' + l.up)).length;
    return [
      { e: '🌱', t: 'أول درس', on: Object.values(items).some(i => i.done) },
      { e: '🔤', t: 'نصف الحروف', on: lettersDone >= 13 },
      { e: '🅰️', t: 'كل الحروف', on: lettersDone >= 26 },
      { e: '🎯', t: 'اختبار كامل', on: Object.entries(items).some(([k, i]) => !k.includes(':L:') && i.score >= 0.999) },
      { e: '🔥', t: '3 أيام متتالية', on: (st.streak.count || 0) >= 3 },
      { e: '⭐', t: '100 نجمة', on: st.stars >= 100 },
      { e: '🥉', t: 'المرحلة 1', on: done('S1:T') },
      { e: '🥈', t: 'المرحلة 2', on: done('S2:T') },
      { e: '🥇', t: 'المرحلة 3', on: done('S3:T') },
    ];
  }

  function finishUnit(u, results, practice) {
    const before = badgesFor(S.state).filter(b => b.on).length;
    const sum = summarize(results);
    let passed = true, bonus = 0;
    if (practice) bonus = 2;
    else if (u.type === 'lesson') { bonus = 3; S.record(u.key, sum); }
    else {
      const sk = Object.values(sum.skills).filter(v => v != null);
      passed = sum.score >= S.PASS && (u.type !== 'test' || sk.every(v => v >= S.PASS));
      sum.passed = passed;
      S.record(u.key, sum);
      if (passed) bonus = u.type === 'test' ? 15 : 6;
    }
    S.addStars(bonus); S.persist();
    const newBadges = badgesFor(S.state).filter(b => b.on).length > before;
    showResult(u, sum, passed, bonus, practice, newBadges);
  }

  /* =================== الشاشات =================== */
  function bgLetters() {
    const b = document.getElementById('bg-letters'); if (b.childElementCount) return;
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((c, i) => {
      if (i % 2) return;
      b.append(h('span', { style: `left:${(i * 37) % 95}%;top:${(i * 53) % 92}%;font-size:${40 + (i * 13) % 60}px;animation-delay:${-i * .7}s` }, c));
    });
  }
  const screen = (...kids) => { SP.stop(); app.innerHTML = ''; const w = h('div', { class: 'wrap screen-in' }, ...kids); app.append(w); scrollTo(0, 0); return w; };

  /* ---------- صفحة الهبوط ---------- */
  function showLanding() {
    SP.stop(); app.innerHTML = ''; scrollTo(0, 0);
    const feat = (fi, t, p) => h('div', { class: 'feature' }, h('div', { class: 'fi' }, fi), h('h3', null, t), h('p', null, p));
    const tl = (c, n, t, p) => h('div', { class: 'tl', style: `--c:${c}` }, h('div', { class: 'n' }, n), h('h3', null, t), h('p', null, p));
    const start = () => { SP.unlock(); SFX.click(); showPickStudent(); };
    const hero = h('section', { class: 'hero' },
      ...['A', 'b', 'C', 'th', 'sh'].map((c, i) => h('span', { class: 'float-l', style: `font-size:${50 + i * 12}px;left:${8 + i * 19}%;top:${10 + (i % 3) * 30}%;animation-delay:${-i}s` }, c)),
      h('div', null,
        h('h1', null, 'تعلّم الإنجليزية مع ', h('span', { style: 'color:#fde68a' }, 'المعلم خالد')),
        h('p', null, 'معلمك الخاص يدرّبك على قراءة الإنجليزية وكتابتها ونطقها خطوة بخطوة: بالصوت، والمايكروفون، والكتابة بإصبعك، مع النطق والمعنى بالعربية تحت كل كلمة.'),
        h('div', { class: 'chips' }, ['مجاني 100%', 'يعمل على كل الأجهزة', 'يحفظ تقدمك', 'نطق بصوت بشري'].map(c => h('span', { class: 'chip' }, c))),
        h('button', { class: 'btn big sun', onclick: start }, '🚀 ابدأ رحلتك الآن')),
      owl('a-bob'));
    app.append(h('div', { class: 'landing screen-in' }, hero,
      h('h2', { class: 'section-title' }, 'لماذا المعلم خالد؟'),
      h('div', { class: 'features' },
        feat('🔊', 'استمع وانطق', 'نطق إنجليزي واضح لكل حرف وكلمة وجملة، والمعلم يستمع لنطقك عبر المايكروفون ويصححه.'),
        feat('✍️', 'اكتب بإصبعك', 'تتبّع الحروف على الشاشة أو بالقلم، واكتب الكلمات والجمل التي تسمعها.'),
        feat('🔤', 'النطق والمعنى بالعربية', 'تحت كل كلمة وجملة: كيف تُنطق بالحروف العربية وما معناها، ويمكنك لمس أي كلمة لمعرفة معناها.'),
        feat('🎬', 'مقاطع متحركة', 'مشاهد متحركة قصيرة تجعل كل حرف وصوت سهل الحفظ.'),
        feat('🧠', 'معلم ذكي', 'يتذكر أخطاءك ويكررها عليك حتى تتقنها، ويختار أسئلة الاختبار حسب مستواك.'),
        feat('📈', 'تقدّم محفوظ', 'تكمل من حيث توقفت في أي وقت، مع نسب الإتقان والإنجاز وتقرير لولي الأمر.')),
      h('h2', { class: 'section-title' }, 'رحلة التعلّم'),
      h('div', { class: 'timeline' },
        tl('#6d4aff', 'المرحلة الأولى', '🔤 الحروف', '26 حرفاً: الاسم والصوت والكتابة، وقراءة كلمات بسيطة، واختبار لكل مجموعة.'),
        tl('#0ea5e9', 'المرحلة الثانية', '🧩 الحروف المركبة', 'sh, ch, th, ph, tion... ومتى تُقرأ C سيناً أو كافاً، مع كلمات وجمل.'),
        tl('#10b981', 'المرحلة الثالثة', '💬 الجمل', 'قراءة جمل كاملة وكتابتها وفهم معناها، مع إملاء وترتيب كلمات.'),
        tl('#f59e0b', 'المرحلة الرابعة', '🔒 قريباً', 'تُفتح بعد إتقان المراحل الثلاث.')),
      h('div', { class: 'cta-bar' }, h('button', { class: 'btn big', onclick: start }, 'ابدأ الآن مجاناً ←')),
      h('footer', null, 'المعلم خالد — منصة تعليمية مجانية · صُممت لرواد وإياد 💜')));
  }

  /* ---------- الإعداد الأول ---------- */
  function showPickStudent(switching) {
    const w = screen(
      h('div', { class: 'center' }, owl('a-bob'), h('div', { class: 'title-xl' }, switching ? 'اختر الطالب' : 'لمن هذا الجهاز؟'),
        h('p', { class: 'subtle' }, 'لكل طالب مساره الخاص وتقدّمه المحفوظ، ولا يتداخل مع الآخر.')));
    const grid = h('div', { class: 'pick-grid' });
    D.students.forEach((st, i) => {
      const saved = S.peek(st.id);
      const c1 = i ? '#34d399' : '#60a5fa', c2 = i ? '#059669' : '#4f46e5';
      grid.append(h('button', { class: 'student-card', style: `--c1:${c1};--c2:${c2};animation-delay:${i * .12}s`, onclick: () => { SFX.click(); chooseStudent(st.id); } },
        h('span', { class: 'av' }, (saved && saved.avatar) || st.avatars[0]),
        h('div', { class: 'nm' }, st.name),
        h('div', { class: 'meta' }, saved ? `⭐ ${saved.stars} نجمة` : 'ابدأ من جديد')));
    });
    w.append(grid);
    if (switching) w.append(h('div', { class: 'center', style: 'margin-top:20px' }, h('button', { class: 'btn ghost', onclick: showParent }, 'رجوع')));
  }
  function chooseStudent(sid) {
    S.settings.owner = sid; S.saveSettings();
    S.open(sid);
    if (!S.state.avatar) return showAvatar();
    afterSetup();
  }
  function showAvatar() {
    const st = student();
    let sel = st.avatars[0];
    const w = screen(h('div', { class: 'center' }, h('div', { class: 'title-xl' }, `أهلاً ${st.name}! 👋`), h('p', { class: 'subtle' }, 'اختر صورتك المفضّلة')));
    const grid = h('div', { class: 'avatar-grid' });
    st.avatars.forEach(a => { const b = h('button', { class: 'avatar-opt' + (a === sel ? ' sel' : ''), onclick: () => { sel = a; SFX.pop(); grid.querySelectorAll('.avatar-opt').forEach(x => x.classList.toggle('sel', x === b)); } }, a); grid.append(b); });
    w.append(grid, h('div', { class: 'center' }, h('button', { class: 'btn big', onclick: () => { S.state.avatar = sel; S.persist(); afterSetup(); } }, 'التالي ←')));
  }
  function afterSetup() {
    if (!S.settings.parentPin) return showPinSetup();
    if (!S.settings.onboarded) return showInstall();
    showHome(true);
  }
  function pinPad(onDone, title, sub) {
    let v = '';
    const dots = h('div', { class: 'pin-dots' }, [0, 1, 2, 3].map(() => h('i')));
    const upd = () => [...dots.children].forEach((d, i) => d.classList.toggle('on', i < v.length));
    const pad = h('div', { class: 'pin-pad' });
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'].forEach(k => pad.append(h('button', {
      onclick: () => {
        SFX.click();
        if (k === '⌫') v = v.slice(0, -1);
        else if (k === '✓') { if (v.length === 4) onDone(v, fail); return; }
        else if (v.length < 4) v += k;
        upd(); if (v.length === 4) setTimeout(() => onDone(v, fail), 150);
      }
    }, k)));
    function fail(msg) { dots.classList.add('shake'); setTimeout(() => dots.classList.remove('shake'), 500); v = ''; upd(); if (msg) toast(msg); }
    return h('div', { class: 'center' }, h('div', { class: 'title-xl', style: 'font-size:1.5em' }, title), sub ? h('p', { class: 'subtle' }, sub) : null, dots, pad);
  }
  function showPinSetup() {
    let first = null;
    const render = () => {
      const w = screen(pinPad((v, fail) => {
        if (!first) { first = v; render(); return; }
        if (v !== first) { first = null; fail('الرمزان غير متطابقين، أعد المحاولة'); setTimeout(render, 600); return; }
        S.settings.parentPin = v; S.saveSettings(); toast('تم حفظ رمز ولي الأمر ✅'); afterSetup();
      }, first ? 'أعد إدخال الرمز للتأكيد' : '🔐 رمز ولي الأمر / المعلم', first ? '' : 'اختر رمزاً من 4 أرقام لحماية الإعدادات والتقارير (لا يحتاجه الطالب للتعلم).'));
      w.style.marginTop = '6vh';
    };
    render();
  }
  function askPin() {
    return new Promise(res => {
      const m = modal([pinPad((v, fail) => { if (v === S.settings.parentPin) { m.close(); res(true); } else fail('رمز غير صحيح'); }, '🔐 رمز ولي الأمر'), h('button', { class: 'btn ghost', style: 'margin-top:14px', onclick: () => { m.close(); res(false); } }, 'إلغاء')]);
    });
  }
  let deferredInstall = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  function showInstall() {
    const done = () => { S.settings.onboarded = true; S.saveSettings(); showMicTest(); };
    if (standalone()) return done();
    const w = screen(h('div', { class: 'center' }, h('div', { style: 'font-size:4em' }, '📲'), h('div', { class: 'title-xl' }, 'ثبّت المعلم خالد على جهازك'),
      h('p', null, 'التثبيت على الشاشة الرئيسية يجعل التطبيق يفتح بلمسة واحدة، ويحافظ على تقدّمك محفوظاً دائماً.')));
    if (isIOS) w.append(h('div', { class: 'install-steps' },
      h('div', null, h('b', { class: 'n' }, '1'), h('span', null, 'افتح الرابط في متصفح Safari')),
      h('div', null, h('b', { class: 'n' }, '2'), h('span', null, 'اضغط زر المشاركة ', h('b', null, '⬆️'), ' في أسفل أو أعلى الشاشة')),
      h('div', null, h('b', { class: 'n' }, '3'), h('span', null, 'اختر ', h('b', null, '«إضافة إلى الشاشة الرئيسية» ➕'))),
      h('div', null, h('b', { class: 'n' }, '4'), h('span', null, 'اضغط «إضافة»، ثم افتح التطبيق من أيقونته 🦉'))));
    else if (deferredInstall) w.append(h('div', { class: 'center', style: 'margin:16px 0' }, h('button', { class: 'btn big sun', onclick: async () => { deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; done(); } }, '📥 ثبّت التطبيق')));
    else w.append(h('p', { class: 'center subtle' }, 'من قائمة المتصفح اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».'));
    w.append(h('div', { class: 'center', style: 'margin-top:16px' }, h('button', { class: 'btn ghost', onclick: done }, 'متابعة ←')));
  }
  function showMicTest() {
    const w = screen(h('div', { class: 'center' }, owl('a-bob'), h('div', { class: 'title-xl' }, '🎤 لنجرّب المايكروفون'),
      h('p', null, 'اضغط على المايكروفون وقل: ', en('Hello', 'hl2'), ' — سيطلب الجهاز السماح باستخدام المايكروفون، اضغط «سماح».')));
    const st = h('p', { class: 'center', style: 'font-weight:700' });
    const go = () => showHome(true);
    if (!SP.sttSupported) {
      w.append(h('p', { class: 'center subtle' }, 'هذا المتصفح لا يدعم التعرف على الصوت. ستتدرب على النطق بالاستماع والتكرار. (يعمل بشكل أفضل على Safari في الآيباد والآيفون، و Chrome أو Edge على الكمبيوتر)'),
        h('div', { class: 'center' }, h('button', { class: 'btn big', onclick: go }, 'ابدأ التعلم ←')));
      return;
    }
    const mic = h('button', { class: 'mic', style: 'margin:10px auto' }, '🎤');
    mic.onclick = async () => {
      mic.classList.add('rec'); st.textContent = 'أسمعك...';
      const r = await SP.listen({ maxMs: 5000 });
      mic.classList.remove('rec');
      if (r.alts.length) { st.textContent = `رائع! سمعتك تقول: "${r.alts[0]}" ✅`; SFX.correct(); mood('happy'); }
      else if (SP.sttBlocked) st.textContent = 'لم يُسمح بالمايكروفون. يمكنك السماح به لاحقاً من إعدادات المتصفح، وسنتدرب بالاستماع والتكرار حتى ذلك الحين.';
      else st.textContent = 'لم أسمع شيئاً، جرّب مرة أخرى بصوت أعلى 😊';
    };
    w.append(h('div', { class: 'center' }, mic), st, h('div', { class: 'center', style: 'margin-top:12px' }, h('button', { class: 'btn big green', onclick: go }, 'ابدأ التعلم ←')));
  }

  /* ---------- الصفحة الرئيسية ---------- */
  const STAGES = [
    { n: 1, t: 'الحروف', d: 'الاسم والصوت والكتابة', e: '🔤', c: '#6d4aff' },
    { n: 2, t: 'الحروف المركبة', d: 'sh · th · ph · tion ...', e: '🧩', c: '#0ea5e9' },
    { n: 3, t: 'الجمل', d: 'قراءة وكتابة وفهم', e: '💬', c: '#10b981' },
    { n: 4, t: 'المرحلة الرابعة', d: 'قريباً', e: '🚀', c: '#f59e0b' },
  ];
  function unitTitle(u) {
    if (u.type === 'lesson') {
      if (u.stage === 1) return `درس الحرف ${u.ref}`;
      if (u.stage === 2) return `درس ${PAT[u.ref].title}`;
      return `جملة: ${resolveS(SEN[u.ref]).en}`;
    }
    return u.label;
  }
  function showHome(greet) {
    const st = student(), s = S.state;
    const r = s.resume && S.UNIT[s.resume.key] ? s.resume : null;
    const nu = r ? S.UNIT[r.key] : S.nextUnit();
    const allDone = !nu;
    const w = screen();
    w.append(h('div', { class: 'topbar' },
      h('div', { class: 'who' }, h('div', { class: 'av' }, s.avatar || st.avatars[0]), h('div', null, h('b', null, st.name), h('div', { class: 'subtle', style: 'font-size:.85em' }, 'مع المعلم خالد'))),
      h('span', { class: 'pill', title: 'أيام متتالية' }, '🔥 ' + s.streak.count),
      h('span', { class: 'pill', 'data-stars': '' }, '⭐ ' + s.stars),
      h('button', { class: 'icon-btn', 'aria-label': 'ولي الأمر', onclick: async () => { if (await askPin()) showParent(); } }, '⚙️')));
    const msg = allDone ? 'أتممت المراحل الثلاث! أنت بطل حقيقي 🏆' : r ? `توقفنا في: ${unitTitle(nu)} (الخطوة ${r.step + 1} من ${r.acts.length})` : (nu.index === 0 ? 'هيا نبدأ أول درس!' : `التالي: ${unitTitle(nu)}`);
    w.append(h('div', { class: 'greet' }, owl('a-bob'),
      h('div', null, h('h2', null, `أهلاً ${st.name}! 👋`), h('p', null, allDone ? 'المرحلة الرابعة قادمة قريباً بإذن الله.' : 'أنا معلمك خالد، جاهز لدرس جديد؟'),
        allDone ? null : h('button', { class: 'btn big sun', onclick: () => { SP.unlock(); runUnit(nu.key); } }, r ? '▶ أكمل من حيث توقفت' : nu.index === 0 ? '🚀 ابدأ التعلم' : '▶ تابع التعلم'),
        h('div', { class: 'next-info' }, msg))));
    const cards = h('div', { class: 'stage-cards' });
    STAGES.forEach(g => {
      const locked = g.n === 4 || !S.stageUnlocked(g.n);
      const comp = g.n < 4 ? S.completion(g.n) : 0;
      const card = h('button', { class: 'stage-card' + (locked ? ' locked' : ''), style: `--c:${g.c}`, onclick: () => { SFX.click(); if (g.n === 4) toast(S.isComplete('S3:T') ? 'المرحلة الرابعة قادمة قريباً 🚀' : 'تُفتح بعد إتقان المراحل الثلاث 🔒'); else if (locked) toast('أتقن المرحلة السابقة أولاً لتفتح هذه المرحلة 🔒'); else showStage(g.n); } },
        h('div', null, h('div', { class: 'sn' }, `المرحلة ${g.n}`), h('h3', null, g.e + ' ' + g.t), h('div', { class: 'sd' }, g.d)),
        g.n < 4 ? h('div', { class: 'ring', style: `--c:${g.c};--p:${Math.round(comp * 100)}`, 'data-t': pct(comp) }) : null,
        locked ? h('span', { class: 'lock' }, '🔒') : null);
      cards.append(card);
    });
    w.append(cards);
    const m = S.mastery();
    const skills = h('div', { class: 'skills' });
    const cols = { listen: ['#7dd3fc', '#0ea5e9'], speak: ['#fda4af', '#e11d48'], read: ['#c4b5fd', '#6d4aff'], write: ['#6ee7b7', '#059669'] };
    const ems = { listen: '👂', speak: '🎤', read: '📖', write: '✍️' };
    S.SKILLS.forEach(k => {
      const v = m.skills[k];
      const bar = h('i', { style: `--c1:${cols[k][0]};--c2:${cols[k][1]}` });
      skills.append(h('div', { class: 'skill-row' }, h('span', null, ems[k] + ' ' + S.SKILL_AR[k]), h('div', { class: 'bar' }, bar), h('b', null, pct(v))));
      requestAnimationFrame(() => setTimeout(() => bar.style.width = ((v || 0) * 100) + '%', 100));
    });
    w.append(h('div', { class: 'grid-2' },
      h('div', { class: 'card' }, h('h3', { class: 'h' }, `🎯 نسبة الإتقان: ${pct(m.overall)}  ·  ✅ الإنجاز: ${pct(S.completion())}`), skills),
      h('div', { class: 'card' }, h('h3', { class: 'h' }, '🏅 أوسمتي'), h('div', { class: 'badges' }, badgesFor(s).map(b => h('div', { class: 'badge' + (b.on ? '' : ' off') }, h('span', null, b.e), b.t))))));
    if (greet) {
      setTimeout(() => {
        if (!S.settings.arVoice) return;
        const first = !Object.keys(s.items).length && !r;
        SP.ar((first ? 'hello-' : 'back-') + st.id, first ? `أهلاً ${st.name}` : `أهلاً بعودتك يا ${st.name}`);
      }, 400);
    }
  }

  /* ---------- خريطة المرحلة ---------- */
  function showStage(n) {
    const g = STAGES[n - 1];
    const w = screen(h('div', { class: 'map-head' }, h('button', { class: 'icon-btn', onclick: () => showHome(), 'aria-label': 'رجوع' }, '→'), h('h2', null, `${g.e} المرحلة ${n}: ${g.t}`), h('span', { class: 'pill', 'data-stars': '' }, '⭐ ' + S.state.stars)));
    const m = S.mastery(n);
    w.append(h('div', { class: 'card', style: 'display:flex;gap:16px;align-items:center;flex-wrap:wrap' },
      h('div', { class: 'ring', style: `--c:${g.c};--p:${Math.round(S.completion(n) * 100)}`, 'data-t': pct(S.completion(n)) }),
      h('div', { style: 'flex:1;min-width:200px' }, h('b', null, `الإنجاز ${pct(S.completion(n))} · الإتقان ${pct(m.overall)}`), h('div', { class: 'subtle', style: 'font-size:.9em' }, 'أكمل الدروس بالترتيب، ثم اختبار كل مجموعة. اختبار المرحلة يفتح المرحلة التالية.')),
      speakBtn(() => SP.ar(`stage${n}-intro`, ''), true),
      S.weakList().length ? h('button', { class: 'btn ghost', style: 'min-height:46px;font-size:.9em', onclick: () => runUnit(null, { practice: true, practiceStage: n }) }, '🎯 تدرّب على نقاط ضعفك') : null));
    const groups = n === 1 ? D.stage1Groups : n === 2 ? D.stage2Groups : D.stage3Groups;
    const units = S.stageUnits(n);
    const next = S.nextUnit();
    const resumeKey = S.state.resume && S.state.resume.key;
    let zig = 0;
    const nodeFor = u => {
      const done = S.isComplete(u.key), avail = S.isAvailable(u.key);
      const it = S.item(u.key);
      const stars = it && it.score != null ? (it.score >= 0.9 ? 3 : it.score >= 0.75 ? 2 : 1) : 0;
      const isCur = (next && next.key === u.key) || resumeKey === u.key;
      let label;
      if (u.type === 'lesson') label = u.stage === 1 ? en(u.ref) : u.stage === 2 ? en(PAT[u.ref].title.split(' ')[0]) : h('span', null, SEN[u.ref].emoji);
      else label = u.type === 'test' ? '👑' : '🏆';
      const cls = ['node', u.type === 'quiz' ? 'quiz' : '', u.type === 'test' ? 'test' : '', done ? 'done' : '', !avail ? 'locked' : '', isCur ? 'current' : ''].join(' ');
      const b = h('button', { class: cls, style: `--c:${g.c};animation-delay:${(u.index % 8) * .05}s`, onclick: () => { SFX.click(); if (!avail) return toast('أكمل الدرس السابق أولاً 🔒'); SP.unlock(); runUnit(u.key); } },
        avail ? label : '🔒',
        done && stars ? h('span', { class: 'stars' }, '⭐'.repeat(stars)) : null,
        u.type !== 'lesson' ? h('span', { class: 'lbl' }, u.type === 'test' ? 'اختبار المرحلة' : 'اختبار المجموعة') : null);
      const k = Math.min(1, innerWidth / 700); const offs = [0, 60, 90, 60, 0, -60, -90, -60].map(x => Math.round(x * k));
      const row = h('div', { class: 'node-row', style: `transform:translateX(${offs[zig++ % 8]}px);margin-bottom:${u.type !== 'lesson' ? 34 : 14}px` }, b);
      return row;
    };
    groups.forEach((gr, gi) => {
      const sec = h('div', { class: 'group' }, h('div', { class: 'group-title' }, h('span', null, `المجموعة ${gi + 1}: `, gr.emoji ? gr.emoji + ' ' : '', gr.title.match(/[a-z]/i) ? en(gr.title) : gr.title), h('span', { class: 'line' })));
      const path = h('div', { class: 'path' });
      units.filter(u => u.group === gi).forEach(u => path.append(nodeFor(u)));
      sec.append(path); w.append(sec);
    });
    const test = units.find(u => u.type === 'test');
    w.append(h('div', { class: 'group' }, h('div', { class: 'group-title' }, h('span', null, '👑 اختبار الإتقان'), h('span', { class: 'line' })), h('div', { class: 'path' }, nodeFor(test))));
    const cur = w.querySelector('.node.current');
    if (cur) setTimeout(() => cur.scrollIntoView({ behavior: 'smooth', block: 'center' }), 400);
    if (!S.state['introS' + n] && S.settings.arVoice) { S.state['introS' + n] = 1; S.persist(); setTimeout(() => SP.ar(`stage${n}-intro`, ''), 500); }
  }

  /* ---------- النتيجة ---------- */
  function showResult(u, sum, passed, bonus, practice, newBadges) {
    const isQuiz = u.type === 'quiz' || u.type === 'test';
    const sc = sum.score;
    const stars = sc >= 0.9 ? 3 : sc >= 0.75 ? 2 : 1;
    const color = passed ? (sc >= 0.9 ? '#10b981' : '#6d4aff') : '#f59e0b';
    const circle = h('div', { class: 'score-circle', style: `--c:${color};--p:${Math.round(sc * 100)}` }, h('b', null, pct(sc)));
    const title = practice ? 'أحسنت التدريب! 💪' : !isQuiz ? 'أنهيت الدرس! 🎉' : passed ? (u.type === 'test' ? 'مبروك! أتقنت المرحلة 👑' : 'نجحت في الاختبار! 🏆') : 'قربت جداً! 💪';
    const sub = practice ? 'التدريب يقوّي نقاط ضعفك، واصل!' : !isQuiz ? pick(['أنا فخور بك!', 'تقدّم رائع، استمر!', 'خطوة جديدة نحو الإتقان!']) : passed ? 'أداء ممتاز، انتقلت للخطوة التالية!' : `تحتاج 80% ${u.type === 'test' ? 'في كل مهارة ' : ''}للانتقال. نتدرب قليلاً ونرجع أقوى!`;
    const skills = h('div', { class: 'skills', style: 'max-width:480px;margin:16px auto;text-align:right' });
    const cols = { listen: '#0ea5e9', speak: '#e11d48', read: '#6d4aff', write: '#059669' };
    S.SKILLS.forEach(k => {
      const v = sum.skills[k]; if (v == null) return;
      const bar = h('i', { style: `--c1:${cols[k]};--c2:${cols[k]}` });
      skills.append(h('div', { class: 'skill-row' }, h('span', null, S.SKILL_AR[k]), h('div', { class: 'bar' }, bar), h('b', { style: v < S.PASS && isQuiz ? 'color:#ea580c' : '' }, pct(v))));
      setTimeout(() => bar.style.width = (v * 100) + '%', 300);
    });
    const next = S.nextUnit();
    const weak = S.weakList(6).map(k => k.split(':')[0] === 's' ? (SEN[k.slice(2)] ? resolveS(SEN[k.slice(2)]).en : k) : k.split(':')[0] === 'p' ? (PAT[k.slice(2)] || {}).title : k.slice(k.indexOf(':') + 1));
    const w = screen(h('div', { class: 'card result', style: 'margin-top:4vh;padding:26px 18px' },
      owl(passed ? 'a-bob' : ''),
      h('div', { class: 'title-xl' }, title), h('p', { class: 'subtle', style: 'font-size:1.1em;margin-top:0' }, sub),
      isQuiz || practice ? circle : h('div', { class: 'stars-big' }, [1, 2, 3].map(i => h('span', { class: i <= stars ? '' : 'off', style: `animation-delay:${.3 + i * .25}s` }, '⭐'))),
      bonus ? h('div', { class: 'pill', style: 'margin:8px auto' }, `+${bonus} ⭐ مكافأة`) : null,
      skills,
      !passed && weak.length ? h('div', null, h('b', null, 'نتدرب أكثر على:'), h('div', { class: 'weak-chips' }, weak.map(x => h('span', { class: 'en' }, x)))) : null,
      newBadges ? h('div', { class: 'tip', style: 'justify-content:center' }, '🏅 حصلت على وسام جديد! شاهده في صفحتك الرئيسية') : null,
      h('div', { class: 'btn-row' },
        passed && next && !practice ? h('button', { class: 'btn big green', onclick: () => runUnit(next.key) }, next.stage !== u.stage ? `🚀 ابدأ المرحلة ${next.stage}` : 'التالي ←') : null,
        !passed ? h('button', { class: 'btn big sun', onclick: () => runUnit(null, { practice: true, practiceStage: u.stage }) }, '🎯 تدرّب على نقاط الضعف') : null,
        !passed ? h('button', { class: 'btn', onclick: () => runUnit(u.key) }, '🔁 أعد الاختبار') : null,
        passed && !practice ? h('button', { class: 'btn ghost', onclick: () => runUnit(u.key) }, '🔁 أعد') : null,
        h('button', { class: 'btn ghost', onclick: () => showStage(u.stage) }, '🗺️ الخريطة'),
        h('button', { class: 'btn ghost', onclick: () => showHome() }, '🏠 الرئيسية'))));
    if (passed) { setTimeout(() => { SFX.win(); confetti(); mood('happy'); }, 300); }
    else mood('think');
    if (S.settings.arVoice) setTimeout(() => {
      if (practice) return;
      if (!isQuiz) SP.ar('lessonDone', D.phrases.lessonDone);
      else if (passed) SP.ar(u.type === 'test' ? 'stagePass' : 'quizPass', D.phrases.quizPass);
      else SP.ar('quizFail', D.phrases.quizFail);
    }, 700);
    return w;
  }

  /* ---------- ولي الأمر ---------- */
  function reportText(st, data) {
    const prev = S.state; S.state = data;
    const m = S.mastery(), lines = [];
    lines.push(`📘 تقرير المعلم خالد — ${st.name}`);
    lines.push(`📅 ${new Date().toLocaleDateString('ar-SA')}`);
    lines.push(`✅ نسبة الإنجاز: ${pct(S.completion())}`);
    lines.push(`🎯 نسبة الإتقان العامة: ${pct(m.overall)}`);
    lines.push(`   👂 الاستماع ${pct(m.skills.listen)} · 🎤 النطق ${pct(m.skills.speak)} · 📖 القراءة ${pct(m.skills.read)} · ✍️ الكتابة ${pct(m.skills.write)}`);
    [1, 2, 3].forEach(n => { const mm = S.mastery(n); lines.push(`• المرحلة ${n} (${STAGES[n - 1].t}): إنجاز ${pct(S.completion(n))} · إتقان ${pct(mm.overall)}${S.isComplete(`S${n}:T`) ? ' ✔️ مُتقنة' : ''}`); });
    lines.push(`⏱️ وقت التدريب: ${fmtTime(data.timeSec)} · 🔥 أيام متتالية: ${data.streak.count} · ⭐ النجوم: ${data.stars}`);
    const weak = S.weakList(8).map(k => k.slice(k.indexOf(':') + 1)).map(x => PAT[x] ? PAT[x].title : SEN[x] ? SEN[x].en.replace('{name}', st.en) : x);
    if (weak.length) lines.push(`⚠️ يحتاج تدريباً على: ${weak.join('، ')}`);
    S.state = prev;
    return lines.join('\n');
  }
  async function shareText(text) {
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('تم نسخ التقرير ✅'); } catch (e) {}
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  }
  function showParent() {
    const cur = student();
    const w = screen(h('div', { class: 'map-head' }, h('button', { class: 'icon-btn', onclick: () => showHome() }, '→'), h('h2', null, '⚙️ لوحة ولي الأمر / المعلم')));
    D.students.forEach(st => {
      const data = st.id === cur.id ? S.state : S.peek(st.id);
      const box = h('div', { class: 'parent-student' });
      if (!data) { box.append(h('h3', null, st.avatars[0] + ' ' + st.name), h('p', { class: 'subtle' }, 'لا توجد بيانات لهذا الطالب على هذا الجهاز. إذا كان يتعلم على جهاز آخر، اطلب منه «إرسال التقرير» من جهازه.')); w.append(box); return; }
      const prev = S.state; S.state = data; const m = S.mastery(); const comp = S.completion(); S.state = prev;
      box.append(h('h3', null, (data.avatar || st.avatars[0]) + ' ' + st.name, st.id === cur.id ? h('span', { class: 'pill', style: 'font-size:.7em' }, 'الطالب الحالي على هذا الجهاز') : null),
        h('div', { class: 'kv' },
          h('div', null, h('small', null, 'الإنجاز'), h('b', null, pct(comp))), h('div', null, h('small', null, 'الإتقان'), h('b', null, pct(m.overall))),
          h('div', null, h('small', null, '👂 الاستماع'), h('b', null, pct(m.skills.listen))), h('div', null, h('small', null, '🎤 النطق'), h('b', null, pct(m.skills.speak))),
          h('div', null, h('small', null, '📖 القراءة'), h('b', null, pct(m.skills.read))), h('div', null, h('small', null, '✍️ الكتابة'), h('b', null, pct(m.skills.write))),
          h('div', null, h('small', null, '⏱️ وقت التدريب'), h('b', { style: 'font-size:1em' }, fmtTime(data.timeSec))), h('div', null, h('small', null, '⭐ النجوم · 🔥 الأيام'), h('b', null, `${data.stars} · ${data.streak.count}`))),
        h('div', { class: 'btn-row', style: 'justify-content:flex-start' }, h('button', { class: 'btn green', onclick: () => shareText(reportText(st, data)) }, '📤 إرسال التقرير')));
      w.append(box);
    });
    const s = S.settings;
    const sw = (on, fn) => { const b = h('button', { class: 'switch' + (on ? ' on' : ''), onclick: () => { b.classList.toggle('on'); fn(b.classList.contains('on')); } }); return b; };
    const rate = h('input', { type: 'range', min: '0.7', max: '1.1', step: '0.05', value: s.rate, style: 'width:160px', oninput: e => { s.rate = +e.target.value; SP.setRate(s.rate); S.saveSettings(); } });
    w.append(h('div', { class: 'card', style: 'margin-top:16px' }, h('h3', { class: 'h' }, '🔧 الإعدادات'),
      h('div', { class: 'set-row' }, h('span', null, '🔤 إظهار المعنى العربي تلقائياً'), sw(s.showTr, v => { s.showTr = v; S.saveSettings(); })),
      h('div', { class: 'set-row' }, h('span', null, '🗣️ صوت المعلم بالعربية (التشجيع والتعليمات)'), sw(s.arVoice, v => { s.arVoice = v; S.saveSettings(); })),
      h('div', { class: 'set-row' }, h('span', null, '🔔 المؤثرات الصوتية'), sw(s.sfx, v => { s.sfx = v; SFX.enabled = v; S.saveSettings(); })),
      h('div', { class: 'set-row' }, h('span', null, '🐢 سرعة الصوت'), h('span', { style: 'display:flex;gap:8px;align-items:center' }, rate, h('button', { class: 'speak-btn sm', onclick: () => SP.sentence('The fish is in the dish.') }, '🔊')))));
    w.append(h('div', { class: 'card', style: 'margin-top:16px' }, h('h3', { class: 'h' }, `🔄 إعادة التعلّم — ${cur.name}`),
      h('div', { class: 'btn-row', style: 'justify-content:flex-start' },
        [1, 2, 3].map(n => h('button', { class: 'btn ghost', onclick: async () => { if (await confirmBox(`إعادة المرحلة ${n} من البداية لـ ${cur.name}؟ (تبقى النجوم والمراحل الأخرى)`)) { S.resetStage(n); toast('تمت إعادة المرحلة ✅'); showParent(); } } }, `إعادة المرحلة ${n}`)),
        h('button', { class: 'btn', style: 'background:#e11d48;box-shadow:0 6px 0 #9f1239', onclick: async () => { if (await confirmBox(`البدء من جديد بالكامل لـ ${cur.name}؟ سيُحذف كل التقدم ولا يمكن التراجع.`, 'نعم، ابدأ من جديد')) { S.resetAll(); toast('تم البدء من جديد ✅'); showHome(); } } }, '🗑️ البدء من جديد'))));
    const codeBox = h('textarea', { class: 'code', placeholder: 'الصق رمز النسخة الاحتياطية هنا' });
    w.append(h('div', { class: 'card', style: 'margin-top:16px' }, h('h3', { class: 'h' }, '💾 النسخة الاحتياطية'),
      h('p', { class: 'subtle', style: 'margin-top:0' }, 'احفظ رمز التقدم في مكان آمن (مثل رسالة لنفسك في واتساب). إذا تغيّر الجهاز أو حُذفت البيانات، الصق الرمز هنا ليعود التقدم كما كان.'),
      h('div', { class: 'btn-row', style: 'justify-content:flex-start' },
        h('button', { class: 'btn', onclick: () => shareText(`رمز تقدّم ${cur.name} في المعلم خالد:\n` + S.exportCode()) }, '📤 تصدير رمز التقدم'),
        h('button', { class: 'btn ghost', onclick: () => { const t = codeBox.value.match(/NOUR1-[A-Za-z0-9+/=]+/); try { const sid = S.importCode(t ? t[0] : codeBox.value); S.open(sid); S.settings.owner = sid; S.saveSettings(); toast('تمت استعادة التقدم ✅'); showHome(); } catch (e) { toast('الرمز غير صحيح ❌'); } } }, '📥 استعادة')),
      codeBox));
    w.append(h('div', { class: 'card', style: 'margin-top:16px' }, h('h3', { class: 'h' }, '👥 الجهاز والطالب'),
      h('div', { class: 'btn-row', style: 'justify-content:flex-start' },
        h('button', { class: 'btn ghost', onclick: () => showPickStudent(true) }, '🔁 تغيير الطالب على هذا الجهاز'),
        h('button', { class: 'btn ghost', onclick: () => { S.settings.onboarded = false; showInstall(); } }, '📲 طريقة التثبيت'),
        h('button', { class: 'btn ghost', onclick: () => { let first = null; const m = modal(pinPad((v, fail) => { S.settings.parentPin = v; S.saveSettings(); m.close(); toast('تم تغيير الرمز ✅'); }, 'الرمز الجديد')); } }, '🔐 تغيير الرمز'),
        h('button', { class: 'btn ghost', onclick: showLanding }, '🏠 صفحة التعريف'))));
  }

  /* =================== التشغيل =================== */
  function boot() {
    bgLetters();
    SP.setRate(S.settings.rate || 1);
    SFX.enabled = S.settings.sfx !== false;
    document.addEventListener('pointerdown', () => SP.unlock(), { once: true });
    const own = S.settings.owner;
    if (own && D.students.some(s => s.id === own) && S.settings.parentPin && S.state == null) {
      S.open(own);
      if (!S.state.avatar) return showAvatar();
      if (!S.settings.onboarded) return showInstall();
      return showHome(true);
    }
    showLanding();
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { SP.stop(); S.persist(); } });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
  window.__nour = { runUnit, showHome, showStage, S, lessonActs, quizActs };
  boot();
})();
