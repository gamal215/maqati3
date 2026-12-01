// ---------- حروف وحركات ----------
// تمثيل الكلمة: مصفوفة { c, v, shadda, tanwin } لكل حرف، حيث
// v ∈ f (فتحة) d (ضمة) k (كسرة) s (سكون) '' (بلا حركة ظاهرة).
// التنوين يُسجَّل في tanwin وحركته تبقى في v.

export const DIACRITICS = /[ً-ْٰ]/g;

export const VOWEL_MARK = { 'َ': 'f', 'ُ': 'd', 'ِ': 'k', 'ْ': 's' };
export const TANWIN_MARK = { 'ً': 'f', 'ٌ': 'd', 'ٍ': 'k' };

// تفكيك كلمة مشكولة إلى حروف تحمل حركاتها.
export const parse = (w) => {
  const out = [];
  for (const ch of w) {
    if (VOWEL_MARK[ch]) {
      const last = out[out.length - 1];
      if (last) last.v = VOWEL_MARK[ch];
    } else if (TANWIN_MARK[ch]) {
      const last = out[out.length - 1];
      if (last) { last.v = TANWIN_MARK[ch]; last.tanwin = true; }
    } else if (ch === 'ّ') {
      const last = out[out.length - 1];
      if (last) last.shadda = true;
    } else if (ch === 'ٰ') {
      // ألف خنجرية: حرف مد مصغّر، يُعامل كألف مد
      out.push({ c: 'ا', v: '', shadda: false, tanwin: false, kh: true });
    } else {
      out.push({ c: ch, v: '', shadda: false, tanwin: false });
    }
  }
  return out;
};

// إعادة بناء الكلمة من تمثيلها: حرف + شدة + حركة (أو تنوين).
const MARK_OF = { f: 'َ', d: 'ُ', k: 'ِ', s: 'ْ' };
const TANWIN_OF = { f: 'ً', d: 'ٌ', k: 'ٍ' };
export const render = (letters) =>
  letters.map((l) => {
    let s = l.c;
    if (l.shadda) s += 'ّ';
    if (l.tanwin) s += TANWIN_OF[l.v];
    else if (l.v) s += MARK_OF[l.v];
    return s;
  }).join('');

// تجريد التشكيل كله.
export const strip = (w) => w.replace(DIACRITICS, '');

// حرف المد بلا حركة بعد حركة مطابقة يُعامل كأنه يحمل تلك الحركة
// (نفس معاملة صحّح: الياء الساكنة كسرة، والواو الساكنة ضمة).
const MADD_VOWEL = { 'ا': 'f', 'و': 'd', 'ي': 'k' };
export const effectiveVowel = (letters, i) => {
  const l = letters[i];
  if (!l) return '';
  if (l.v) return l.v;
  if (MADD_VOWEL[l.c] && i > 0 && letters[i - 1].v === MADD_VOWEL[l.c]) return MADD_VOWEL[l.c];
  return '';
};

// آخر حركة حقيقية قبل الموضع i (حروف المد تحسب بحركتها المطابقة).
export const prevVowel = (letters, i) => {
  for (let j = i - 1; j >= 0; j--) {
    const v = effectiveVowel(letters, j);
    if (v) return { v, j, madd: !letters[j].v && !!MADD_VOWEL[letters[j].c] };
  }
  return { v: '', j: -1, madd: false };
};

export const HAMZAS = ['أ', 'إ', 'ئ', 'ؤ', 'ء'];
export const isHamza = (c) => HAMZAS.includes(c);
