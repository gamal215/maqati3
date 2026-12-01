// ---------- تقطيع الكلمة المشكولة إلى مقاطع، مع تعليل كل مقطع ----------
// القواعد (حتمية، تعمل على الرسم المشكول):
//   كل حرف عليه حركة (فتحة/ضمة/كسرة) يبدأ مقطعًا جديدًا.
//   حرف المد بلا حركة بعد حركته المجانسة (ا بعد فتحة، و بعد ضمة، ي بعد كسرة،
//   وألف خنجرية، وألف مقصورة بعد فتحة) يطيل المقطع.
//   الحرف الساكن (سكون، أو بلا علامة وليس مدًّا) يغلق المقطع.
//   الشدة حرفان: الأول ساكن يغلق ما قبله، والثاني متحرك يبدأ مقطعًا.
//   التنوين نون ساكنة: يغلق المقطع؛ وألف تنوين الفتح الصامتة لا تُعدّ.
//   «ال»: ألف الوصل في أول الكلمة مقطع مغلق باللام (أو بالحرف المشدد بعدها للشمسية).
//   ألف الوصل بعد وَ/فَ/بِ... في الدَّرْج تسقط (وَالْكِتَابُ = وَلْ|كِ|تَا|بُ).
//   ألف الجماعة الصامتة بعد واو المد أو الواو الساكنة في آخر الفعل لا تُعدّ.
// الأنواع: q قصير (ح ح) | l طويل (ح ح ا) | m مغلق (ح ح ص) | lm طويل مغلق.

import { parse, render } from './letters.js';

const NUC = ['f', 'd', 'k'];
const isMadd = (l, vowel) =>
  l.kh || (l.c === 'ا' && vowel === 'f') || (l.c === 'ى' && vowel === 'f') ||
  (l.c === 'و' && vowel === 'd') || (l.c === 'ي' && vowel === 'k');

export const TYPE_NAME = { q: 'قصير', l: 'طويل', m: 'مغلق', lm: 'طويل مغلق' };
export const TYPE_WEIGHT = { q: 1, l: 2, m: 2, lm: 3 };
export const TYPE_RULE = { q: 'r-q', l: 'r-l', m: 'r-m', lm: 'r-lm' };
const AR = ['٠', '١', '٢', '٣'];
const VN = { f: 'فتحة', d: 'ضمة', k: 'كسرة' };
const MADD_FOR = { f: 'الألف', d: 'الواو', k: 'الياء' };
const LIN = { 'و': 'الواو', 'ي': 'الياء', 'ا': 'الألف', 'ى': 'الألف المقصورة' };

export const syllabify = (word) => {
  const L = parse(word);
  // ألف خنجرية على حرف بلا حركة: الحرف مفتوح ضمنًا (ذٰلِكَ = ذَا|لِ|كَ)
  for (let i = 0; i + 1 < L.length; i++) if (L[i + 1].kh && !L[i].v && !L[i].kh) { L[i].v = 'f'; L[i].implied = true; }
  const out = [];
  let cur = null;
  let waslElided = false;
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    const prev = L[i - 1];
    const silentAlif =
      (l.c === 'ا' && !l.v && !l.kh &&
        ((prev && prev.tanwin && prev.v === 'f') ||
         (i === L.length - 1 && prev && prev.c === 'و' && (!prev.v || prev.v === 's') && !prev.shadda))) ||
      (l.c === 'ى' && !l.v && prev && prev.tanwin && prev.v === 'f' && i === L.length - 1);
    if (silentAlif) { if (cur) cur.silent = (cur.silent || []).concat(l.c); continue; }
    // ألف الوصل بعد حرف متحرك في أول الكلمة (وَ/فَ/بِ/كَ/لِ + ال، + اسْـ): تسقط في الدَّرْج
    if (i === 1 && l.c === 'ا' && !l.v && !l.kh && prev && NUC.includes(prev.v) && !prev.tanwin && L.length > 3 &&
        (L[2].v === 's' || (L[2].c === 'ل' && !L[2].v && L[3] && L[3].shadda))) {
      waslElided = true; if (cur) cur.elided = true; continue;
    }
    if (NUC.includes(l.v)) {
      let shaddaCoda = false;
      if (l.shadda && cur) { cur.coda.push({ ...l, v: 's', shadda: false, tanwin: false, fromShadda: true }); shaddaCoda = true; }
      cur = { onset: { ...l, shadda: false }, vowel: l.v, long: false, mad: null, coda: [], tanwin: !!l.tanwin, implicit: false, secondOfShadda: shaddaCoda, implied: !!l.implied };
      out.push(cur);
    } else if (l.v === 's') {
      if (cur) cur.coda.push(l);
    } else if (!cur) {
      cur = { onset: { ...l }, vowel: 'f', long: false, mad: null, coda: [], tanwin: false, implicit: true };
      out.push(cur);
    } else if ((cur.implicit || waslElided) && l.c === 'ل' && L[i + 1] && L[i + 1].shadda && !l.v) {
      cur.shamsi = true; // لام الشمسية صامتة: يغلق المقطع الحرف المشدد بعدها
      waslElided = false;
    } else if (isMadd(l, cur.vowel) && !cur.long && !cur.coda.length && !cur.tanwin && !cur.implicit) {
      cur.long = true; cur.mad = l;
    } else {
      cur.coda.push(l);
    }
  }
  const sy = out.map((s) => {
    const closed = s.coda.length > 0 || s.tanwin;
    const type = s.long ? (closed ? 'lm' : 'l') : (closed ? 'm' : 'q');
    const text = render([{ ...s.onset }]) + (s.mad ? (s.mad.kh ? 'ٰ' : s.mad.c) : '') + render(s.coda);
    return { text, type, vowel: s.vowel, closed, long: s.long, weight: TYPE_WEIGHT[type], _s: s };
  });
  // التعليل: لكل مقطع قائمة { rule, text } تبين لماذا هو من هذا النوع
  sy.forEach((m, k) => {
    const s = m._s, why = [], on = s.onset.c, next = sy[k + 1], closed = m.closed;
    const vname = VN[s.vowel];
    if (s.implicit) why.push({ rule: 'r-wasl', text: `يبدأ بألف الوصل «${on}» في أول الكلمة: تُنطق بحركة مقدّرة فتبدأ المقطع` });
    else if (s.secondOfShadda) why.push({ rule: 'r-shadda', text: `«${on}» مشددة: حرفان، الأول ساكن أغلق المقطع السابق، والثاني متحرك وحركته ${vname}، وهو الذي يبدأ هذا المقطع` });
    else why.push({ rule: 'r-start', text: `يبدأ بحرف متحرك «${on}» وحركته ${vname}${s.implied ? ' وهي فتحة ضمنية قبل الألف الخنجرية' : ''}${s.tanwin ? ' وهي حركة التنوين' : ''}` });
    if (s.long) {
      const md = s.mad.kh ? 'الألف الخنجرية' : MADD_FOR[s.vowel].replace('ال','');
      why.push({ rule: s.mad.kh ? 'r-dagger' : 'r-madd', text: `بعد ${vname} جاء حرف المد ${md} «${s.mad.kh ? 'ٰ' : s.mad.c}» من جنس الحركة، فهو حرف مد يطيل المقطع` });
    } else if (!s.tanwin || s.coda.length) {
      // لماذا لا مد؟ إن جاء بعد الحركة حرف لين مخالف للجنس نبينه
      const c0 = s.coda[0];
      if (c0 && LIN[c0.c] && !c0.fromShadda && c0.v === 's' || (c0 && LIN[c0.c] && !c0.v && !c0.fromShadda)) {
        why.push({ rule: 'r-lin', text: `بعد ${vname} جاء حرف ${LIN[c0.c].replace('ال','')} «${c0.c}» ${c0.v === 's' ? 'ساكنة' : 'بلا حركة'}، وليس من جنس الحركة، فالمد بعد ${vname} يحتاج حرف ${MADD_FOR[s.vowel].replace('ال','')}؛ فهو حرف لين ساكن لا يطيل بل يغلق` });
      }
    }
    for (const c of s.coda) {
      if (c.fromShadda) why.push({ rule: 'r-shadda', text: `«${c.c}» الأولى من الحرف المشدد ساكنة، فتغلق هذا المقطع` });
      else if (s.shamsi && c === s.coda[0] && s.implicit && !c.fromShadda) why.push({ rule: 'r-shamsi', text: `الحرف الساكن «${c.c}» يغلق المقطع` });
      else if (!(LIN[c.c] && s.coda[0] === c && !s.long)) why.push({ rule: 'r-m', text: `«${c.c}» ${c.v === 's' ? 'عليه سكون' : 'بلا حركة'}، فهو ساكن يغلق المقطع` });
    }
    if (s.tanwin) why.push({ rule: 'r-tanwin', text: `التنوين نون ساكنة في النطق، فتغلق هذا المقطع` });
    if (s.shamsi) why.push({ rule: 'r-shamsi', text: `لام «ال» لا تُنطق هنا لأن بعدها حرفًا مشددًا، فهي لام شمسية؛ يغلق المقطع بالحرف المشدد` });
    if (s.elided) why.push({ rule: 'r-wasl', text: `ألف الوصل بعد هذا الحرف تسقط في الدَّرْج فلا تُعدّ مقطعًا، ولامها الساكنة تغلق المقطع` });
    if (s.silent && s.silent.length) why.push({ rule: 'r-silent', text: `الحرف ${s.silent.join(' ')} صامت في النطق فلا يُحسب` });
    if (!closed) {
      if (next) why.push({ rule: 'r-open', text: `لا ساكن بعده: الحرف التالي «${next._s.onset.c}» متحرك فيبدأ مقطعًا جديدًا، فهذا المقطع مفتوح` });
      else why.push({ rule: 'r-open', text: `آخر الكلمة ولا ساكن بعده، فهو مفتوح` });
    }
    const head = { q: 'حركة قصيرة وليس بعدها مد ولا ساكن', l: 'حركة + مد وليس بعد المد ساكن', m: 'حركة قصيرة + ساكن بلا مد', lm: 'حركة + مد + ساكن' }[m.type];
    why.push({ rule: TYPE_RULE[m.type], text: `الحكم: ${TYPE_NAME[m.type]}، أي ${head}، ووزنه ${AR[TYPE_WEIGHT[m.type]]}` });
    m.why = why;
    m.parts = { onset: s.onset.c, vowel: vname, mad: s.mad ? s.mad.c : null, coda: s.coda.map((c) => c.c), tanwin: s.tanwin };
    delete m._s;
  });
  return sy;
};

export const countSyllables = (word) => syllabify(word).length;
export const pattern = (word) => syllabify(word).map((s) => s.type).join(' ');

// ملخص الكلمة: المقاطع والنمط والوزن والقواعد المستعملة
export const explain = (word) => {
  const sy = syllabify(word);
  const rules = [...new Set(sy.flatMap((s) => s.why.map((w) => w.rule)))];
  return {
    word, syllables: sy, count: sy.length,
    pattern: sy.map((s) => s.type).join(' '),
    patternNames: sy.map((s) => TYPE_NAME[s.type]).join(' - '),
    weight: sy.reduce((a, s) => a + s.weight, 0),
    rules,
  };
};
