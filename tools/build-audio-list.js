// يجمع كل النصوص المطلوب تحويلها لصوت ويكتب tools/audio-list.json
// الاستخدام: node tools/build-audio-list.js && py tools/gen-audio.py
const fs = require('fs');
const path = require('path');
const D = require('../js/data.js');

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const EN = 'en-US-JennyNeural', AR = 'ar-SA-HamedNeural';
const out = new Map();
const add = (file, text, voice, rate) => { if (!out.has(file)) out.set(file, { file, text, voice, rate: rate || '-10%' }); };
const word = w => add(`en/w-${slug(w)}.mp3`, w, EN, '-15%');
const sent = s => add(`en/s-${slug(s)}.mp3`, s, EN, '-12%');

for (const L of D.letters) {
  add(`en/n-${L.low}.mp3`, L.nameSay, EN, '-10%');
  add(`en/x-${L.low}.mp3`, `${L.soundSay}... ${L.soundSay}... ${L.word.en}.`, EN, '-20%');
  word(L.word.en);
  L.words.forEach(w => word(w.en));
  add(`ar/tip-${L.low}.mp3`, L.tip.replace(/[A-Za-z]/g, m => m), AR, '-5%');
}
for (const p of D.patterns) {
  p.words.forEach(w => word(w.en));
  sent(p.sentence.en);
  add(`ar/rule-${p.id}.mp3`, p.rule, AR, '-5%');
}
for (const s of D.sentences) {
  if (s.en.includes('{name}')) D.students.forEach(st => sent(s.en.replace('{name}', st.en)));
  else sent(s.en);
  s.en.replace('{name}', '').replace(/[.,!?]/g, '').split(/\s+/).filter(Boolean).forEach(w => word(w));
}
Object.keys(D.glossary).forEach(word);
D.students.forEach(st => word(st.en));
['Great job!', 'Excellent!', 'Awesome!', 'Well done!', 'Perfect!', 'Amazing!'].forEach(sent);

const P = D.phrases;
P.praise.forEach((t, i) => add(`ar/praise-${i}.mp3`, t, AR, '+0%'));
P.retry.forEach((t, i) => add(`ar/retry-${i}.mp3`, t, AR, '-5%'));
Object.entries(P.stepIntro).forEach(([k, t]) => add(`ar/step-${k}.mp3`, t, AR, '-5%'));
['lessonDone', 'quizPass', 'quizFail', 'stagePass', 'welcomeBack'].forEach(k => add(`ar/${k}.mp3`, P[k], AR, '-5%'));
D.students.forEach(st => {
  add(`ar/hello-${st.id}.mp3`, `أهلاً ${st.name}! أنا معلمك خالد، وسأرافقك في رحلة تعلّم الإنجليزية خطوة بخطوة`, AR, '-5%');
  add(`ar/back-${st.id}.mp3`, `أهلاً بعودتك يا ${st.name}! هيا نكمل من حيث توقفنا`, AR, '-5%');
});
add('ar/stage1-intro.mp3', 'في المرحلة الأولى سنتعلم الحروف الإنجليزية: اسم كل حرف وصوته، ونقرأ كلمات بسيطة', AR, '-5%');
add('ar/stage2-intro.mp3', 'في المرحلة الثانية سنتعلم الحروف المركبة، مثل sh و th، ومتى نقرأ الحرف بصوت مختلف', AR, '-5%');
add('ar/stage3-intro.mp3', 'في المرحلة الثالثة سنقرأ ونكتب جملاً كاملة ونفهم معناها', AR, '-5%');
add('ar/mic-tip.mp3', 'اضغط على المايكروفون ثم انطق بصوت واضح', AR, '-5%');

const list = [...out.values()];
fs.writeFileSync(path.join(__dirname, 'audio-list.json'), JSON.stringify(list, null, 1));
console.log('clips:', list.length);
