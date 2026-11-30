import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db/database';
import { seedDemoData } from '../../db/seed';
import { executeConfirmedAction } from '../ledgerActions';
import { parseVoiceTranscript } from '../parser';

describe('IndexedDB seed & confirmed action execution', () => {
  beforeEach(async () => {
    await seedDemoData();
  });

  it('seeds 12 Tamil Nadu customers and 30-day ledger history with Demo Data state', async () => {
    const customers = await db.customers.toArray();
    const entries = await db.ledgerEntries.toArray();
    const settings = await db.settings.get('singleton');

    expect(customers).toHaveLength(12);
    expect(entries.length).toBeGreaterThanOrEqual(25);
    expect(settings?.hasRealEntry).toBe(false);
  });

  it('writes ledger credit, updates customer balance, and clears Demo Data on real voice confirmation', async () => {
    const customers = await db.customers.toArray();
    const selviBefore = customers.find((c) => c.id === 'c-selvi')!;
    const parsed = parseVoiceTranscript(
      'Selvi akka, 2 kg arisi, 180 rupees, kadan la ezhuthiko',
      customers
    );

    const outcome = await executeConfirmedAction(parsed, 'voice');
    expect(outcome.customer.balance).toBe(selviBefore.balance + 180);
    expect(outcome.ledgerEntry?.amount).toBe(180);
    expect(outcome.ledgerEntry?.source).toBe('voice');

    const settingsAfter = await db.settings.get('singleton');
    expect(settingsAfter?.hasRealEntry).toBe(true);
  });

  it('schedules reminder alongside udhaar when confirmed', async () => {
    const customers = await db.customers.toArray();
    const remindersBefore = await db.reminders.count();
    const parsed = parseVoiceTranscript(
      'Ramesh-ku 500 udhaar, naalaikku reminder',
      customers
    );

    const outcome = await executeConfirmedAction(parsed, 'sample');
    const remindersAfter = await db.reminders.count();

    expect(outcome.reminder).toBeDefined();
    expect(remindersAfter).toBe(remindersBefore + 1);
    expect(outcome.whatsappDraft?.waUrl).toContain('wa.me');
  });
});
