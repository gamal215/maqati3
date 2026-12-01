// ---------- تدريبات المقاطع ----------
// generate({ type, count, level, seed })
//   count: كم مقطعًا في الكلمة؟   kind: ما نوع المقطع المحدد؟   split: قطّع الكلمة
import { SENTENCES } from './bank.js';
import { WORDS } from './words.js';
import { syllabify, explain, TYPE_NAME } from './syllables.js';
import { makeRng } from './rng.js';
import { render, parse } from './letters.js';

const wordsAt = (level) => {
  const seen = new Set(), out = [];
  for (const s of SENTENCES) {
    if (s.level > level) continue;
    for (const x of s.words) {
      const w = render(parse(x.w));
      if (!seen.has(w)) { seen.add(w); out.push(w); }
    }
  }
  for (const x of WORDS) {
    if (x.level > level) continue;
    const w = render(parse(x.w));
    if (!seen.has(w)) { seen.add(w); out.push(w); }
  }
  return out;
};

const KINDS = ['q', 'l', 'm', 'lm'];

export const generate = ({ type = 'mixed', count = 8, level = 3, seed = 1 } = {}) => {
  const rng = makeRng(seed);
  const pool = wordsAt(level);
  const out = [];
  let guard = count * 60;
  while (out.length < count && guard-- > 0) {
    const w = rng.pick(pool);
    const sy = syllabify(w);
    const t = type === 'mixed' ? rng.pick(['count', 'kind', 'split', 'pattern']) : type;
    const why = (k) => sy[k].why.map((x) => x.text).join('؛ ');
    if (t === 'count') {
      const n = sy.length;
      const opts = [...new Set([n, n + 1, Math.max(1, n - 1), n + 2])].slice(0, 4);
      const choices = rng.shuffle(opts);
      out.push({ type: 'count', prompt: 'كَمْ عَدَدُ مَقَاطِعِ الكَلِمَةِ؟', word: w, choices, answer: choices.indexOf(n), key: sy.map((s) => s.text).join(' | ') });
    } else if (t === 'kind') {
      const k = rng.int(sy.length);
      const choices = rng.shuffle(KINDS.slice());
      out.push({ type: 'kind', prompt: 'مَا نَوْعُ المَقْطَعِ المُحَدَّدِ؟', word: w, target: k, syllables: sy.map((s) => s.text), choices: choices.map((c) => TYPE_NAME[c]), answer: choices.indexOf(sy[k].type), key: sy.map((s) => s.text + ' (' + TYPE_NAME[s.type] + ')').join(' | '), why: why(k) });
    } else if (t === 'pattern') {
      const n = sy.map((s) => TYPE_NAME[s.type]).join(' - ');
      const alt = new Set([n]);
      let g = 30;
      while (alt.size < 4 && g--) { const q = sy.map((s) => TYPE_NAME[rng.pick(KINDS)]).join(' - '); alt.add(q); }
      const choices = rng.shuffle([...alt]);
      if (choices.length === 4) out.push({ type: 'pattern', prompt: 'مَا نَمَطُ مَقَاطِعِ الكَلِمَةِ؟', word: w, choices, answer: choices.indexOf(n), key: n, why: sy.map((s) => s.text + ': ' + s.why[s.why.length - 1].text).join(' | ') });
    } else if (sy.length >= 2) {
      out.push({ type: 'split', prompt: 'قَطِّعِ الكَلِمَةَ إِلَى مَقَاطِعِهَا:', word: w, key: sy.map((s) => s.text).join(' | '), why: sy.map((s) => s.text + ': ' + s.why[s.why.length - 1].text).join(' | '), syllables: sy.map((s) => s.text) });
    }
  }
  return out;
};
