/* =========================================================
   حفظ التقدم لكل طالب بشكل مستقل + حساب الإتقان والإنجاز
   ========================================================= */
(function () {
  'use strict';
  const D = window.DATA;
  const PREFIX = 'nour-en.';
  const PASS = 0.8;
  const SKILLS = ['listen', 'speak', 'read', 'write'];
  const SKILL_AR = { listen: 'الاستماع', speak: 'النطق', read: 'القراءة والفهم', write: 'الكتابة' };

  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const load = (k, def) => { try { const v = localStorage.getItem(PREFIX + k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
  const save = (k, v) => { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch (e) {} };

  /* ---------- الوحدات بالترتيب ---------- */
  // key: S1:L:A | S1:Q:g1 | S1:T  ...
  function buildUnits() {
    const units = [];
    const push = u => { u.index = units.length; units.push(u); };
    D.stage1Groups.forEach((g, gi) => {
      g.letters.forEach(l => push({ key: `S1:L:${l}`, stage: 1, group: gi, type: 'lesson', ref: l, label: l }));
      push({ key: `S1:Q:${g.id}`, stage: 1, group: gi, type: 'quiz', ref: g.id, label: 'اختبار ' + g.title });
    });
    push({ key: 'S1:T', stage: 1, group: -1, type: 'test', label: 'اختبار المرحلة الأولى' });
    D.stage2Groups.forEach((g, gi) => {
      g.items.forEach(p => push({ key: `S2:L:${p}`, stage: 2, group: gi, type: 'lesson', ref: p, label: D.patterns.find(x => x.id === p).title }));
      push({ key: `S2:Q:${g.id}`, stage: 2, group: gi, type: 'quiz', ref: g.id, label: 'اختبار ' + g.title });
    });
    push({ key: 'S2:T', stage: 2, group: -1, type: 'test', label: 'اختبار المرحلة الثانية' });
    D.stage3Groups.forEach((g, gi) => {
      g.items.forEach(s => push({ key: `S3:L:${s}`, stage: 3, group: gi, type: 'lesson', ref: s, label: D.sentences.find(x => x.id === s).emoji }));
      push({ key: `S3:Q:${g.id}`, stage: 3, group: gi, type: 'quiz', ref: g.id, label: 'اختبار ' + g.title });
    });
    push({ key: 'S3:T', stage: 3, group: -1, type: 'test', label: 'اختبار المرحلة الثالثة' });
    return units;
  }
  const UNITS = buildUnits();
  const UNIT = Object.fromEntries(UNITS.map(u => [u.key, u]));

  function freshState(studentId) {
    return {
      v: 1, student: studentId, avatar: null, created: Date.now(), lastSeen: 0,
      stars: 0, streak: { count: 0, last: null }, timeSec: 0, badges: [],
      items: {}, resume: null, stats: {}, days: {},
    };
  }

  const Store = {
    PASS, SKILLS, SKILL_AR, UNITS, UNIT,
    settings: load('settings', { owner: null, parentPin: null, rate: 1, showTr: true, arVoice: true, sfx: true, onboarded: false }),
    saveSettings() { save('settings', Store.settings); },
    state: null,

    open(studentId) {
      Store.state = load('student.' + studentId, null) || freshState(studentId);
      Store.touchDay();
      return Store.state;
    },
    has(studentId) { return !!load('student.' + studentId, null); },
    peek(studentId) { return load('student.' + studentId, null); },
    persist() { if (Store.state) { Store.state.lastSeen = Date.now(); save('student.' + Store.state.student, Store.state); } },

    touchDay() {
      const s = Store.state, t = today();
      if (s.streak.last === t) return;
      const y = new Date(); y.setDate(y.getDate() - 1);
      const ys = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
      s.streak.count = s.streak.last === ys ? s.streak.count + 1 : 1;
      s.streak.last = t;
      Store.persist();
    },
    addTime(sec) {
      const s = Store.state; if (!s) return;
      s.timeSec += sec; const t = today();
      s.days[t] = (s.days[t] || 0) + sec;
      const keys = Object.keys(s.days).sort(); while (keys.length > 60) delete s.days[keys.shift()];
    },
    addStars(n) { Store.state.stars += n; },
    stat(id, ok) {
      const st = Store.state.stats[id] || (Store.state.stats[id] = { ok: 0, bad: 0 });
      ok ? st.ok++ : st.bad++;
    },
    weakness(id) { const st = Store.state.stats[id]; if (!st) return 0.5; return (st.bad + 1) / (st.ok + st.bad + 2); },

    /* ---------- حالة الوحدات ---------- */
    item(key) { return Store.state.items[key]; },
    isComplete(key) {
      const it = Store.state.items[key]; if (!it) return false;
      return UNIT[key].type === 'lesson' ? !!it.done : !!it.passed;
    },
    isAvailable(key) {
      const u = UNIT[key];
      if (u.index === 0) return true;
      return Store.isComplete(UNITS[u.index - 1].key);
    },
    stageUnlocked(stage) {
      if (stage === 1) return true;
      return Store.isComplete(`S${stage - 1}:T`);
    },
    nextUnit() {
      for (const u of UNITS) if (!Store.isComplete(u.key)) return Store.isAvailable(u.key) ? u : null;
      return null;
    },
    record(key, result) {
      // result: {skills:{listen:..}, score, passed?}
      const prev = Store.state.items[key] || { attempts: 0 };
      const it = { ...prev, attempts: (prev.attempts || 0) + 1, ts: Date.now() };
      it.last = result.skills;
      it.lastScore = result.score;
      if (!prev.best || result.score >= (prev.score || 0)) { it.best = result.skills; it.score = result.score; }
      if (UNIT[key].type === 'lesson') it.done = true;
      else it.passed = !!(prev.passed || result.passed);
      Store.state.items[key] = it;
      Store.persist();
      return it;
    },
    resetStage(stage) {
      for (const k of Object.keys(Store.state.items)) if (k.startsWith(`S${stage}:`)) delete Store.state.items[k];
      if (Store.state.resume && Store.state.resume.key.startsWith(`S${stage}:`)) Store.state.resume = null;
      Store.persist();
    },
    resetAll() {
      const id = Store.state.student, av = Store.state.avatar;
      Store.state = freshState(id); Store.state.avatar = av; Store.touchDay(); Store.persist();
    },

    /* ---------- الإحصاءات ---------- */
    stageUnits(stage) { return UNITS.filter(u => u.stage === stage); },
    completion(stage) {
      const us = stage ? Store.stageUnits(stage) : UNITS;
      return us.filter(u => Store.isComplete(u.key)).length / us.length;
    },
    mastery(stage) {
      const us = stage ? Store.stageUnits(stage) : UNITS;
      const acc = Object.fromEntries(SKILLS.map(s => [s, { sum: 0, w: 0 }]));
      for (const u of us) {
        const it = Store.state.items[u.key]; if (!it || !it.best) continue;
        const w = u.type === 'test' ? 3 : u.type === 'quiz' ? 2 : 1;
        for (const s of SKILLS) if (typeof it.best[s] === 'number') { acc[s].sum += it.best[s] * w; acc[s].w += w; }
      }
      const skills = {};
      let tot = 0, n = 0;
      for (const s of SKILLS) { if (acc[s].w) { skills[s] = acc[s].sum / acc[s].w; tot += skills[s]; n++; } else skills[s] = null; }
      return { skills, overall: n ? tot / n : null };
    },
    weakList(limit = 6) {
      return Object.entries(Store.state.stats)
        .filter(([, v]) => v.bad > 0)
        .map(([k, v]) => ({ k, r: v.bad / (v.ok + v.bad), n: v.bad }))
        .filter(x => x.r >= 0.34)
        .sort((a, b) => b.r - a.r || b.n - a.n).slice(0, limit).map(x => x.k);
    },

    /* ---------- النسخ الاحتياطي ---------- */
    exportCode() {
      const json = JSON.stringify({ ...Store.state, resume: null });
      const b64 = btoa(unescape(encodeURIComponent(json)));
      return 'NOUR1-' + b64;
    },
    importCode(code) {
      code = String(code || '').trim().replace(/\s+/g, '');
      if (!code.startsWith('NOUR1-')) throw new Error('bad');
      const json = decodeURIComponent(escape(atob(code.slice(6))));
      const st = JSON.parse(json);
      if (!st || !st.student || !st.items) throw new Error('bad');
      save('student.' + st.student, st);
      return st.student;
    },
  };

  window.Store = Store;
})();
