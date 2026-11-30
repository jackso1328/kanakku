import { toPhoneticKey, transliterateTamilToRoman } from './tamilNormalizer';

interface NumberLexEntry {
  forms: string[];
  value: number;
  kind: 'unit' | 'ten' | 'hundred' | 'thousand';
}

// Comprehensive Tamil + Tanglish + English spoken number lexicon
const NUMBER_LEXICON: NumberLexEntry[] = [
  // Thousands
  { forms: ['aayiram', 'ayiram', 'ஆயிரம்', 'aayirathi', 'ஆயிரத்தி', 'thousand'], value: 1000, kind: 'thousand' },
  { forms: ['irandaayiram', 'rendaayiram', 'இரண்டாயிரம்', 'ரெண்டாயிரம்'], value: 2000, kind: 'thousand' },
  { forms: ['moovaayiram', 'moonaayiram', 'மூவாயிரம்'], value: 3000, kind: 'thousand' },
  { forms: ['naalaayiram', 'நாலாயிரம்'], value: 4000, kind: 'thousand' },
  { forms: ['aiyaayiram', 'anjaayiram', 'ஐயாயிரம்', 'அஞ்சாயிரம்'], value: 5000, kind: 'thousand' },

  // Hundreds (including oblique/combining forms like noothi / irunoothi)
  { forms: ['nooru', 'நூறு', 'noothi', 'noorthi', 'nootri', 'நூத்தி', 'நூற்று', 'hundred'], value: 100, kind: 'hundred' },
  { forms: ['irunooru', 'இருநூறு', 'irunoothi', 'irunoorthi', 'இருநூத்தி'], value: 200, kind: 'hundred' },
  { forms: ['munnooru', 'முந்நூறு', 'முன்னூறு', 'munnoothi', 'முந்நூத்தி', 'முன்னூத்தி'], value: 300, kind: 'hundred' },
  { forms: ['naanooru', 'நானூறு', 'naanoothi', 'நானூத்தி'], value: 400, kind: 'hundred' },
  { forms: ['ainooru', 'ainnooru', 'ஐந்நூறு', 'ஐநூறு', 'ainoothi', 'ஐந்நூத்தி', 'ஐநூத்தி'], value: 500, kind: 'hundred' },
  { forms: ['aranooru', 'arunooru', 'அறுநூறு', 'அறநூறு', 'aranoothi', 'arunoothi'], value: 600, kind: 'hundred' },
  { forms: ['ezhunooru', 'elunooru', 'எழுநூறு', 'ezhunoothi', 'எழுநூத்தி'], value: 700, kind: 'hundred' },
  { forms: ['ennooru', 'எண்ணூறு', 'ennoothi', 'எண்ணூத்தி'], value: 800, kind: 'hundred' },
  { forms: ['thollayiram', 'thollaayiram', 'தொள்ளாயிரம்', 'thollayirathi', 'தொள்ளாயிரத்தி'], value: 900, kind: 'hundred' },

  // Tens (cardinal and oblique -bathi/-vathi/-pathi forms for compounds like ezhubathi anju = 75)
  { forms: ['pathu', 'பத்து', 'ten'], value: 10, kind: 'ten' },
  { forms: ['pathinoru', 'பதினொன்று', 'பதினொன்னு', 'eleven'], value: 11, kind: 'ten' },
  { forms: ['pannirendu', 'panirendu', 'பன்னிரண்டு', 'பன்னெண்டு', 'twelve'], value: 12, kind: 'ten' },
  { forms: ['pathimoonu', 'பதின்மூன்று', 'பதிமூணு', 'thirteen'], value: 13, kind: 'ten' },
  { forms: ['pathinaalu', 'பதினான்கு', 'பதினாலு', 'fourteen'], value: 14, kind: 'ten' },
  { forms: ['pathinainthu', 'pathinanju', 'பதினைந்து', 'பதினஞ்சு', 'fifteen'], value: 15, kind: 'ten' },
  { forms: ['pathinaaru', 'பதினாறு', 'sixteen'], value: 16, kind: 'ten' },
  { forms: ['pathinezhu', 'பதினேழு', 'seventeen'], value: 17, kind: 'ten' },
  { forms: ['pathinettu', 'பதினெட்டு', 'eighteen'], value: 18, kind: 'ten' },
  { forms: ['pathombathu', 'பத்தொன்பது', 'nineteen'], value: 19, kind: 'ten' },

  { forms: ['irubathu', 'iruvathu', 'இருபது', 'irubathi', 'iruvathi', 'இருபத்தி', 'twenty'], value: 20, kind: 'ten' },
  { forms: ['muppathu', 'முப்பது', 'muppathi', 'முப்பத்தி', 'thirty'], value: 30, kind: 'ten' },
  { forms: ['naarpathu', 'naapathu', 'நாற்பது', 'நாப்பது', 'naarpathi', 'naapathi', 'நாப்பத்தி', 'forty'], value: 40, kind: 'ten' },
  { forms: ['aimbathu', 'ambathu', 'ஐம்பது', 'அம்பது', 'aimbathi', 'ambathi', 'ஐம்பத்தி', 'அம்பத்தி', 'fifty'], value: 50, kind: 'ten' },
  { forms: ['arubathu', 'aruvathu', 'அறுபது', 'arubathi', 'aruvathi', 'அறுபத்தி', 'sixty'], value: 60, kind: 'ten' },
  { forms: ['ezhubathu', 'ezhuvathu', 'elupathu', 'எழுபது', 'ezhubathi', 'ezhuvathi', 'elupathi', 'எழுபத்தி', 'seventy'], value: 70, kind: 'ten' },
  { forms: ['enbathu', 'எண்பது', 'enbathi', 'எண்பத்தி', 'eighty'], value: 80, kind: 'ten' },
  { forms: ['thonnooru', 'thonnuru', 'தொண்ணூறு', 'thonnoothi', 'thonnuthi', 'தொண்ணூத்தி', 'ninety'], value: 90, kind: 'ten' },

  // Units (note: 'oru'/'one' handled carefully so "oru message anuppu" doesn't become ₹1!)
  { forms: ['onnu', 'ondru', 'ஒன்று', 'ஒண்ணு'], value: 1, kind: 'unit' },
  { forms: ['rendu', 'irandu', 'ரெண்டு', 'இரண்டு', 'two'], value: 2, kind: 'unit' },
  { forms: ['moonu', 'moondru', 'மூணு', 'மூன்று', 'three'], value: 3, kind: 'unit' },
  { forms: ['naalu', 'naangu', 'நாலு', 'நான்கு', 'four'], value: 4, kind: 'unit' },
  { forms: ['anju', 'ainthu', 'அஞ்சு', 'ஐந்து', 'five'], value: 5, kind: 'unit' },
  { forms: ['aaru', 'ஆறு', 'six'], value: 6, kind: 'unit' },
  { forms: ['ezhu', 'ஏழு', 'seven'], value: 7, kind: 'unit' },
  { forms: ['ettu', 'எட்டு', 'eight'], value: 8, kind: 'unit' },
  { forms: ['ombathu', 'onbathu', 'ஒன்பது', 'nine'], value: 9, kind: 'unit' },
];

const PHONETIC_NUMBER_MAP = new Map<string, { value: number; kind: NumberLexEntry['kind'] }>();

for (const entry of NUMBER_LEXICON) {
  for (const f of entry.forms) {
    const key = toPhoneticKey(f);
    if (key) {
      PHONETIC_NUMBER_MAP.set(key, { value: entry.value, kind: entry.kind });
    }
  }
}

// Half-value suffix words like "arai" (half -> +50 on hundreds, +500 on thousands) or "mukkaal"
const ARAI_KEYS = new Set([toPhoneticKey('arai'), toPhoneticKey('அரை')]);

export interface NumberSpan {
  value: number;
  startToken: number;
  endToken: number; // inclusive
  fromDigits: boolean;
  rawText: string;
}

function matchNumberToken(token: string): { value: number; kind: NumberLexEntry['kind'] } | null {
  const key = toPhoneticKey(token);
  if (!key) return null;
  const direct = PHONETIC_NUMBER_MAP.get(key);
  if (direct) return direct;
  return null;
}

/**
 * Parses standalone Tamil/Tanglish number word strings into a numeric value.
 * Examples:
 * - "nooru" -> 100
 * - "irunooru" -> 200
 * - "munnooru" -> 300
 * - "naanooru" -> 400
 * - "ainooru" -> 500
 * - "aayiram" -> 1000
 * - "ezhubathi" -> 70
 * - "ezhubathi anju" -> 75
 * - "thonnooru" -> 90
 * - "irunoothi aimbathu" -> 250
 * - "aayirathi ainooru" -> 1500
 */
export function parseTamilNumberWords(phrase: string): number | null {
  const spans = extractNumberSpans(phrase);
  if (spans.length === 0) return null;
  return spans[0].value;
}

/**
 * Scans a sentence and extracts all numeric spans (both digits and compound Tamil number words)
 * along with their token indices so the parser can distinguish item quantities ("2 kg") from rupee amounts ("180 rupees").
 */
export function extractNumberSpans(sentence: string): NumberSpan[] {
  const roman = transliterateTamilToRoman(sentence)
    .replace(/[,₹]/g, '')
    .replace(/(\d+)([a-zA-Z]+)/g, '$1 $2');

  const rawTokens = roman
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const spans: NumberSpan[] = [];
  let i = 0;

  while (i < rawTokens.length) {
    const clean = rawTokens[i].replace(/[^a-zA-Z0-9.]/g, '');

    // Check digits first
    if (/^\d+(\.\d+)?$/.test(clean)) {
      const digitVal = parseFloat(clean);
      // Check if followed by "aayiram" / "nooru" multiplier e.g. "2 aayiram" -> 2000, "5 nooru" -> 500
      const nextMatch = i + 1 < rawTokens.length ? matchNumberToken(rawTokens[i + 1]) : null;
      if (nextMatch && (nextMatch.value === 100 || nextMatch.value === 1000)) {
        spans.push({
          value: digitVal * nextMatch.value,
          startToken: i,
          endToken: i + 1,
          fromDigits: true,
          rawText: `${rawTokens[i]} ${rawTokens[i + 1]}`,
        });
        i += 2;
        continue;
      }

      spans.push({
        value: digitVal,
        startToken: i,
        endToken: i,
        fromDigits: true,
        rawText: rawTokens[i],
      });
      i += 1;
      continue;
    }

    // Check spoken number word ("oru" before thousand/hundred acts as multiplier 1)
    const cleanKey = toPhoneticKey(clean);
    const isOru = cleanKey === toPhoneticKey('oru') || cleanKey === toPhoneticKey('ஒரு');
    const firstMatch = matchNumberToken(clean);

    if (isOru && i + 1 < rawTokens.length) {
      const nextMatch = matchNumberToken(rawTokens[i + 1]);
      if (nextMatch && (nextMatch.kind === 'hundred' || nextMatch.kind === 'thousand')) {
        // Let the loop start at i, consume 'oru' + compound number
        let total = 0;
        let current = nextMatch.value;
        let end = i + 1;
        while (end + 1 < rawTokens.length) {
          const m = matchNumberToken(rawTokens[end + 1]);
          if (m && m.value < current) {
            total += current;
            current = m.value;
            end += 1;
          } else {
            break;
          }
        }
        total += current;
        spans.push({
          value: total,
          startToken: i,
          endToken: end,
          fromDigits: false,
          rawText: rawTokens.slice(i, end + 1).join(' '),
        });
        i = end + 1;
        continue;
      }
    }

    if (firstMatch) {
      // Combine descending additive sequences (e.g., aayirathi [1000] + ainooru [500] + ezhubathi [70] + anju [5] = 1575)
      // Also handle multiplier like "rendu [2] aayiram [1000]" -> 2000
      let total = 0;
      let current = firstMatch.value;
      let end = i;

      if (
        firstMatch.kind === 'unit' &&
        end + 1 < rawTokens.length
      ) {
        const mult = matchNumberToken(rawTokens[end + 1]);
        if (mult && (mult.value === 100 || mult.value === 1000)) {
          current = firstMatch.value * mult.value;
          end += 1;
        }
      }

      while (end + 1 < rawTokens.length) {
        const nextToken = rawTokens[end + 1];
        const nextKey = toPhoneticKey(nextToken);
        if (ARAI_KEYS.has(nextKey) && current >= 100) {
          total += current + (current >= 1000 ? 500 : 50);
          current = 0;
          end += 1;
          break;
        }
        const m = matchNumberToken(nextToken);
        if (!m) break;

        // Only combine when strictly descending in magnitude (1000 -> 500 -> 70 -> 5)
        if (m.value < current && current >= 10) {
          total += current;
          current = m.value;
          end += 1;
        } else {
          break;
        }
      }

      total += current;
      spans.push({
        value: total,
        startToken: i,
        endToken: end,
        fromDigits: false,
        rawText: rawTokens.slice(i, end + 1).join(' '),
      });
      i = end + 1;
      continue;
    }

    i += 1;
  }

  return spans;
}
