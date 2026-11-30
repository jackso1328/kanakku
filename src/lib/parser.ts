import type { ActionIntent, Customer, ParsedAction, SpeechLanguage } from '../types';
import {
  normalizeSentence,
  similarityScore,
  toPhoneticKey,
  transliterateTamilToRoman,
} from './tamilNormalizer';
import { extractNumberSpans } from './tamilNumbers';

const DAY_MS = 24 * 60 * 60 * 1000;

const HONORIFIC_KEYS = new Set(
  [
    'akka', 'அக்கா',
    'anna', 'annan', 'அண்ணா', 'அண்ணன்',
    'amma', 'அம்மா',
    'aiya', 'ayya', 'ஐயா',
    'thambi', 'தம்பி',
    'maama', 'mama', 'மாமா',
    'paatti', 'patti', 'பாட்டி',
    'chechi', 'chetta', 'sir', 'madam',
  ].map(toPhoneticKey)
);

const DATIVE_SUFFIX_KEYS = new Set(
  ['ku', 'kku', 'ukku', 'vukku', 'க்கு', 'கு', 'oda', 'udaiya'].map(toPhoneticKey)
);

const UNIT_KEYS = new Set(
  [
    'kg', 'kilo', 'kilogram', 'கிலோ',
    'g', 'gm', 'gram', 'grams', 'கிராம்',
    'l', 'ltr', 'litre', 'liter', 'litres', 'லிட்டர்',
    'ml', 'மில்லி',
    'packet', 'packets', 'pkt', 'pack', 'பாக்கெட்',
    'moottai', 'mootai', 'bag', 'மூட்டை',
    'bottle', 'பாட்டில்',
    'dozen', 'டஜன்',
    'tray', 'டிரே',
    'dabba', 'box', 'டப்பா',
    'piece', 'pcs', 'பீஸ்',
  ].map(toPhoneticKey)
);

const CURRENCY_KEYS = new Set(
  [
    'rupees', 'rupee', 'rupa', 'rooba', 'ruba', 'roobai', 'rubai',
    'ரூபாய்', 'ரூபா', 'rs', 'inr',
  ].map(toPhoneticKey)
);

const CREDIT_LEXICON = [
  'kadan', 'கடன்',
  'udhaar', 'udhar', 'உதார்',
  'ezhuthiko', 'ezhuthikonga', 'ezhuthu', 'எழுதிக்கோ', 'எழுது',
  'kanakkula', 'kanakku', 'கணக்குல',
  'credit',
  'vaanginaanga', 'வாங்கினாங்க',
].map(toPhoneticKey);

const BAAKI_KEYS = new Set(['baaki', 'baki', 'பாக்கி', 'niluvai', 'நிலுவை'].map(toPhoneticKey));

const PAYMENT_LEXICON = [
  'thirumba', 'திரும்ப',
  'thiruppi', 'திருப்பி',
  'kuduthaanga', 'kuduthanga', 'கொடுத்தாங்க',
  'kuduthutaanga', 'கொடுத்துட்டாங்க',
  'thanthaanga', 'தந்தாங்க',
  'vasool', 'வசூல்',
  'varavu', 'வரவு',
  'paid', 'payment', 'settled',
  'kattitaanga', 'கட்டிட்டாங்க',
].map(toPhoneticKey);

const REMINDER_LEXICON = [
  'reminder', 'remind',
  'ninaivootu', 'ninaivoottu', 'ninaivootal', 'நினைவூட்டு', 'நினைவூட்டல்',
  'nyaabagam', 'nyabagam', 'ஞாபகம்', 'ஞாபகப்படுத்து',
].map(toPhoneticKey);

const MESSAGE_LEXICON = [
  'message', 'msg', 'மெசேஜ்',
  'whatsapp', 'வாட்ஸ்அப்',
  'sms',
].map(toPhoneticKey);

const ANUPPU_KEYS = new Set(
  ['anuppu', 'anuppunga', 'அனுப்பு', 'send', 'podu', 'போடு'].map(toPhoneticKey)
);

const GROCERY_NOUN_KEYS = new Set(
  [
    'arisi', 'அரிசி', 'ponni', 'பொன்னி', 'rice',
    'paruppu', 'பருப்பு', 'thuvaram', 'துவரம்', 'ulutham', 'உளுத்தம்',
    'ennai', 'எண்ணெய்', 'nallennai', 'நல்லெண்ணெய்', 'oil',
    'sarkarai', 'sakkarai', 'சர்க்கரை', 'sugar',
    'paal', 'பால்', 'milk',
    'muttai', 'முட்டை', 'egg', 'eggs',
    'maavu', 'மாவு', 'atta', 'ஆட்டா', 'godhumai', 'கோதுமை',
    'tea', 'டீ', 'coffee', 'காபி', 'thool', 'தூள்',
    'uppu', 'உப்பு', 'salt',
    'puli', 'புளி',
    'nei', 'நெய்', 'ghee',
    'soap', 'சோப்பு',
    'biscuit', 'பிஸ்கட்',
    'bread', 'பிரெட்',
    'ravai', 'ரவை', 'semiya', 'சேமியா',
    'maligai', 'மளிகை', 'saamaan', 'சாமான்',
    'vengayam', 'வெங்காயம்', 'thakkali', 'தக்காளி', 'milagai', 'மிளகாய்',
  ].map(toPhoneticKey)
);

const WEEKDAY_MAP: Array<{ dayIndex: number; labelTamil: string; labelEn: string; forms: string[] }> = [
  { dayIndex: 0, labelTamil: 'ஞாயிறு', labelEn: 'Sunday', forms: ['sunday', 'nyaayiru', 'nyayiru', 'ஞாயிறு', 'ஞாயிற்றுக்கிழமை'] },
  { dayIndex: 1, labelTamil: 'திங்கள்', labelEn: 'Monday', forms: ['monday', 'thingal', 'திங்கள்', 'திங்கட்கிழமை'] },
  { dayIndex: 2, labelTamil: 'செவ்வாய்', labelEn: 'Tuesday', forms: ['tuesday', 'sevvaai', 'sevvai', 'செவ்வாய்', 'செவ்வாய்க்கிழமை'] },
  { dayIndex: 3, labelTamil: 'புதன்', labelEn: 'Wednesday', forms: ['wednesday', 'budhan', 'புதன்', 'புதன்கிழமை'] },
  { dayIndex: 4, labelTamil: 'வியாழன்', labelEn: 'Thursday', forms: ['thursday', 'viyaazhan', 'viyazhan', 'வியாழன்', 'வியாழக்கிழமை'] },
  { dayIndex: 5, labelTamil: 'வெள்ளி', labelEn: 'Friday', forms: ['friday', 'velli', 'வெள்ளி', 'வெள்ளிக்கிழமை'] },
  { dayIndex: 6, labelTamil: 'சனி', labelEn: 'Saturday', forms: ['saturday', 'sani', 'சனி', 'சனிக்கிழமை'] },
];

const STOP_KEYS = new Set([
  ...CREDIT_LEXICON,
  ...BAAKI_KEYS,
  ...PAYMENT_LEXICON,
  ...REMINDER_LEXICON,
  ...MESSAGE_LEXICON,
  ...ANUPPU_KEYS,
  ...CURRENCY_KEYS,
  ...UNIT_KEYS,
  ...GROCERY_NOUN_KEYS,
  toPhoneticKey('la'),
  toPhoneticKey('le'),
  toPhoneticKey('oru'),
  toPhoneticKey('இல்'),
  toPhoneticKey('ல'),
  toPhoneticKey('இன்னிக்கு'),
  toPhoneticKey('நாளைக்கு'),
  toPhoneticKey('அடுத்த'),
  toPhoneticKey('வாரம்'),
  toPhoneticKey('today'),
  toPhoneticKey('tomorrow'),
]);

function setMorningNineAm(date: Date): number {
  const d = new Date(date);
  d.setHours(9, 0, 0, 0);
  return d.getTime();
}

export function extractDueDate(
  rawText: string,
  now = Date.now()
): { dueDate?: number; dueLabel?: string; matchedTokens: Set<number> } {
  const tokens = rawText.trim().split(/\s+/).filter(Boolean);
  const keys = tokens.map((t) => toPhoneticKey(t.replace(/[,.;:!?]/g, '')));
  const matchedTokens = new Set<number>();

  // Check "adutha vaaram" / "next week"
  for (let i = 0; i < keys.length - 1; i++) {
    const pair = `${keys[i]} ${keys[i + 1]}`;
    if (
      pair === `${toPhoneticKey('adutha')} ${toPhoneticKey('vaaram')}` ||
      pair === `${toPhoneticKey('அடுத்த')} ${toPhoneticKey('வாரம்')}` ||
      pair === `${toPhoneticKey('next')} ${toPhoneticKey('week')}`
    ) {
      matchedTokens.add(i);
      matchedTokens.add(i + 1);
      return {
        dueDate: setMorningNineAm(new Date(now + 7 * DAY_MS)),
        dueLabel: 'அடுத்த வாரம் (Next week)',
        matchedTokens,
      };
    }
  }

  const tomorrowKeys = new Set(
    ['naalaikku', 'nalaiku', 'naalai', 'நாளைக்கு', 'நாளை', 'tomorrow'].map(toPhoneticKey)
  );
  const todayKeys = new Set(
    ['inniki', 'innaiku', 'innikku', 'indru', 'இன்னிக்கு', 'இன்று', 'today'].map(toPhoneticKey)
  );
  const dayAfterKeys = new Set(
    ['naalanaikku', 'நாளான்னைக்கு'].map(toPhoneticKey)
  );

  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (dayAfterKeys.has(k)) {
      matchedTokens.add(i);
      return {
        dueDate: setMorningNineAm(new Date(now + 2 * DAY_MS)),
        dueLabel: 'நாளான்னைக்கு (In 2 days)',
        matchedTokens,
      };
    }
    if (tomorrowKeys.has(k)) {
      matchedTokens.add(i);
      return {
        dueDate: setMorningNineAm(new Date(now + DAY_MS)),
        dueLabel: 'நாளைக்கு (Tomorrow)',
        matchedTokens,
      };
    }
    if (todayKeys.has(k)) {
      matchedTokens.add(i);
      const target = new Date(now);
      if (target.getHours() < 18) {
        target.setHours(18, 0, 0, 0);
      } else {
        target.setTime(now + 3600_000);
      }
      return {
        dueDate: target.getTime(),
        dueLabel: 'இன்னிக்கு (Today)',
        matchedTokens,
      };
    }

    for (const wd of WEEKDAY_MAP) {
      if (wd.forms.some((f) => toPhoneticKey(f) === k)) {
        matchedTokens.add(i);
        const base = new Date(now);
        const currentDay = base.getDay();
        let diff = (wd.dayIndex - currentDay + 7) % 7;
        if (diff === 0) diff = 7; // next occurrence of that weekday
        return {
          dueDate: setMorningNineAm(new Date(now + diff * DAY_MS)),
          dueLabel: `${wd.labelTamil} (${wd.labelEn})`,
          matchedTokens,
        };
      }
    }
  }

  return { matchedTokens };
}

function stripDativeSuffix(word: string): string {
  // Handle hyphenated "Ramesh-ku", Tamil "ரமேஷ்க்கு", "லட்சுமிக்கு", or trailing "-ku"/"-kku"
  const trimmed = word.replace(/^[,.;:!?-]+|[,.;:!?-]+$/g, '');
  const hyphenMatch = trimmed.match(/^(.+?)-(ku|kku|ukku)$/i);
  if (hyphenMatch) return hyphenMatch[1];

  if (trimmed.endsWith('க்கு') && trimmed.length > 5) {
    return trimmed.slice(0, -4).replace(/ு$/, '');
  }
  if (trimmed.endsWith('கு') && trimmed.length > 4) {
    return trimmed.slice(0, -2);
  }
  const lower = trimmed.toLowerCase();
  if (lower.endsWith('kku') && lower.length > 6 && !lower.endsWith('akku')) {
    return trimmed.slice(0, -3);
  }
  return trimmed;
}

interface CustomerMatchResult {
  matchedCustomer?: Customer;
  ambiguousCustomers?: Customer[];
  spokenCustomerName?: string;
  matchScore: number;
}

export function matchCustomerInTranscript(
  rawTranscript: string,
  customers: Customer[]
): CustomerMatchResult {
  const rawTokens = rawTranscript
    .replace(/[,;:!?()]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (rawTokens.length === 0) {
    return { matchScore: 0 };
  }

  // Extract candidate name phrase near the start or before '-ku' / 'akka' / 'anna'
  const cleanedTokens = rawTokens.map(stripDativeSuffix);

  // Score each existing customer against 1-token and 2-token windows in the transcript
  const scored: Array<{ customer: Customer; score: number; spoken: string }> = [];

  for (const cust of customers) {
    const candidateAliases = new Set<string>([
      cust.nameRoman,
      cust.nameTamil,
      ...cust.aliases,
      cust.nameRoman.split(/\s+/)[0],
      cust.nameTamil.split(/\s+/)[0],
    ]);

    let bestScore = 0;
    let bestSpoken = '';

    for (let i = 0; i < cleanedTokens.length; i++) {
      const tok1 = cleanedTokens[i];
      const key1 = toPhoneticKey(tok1);
      if (!key1 || key1.length < 2 || /^\d+$/.test(key1) || STOP_KEYS.has(key1) || HONORIFIC_KEYS.has(key1)) {
        continue;
      }

      const nextTok = cleanedTokens[i + 1];
      const nextKey = nextTok ? toPhoneticKey(nextTok) : '';
      const hasHonorificNext = Boolean(nextKey && HONORIFIC_KEYS.has(nextKey));
      const twoWord = hasHonorificNext
        ? `${tok1} ${nextTok}`
        : nextTok && !STOP_KEYS.has(nextKey) && !/^\d+$/.test(nextKey) && !DATIVE_SUFFIX_KEYS.has(nextKey)
          ? `${tok1} ${nextTok}`
          : '';

      for (const alias of candidateAliases) {
        const aliasFirst = alias.trim();
        if (!aliasFirst) continue;

        const s1 = similarityScore(tok1, aliasFirst);
        if (s1 > bestScore) {
          bestScore = s1;
          bestSpoken = hasHonorificNext ? `${tok1} ${nextTok}` : tok1;
        }

        if (twoWord) {
          const s2 = similarityScore(twoWord, aliasFirst);
          // Slight preference for full name + honorific match (e.g. "Selvi akka" vs "Selvi")
          const boosted = s2 >= 0.92 ? Math.min(1, s2 + 0.03) : s2;
          if (boosted >= bestScore) {
            bestScore = boosted;
            bestSpoken = twoWord;
          }
        }
      }
    }

    if (bestScore >= 0.76) {
      scored.push({ customer: cust, score: bestScore, spoken: bestSpoken });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  if (scored.length >= 2 && scored[0].score - scored[1].score <= 0.06) {
    const topScore = scored[0].score;
    const ambiguous = scored
      .filter((s) => topScore - s.score <= 0.06)
      .map((s) => s.customer);
    return {
      ambiguousCustomers: ambiguous,
      spokenCustomerName: scored[0].spoken,
      matchScore: topScore,
    };
  }

  if (scored.length >= 1) {
    return {
      matchedCustomer: scored[0].customer,
      spokenCustomerName: scored[0].spoken,
      matchScore: scored[0].score,
    };
  }

  // Fallback: detect a spoken name at start of sentence (e.g. "<Name> akka/anna/-ku") even if not in DB yet
  const firstTok = cleanedTokens[0];
  const firstKey = toPhoneticKey(firstTok);
  if (firstKey && !/^\d+$/.test(firstKey) && !STOP_KEYS.has(firstKey)) {
    const secondTok = cleanedTokens[1];
    const secondKey = secondTok ? toPhoneticKey(secondTok) : '';
    if (secondKey && HONORIFIC_KEYS.has(secondKey)) {
      return {
        spokenCustomerName: `${firstTok} ${secondTok}`,
        matchScore: 0.55,
      };
    }
    if (rawTokens[0].match(/-(ku|kku)$/i) || (secondKey && DATIVE_SUFFIX_KEYS.has(secondKey))) {
      return {
        spokenCustomerName: firstTok,
        matchScore: 0.55,
      };
    }
  }

  return { matchScore: 0 };
}

function extractAmountAndItems(rawTranscript: string): {
  amount?: number;
  items?: string;
} {
  const romanSeparated = transliterateTamilToRoman(rawTranscript)
    .replace(/[,]/g, ' ')
    .replace(/(\d+)([a-zA-Z]+)/g, '$1 $2');
  const normTokens = romanSeparated.trim().split(/\s+/).filter(Boolean);
  const normKeys = normTokens.map((t) => toPhoneticKey(t));

  const spans = extractNumberSpans(rawTranscript);

  let chosenAmount: number | undefined;
  const itemQuantitySpans: typeof spans = [];

  for (const span of spans) {
    const nextKey = normKeys[span.endToken + 1] || '';
    const next2Key = normKeys[span.endToken + 2] || '';
    const prevKey = span.startToken > 0 ? normKeys[span.startToken - 1] : '';

    // Check if followed immediately by a measurement unit ("2 kg", "500 ml", "1 litre")
    if (UNIT_KEYS.has(nextKey)) {
      itemQuantitySpans.push(span);
      continue;
    }

    // Ignore "1" if from "oru message" / "oru reminder"
    if (span.value === 1 && (MESSAGE_LEXICON.includes(nextKey) || REMINDER_LEXICON.includes(nextKey))) {
      continue;
    }

    const hasCurrencyContext =
      CURRENCY_KEYS.has(nextKey) ||
      CURRENCY_KEYS.has(prevKey) ||
      CREDIT_LEXICON.includes(nextKey) ||
      BAAKI_KEYS.has(nextKey) ||
      PAYMENT_LEXICON.includes(nextKey) ||
      PAYMENT_LEXICON.includes(next2Key);

    if (hasCurrencyContext) {
      chosenAmount = span.value;
    } else if (chosenAmount === undefined) {
      chosenAmount = span.value;
    }
  }

  // Extract items phrase from comma-separated clauses or quantity + unit + grocery noun
  const clauses = rawTranscript
    .split(/[,;]+/)
    .map((c) => c.trim())
    .filter(Boolean);

  const itemParts: string[] = [];

  for (const clause of clauses) {
    const clauseTokens = transliterateTamilToRoman(clause)
      .replace(/(\d+)([a-zA-Z]+)/g, '$1 $2')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const clauseKeys = clauseTokens.map(toPhoneticKey);

    const hasUnit = clauseKeys.some((k) => UNIT_KEYS.has(k));
    const hasGrocery = clauseKeys.some((k) => GROCERY_NOUN_KEYS.has(k));
    const isPureActionClause =
      !hasUnit &&
      !hasGrocery &&
      clauseKeys.some(
        (k) =>
          CURRENCY_KEYS.has(k) ||
          CREDIT_LEXICON.includes(k) ||
          PAYMENT_LEXICON.includes(k) ||
          REMINDER_LEXICON.includes(k) ||
          MESSAGE_LEXICON.includes(k)
      );

    if ((hasUnit || hasGrocery) && !isPureActionClause) {
      // Strip leading customer name or trailing amount/action words if everything was in a single un-comma'd clause
      if (clauses.length === 1) {
        const rawWords = clause.split(/\s+/);
        const keptWords = rawWords.filter((w) => {
          const k = toPhoneticKey(stripDativeSuffix(w));
          if (GROCERY_NOUN_KEYS.has(k) || UNIT_KEYS.has(k)) return true;
          if (/^\d+$/.test(w) && Number(w) !== chosenAmount) return true;
          return false;
        });
        if (keptWords.length > 0) {
          itemParts.push(keptWords.join(' '));
        }
      } else {
        itemParts.push(clause);
      }
    }
  }

  return {
    amount: chosenAmount,
    items: itemParts.length > 0 ? itemParts.join(', ') : undefined,
  };
}

/**
 * Deterministic, offline rule parser turning Tamil script, romanized Tanglish,
 * and English mixed speech into a structured proposed action.
 */
export function parseVoiceTranscript(
  transcript: string,
  customers: Customer[],
  now = Date.now()
): ParsedAction {
  const rawTranscript = transcript.trim();
  const normalizedTranscript = normalizeSentence(rawTranscript);

  if (!rawTranscript) {
    return {
      intent: 'note',
      confidence: 0,
      clarificationNeeded: 'low_confidence',
      clarificationQuestionTamil: 'மன்னிக்கவும், மறுபடியும் சொல்லுங்க',
      clarificationQuestionSpeech: 'Sorry, marubadiyum sollunga',
      rawTranscript,
      normalizedTranscript,
    };
  }

  const tokens = normalizedTranscript.split(/\s+/).filter(Boolean);
  const tokenKeys = tokens.map(toPhoneticKey);

  const hasCreditWord = tokenKeys.some((k) => CREDIT_LEXICON.includes(k));
  const hasBaakiWord = tokenKeys.some((k) => BAAKI_KEYS.has(k));
  const hasPaymentWord = tokenKeys.some((k) => PAYMENT_LEXICON.includes(k));
  const hasReminderWord = tokenKeys.some((k) => REMINDER_LEXICON.includes(k));
  const hasMessageWord =
    tokenKeys.some((k) => MESSAGE_LEXICON.includes(k)) ||
    (tokenKeys.some((k) => ANUPPU_KEYS.has(k)) && hasBaakiWord);

  // Determine primary intent
  let intent: ActionIntent = 'note';
  let alsoScheduleReminder = false;

  if (hasMessageWord) {
    intent = 'customer_message';
  } else if (hasPaymentWord) {
    intent = 'ledger_payment';
  } else if (hasCreditWord) {
    intent = 'ledger_credit';
    if (hasReminderWord) {
      alsoScheduleReminder = true;
    }
  } else if (hasReminderWord) {
    intent = 'reminder';
  } else if (hasBaakiWord) {
    intent = 'ledger_credit';
  }

  const customerMatch = matchCustomerInTranscript(rawTranscript, customers);
  const { amount, items } = extractAmountAndItems(rawTranscript);
  const { dueDate, dueLabel } = extractDueDate(rawTranscript, now);

  if (intent === 'ledger_credit' && dueDate && hasReminderWord) {
    alsoScheduleReminder = true;
  }

  // Compute deterministic confidence score (0..1)
  let confidence = 0.35;
  if (intent !== 'note') confidence += 0.25;
  if (customerMatch.matchedCustomer) {
    confidence += 0.25 * customerMatch.matchScore;
  } else if (customerMatch.spokenCustomerName) {
    confidence += 0.08;
  }
  if (amount !== undefined && amount > 0) {
    confidence += 0.18;
  } else if (intent === 'reminder' && dueDate) {
    confidence += 0.18;
  }
  if (dueDate && (intent === 'reminder' || intent === 'customer_message' || alsoScheduleReminder)) {
    confidence += 0.05;
  }

  confidence = Math.min(0.99, Math.round(confidence * 100) / 100);

  // Determine if a short clarifying question is required before confirmation
  let clarificationNeeded: ParsedAction['clarificationNeeded'];
  let clarificationQuestionTamil: string | undefined;
  let clarificationQuestionSpeech: string | undefined;

  if (customerMatch.ambiguousCustomers && customerMatch.ambiguousCustomers.length >= 2) {
    confidence = Math.min(confidence, 0.68);
    clarificationNeeded = 'ambiguous_customer';
    const names = customerMatch.ambiguousCustomers.map((c) => c.nameTamil).join(' அல்லது ');
    const namesSpeech = customerMatch.ambiguousCustomers.map((c) => c.nameRoman).join(' allathu ');
    clarificationQuestionTamil = `இரண்டு பேர் இருக்காங்க (${names}). யாருக்கு?`;
    clarificationQuestionSpeech = `Rendu per irukkaanga, ${namesSpeech}. Yaarukku?`;
  } else if (!customerMatch.matchedCustomer && !customerMatch.spokenCustomerName) {
    confidence = Math.min(confidence, 0.55);
    clarificationNeeded = 'missing_customer';
    clarificationQuestionTamil = 'யாருக்கு கணக்கு எழுதணும்? பெயர் சொல்லுங்க.';
    clarificationQuestionSpeech = 'Yaarukku kanakku ezhuthanum? Peyar sollunga.';
  } else if (
    (intent === 'ledger_credit' || intent === 'ledger_payment') &&
    (amount === undefined || amount <= 0)
  ) {
    confidence = Math.min(confidence, 0.65);
    clarificationNeeded = 'missing_amount';
    clarificationQuestionTamil = 'எவ்வளவு ரூபாய்? தொகை சொல்லுங்க.';
    clarificationQuestionSpeech = 'Evvalavu rupa? Thogai sollunga.';
  } else if (confidence < 0.75) {
    clarificationNeeded = 'low_confidence';
    clarificationQuestionTamil = 'சரியா புரியல — யாருக்கு, எவ்வளவு ரூபாய் சொல்லுங்க?';
    clarificationQuestionSpeech = 'Sariya puriyala. Yaarukku, evvalavu rupa sollunga?';
  }

  return {
    intent,
    customerId: customerMatch.matchedCustomer?.id,
    matchedCustomer: customerMatch.matchedCustomer,
    ambiguousCustomers: customerMatch.ambiguousCustomers,
    spokenCustomerName:
      customerMatch.spokenCustomerName || customerMatch.matchedCustomer?.nameRoman,
    amount,
    items,
    dueDate,
    dueLabel,
    alsoScheduleReminder,
    confidence,
    clarificationNeeded,
    clarificationQuestionTamil,
    clarificationQuestionSpeech,
    rawTranscript,
    normalizedTranscript,
  };
}

/**
 * Builds the concise spoken confirmation prompt and display summary
 * in the selected Agent Response language (English default, Tamil, or Hindi).
 */
export function buildConfirmationSummary(
  action: ParsedAction,
  agentLang: SpeechLanguage = 'en'
): {
  speechText: string;
  displayTamil: string;
  displaySub: string;
  displayPrimary: string;
} {
  const whoSpeech =
    action.spokenCustomerName ||
    action.matchedCustomer?.nameRoman ||
    'Customer';
  const whoTamil =
    action.matchedCustomer?.nameTamil ||
    action.spokenCustomerName ||
    'வாடிக்கையாளர்';

  const amtSpeech = action.amount ? `${action.amount} rupees` : '';
  const amtFormatted = action.amount
    ? `₹${action.amount.toLocaleString('en-IN')}`
    : '';

  if (agentLang === 'hi') {
    const remHi = action.alsoScheduleReminder && action.dueLabel ? ', रिमाइंडर के साथ' : '';
    if (action.intent === 'ledger_credit') {
      return {
        speechText: `${whoSpeech}, ${amtSpeech} उधार${remHi}. सही है?`,
        displayPrimary: `${whoSpeech} · ${amtFormatted} उधार${remHi}. सही है?`,
        displayTamil: `${whoTamil} · ${amtFormatted} கடன். சரியா?`,
        displaySub: `${whoSpeech}, ${amtSpeech}, credit. Correct?`,
      };
    }
    if (action.intent === 'ledger_payment') {
      return {
        speechText: `${whoSpeech}, ${amtSpeech} जमा हुए. सही है?`,
        displayPrimary: `${whoSpeech} · ${amtFormatted} भुगतान प्राप्त. सही है?`,
        displayTamil: `${whoTamil} · ${amtFormatted} வரவு. சரியா?`,
        displaySub: `${whoSpeech}, ${amtSpeech}, payment received. Correct?`,
      };
    }
    if (action.intent === 'customer_message') {
      return {
        speechText: `${whoSpeech}, ${amtSpeech ? amtSpeech + ' बकाया, ' : ''}व्हाट्सएप संदेश भेजें?`,
        displayPrimary: `${whoSpeech} · ${amtFormatted ? amtFormatted + ' बकाया · ' : ''}व्हाट्सएप संदेश तैयार करें?`,
        displayTamil: `${whoTamil} · வாட்ஸ்அப் செய்தி`,
        displaySub: `Draft WhatsApp message for ${whoSpeech}.`,
      };
    }
    if (action.intent === 'reminder') {
      return {
        speechText: `${whoSpeech}, रिमाइंडर सेट करें. सही है?`,
        displayPrimary: `${whoSpeech} · ${amtFormatted ? amtFormatted + ' · ' : ''}रिमाइंडर. सही है?`,
        displayTamil: `${whoTamil} · நினைவூட்டல்`,
        displaySub: `Schedule reminder for ${whoSpeech}.`,
      };
    }
  }

  if (agentLang === 'ta') {
    switch (action.intent) {
      case 'ledger_credit': {
        const remSpeech = action.alsoScheduleReminder && action.dueLabel ? `, reminder` : '';
        const remTamil = action.alsoScheduleReminder && action.dueLabel ? ` · ${action.dueLabel.split(' ')[0]} நினைவூட்டல்` : '';
        return {
          speechText: `${whoSpeech}, ${amtSpeech}, kadan${remSpeech}. Sariya?`,
          displayPrimary: `${whoTamil} · ${amtFormatted} கடன்${remTamil}. சரியா?`,
          displayTamil: `${whoTamil} · ${amtFormatted} கடன்${remTamil}. சரியா?`,
          displaySub: `${whoSpeech}, ${amtSpeech}, kadan${remSpeech}. Sariya?`,
        };
      }
      case 'ledger_payment':
        return {
          speechText: `${whoSpeech}, ${amtSpeech}, thiruppi kuduthaanga. Sariya?`,
          displayPrimary: `${whoTamil} · ${amtFormatted} வரவு (திரும்ப கொடுத்தாங்க). சரியா?`,
          displayTamil: `${whoTamil} · ${amtFormatted} வரவு (திரும்ப கொடுத்தாங்க). சரியா?`,
          displaySub: `${whoSpeech}, ${amtSpeech}, payment received. Sariya?`,
        };
      case 'customer_message':
        return {
          speechText: `${whoSpeech}, ${amtSpeech ? amtSpeech + ' baaki, ' : ''}WhatsApp message anuppava? Sariya?`,
          displayPrimary: `${whoTamil} · ${amtFormatted ? amtFormatted + ' பாக்கி · ' : ''}வாட்ஸ்அப் செய்தி தயாரிக்கவா? சரியா?`,
          displayTamil: `${whoTamil} · ${amtFormatted ? amtFormatted + ' பாக்கி · ' : ''}வாட்ஸ்அப் செய்தி தயாரிக்கவா? சரியா?`,
          displaySub: `${whoSpeech}, draft WhatsApp reminder${amtSpeech ? ' (' + amtSpeech + ')' : ''}. Sariya?`,
        };
      case 'reminder':
        return {
          speechText: `${whoSpeech}, ${action.dueLabel ? action.dueLabel.split(' ')[0] + ' ' : ''}reminder. Sariya?`,
          displayPrimary: `${whoTamil} · ${amtFormatted ? amtFormatted + ' · ' : ''}${action.dueLabel || 'நினைவூட்டல்'}. சரியா?`,
          displayTamil: `${whoTamil} · ${amtFormatted ? amtFormatted + ' · ' : ''}${action.dueLabel || 'நினைவூட்டல்'}. சரியா?`,
          displaySub: `${whoSpeech}, schedule reminder. Sariya?`,
        };
      default:
        return {
          speechText: `${whoSpeech}, kurippu ezhuthava? Sariya?`,
          displayPrimary: `${whoTamil} · குறிப்பு: "${action.rawTranscript}". சரியா?`,
          displayTamil: `${whoTamil} · குறிப்பு: "${action.rawTranscript}". சரியா?`,
          displaySub: `Save note for ${whoSpeech}. Sariya?`,
        };
    }
  }

  // Default: English agent response
  switch (action.intent) {
    case 'ledger_credit': {
      const remEn = action.alsoScheduleReminder && action.dueLabel ? `, with reminder` : '';
      return {
        speechText: `${whoSpeech}, ${amtSpeech}, credit${remEn}. Correct?`,
        displayPrimary: `${whoSpeech} · ${amtFormatted} credit${remEn}. Correct?`,
        displayTamil: `${whoTamil} · ${amtFormatted} கடன். சரியா?`,
        displaySub: `${whoSpeech}, ${amtSpeech}, credit${remEn}.`,
      };
    }
    case 'ledger_payment':
      return {
        speechText: `${whoSpeech}, ${amtSpeech}, payment received. Correct?`,
        displayPrimary: `${whoSpeech} · ${amtFormatted} payment received. Correct?`,
        displayTamil: `${whoTamil} · ${amtFormatted} வரவு. சரியா?`,
        displaySub: `${whoSpeech}, ${amtSpeech}, payment received.`,
      };
    case 'customer_message':
      return {
        speechText: `${whoSpeech}, ${amtSpeech ? amtSpeech + ' balance, ' : ''}draft WhatsApp message. Correct?`,
        displayPrimary: `${whoSpeech} · ${amtFormatted ? amtFormatted + ' balance · ' : ''}Draft WhatsApp message?`,
        displayTamil: `${whoTamil} · வாட்ஸ்அப் செய்தி`,
        displaySub: `${whoSpeech}, draft WhatsApp reminder.`,
      };
    case 'reminder':
      return {
        speechText: `${whoSpeech}, schedule reminder. Correct?`,
        displayPrimary: `${whoSpeech} · ${amtFormatted ? amtFormatted + ' · ' : ''}Schedule reminder?`,
        displayTamil: `${whoTamil} · நினைவூட்டல்`,
        displaySub: `${whoSpeech}, schedule reminder.`,
      };
    default:
      return {
        speechText: `Save note for ${whoSpeech}. Correct?`,
        displayPrimary: `${whoSpeech} · Note: "${action.rawTranscript}". Correct?`,
        displayTamil: `${whoTamil} · குறிப்பு`,
        displaySub: `Save note for ${whoSpeech}.`,
      };
  }
}

const YES_KEYS = new Set(
  [
    'aama', 'aamaam', 'aam', 'ama', 'amam', 'ஆமா', 'ஆமாம்', 'ஆம்',
    'sari', 'seri', 'சரி',
    'ok', 'okay', 'ஓகே',
    'yes', 'yeah', 'yep', 'correct', 'right', 'podu', 'ezhuthiko',
    'haan', 'ha', 'sahi',
  ].map(toPhoneticKey)
);

const NO_KEYS = new Set(
  [
    'illa', 'illai', 'இல்ல', 'இல்லை',
    'venaam', 'vendaam', 'venam', 'vendam', 'வேணாம்', 'வேண்டாம்',
    'no', 'nope', 'wrong', 'thappu', 'தப்பு', 'maathu', 'மாத்து', 'cancel',
    'nahi', 'nahin',
  ].map(toPhoneticKey)
);

/**
 * Matches a spoken 3-second confirmation response against yes/no vocabulary in Tamil & English.
 */
export function parseConfirmationReply(transcript: string): 'yes' | 'no' | 'unknown' {
  const tokens = normalizeSentence(transcript)
    .split(/\s+/)
    .filter(Boolean)
    .map(toPhoneticKey);

  // Check 'no' first so "illa venaam" or "no sari illa" safely triggers 'no'
  for (const k of tokens) {
    if (NO_KEYS.has(k)) return 'no';
  }
  for (const k of tokens) {
    if (YES_KEYS.has(k)) return 'yes';
  }
  return 'unknown';
}

/**
 * Builds a polite Tamil WhatsApp message (and optional UPI link) for a customer.
 */
export function buildWhatsAppDraft(params: {
  customerNameTamil: string;
  customerNameRoman?: string;
  amount: number;
  upiId?: string;
  shopName?: string;
  lang?: SpeechLanguage;
}): { message: string; waUrl: string } {
  const { customerNameTamil, customerNameRoman, amount, upiId, shopName, lang = 'ta' } = params;
  const formattedAmt = `₹${amount.toLocaleString('en-IN')}`;
  const displayName = lang === 'ta' ? customerNameTamil : (customerNameRoman || customerNameTamil);

  let message: string;
  if (lang === 'en' || lang === 'auto') {
    message = `Hello ${displayName}, a balance of ${formattedAmt} is pending at ${shopName || 'Murugan Stores'}. Please send when convenient 🙏`;
  } else if (lang === 'hi') {
    message = `नमस्ते ${displayName}, ${formattedAmt} बकाया है, कृपया सुविधा अनुसार भेजें 🙏`;
  } else {
    message = `வணக்கம் ${customerNameTamil}, ${formattedAmt} பாக்கி இருக்கு, முடிஞ்சா அனுப்புங்க 🙏`;
  }

  if (upiId && upiId.trim()) {
    const cleanUpi = upiId.trim();
    const pn = encodeURIComponent(shopName || 'Murugan Stores');
    const upiLink = `upi://pay?pa=${encodeURIComponent(cleanUpi)}&pn=${pn}&am=${amount}&cu=INR`;
    message += lang === 'ta' ? `\nUPI மூலம் செலுத்த: ${upiLink}` : `\nPay via UPI: ${upiLink}`;
  }

  return {
    message,
    waUrl: `https://wa.me/?text=${encodeURIComponent(message)}`,
  };
}

export function buildCustomerWhatsAppUrl(params: {
  phone?: string;
  customerNameTamil: string;
  customerNameRoman?: string;
  amount: number;
  upiId?: string;
  shopName?: string;
  lang?: SpeechLanguage;
}): { message: string; waUrl: string } {
  const draft = buildWhatsAppDraft(params);
  const digits = (params.phone || '').replace(/\D/g, '');
  const waUrl = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(draft.message)}`
    : draft.waUrl;
  return { message: draft.message, waUrl };
}
