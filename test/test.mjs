// اختبارات الوحدة: ثوابت على كل كلمة في بنك الجمل، وحتمية التدريبات.
import { explain, WORDS, CATEGORIES, RULES, RULE_BY_ID, syllabify, countSyllables, generate, SENTENCES, parse, render, strip, TYPE_WEIGHT } from '../src/all.js';
let pass = 0, fail = 0;
const eq = (a, b, m) => { if (a === b) pass++; else { fail++; console.log('FAIL', m, '|', a, '!=', b); } };
const ok = (c, m) => eq(!!c, true, m);

let words = 0;
for (const s of SENTENCES) for (const x of s.words) {
  words++;
  const w = render(parse(x.w));
  const sy = syllabify(w);
  ok(sy.length >= 1, 'مقطع واحد على الأقل ' + w);
  ok(sy.every((m) => m.text.length >= 1 && ['q', 'l', 'm', 'lm'].includes(m.type)), 'مقاطع سليمة ' + w);
  // كل مقطع يبدأ بحرف (لا علامة)
  ok(sy.every((m) => /^[ء-ي]/.test(m.text)), 'بداية المقطع حرف ' + w);
  // عدد المقاطع = عدد الحروف المتحركة (حركة أو تنوين) + مقطع ألف الوصل الأولي بلا حركة
  const L = parse(w);
  const voweled = L.filter((l) => ['f', 'd', 'k'].includes(l.v)).length;
  const implicit = L[0] && !L[0].v ? 1 : 0;
  eq(sy.length, voweled + implicit, 'عدد المقاطع يساوي الحركات ' + w);
  // الحروف بعد إسقاط العلامات تتطابق مع الكلمة (مع تكرار الشدة وسقوط الصامت)
  const joined = strip(sy.map((m) => m.text).join(''));
  const base = strip(w);
  ok(joined.length >= base.length - 2 && joined.length <= base.length + 1, 'طول الحروف ' + w + ' ' + joined);
  eq(countSyllables(w), sy.length, 'countSyllables');
  ok(sy.every((m) => m.weight === TYPE_WEIGHT[m.type]), 'وزن');
}
ok(words > 200, 'بنك كبير');

// البنك الجديد والتعليل
for (const x of WORDS) {
  const w = render(parse(x.w));
  const e = explain(w);
  ok(CATEGORIES[x.cat], 'تصنيف ' + w);
  ok(e.syllables.every((m) => /^[ء-ي]/.test(m.text)), 'بداية ' + w);
  ok(e.syllables.every((m) => m.why.length >= 2), 'تعليل ' + w);
  ok(e.syllables.every((m) => m.why[m.why.length - 1].rule === 'r-' + m.type), 'قاعدة الحكم ' + w);
  ok(e.rules.every((r) => RULE_BY_ID[r]), 'قواعد معروفة ' + w);
  eq(e.weight, e.syllables.reduce((a, m) => a + m.weight, 0), 'وزن ' + w);
  eq(e.pattern.split(' ').length, e.count, 'نمط ' + w);
  // اتساق: كل مقطع مغلق يذكر سببًا للإغلاق، وكل طويل يذكر مدًّا
  ok(e.syllables.every((m) => !m.closed || m.why.some((y) => /يغلق|تغلق/.test(y.text))), 'سبب الإغلاق ' + w);
  ok(e.syllables.every((m) => !m.long || m.why.some((y) => /مد/.test(y.text))), 'سبب الطول ' + w);
  ok(e.syllables.every((m) => m.long || !m.why.some((y) => y.rule === 'r-madd')), 'لا مد في القصير ' + w);
}
ok(WORDS.length >= 100, 'بنك كلمات');
ok(RULES.length >= 14, 'كتيّب');
// قواعد حدّية
const T = (w) => syllabify(w).map((m) => m.type).join(' ');
eq(T('بَيْتٌ'), 'm m', 'حرف لين'); eq(T('وَالْكِتَابُ'), 'm q l q', 'سقوط الوصل');
eq(syllabify('بَيْتٌ')[0].why.some((y) => y.rule === 'r-lin'), true, 'تعليل اللين');
eq(syllabify('الشَّمْسُ')[0].why.some((y) => y.rule === 'r-shamsi'), true, 'تعليل الشمسية');
for (const seed of [1, 2, 3, 4]) for (const e of generate({ type: 'mixed', count: 12, level: 3, seed })) ok(e.type === 'count' || e.why, 'تعليل التدريب');
const a = generate({ type: 'mixed', count: 20, level: 3, seed: 5 });
const b = generate({ type: 'mixed', count: 20, level: 3, seed: 5 });
eq(JSON.stringify(a), JSON.stringify(b), 'حتمية البذرة');
for (const seed of [1, 2, 3, 9, 77]) for (const type of ['count', 'kind', 'split', 'mixed']) {
  const g = generate({ type, count: 10, level: 3, seed });
  eq(g.length, 10, 'عدد ' + type);
  for (const e of g) {
    if (e.type === 'count') { eq(e.choices[e.answer], syllabify(e.word).length, 'جواب العدد'); eq(new Set(e.choices).size, e.choices.length, 'مكرر'); }
    if (e.type === 'kind') { ok(e.choices[e.answer], 'جواب النوع'); eq(new Set(e.choices).size, 4, 'مكرر'); }
    if (e.type === 'split') ok(e.syllables.length >= 2, 'تقطيع');
  }
}
console.log(`نجح ${pass}، فشل ${fail}`);
process.exit(fail ? 1 : 0);
