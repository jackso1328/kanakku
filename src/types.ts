export type ActionIntent =
  | 'ledger_credit'
  | 'ledger_payment'
  | 'reminder'
  | 'customer_message'
  | 'note';

export type WhisperModelId =
  | 'onnx-community/whisper-tiny'
  | 'onnx-community/whisper-base'
  | 'onnx-community/whisper-small';

export type AppLanguage = 'en' | 'ta' | 'hi';

export type SpeechLanguage = 'en' | 'ta' | 'hi' | 'auto';

export type ModelStatusState =
  | 'not_downloaded'
  | 'downloading'
  | 'ready'
  | 'error';

export interface Customer {
  id: string;
  nameTamil: string;
  nameRoman: string;
  honorific?: string; // akka, anna, amma, aiya, etc.
  aliases: string[];
  phone?: string;
  balance: number; // positive = customer owes Murugan
  createdAt: number;
  lastPaymentAt?: number;
  lastCreditAt?: number;
  oldestUnpaidAt?: number; // used for ageing buckets (0-7, 8-30, 30+ days)
  isSeed?: boolean;
}

export type EntrySource = 'voice' | 'sample' | 'seed';

export interface LedgerEntry {
  id: string;
  customerId: string;
  customerName: string;
  customerNameTamil: string;
  type: 'credit' | 'payment' | 'note';
  amount: number;
  items?: string;
  transcript: string;
  source: EntrySource;
  createdAt: number;
  dueDate?: number;
  isSeed?: boolean;
}

export interface ReminderItem {
  id: string;
  customerId: string;
  customerName: string;
  customerNameTamil: string;
  amount?: number;
  dueAt: number;
  note: string;
  status: 'pending' | 'done';
  notified?: boolean;
  source: EntrySource;
  createdAt: number;
  isSeed?: boolean;
}

export interface ParsedAction {
  intent: ActionIntent;
  customerId?: string;
  matchedCustomer?: Customer;
  ambiguousCustomers?: Customer[];
  spokenCustomerName?: string;
  amount?: number;
  items?: string;
  dueDate?: number; // timestamp ms
  dueLabel?: string; // human label e.g. "நாளைக்கு (Tomorrow)" or "வெள்ளி (Friday)"
  alsoScheduleReminder?: boolean;
  confidence: number; // 0..1
  clarificationNeeded?: 'ambiguous_customer' | 'missing_customer' | 'missing_amount' | 'low_confidence';
  clarificationQuestionTamil?: string;
  clarificationQuestionSpeech?: string;
  rawTranscript: string;
  normalizedTranscript: string;
}

export type InboxItemStatus =
  | 'pending'
  | 'transcribing'
  | 'awaiting_confirmation'
  | 'unclear'
  | 'confirmed';

export interface VoiceInboxItem {
  id: string;
  audioBlob?: Blob;
  mimeType?: string;
  durationMs?: number;
  createdAt: number;
  status: InboxItemStatus;
  source: 'voice' | 'sample';
  transcript?: string;
  proposedAction?: ParsedAction;
  errorReason?: string;
}

export interface AppSettings {
  id: 'singleton';
  uiLanguage: AppLanguage;
  language: SpeechLanguage; // Agent response & voice language
  modelId: WhisperModelId;
  upiId: string;
  shopName: string;
  hasRealEntry: boolean;
  voiceEntriesCount: number;
  modelCachedIds: WhisperModelId[];
  defaultEnMigrated?: boolean;
  defaultEnV2Migrated?: boolean;
}
