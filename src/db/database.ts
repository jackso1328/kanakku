import Dexie, { type EntityTable } from 'dexie';
import type {
  AppSettings,
  Customer,
  LedgerEntry,
  ReminderItem,
  VoiceInboxItem,
} from '../types';

export class KanakkuDB extends Dexie {
  customers!: EntityTable<Customer, 'id'>;
  ledgerEntries!: EntityTable<LedgerEntry, 'id'>;
  reminders!: EntityTable<ReminderItem, 'id'>;
  voiceInbox!: EntityTable<VoiceInboxItem, 'id'>;
  settings!: EntityTable<AppSettings, 'id'>;

  constructor() {
    super('KanakkuNotebookDB');
    this.version(1).stores({
      customers: 'id, nameRoman, balance, lastPaymentAt, oldestUnpaidAt, isSeed',
      ledgerEntries: 'id, customerId, type, source, createdAt, isSeed',
      reminders: 'id, customerId, status, dueAt, createdAt, isSeed',
      voiceInbox: 'id, status, source, createdAt',
      settings: 'id',
    });
  }
}

export const db = new KanakkuDB();

const DEFAULT_MODEL_ENV =
  (typeof import.meta !== 'undefined' &&
    import.meta.env &&
    (import.meta.env.VITE_MODEL_ID as AppSettings['modelId'] | undefined)) ||
  'onnx-community/whisper-base';

const VALID_MODELS: AppSettings['modelId'][] = [
  'onnx-community/whisper-tiny',
  'onnx-community/whisper-base',
  'onnx-community/whisper-small',
];

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'singleton',
  language: 'en',
  modelId: VALID_MODELS.includes(DEFAULT_MODEL_ENV)
    ? DEFAULT_MODEL_ENV
    : 'onnx-community/whisper-base',
  upiId: '',
  shopName: 'Murugan Stores · முருகன் ஸ்டோர்ஸ்',
  hasRealEntry: false,
  voiceEntriesCount: 0,
  modelCachedIds: [],
  defaultEnMigrated: true,
};

export async function getOrInitSettings(): Promise<AppSettings> {
  const existing = await db.settings.get('singleton');
  if (existing) {
    if (!existing.defaultEnMigrated) {
      const migrated: AppSettings = {
        ...existing,
        language: 'en',
        shopName: 'Murugan Stores · முருகன் ஸ்டோர்ஸ்',
        defaultEnMigrated: true,
      };
      await db.settings.put(migrated);
      return migrated;
    }
    return existing;
  }
  await db.settings.put(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}
