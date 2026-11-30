import { db, DEFAULT_SETTINGS } from './database';
import type { Customer, LedgerEntry, ReminderItem } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

export function buildSeedCustomers(now = Date.now()): Customer[] {
  return [
    {
      id: 'c-selvi',
      nameTamil: 'செல்வி அக்கா',
      nameRoman: 'Selvi akka',
      honorific: 'akka',
      aliases: ['selvi', 'selvi akka', 'செல்வி', 'செல்வி அக்கா'],
      phone: '919842210101',
      balance: 0,
      createdAt: now - 45 * DAY_MS,
      isSeed: true,
    },
    {
      id: 'c-ramesh',
      nameTamil: 'ரமேஷ் அண்ணா',
      nameRoman: 'Ramesh',
      honorific: 'anna',
      aliases: ['ramesh', 'ramesh anna', 'ரமேஷ்', 'ரமேஷ் அண்ணா'],
      phone: '919842210102',
      balance: 0,
      createdAt: now - 45 * DAY_MS,
      isSeed: true,
    },
    {
      id: 'c-kumar',
      nameTamil: 'குமார் அண்ணா',
      nameRoman: 'Kumar anna',
      honorific: 'anna',
      aliases: ['kumar', 'kumar anna', 'குமார்', 'குமார் அண்ணா'],
      phone: '919842210103',
      balance: 0,
      createdAt: now - 45 * DAY_MS,
      isSeed: true,
    },
    {
      id: 'c-lakshmi',
      nameTamil: 'லட்சுமி அக்கா',
      nameRoman: 'Lakshmi akka',
      honorific: 'akka',
      aliases: ['lakshmi', 'lakshmi akka', 'laxmi', 'லட்சுமி', 'லட்சுமி அக்கா'],
      phone: '919842210104',
      balance: 0,
      createdAt: now - 45 * DAY_MS,
      isSeed: true,
    },
    {
      id: 'c-murugesan',
      nameTamil: 'முருகேசன் அண்ணா',
      nameRoman: 'Murugesan anna',
      honorific: 'anna',
      aliases: ['murugesan', 'murugesan anna', 'முருகேசன்', 'முருகேசன் அண்ணா'],
      phone: '919842210105',
      balance: 0,
      createdAt: now - 45 * DAY_MS,
      isSeed: true,
    },
    {
      id: 'c-kavitha',
      nameTamil: 'கவிதா அக்கா',
      nameRoman: 'Kavitha akka',
      honorific: 'akka',
      aliases: ['kavitha', 'kavitha akka', 'கவிதா', 'கவிதா அக்கா'],
      phone: '919842210106',
      balance: 0,
      createdAt: now - 45 * DAY_MS,
      isSeed: true,
    },
    {
      id: 'c-senthil',
      nameTamil: 'செந்தில் அண்ணா',
      nameRoman: 'Senthil anna',
      honorific: 'anna',
      aliases: ['senthil', 'senthil anna', 'செந்தில்', 'செந்தில் அண்ணா'],
      phone: '919842210107',
      balance: 0,
      createdAt: now - 45 * DAY_MS,
      isSeed: true,
    },
    {
      id: 'c-meenakshi',
      nameTamil: 'மீனாட்சி அம்மா',
      nameRoman: 'Meenakshi amma',
      honorific: 'amma',
      aliases: ['meenakshi', 'meenakshi amma', 'meena', 'மீனாட்சி', 'மீனாட்சி அம்மா'],
      phone: '919842210108',
      balance: 0,
      createdAt: now - 45 * DAY_MS,
      isSeed: true,
    },
    {
      id: 'c-saravanan',
      nameTamil: 'சரவணன்',
      nameRoman: 'Saravanan',
      aliases: ['saravanan', 'saro', 'சரவணன்'],
      phone: '919842210109',
      balance: 0,
      createdAt: now - 45 * DAY_MS,
      isSeed: true,
    },
    {
      id: 'c-anandhi',
      nameTamil: 'ஆனந்தி அக்கா',
      nameRoman: 'Anandhi akka',
      honorific: 'akka',
      aliases: ['anandhi', 'anandi', 'anandhi akka', 'ஆனந்தி', 'ஆனந்தி அக்கா'],
      phone: '919842210110',
      balance: 0,
      createdAt: now - 45 * DAY_MS,
      isSeed: true,
    },
    {
      id: 'c-palanisamy',
      nameTamil: 'பழனிச்சாமி ஐயா',
      nameRoman: 'Palanisamy aiya',
      honorific: 'aiya',
      aliases: ['palanisamy', 'palani', 'palanisamy aiya', 'பழனிச்சாமி', 'பழனி'],
      phone: '919842210111',
      balance: 0,
      createdAt: now - 45 * DAY_MS,
      isSeed: true,
    },
    {
      id: 'c-karthik',
      nameTamil: 'கார்த்திக் தம்பி',
      nameRoman: 'Karthik thambi',
      honorific: 'thambi',
      aliases: ['karthik', 'karthi', 'karthik thambi', 'கார்த்திக்'],
      phone: '919842210112',
      balance: 0,
      createdAt: now - 45 * DAY_MS,
      isSeed: true,
    },
  ];
}

interface RawEvent {
  daysAgo: number;
  customerId: string;
  type: 'credit' | 'payment';
  amount: number;
  items?: string;
  transcript: string;
  source: 'voice' | 'sample';
}

const SEED_EVENTS: RawEvent[] = [
  // Overdue (> 30 days ago) base balances
  { daysAgo: 36, customerId: 'c-murugesan', type: 'credit', amount: 1850, items: 'Ponni Rice 25 kg bag', transcript: 'Murugesan anna 25 kg arisi moottai 1850 rupa kadan', source: 'voice' },
  { daysAgo: 34, customerId: 'c-palanisamy', type: 'credit', amount: 1200, items: 'Groundnut Oil 5 L, Toor Dal', transcript: 'Palanisamy aiya 5 litre ennai paruppu 1200 kadan', source: 'voice' },
  { daysAgo: 32, customerId: 'c-senthil', type: 'credit', amount: 1400, items: 'Monthly grocery provisions', transcript: 'Senthil anna maligai saamaan 1400 udhaar', source: 'voice' },

  // 29 to 15 days ago
  { daysAgo: 28, customerId: 'c-kumar', type: 'credit', amount: 950, items: 'Toor Dal 3 kg, Sugar 4 kg', transcript: 'Kumar anna paruppu sarkarai 950 rupa kadan', source: 'voice' },
  { daysAgo: 26, customerId: 'c-murugesan', type: 'payment', amount: 400, transcript: 'Murugesan anna 400 rupa thiruppi kuduthaanga', source: 'voice' },
  { daysAgo: 24, customerId: 'c-lakshmi', type: 'credit', amount: 680, items: 'Wheat Flour 5 kg, Tea Dust, Soap', transcript: 'Lakshmi akka godhumai maavu tea thool 680 kadan', source: 'voice' },
  { daysAgo: 22, customerId: 'c-kavitha', type: 'credit', amount: 820, items: 'Cooking Oil 3 L, Tamarind 1 kg', transcript: 'Kavitha akka ennai puli 820 rupees kadan', source: 'voice' },
  { daysAgo: 20, customerId: 'c-meenakshi', type: 'credit', amount: 540, items: 'Ghee 500 ml, Pooja items', transcript: 'Meenakshi amma ghee 540 kadan', source: 'voice' },
  { daysAgo: 18, customerId: 'c-saravanan', type: 'credit', amount: 760, items: 'Eggs 2 trays, Bread, Milk', transcript: 'Saravanan muttai paal 760 udhaar', source: 'voice' },
  { daysAgo: 16, customerId: 'c-kumar', type: 'payment', amount: 350, transcript: 'Kumar anna 350 rupa kuduthaanga', source: 'voice' },
  { daysAgo: 15, customerId: 'c-palanisamy', type: 'payment', amount: 300, transcript: 'Palanisamy aiya munnooru rupa thirumba kuduthaanga', source: 'voice' },

  // Last week (8 to 14 days ago)
  { daysAgo: 13, customerId: 'c-lakshmi', type: 'payment', amount: 430, transcript: 'Lakshmi akka 430 rupa thiruppi kuduthaanga', source: 'voice' },
  { daysAgo: 12, customerId: 'c-senthil', type: 'credit', amount: 520, items: 'Rice 10 kg', transcript: 'Senthil anna 10 kg arisi 520 kadan', source: 'voice' },
  { daysAgo: 11, customerId: 'c-meenakshi', type: 'payment', amount: 540, transcript: 'Meenakshi amma 540 rupa baaki fulla kuduthaanga', source: 'voice' },
  { daysAgo: 10, customerId: 'c-kavitha', type: 'payment', amount: 200, transcript: 'Kavitha akka irunooru rupa kuduthaanga', source: 'voice' },
  { daysAgo: 9, customerId: 'c-kumar', type: 'credit', amount: 480, items: 'Urad Dal 2 kg, Dry Chillies', transcript: 'Kumar anna ulutham paruppu 480 kadan', source: 'voice' },
  { daysAgo: 8, customerId: 'c-saravanan', type: 'payment', amount: 260, transcript: 'Saravanan 260 rupees kuduthaanga', source: 'voice' },

  // This week (0 to 7 days ago)
  { daysAgo: 6, customerId: 'c-selvi', type: 'credit', amount: 640, items: 'Ponni Rice 10 kg', transcript: 'Selvi akka 10 kg ponni arisi 640 rupa kadan', source: 'voice' },
  { daysAgo: 5, customerId: 'c-ramesh', type: 'credit', amount: 750, items: 'Sesame Oil 2 L, Moong Dal', transcript: 'Ramesh anna nallennai paruppu 750 udhaar', source: 'voice' },
  { daysAgo: 4, customerId: 'c-senthil', type: 'payment', amount: 600, transcript: 'Senthil anna 600 rupa thiruppi kuduthaanga', source: 'voice' },
  { daysAgo: 4, customerId: 'c-anandhi', type: 'credit', amount: 490, items: 'Sugar 3 kg, Rava, Vermicelli', transcript: 'Anandhi akka sarkarai ravai 490 kadan', source: 'voice' },
  { daysAgo: 3, customerId: 'c-ramesh', type: 'payment', amount: 350, transcript: 'Ramesh 350 rupa kuduthaanga', source: 'voice' },
  { daysAgo: 2, customerId: 'c-karthik', type: 'credit', amount: 320, items: 'Milk packets, Biscuits, Eggs', transcript: 'Karthik thambi paal biscuit muttai 320 kadan', source: 'voice' },
  { daysAgo: 2, customerId: 'c-selvi', type: 'payment', amount: 300, transcript: 'Selvi akka munnooru rupa thiruppi kuduthaanga', source: 'voice' },
  { daysAgo: 1, customerId: 'c-murugesan', type: 'payment', amount: 400, transcript: 'Murugesan anna naanooru rupa kuduthaanga', source: 'voice' },
  { daysAgo: 1, customerId: 'c-lakshmi', type: 'credit', amount: 290, items: 'Coffee Powder, Sugar 2 kg', transcript: 'Lakshmi akka coffee thool sarkarai 290 kadan', source: 'sample' },
  { daysAgo: 0, customerId: 'c-anandhi', type: 'payment', amount: 150, transcript: 'Anandhi akka 150 rupees thiruppi kuduthaanga', source: 'voice' },
  { daysAgo: 0, customerId: 'c-selvi', type: 'credit', amount: 220, items: 'Toor Dal 1 kg, Salt', transcript: 'Selvi akka 1 kg paruppu uppu 220 rupa kadan', source: 'voice' },
];

export async function ensureSeeded(): Promise<void> {
  const count = await db.customers.count();
  if (count === 0) {
    await seedDemoData();
    return;
  }
  // If database still holds old Tamil-only demo seed entries and user hasn't added real entries yet, refresh demo seed to English
  const s = await db.settings.get('singleton');
  const firstSeedEntry = await db.ledgerEntries.get('seed-entry-1');
  if (
    !s?.hasRealEntry &&
    firstSeedEntry?.items &&
    /[\u0B80-\u0BFF]/.test(firstSeedEntry.items)
  ) {
    await seedDemoData();
  }
}

export async function seedDemoData(): Promise<void> {
  const now = Date.now();
  const startOfToday = new Date(now);
  startOfToday.setHours(9, 0, 0, 0);
  const todayNineAm = startOfToday.getTime();

  const customers = buildSeedCustomers(now);
  const customerMap = new Map(customers.map((c) => [c.id, c]));

  const unpaidLots = new Map<string, Array<{ createdAt: number; remaining: number }>>();

  const entries: LedgerEntry[] = SEED_EVENTS.map((ev, idx) => {
    const cust = customerMap.get(ev.customerId)!;
    const createdAt = now - ev.daysAgo * DAY_MS - (SEED_EVENTS.length - idx) * 60_000;

    if (ev.type === 'credit') {
      cust.balance += ev.amount;
      cust.lastCreditAt = createdAt;
      const lots = unpaidLots.get(cust.id) || [];
      lots.push({ createdAt, remaining: ev.amount });
      unpaidLots.set(cust.id, lots);
    } else {
      cust.balance = Math.max(0, cust.balance - ev.amount);
      cust.lastPaymentAt = createdAt;
      const lots = unpaidLots.get(cust.id) || [];
      let toPay = ev.amount;
      while (toPay > 0 && lots.length > 0) {
        if (lots[0].remaining <= toPay) {
          toPay -= lots[0].remaining;
          lots.shift();
        } else {
          lots[0].remaining -= toPay;
          toPay = 0;
        }
      }
      unpaidLots.set(cust.id, lots);
    }

    return {
      id: `seed-entry-${idx + 1}`,
      customerId: cust.id,
      customerName: cust.nameRoman,
      customerNameTamil: cust.nameTamil,
      type: ev.type,
      amount: ev.amount,
      items: ev.items,
      transcript: ev.transcript,
      source: ev.source,
      createdAt,
      isSeed: true,
    };
  });

  for (const cust of customers) {
    const lots = unpaidLots.get(cust.id) || [];
    cust.oldestUnpaidAt = cust.balance > 0 && lots.length > 0 ? lots[0].createdAt : undefined;
  }

  const reminders: ReminderItem[] = [
    {
      id: 'seed-rem-1',
      customerId: 'c-murugesan',
      customerName: 'Murugesan anna',
      customerNameTamil: 'முருகேசன் அண்ணா',
      amount: 1050,
      dueAt: todayNineAm,
      note: 'Rice bag balance ₹1,050 — follow up today',
      status: 'pending',
      source: 'voice',
      createdAt: now - 3 * DAY_MS,
      isSeed: true,
    },
    {
      id: 'seed-rem-2',
      customerId: 'c-kavitha',
      customerName: 'Kavitha akka',
      customerNameTamil: 'கவிதா அக்கா',
      amount: 620,
      dueAt: todayNineAm + 4 * 3600_000,
      note: 'Cooking oil credit balance ₹620',
      status: 'pending',
      source: 'voice',
      createdAt: now - 2 * DAY_MS,
      isSeed: true,
    },
    {
      id: 'seed-rem-3',
      customerId: 'c-palanisamy',
      customerName: 'Palanisamy aiya',
      customerNameTamil: 'பழனிச்சாமி ஐயா',
      amount: 900,
      dueAt: todayNineAm - 2 * DAY_MS,
      note: 'Over 30 days pending balance ₹900',
      status: 'pending',
      source: 'voice',
      createdAt: now - 7 * DAY_MS,
      isSeed: true,
    },
    {
      id: 'seed-rem-4',
      customerId: 'c-kumar',
      customerName: 'Kumar anna',
      customerNameTamil: 'குமார் அண்ணா',
      amount: 1080,
      dueAt: todayNineAm + DAY_MS,
      note: 'Monthly grocery balance reminder',
      status: 'pending',
      source: 'voice',
      createdAt: now - DAY_MS,
      isSeed: true,
    },
  ];

  await db.transaction('rw', [db.customers, db.ledgerEntries, db.reminders, db.voiceInbox, db.settings], async () => {
    await db.customers.clear();
    await db.ledgerEntries.clear();
    await db.reminders.clear();
    await db.voiceInbox.clear();

    await db.customers.bulkPut(customers);
    await db.ledgerEntries.bulkPut(entries);
    await db.reminders.bulkPut(reminders);

    const existingSettings = await db.settings.get('singleton');
    await db.settings.put({
      ...(existingSettings || DEFAULT_SETTINGS),
      hasRealEntry: false,
      voiceEntriesCount: 27,
    });
  });
}
