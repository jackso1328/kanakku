import { describe, expect, it } from 'vitest';
import { buildSeedCustomers } from '../../db/seed';
import { parseTamilNumberWords } from '../tamilNumbers';
import {
  buildConfirmationSummary,
  buildCustomerWhatsAppUrl,
  parseConfirmationReply,
  parseVoiceTranscript,
} from '../parser';
import type { Customer } from '../../types';

// Fixed reference timestamp: Monday, 30 Nov 2026, 10:00 AM IST
const FIXED_NOW = new Date('2026-11-30T10:00:00+05:30').getTime();

describe('Tamil & Tanglish number word parser', () => {
  it('parses core Tamil number words in romanized Tanglish', () => {
    expect(parseTamilNumberWords('nooru')).toBe(100);
    expect(parseTamilNumberWords('irunooru')).toBe(200);
    expect(parseTamilNumberWords('munnooru')).toBe(300);
    expect(parseTamilNumberWords('naanooru')).toBe(400);
    expect(parseTamilNumberWords('ainooru')).toBe(500);
    expect(parseTamilNumberWords('aayiram')).toBe(1000);
    expect(parseTamilNumberWords('ezhubathi')).toBe(70);
    expect(parseTamilNumberWords('thonnooru')).toBe(90);
  });

  it('parses Tamil Unicode script number words and compound spoken numbers', () => {
    expect(parseTamilNumberWords('நூறு')).toBe(100);
    expect(parseTamilNumberWords('இருநூறு')).toBe(200);
    expect(parseTamilNumberWords('முந்நூறு')).toBe(300);
    expect(parseTamilNumberWords('நானூறு')).toBe(400);
    expect(parseTamilNumberWords('ஐந்நூறு')).toBe(500);
    expect(parseTamilNumberWords('ஆயிரம்')).toBe(1000);
    expect(parseTamilNumberWords('எழுபது')).toBe(70);
    expect(parseTamilNumberWords('தொண்ணூறு')).toBe(90);
    expect(parseTamilNumberWords('ezhubathi anju')).toBe(75);
    expect(parseTamilNumberWords('irunoothi aimbathu')).toBe(250);
    expect(parseTamilNumberWords('aayirathi ainooru')).toBe(1500);
  });
});

describe('Voice rule parser — four required sample phrases', () => {
  const customers = buildSeedCustomers(FIXED_NOW);

  it('parses sample 1: Selvi akka credit with item quantity vs rupee amount', () => {
    const res = parseVoiceTranscript(
      'Selvi akka, 2 kg arisi, 180 rupees, kadan la ezhuthiko',
      customers,
      FIXED_NOW
    );
    expect(res.intent).toBe('ledger_credit');
    expect(res.customerId).toBe('c-selvi');
    expect(res.spokenCustomerName).toBe('Selvi akka');
    expect(res.amount).toBe(180);
    expect(res.items).toContain('2 kg arisi');
    expect(res.confidence).toBeGreaterThanOrEqual(0.75);
    expect(res.clarificationNeeded).toBeUndefined();

    const summaryEn = buildConfirmationSummary(res, 'en');
    expect(summaryEn.speechText).toBe('Selvi akka, 180 rupees, credit. Correct?');

    const summaryTa = buildConfirmationSummary(res, 'ta');
    expect(summaryTa.speechText).toBe('Selvi akka, 180 rupees, kadan. Sariya?');
  });

  it('parses sample 2: Ramesh-ku 500 udhaar with tomorrow reminder', () => {
    const res = parseVoiceTranscript(
      'Ramesh-ku 500 udhaar, naalaikku reminder',
      customers,
      FIXED_NOW
    );
    expect(res.intent).toBe('ledger_credit');
    expect(res.customerId).toBe('c-ramesh');
    expect(res.amount).toBe(500);
    expect(res.alsoScheduleReminder).toBe(true);
    expect(res.dueDate).toBeDefined();
    expect(res.dueLabel).toContain('நாளைக்கு');
    expect(res.confidence).toBeGreaterThanOrEqual(0.75);
    expect(res.clarificationNeeded).toBeUndefined();
  });

  it('parses sample 3: Kumar anna 300 rupa payment received', () => {
    const res = parseVoiceTranscript(
      'Kumar anna 300 rupa thiruppi kuduthaanga',
      customers,
      FIXED_NOW
    );
    expect(res.intent).toBe('ledger_payment');
    expect(res.customerId).toBe('c-kumar');
    expect(res.amount).toBe(300);
    expect(res.confidence).toBeGreaterThanOrEqual(0.75);
    expect(res.clarificationNeeded).toBeUndefined();
  });

  it('parses sample 4: Lakshmi akka Friday WhatsApp message draft with 250 baaki', () => {
    const res = parseVoiceTranscript(
      'Lakshmi akka ku Friday la oru message anuppu, 250 baaki',
      customers,
      FIXED_NOW
    );
    expect(res.intent).toBe('customer_message');
    expect(res.customerId).toBe('c-lakshmi');
    expect(res.amount).toBe(250);
    expect(res.dueDate).toBeDefined();
    expect(res.dueLabel).toContain('Friday');
    expect(res.confidence).toBeGreaterThanOrEqual(0.75);
    expect(res.clarificationNeeded).toBeUndefined();
  });
});

describe('Mixed Tamil script, Tanglish, fuzzy matching, and clarifications', () => {
  const customers = buildSeedCustomers(FIXED_NOW);

  it('handles Tamil Unicode script with spoken Tamil number words', () => {
    const res = parseVoiceTranscript(
      'செல்வி அக்கா அரிசி இருநூறு ரூபாய் கடன்',
      customers,
      FIXED_NOW
    );
    expect(res.intent).toBe('ledger_credit');
    expect(res.customerId).toBe('c-selvi');
    expect(res.amount).toBe(200);
    expect(res.confidence).toBeGreaterThanOrEqual(0.75);
  });

  it('handles Tamil Unicode payment phrase (திரும்ப கொடுத்தாங்க)', () => {
    const res = parseVoiceTranscript(
      'குமார் அண்ணா முந்நூறு ரூபாய் திரும்ப கொடுத்தாங்க',
      customers,
      FIXED_NOW
    );
    expect(res.intent).toBe('ledger_payment');
    expect(res.customerId).toBe('c-kumar');
    expect(res.amount).toBe(300);
  });

  it('parses "inniki" and "adutha vaaram" reminder dates', () => {
    const todayRes = parseVoiceTranscript(
      'Kavitha akka inniki நினைவூட்டு',
      customers,
      FIXED_NOW
    );
    expect(todayRes.intent).toBe('reminder');
    expect(todayRes.customerId).toBe('c-kavitha');
    expect(todayRes.dueLabel).toContain('இன்னிக்கு');

    const nextWeekRes = parseVoiceTranscript(
      'Saravanan adutha vaaram reminder',
      customers,
      FIXED_NOW
    );
    expect(nextWeekRes.intent).toBe('reminder');
    expect(nextWeekRes.customerId).toBe('c-saravanan');
    expect(nextWeekRes.dueLabel).toContain('அடுத்த வாரம்');
  });

  it('triggers clarifying question when two customers match closely', () => {
    const withSecondKumar: Customer[] = [
      ...customers,
      {
        id: 'c-kumar-2',
        nameTamil: 'குமார் தம்பி',
        nameRoman: 'Kumar thambi',
        honorific: 'thambi',
        aliases: ['kumar', 'kumar thambi'],
        balance: 200,
        createdAt: FIXED_NOW,
      },
    ];

    const res = parseVoiceTranscript('Kumar 200 kadan', withSecondKumar, FIXED_NOW);
    expect(res.clarificationNeeded).toBe('ambiguous_customer');
    expect(res.ambiguousCustomers?.length).toBeGreaterThanOrEqual(2);
    expect(res.confidence).toBeLessThan(0.75);
  });

  it('triggers clarifying question when amount is missing on credit', () => {
    const res = parseVoiceTranscript('Selvi akka arisi kadan ezhuthiko', customers, FIXED_NOW);
    expect(res.clarificationNeeded).toBe('missing_amount');
    expect(res.confidence).toBeLessThan(0.75);
  });

  it('matches spoken yes/no confirmation words in Tamil and English', () => {
    for (const yesWord of ['aama', 'aam', 'sari', 'ok', 'yes', 'ஆமா', 'சரி']) {
      expect(parseConfirmationReply(yesWord)).toBe('yes');
    }
    for (const noWord of ['illa', 'venaam', 'no', 'இல்ல', 'வேண்டாம்']) {
      expect(parseConfirmationReply(noWord)).toBe('no');
    }
  });

  it('drafts polite Tamil WhatsApp message with optional UPI link', () => {
    const draft = buildCustomerWhatsAppUrl({
      phone: '919842210102',
      customerNameTamil: 'ரமேஷ் அண்ணா',
      amount: 500,
      upiId: 'murugan@okicici',
      shopName: 'Murugan Stores',
    });
    expect(draft.message).toContain('வணக்கம் ரமேஷ் அண்ணா, ₹500 பாக்கி இருக்கு, முடிஞ்சா அனுப்புங்க 🙏');
    expect(draft.message).toContain('upi://pay?pa=murugan%40okicici');
    expect(draft.waUrl).toContain('https://wa.me/919842210102?text=');
  });
});
