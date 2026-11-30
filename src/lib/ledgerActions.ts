import { db, getOrInitSettings } from '../db/database';
import { buildCustomerWhatsAppUrl } from './parser';
import type {
  Customer,
  EntrySource,
  LedgerEntry,
  ParsedAction,
  ReminderItem,
} from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface ActionExecutionOutcome {
  customer: Customer;
  ledgerEntry?: LedgerEntry;
  reminder?: ReminderItem;
  whatsappDraft?: {
    message: string;
    waUrl: string;
  };
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Executes a user-confirmed action atomically in IndexedDB:
 * - Resolves or creates the customer (preserving spoken customer name)
 * - Writes the ledger entry and updates customer balance & ageing timestamp
 * - Schedules local reminder item if requested
 * - Generates a prefilled wa.me link (never auto-sends, never moves money)
 */
export async function executeConfirmedAction(
  action: ParsedAction,
  source: 'voice' | 'sample'
): Promise<ActionExecutionOutcome> {
  const now = Date.now();
  const settings = await getOrInitSettings();

  let customer: Customer | undefined = action.customerId
    ? await db.customers.get(action.customerId)
    : action.matchedCustomer;

  if (!customer) {
    const spoken = (action.spokenCustomerName || 'புதிய வாடிக்கையாளர்').trim();
    customer = {
      id: makeId('cust'),
      nameTamil: spoken,
      nameRoman: spoken,
      aliases: [spoken.toLowerCase()],
      balance: 0,
      createdAt: now,
      isSeed: false,
    };
    await db.customers.put(customer);
  }

  const entrySource: EntrySource = source;
  let ledgerEntry: LedgerEntry | undefined;
  let reminder: ReminderItem | undefined;

  await db.transaction(
    'rw',
    [db.customers, db.ledgerEntries, db.reminders, db.settings],
    async () => {
      const freshCust = (await db.customers.get(customer!.id)) || customer!;

      if (action.intent === 'ledger_credit') {
        const amt = action.amount || 0;
        const prevBalance = freshCust.balance;
        freshCust.balance = prevBalance + amt;
        freshCust.lastCreditAt = now;
        if (prevBalance <= 0 && amt > 0) {
          freshCust.oldestUnpaidAt = now;
        } else if (!freshCust.oldestUnpaidAt && freshCust.balance > 0) {
          freshCust.oldestUnpaidAt = now;
        }
        await db.customers.put(freshCust);

        ledgerEntry = {
          id: makeId('led'),
          customerId: freshCust.id,
          customerName: freshCust.nameRoman,
          customerNameTamil: freshCust.nameTamil,
          type: 'credit',
          amount: amt,
          items: action.items,
          transcript: action.rawTranscript,
          source: entrySource,
          createdAt: now,
          dueDate: action.dueDate,
          isSeed: false,
        };
        await db.ledgerEntries.put(ledgerEntry);
      } else if (action.intent === 'ledger_payment') {
        const amt = action.amount || 0;
        freshCust.balance = Math.max(0, freshCust.balance - amt);
        freshCust.lastPaymentAt = now;
        if (freshCust.balance === 0) {
          freshCust.oldestUnpaidAt = undefined;
        }
        await db.customers.put(freshCust);

        ledgerEntry = {
          id: makeId('led'),
          customerId: freshCust.id,
          customerName: freshCust.nameRoman,
          customerNameTamil: freshCust.nameTamil,
          type: 'payment',
          amount: amt,
          items: action.items,
          transcript: action.rawTranscript,
          source: entrySource,
          createdAt: now,
          isSeed: false,
        };
        await db.ledgerEntries.put(ledgerEntry);
      } else if (action.intent === 'note') {
        ledgerEntry = {
          id: makeId('led'),
          customerId: freshCust.id,
          customerName: freshCust.nameRoman,
          customerNameTamil: freshCust.nameTamil,
          type: 'note',
          amount: action.amount || 0,
          items: action.items,
          transcript: action.rawTranscript,
          source: entrySource,
          createdAt: now,
          isSeed: false,
        };
        await db.ledgerEntries.put(ledgerEntry);
      }

      if (action.intent === 'reminder' || action.alsoScheduleReminder) {
        const dueAt = action.dueDate || now + DAY_MS;
        reminder = {
          id: makeId('rem'),
          customerId: freshCust.id,
          customerName: freshCust.nameRoman,
          customerNameTamil: freshCust.nameTamil,
          amount: action.amount || freshCust.balance || undefined,
          dueAt,
          note: action.items || action.rawTranscript,
          status: 'pending',
          source: entrySource,
          createdAt: now,
          isSeed: false,
        };
        await db.reminders.put(reminder);
      }

      const currentSettings = (await db.settings.get('singleton')) || settings;
      await db.settings.put({
        ...currentSettings,
        hasRealEntry: source === 'voice' ? true : currentSettings.hasRealEntry,
        voiceEntriesCount:
          source === 'voice'
            ? currentSettings.voiceEntriesCount + 1
            : currentSettings.voiceEntriesCount,
      });

      customer = freshCust;
    }
  );

  // Request / schedule local browser notification for reminders if granted
  if (reminder && typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission === 'default') {
      Notification.requestPermission().catch(() => undefined);
    }
    const delay = reminder.dueAt - Date.now();
    if (delay > 0 && delay < 12 * 3600_000) {
      const remCopy = reminder;
      window.setTimeout(() => {
        if (Notification.permission === 'granted') {
          new Notification(`Kanakku Reminder · ${remCopy.customerName}`, {
            body: remCopy.amount
              ? `₹${remCopy.amount.toLocaleString('en-IN')} credit reminder`
              : remCopy.note,
          });
        }
      }, delay);
    }
  }

  const effectiveAmount = action.amount || customer!.balance || 0;
  const shouldDraftWhatsApp =
    action.intent === 'customer_message' ||
    action.intent === 'reminder' ||
    action.alsoScheduleReminder ||
    (action.intent === 'ledger_credit' && effectiveAmount > 0);

  const whatsappDraft =
    shouldDraftWhatsApp && effectiveAmount > 0
      ? buildCustomerWhatsAppUrl({
          phone: customer!.phone,
          customerNameTamil: customer!.nameTamil,
          customerNameRoman: customer!.nameRoman,
          amount: effectiveAmount,
          upiId: settings.upiId,
          shopName: settings.shopName,
          lang: settings.language,
        })
      : undefined;

  return {
    customer: customer!,
    ledgerEntry,
    reminder,
    whatsappDraft,
  };
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function exportLedgerCsv(customers: Customer[], entries: LedgerEntry[]): void {
  const custHeader = 'Section,ID,Customer (Tamil),Customer (English),Phone,Balance (INR),Date,Type,Items,Source,Transcript\n';
  const rows: string[] = [];

  const escapeCsv = (val: string | number | undefined) => {
    const s = String(val ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };

  for (const c of customers) {
    rows.push(
      [
        'Customer',
        escapeCsv(c.id),
        escapeCsv(c.nameTamil),
        escapeCsv(c.nameRoman),
        escapeCsv(c.phone || ''),
        c.balance,
        escapeCsv(new Date(c.createdAt).toISOString()),
        '',
        '',
        c.isSeed ? 'seed' : 'live',
        '',
      ].join(',')
    );
  }

  for (const e of entries) {
    rows.push(
      [
        'Ledger',
        escapeCsv(e.id),
        escapeCsv(e.customerNameTamil),
        escapeCsv(e.customerName),
        '',
        e.amount,
        escapeCsv(new Date(e.createdAt).toISOString()),
        escapeCsv(e.type),
        escapeCsv(e.items || ''),
        escapeCsv(e.source),
        escapeCsv(e.transcript),
      ].join(',')
    );
  }

  // UTF-8 BOM so Excel displays Tamil script accurately
  const csvContent = '\uFEFF' + custHeader + rows.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `kanakku-export-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
