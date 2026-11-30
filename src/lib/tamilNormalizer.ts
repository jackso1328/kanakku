// Deterministic Tamil Unicode -> Roman transliterator and phonetic key normalizer
// Handles mixed Tamil script, romanized Tanglish, and English in the same sentence.

const INDEPENDENT_VOWELS: Record<string, string> = {
  அ: 'a',
  ஆ: 'aa',
  இ: 'i',
  ஈ: 'ee',
  உ: 'u',
  ஊ: 'oo',
  எ: 'e',
  ஏ: 'e',
  ஐ: 'ai',
  ஒ: 'o',
  ஓ: 'oo',
  ஔ: 'au',
};

const CONSONANT_BASES: Record<string, string> = {
  க: 'k',
  ங: 'ng',
  ச: 's',
  ஞ: 'nj',
  ட: 't',
  ண: 'n',
  த: 'th',
  ந: 'n',
  ப: 'p',
  ம: 'm',
  ய: 'y',
  ர: 'r',
  ல: 'l',
  வ: 'v',
  ழ: 'zh',
  ள: 'l',
  ற: 'r',
  ன: 'n',
  // Grantha consonants used in loanwords & names (Ramesh, Lakshmi, etc.)
  ஜ: 'j',
  ஷ: 'sh',
  ஸ: 's',
  ஹ: 'h',
};

const VOWEL_SIGNS: Record<string, string> = {
  'ா': 'aa',
  'ி': 'i',
  'ீ': 'ee',
  'ு': 'u',
  'ூ': 'oo',
  'ெ': 'e',
  'ே': 'e',
  'ை': 'ai',
  'ொ': 'o',
  'ோ': 'oo',
  'ௌ': 'au',
};

const PULLI = '்';
const AYTHAM = 'ஃ';

const TAMIL_DIGITS: Record<string, string> = {
  '௦': '0',
  '௧': '1',
  '௨': '2',
  '௩': '3',
  '௪': '4',
  '௫': '5',
  '௬': '6',
  '௭': '7',
  '௮': '8',
  '௯': '9',
};

/**
 * Converts Tamil Unicode script into readable romanized Tanglish while leaving
 * existing Latin letters and numbers intact.
 */
export function transliterateTamilToRoman(input: string): string {
  let out = '';
  const chars = Array.from(input);

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];

    if (TAMIL_DIGITS[ch]) {
      out += TAMIL_DIGITS[ch];
      continue;
    }

    if (INDEPENDENT_VOWELS[ch]) {
      out += INDEPENDENT_VOWELS[ch];
      continue;
    }

    if (ch === AYTHAM) {
      out += 'k';
      continue;
    }

    if (CONSONANT_BASES[ch]) {
      const base = CONSONANT_BASES[ch];
      // Check conjunct க்ஷ (ksha)
      if (ch === 'க' && next === PULLI && chars[i + 2] === 'ஷ') {
        const afterSha = chars[i + 3];
        if (afterSha === PULLI) {
          out += 'ksh';
          i += 3;
        } else if (afterSha && VOWEL_SIGNS[afterSha]) {
          out += 'ksh' + VOWEL_SIGNS[afterSha];
          i += 3;
        } else {
          out += 'ksha';
          i += 2;
        }
        continue;
      }

      if (next === PULLI) {
        out += base;
        i += 1;
      } else if (next && VOWEL_SIGNS[next]) {
        out += base + VOWEL_SIGNS[next];
        i += 1;
      } else {
        out += base + 'a';
      }
      continue;
    }

    if (VOWEL_SIGNS[ch] || ch === PULLI) {
      continue;
    }

    out += ch;
  }

  return out;
}

/**
 * Produces a canonical phonetic key for a single token or phrase so Tamil script
 * and diverse Tanglish spellings match deterministically without exact spelling.
 */
export function toPhoneticKey(word: string): string {
  const roman = transliterateTamilToRoman(word)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim();

  if (!roman) return '';

  return roman
    .replace(/ksh/g, 'ks')
    .replace(/x/g, 'ks')
    .replace(/tsch|tch|ts/g, 's')
    .replace(/sh|ch/g, 's')
    .replace(/zh/g, 'l')
    .replace(/dh|th/g, 't')
    .replace(/bh|b/g, 'p')
    .replace(/gh|g/g, 'k')
    .replace(/d/g, 't')
    .replace(/w/g, 'v')
    .replace(/z/g, 's')
    .replace(/ph/g, 'p')
    .replace(/aa+/g, 'a')
    .replace(/ee+|ii+/g, 'i')
    .replace(/oo+|uu+/g, 'u')
    .replace(/ae/g, 'e')
    .replace(/([a-z])\1+/g, '$1');
}

/**
 * Normalizes a full sentence into clean lowercase romanized tokens while keeping numbers
 * and unit words accessible to the parser.
 */
export function normalizeSentence(input: string): string {
  return transliterateTamilToRoman(input)
    .toLowerCase()
    .replace(/₹|rs\.?|inr/gi, ' rupees ')
    .replace(/[,;:!?()[\]{}"'`]+/g, ' ')
    .replace(/([a-z])-(ku|kku)\b/gi, '$1 $2')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Levenshtein edit distance for fuzzy matching names and Tanglish variants.
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);

  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[b.length];
}

export function similarityScore(a: string, b: string): number {
  const ka = toPhoneticKey(a);
  const kb = toPhoneticKey(b);
  if (!ka || !kb) return 0;
  if (ka === kb) return 1;
  const maxLen = Math.max(ka.length, kb.length);
  const dist = levenshteinDistance(ka, kb);
  return Math.max(0, 1 - dist / maxLen);
}
