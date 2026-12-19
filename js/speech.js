/* =========================================================
   الصوت: تشغيل المقاطع، النطق الاحتياطي، التعرف على الكلام، المؤثرات
   ========================================================= */
(function () {
  'use strict';
  const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  /* ---------- تشغيل المقاطع ---------- */
  const player = new Audio();
  player.preload = 'auto';
  player.setAttribute('playsinline', '');
  let token = 0;
  let curFin = null;
  let rate = 1;
  const listeners = new Set();
  const emit = on => listeners.forEach(f => { try { f(on); } catch (e) {} });

  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}

  function pickVoice(lang) {
    const vs = speechSynthesis.getVoices().filter(v => v.lang && v.lang.replace('_', '-').toLowerCase().startsWith(lang));
    const pref = lang === 'en' ? ['Samantha', 'Google US English', 'Aria', 'Jenny', 'Ava', 'Microsoft Zira'] : ['Maged', 'Majed', 'Hamed', 'Naayf', 'Google'];
    for (const p of pref) { const v = vs.find(x => x.name.includes(p)); if (v) return v; }
    return vs[0] || null;
  }

  function ttsFallback(text, lang, myToken) {
    return new Promise(res => {
      if (!('speechSynthesis' in window) || !text) return res();
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang === 'ar' ? 'ar-SA' : 'en-US';
        const v = pickVoice(lang === 'ar' ? 'ar' : 'en');
        if (v) u.voice = v;
        u.rate = (lang === 'ar' ? 0.95 : 0.85) * rate;
        let done = false;
        const fin = () => { if (!done) { done = true; res(); } };
        u.onend = fin; u.onerror = fin;
        setTimeout(fin, 9000);
        if (myToken !== token) return fin();
        speechSynthesis.speak(u);
      } catch (e) { res(); }
    });
  }

  function play(src, fallbackText, lang) {
    const my = ++token;
    try { player.pause(); } catch (e) {}
    try { speechSynthesis.cancel(); } catch (e) {}
    emit(true);
    return new Promise(resolve => {
      let finished = false;
      const fin = () => {
        if (finished) return; finished = true;
        if (curFin === fin) curFin = null;
        player.onended = player.onerror = null;
        if (my === token) emit(false);
        resolve();
      };
      const fallback = () => {
        if (finished) return;
        player.onended = player.onerror = null;
        ttsFallback(fallbackText, lang, my).then(fin);
      };
      curFin = fin;
      if (!src) return fallback();
      player.onended = fin;
      player.onerror = fallback;
      player.src = src;
      player.playbackRate = rate;
      const p = player.play();
      if (p && p.catch) p.catch(fallback);
      setTimeout(fin, 15000);
    });
  }

  const Speech = {
    slug,
    onTalk(f) { listeners.add(f); },
    setRate(r) { rate = r; },
    stop() { token++; const f = curFin; curFin = null; if (f) f(); try { player.pause(); } catch (e) {} try { speechSynthesis.cancel(); } catch (e) {} emit(false); },
    unlock() {
      // يُستدعى عند أول لمسة لفتح الصوت على iOS
      if (Speech._unlocked) return; Speech._unlocked = true;
      try {
        player.muted = true; player.src = 'audio/en/n-a.mp3';
        const p = player.play();
        const un = () => { try { player.pause(); } catch (e) {} player.muted = false; };
        if (p && p.then) p.then(un, un); else un();
      } catch (e) { player.muted = false; }
      try { if ('speechSynthesis' in window) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch (e) {}
      SFX.ctx();
    },
    // كلمة أو جملة إنجليزية
    word(w) { return play(`audio/en/w-${slug(w)}.mp3`, w, 'en'); },
    sentence(s) { return play(`audio/en/s-${slug(s)}.mp3`, s, 'en'); },
    letterName(L) { return play(`audio/en/n-${L.low}.mp3`, L.up, 'en'); },
    letterSound(L) { return play(`audio/en/x-${L.low}.mp3`, `${L.soundSay}, ${L.word.en}`, 'en'); },
    ar(id, text) { return play(`audio/ar/${id}.mp3`, text, 'ar'); },
    async words(list, gap = 180) { for (const w of list) { await Speech.word(w); await wait(gap); } },
  };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  Speech.wait = wait;

  /* ---------- التعرف على الكلام ---------- */
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  Speech.sttSupported = !!Rec;
  Speech.sttBlocked = false;

  Speech.listen = function ({ maxMs = 6000, onLevel } = {}) {
    return new Promise(resolve => {
      if (!Rec) return resolve({ alts: [], error: 'unsupported' });
      Speech.stop();
      let rec;
      try { rec = new Rec(); } catch (e) { return resolve({ alts: [], error: 'unsupported' }); }
      rec.lang = 'en-US';
      rec.interimResults = true;
      rec.maxAlternatives = 5;
      rec.continuous = false;
      let alts = [], interim = '', done = false, error = null;
      const finish = () => {
        if (done) return; done = true;
        clearTimeout(timer);
        try { rec.stop(); } catch (e) {}
        if (!alts.length && interim) alts = [interim];
        resolve({ alts, error: alts.length ? null : error });
      };
      rec.onresult = ev => {
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const r = ev.results[i];
          if (r.isFinal) { for (let j = 0; j < r.length; j++) alts.push(r[j].transcript); }
          else interim = r[0].transcript;
        }
        if (alts.length) setTimeout(finish, 150);
      };
      rec.onerror = ev => {
        error = ev.error || 'error';
        if (error === 'not-allowed' || error === 'service-not-allowed') Speech.sttBlocked = true;
        finish();
      };
      rec.onend = () => setTimeout(finish, 250);
      const timer = setTimeout(finish, maxMs);
      try { rec.start(); } catch (e) { error = 'start'; finish(); }
    });
  };

  /* ---------- المطابقة ---------- */
  const NUM = { '0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine', '10': 'ten' };
  const norm = s => String(s).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean).map(w => NUM[w] || w);

  const HOMO = {
    sea: ['see', 'c'], see: ['sea', 'c'], bee: ['be', 'b'], night: ['knight', 'nite'], write: ['right', 'rite', 'ride'], whale: ['wale', 'well', 'whales', 'wail'],
    wheel: ['well', 'will', 'weal', "we'll"], sun: ['son', 'some'], eye: ['i', 'aye'], for: ['four', 'fore', 'far'], to: ['two', 'too', 'do'], ice: ['eyes', 'is'],
    pear: ['pair', 'bear', 'pare'], rose: ['rows', 'roads'], quiet: ['quite'], tooth: ['truth'], three: ['tree', 'free'], tree: ['three', 'try'], hen: ['hand', 'han'],
    gem: ['jam', 'gym', 'jim'], jet: ['get', 'jed'], ten: ['tan', 'then'], pen: ['pan', 'ben', 'penn'], pin: ['pen', 'bin'], bed: ['bad', 'bet'], cat: ['cut', 'kat', 'cap'],
    cap: ['cop', 'cup'], six: ['sex', 'sicks'], fox: ['folks', 'fax'], dog: ['dug', 'doug'], duck: ['dock', 'doc'], moon: ['moan'], lamb: ['lamp', 'lam'], knife: ['nice', 'nife'],
    the: ['da', 'de'], is: ['his', 'its'], hot: ['hat', 'heart'], hat: ['hot', 'had'], bag: ['back', 'bug', 'beg'], ship: ['sheep', 'chip'], shop: ['chop'], chair: ['share', 'cher'],
    this: ['these', 'dis'], that: ['dat'], mother: ['mutter'], coat: ['code', 'goat'], goat: ['go', 'coat', 'code'], boat: ['bought', 'vote'], toy: ['to'], boy: ['buoy'],
    owl: ['all', 'oil', 'al'], cow: ['cal', 'cao'], house: ['how'], king: ['kin'], ring: ['rain', 'rin'], sing: ['sin'], rain: ['ran', 'rein', 'reign'], day: ['they', 'dey'],
    play: ['pray', 'played'], ax: ['axe', 'acts'], zoo: ['sue', 'zu'], yes: ['yas'], van: ['ban', 'fan'], vet: ['bet', 'vat'], vest: ['best', 'west'], web: ['wave', 'webb'],
    wet: ['what', 'wit'], win: ['when', 'wind'], lips: ['lip', 'leaps'], sit: ['set', 'seat'], kid: ['kit', 'cid'], key: ['ki', 'k'], jar: ['jaw'], leg: ['lag', 'lake'], nut: ['not', 'knot'],
  };
  const LETTER_OK = {
    a: ['a', 'ay', 'hey', 'eh', 'eight', 'aa'], b: ['b', 'be', 'bee', 'bea'], c: ['c', 'see', 'sea', 'si', 'cee'], d: ['d', 'dee', 'the', 'de'], e: ['e', 'ee', 'he', 'eat'],
    f: ['f', 'ef', 'if', 'eff'], g: ['g', 'gee', 'ji', 'jee', 'gi'], h: ['h', 'age', 'each', 'edge', 'aitch', 'etch', 'ach'], i: ['i', 'eye', 'hi', 'aye', 'ai'],
    j: ['j', 'jay', 'jae', 'jake'], k: ['k', 'kay', 'okay', 'ok', 'cay', 'ke'], l: ['l', 'el', 'elle', 'hell', 'al', 'ell'], m: ['m', 'em', 'am', 'him', 'mm'],
    n: ['n', 'en', 'and', 'in', 'an'], o: ['o', 'oh', 'owe', 'ow', 'ok'], p: ['p', 'pee', 'pea', 'pe'], q: ['q', 'queue', 'cue', 'cute', 'kew', 'q.'],
    r: ['r', 'are', 'our', 'ar', 'or'], s: ['s', 'yes', 'ess', 'as', 'is', 'es'], t: ['t', 'tea', 'tee', 'ti', 'te'], u: ['u', 'you', 'yu', 'ewe', 'yo'],
    v: ['v', 'vee', 'we', 've', 'v.'], w: ['w', 'double', 'doubleu', 'doubleyou'], x: ['x', 'ex', 'eggs', 'axe', 'ax', 'acts'], y: ['y', 'why', 'wife', 'wi', 'wy'],
    z: ['z', 'zee', 'zed', 'see', 'the', 'z.'],
  };

  function lev(a, b) {
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    const d = Array.from({ length: m + 1 }, (_, i) => [i]);
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  const sim = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length);
  // هيكل صوتي مبسط لتساهل أكبر مع نطق الأطفال
  const skel = w => w.replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/wh/g, 'w')
    .replace(/^kn/, 'n').replace(/^wr/, 'r').replace(/mb$/, 'm').replace(/igh/g, 'i').replace(/gh/g, '').replace(/ee|ea/g, 'i')
    .replace(/(.)\1+/g, '$1').replace(/(?!^)[aeiouy]/g, '');
  function wordEq(t, h) {
    if (!t || !h) return false;
    if (t === h) return true;
    if ((HOMO[t] || []).includes(h)) return true;
    if (h === t + 's' || t === h + 's') return true;
    if (t.length >= 3 && sim(t, h) >= 0.75) return true;
    if (t.length >= 3 && skel(t) === skel(h) && skel(t).length >= 2) return true;
    return false;
  }

  // مطابقة اسم حرف
  Speech.matchLetter = function (L, alts) {
    const ok = LETTER_OK[L.low] || [L.low];
    for (const a of alts) {
      const ws = norm(a);
      const joined = ws.join('');
      if (ws.some(w => ok.includes(w)) || ok.includes(joined)) return { score: 1, heard: a };
      if (L.low === 'w' && /double/.test(a.toLowerCase())) return { score: 1, heard: a };
    }
    return { score: 0, heard: alts[0] || '' };
  };

  // مطابقة كلمة أو جملة: ترجع نسبة الكلمات الصحيحة وحالة كل كلمة
  Speech.matchText = function (target, alts, ignore = []) {
    const tw = norm(target);
    const ign = new Set(ignore.map(x => x.toLowerCase()));
    let best = { score: 0, marks: tw.map(() => false), heard: alts[0] || '' };
    for (const a of alts) {
      const hw = norm(a);
      // LCS مع مساواة مرنة
      const m = tw.length, n = hw.length;
      const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
      for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
        dp[i][j] = wordEq(tw[i - 1], hw[j - 1]) ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
      const marks = tw.map(() => false);
      let i = m, j = n;
      while (i > 0 && j > 0) {
        if (wordEq(tw[i - 1], hw[j - 1]) && dp[i][j] === dp[i - 1][j - 1] + 1) { marks[i - 1] = true; i--; j--; }
        else if (dp[i - 1][j] >= dp[i][j - 1]) i--; else j--;
      }
      tw.forEach((w, k) => { if (ign.has(w)) marks[k] = true; });
      // كلمة واحدة: تقبل إن وُجدت في أي مكان
      if (m === 1 && hw.some(h => wordEq(tw[0], h))) marks[0] = true;
      const score = marks.filter(Boolean).length / Math.max(1, m);
      if (score > best.score) best = { score, marks, heard: a };
    }
    return best;
  };
  Speech.norm = norm;

  /* ---------- المؤثرات الصوتية ---------- */
  let ac = null;
  const SFX = {
    ctx() {
      try {
        if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
        if (ac.state === 'suspended') ac.resume();
      } catch (e) {}
      return ac;
    },
    tone(freq, start, dur, type = 'sine', vol = 0.18) {
      const c = SFX.ctx(); if (!c) return;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.value = freq;
      const t = c.currentTime + start;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(c.destination);
      o.start(t); o.stop(t + dur + 0.05);
    },
    enabled: true,
    correct() { if (!SFX.enabled) return; SFX.tone(660, 0, 0.15, 'triangle'); SFX.tone(990, 0.1, 0.25, 'triangle'); },
    wrong() { if (!SFX.enabled) return; SFX.tone(300, 0, 0.18, 'sine', 0.12); SFX.tone(240, 0.12, 0.25, 'sine', 0.1); },
    click() { if (!SFX.enabled) return; SFX.tone(880, 0, 0.06, 'sine', 0.06); },
    star() { if (!SFX.enabled) return; [1046, 1318, 1568].forEach((f, i) => SFX.tone(f, i * 0.07, 0.18, 'triangle', 0.1)); },
    win() { if (!SFX.enabled) return; [523, 659, 784, 1046, 784, 1046].forEach((f, i) => SFX.tone(f, i * 0.12, 0.3, 'triangle', 0.14)); },
    pop() { if (!SFX.enabled) return; SFX.tone(500, 0, 0.08, 'sine', 0.1); SFX.tone(750, 0.04, 0.08, 'sine', 0.08); },
  };

  window.Speech = Speech;
  window.SFX = SFX;
  if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => {};
})();
