import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, DEFAULT_SETTINGS, getOrInitSettings } from '../db/database';
import { ensureSeeded } from '../db/seed';
import {
  decodeBlobTo16kHzMono,
  startVoiceCapture,
  type ActiveCaptureHandle,
} from '../lib/audio';
import { executeConfirmedAction, type ActionExecutionOutcome } from '../lib/ledgerActions';
import { parseVoiceTranscript } from '../lib/parser';
import { playGentleTone, speakAloud, stopSpeaking } from '../lib/speech';
import type {
  AppSettings,
  Customer,
  ModelStatusState,
  SpeechLanguage,
  VoiceInboxItem,
  WhisperModelId,
} from '../types';

interface VoiceEngineContextValue {
  settings: AppSettings;
  customers: Customer[];
  modelStatus: ModelStatusState;
  downloadPercent: number;
  modelBackend: 'webgpu' | 'wasm' | null;
  modelError: string | null;
  isRecording: boolean;
  micLevel: number;
  savedToastVisible: boolean;
  transcribingItemId: string | null;
  activeConfirmItem: VoiceInboxItem | null;
  lastOutcome: ActionExecutionOutcome | null;
  sampleDrawerOpen: boolean;
  setSampleDrawerOpen: (open: boolean) => void;
  downloadModel: (overrideModelId?: WhisperModelId) => void;
  toggleMainRecording: (prefillCustomer?: Customer) => Promise<void>;
  captureShortSnippet: (maxDurationMs?: number) => Promise<string | null>;
  runSamplePhrase: (phrase: string) => Promise<void>;
  openConfirmForItem: (item: VoiceInboxItem) => void;
  closeConfirmModal: () => void;
  confirmActiveItem: (updatedAction?: VoiceInboxItem['proposedAction']) => Promise<void>;
  discardInboxItem: (id: string) => Promise<void>;
  retryTranscribeItem: (id: string) => Promise<void>;
  clearLastOutcome: () => void;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
}

const VoiceEngineContext = createContext<VoiceEngineContextValue | null>(null);

export const SAMPLE_PHRASES: Array<{
  phrase: string;
  tamilHint: string;
  tag: string;
}> = [
  {
    phrase: 'Selvi akka, 2 kg arisi, 180 rupees, kadan la ezhuthiko',
    tamilHint: 'செல்வி அக்கா · 2 கிலோ அரிசி · ₹180 கடன்',
    tag: 'Credit + Items',
  },
  {
    phrase: 'Ramesh-ku 500 udhaar, naalaikku reminder',
    tamilHint: 'ரமேஷ் · ₹500 உதார் + நாளைக்கு நினைவூட்டல்',
    tag: 'Credit + Reminder',
  },
  {
    phrase: 'Kumar anna 300 rupa thiruppi kuduthaanga',
    tamilHint: 'குமார் அண்ணா · ₹300 திரும்ப கொடுத்தாங்க',
    tag: 'Payment',
  },
  {
    phrase: 'Lakshmi akka ku Friday la oru message anuppu, 250 baaki',
    tamilHint: 'லட்சுமி அக்கா · வெள்ளி வாட்ஸ்அப் செய்தி · ₹250 பாக்கி',
    tag: 'WhatsApp Draft',
  },
];

const ENV_MODEL_BASE =
  (typeof import.meta !== 'undefined' &&
    import.meta.env &&
    (import.meta.env.VITE_MODEL_BASE as string | undefined)) ||
  '';

export const VoiceEngineProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [readyDb, setReadyDb] = useState(false);
  const [modelStatus, setModelStatus] = useState<ModelStatusState>('not_downloaded');
  const [downloadPercent, setDownloadPercent] = useState(0);
  const [modelBackend, setModelBackend] = useState<'webgpu' | 'wasm' | null>(null);
  const [modelError, setModelError] = useState<string | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [savedToastVisible, setSavedToastVisible] = useState(false);
  const [transcribingItemId, setTranscribingItemId] = useState<string | null>(null);
  const [activeConfirmId, setActiveConfirmId] = useState<string | null>(null);
  const [lastOutcome, setLastOutcome] = useState<ActionExecutionOutcome | null>(null);
  const [sampleDrawerOpen, setSampleDrawerOpen] = useState(false);

  const workerRef = useRef<Worker | null>(null);
  const captureRef = useRef<ActiveCaptureHandle | null>(null);
  const prefillCustomerRef = useRef<Customer | undefined>(undefined);
  const pendingWorkerResolvers = useRef<
    Map<string, { resolve: (text: string) => void; reject: (err: Error) => void }>
  >(new Map());
  const processingQueueRef = useRef(false);

  const settings =
    useLiveQuery(() => db.settings.get('singleton'), [], DEFAULT_SETTINGS) ||
    DEFAULT_SETTINGS;
  const customers = useLiveQuery(() => db.customers.toArray(), [], []) || [];
  const inboxItems =
    useLiveQuery(() => db.voiceInbox.orderBy('createdAt').toArray(), [], []) || [];

  const activeConfirmItem =
    inboxItems.find((it) => it.id === activeConfirmId) || null;

  // Initialize DB & seed 12 customers + 30 days history on first visit
  useEffect(() => {
    let mounted = true;
    (async () => {
      await getOrInitSettings();
      await ensureSeeded();
      if (mounted) setReadyDb(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Initialize Whisper Web Worker lazily
  const ensureWorker = useCallback((): Worker => {
    if (workerRef.current) return workerRef.current;

    const worker = new Worker(
      new URL('../workers/whisper.worker.ts', import.meta.url),
      { type: 'module' }
    );

    worker.onmessage = async (ev: MessageEvent) => {
      const msg = ev.data;
      if (!msg) return;

      if (msg.type === 'progress') {
        setModelStatus('downloading');
        setDownloadPercent(msg.percent ?? 0);
      } else if (msg.type === 'status') {
        if (msg.status === 'downloading') {
          setModelStatus('downloading');
          setModelError(null);
        } else if (msg.status === 'ready') {
          setModelStatus('ready');
          setDownloadPercent(100);
          setModelBackend(msg.backend || 'wasm');
          setModelError(null);
          const s = await getOrInitSettings();
          if (!s.modelCachedIds.includes(msg.modelId)) {
            await db.settings.put({
              ...s,
              modelCachedIds: [...s.modelCachedIds, msg.modelId],
            });
          }
        }
      } else if (msg.type === 'error') {
        setModelStatus('error');
        setModelError(msg.message || 'Model download failed');
      } else if (msg.type === 'result') {
        const pending = pendingWorkerResolvers.current.get(msg.requestId);
        if (pending) {
          pendingWorkerResolvers.current.delete(msg.requestId);
          pending.resolve(msg.text || '');
        }
      } else if (msg.type === 'transcribe_error') {
        const pending = pendingWorkerResolvers.current.get(msg.requestId);
        if (pending) {
          pendingWorkerResolvers.current.delete(msg.requestId);
          pending.reject(new Error(msg.message || 'Transcription error'));
        }
      }
    };

    workerRef.current = worker;
    return worker;
  }, []);

  // Auto-warm worker if user previously downloaded this model in browser storage
  useEffect(() => {
    if (!readyDb) return;
    if (
      modelStatus === 'not_downloaded' &&
      settings.modelCachedIds.includes(settings.modelId)
    ) {
      const w = ensureWorker();
      w.postMessage({
        type: 'load',
        modelId: settings.modelId,
        modelBase: ENV_MODEL_BASE,
      });
    }
  }, [readyDb, settings.modelId, settings.modelCachedIds, modelStatus, ensureWorker]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  const downloadModel = useCallback(
    (overrideModelId?: WhisperModelId) => {
      const targetModel = overrideModelId || settings.modelId;
      setModelStatus('downloading');
      setDownloadPercent(1);
      setModelError(null);
      const w = ensureWorker();
      w.postMessage({
        type: 'load',
        modelId: targetModel,
        modelBase: ENV_MODEL_BASE,
      });
    },
    [ensureWorker, settings.modelId]
  );

  const transcribeFloat32 = useCallback(
    (samples: Float32Array, language: SpeechLanguage, modelId: WhisperModelId): Promise<string> => {
      const w = ensureWorker();
      const requestId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      return new Promise<string>((resolve, reject) => {
        pendingWorkerResolvers.current.set(requestId, { resolve, reject });
        w.postMessage({
          type: 'transcribe',
          requestId,
          audio: samples,
          modelId,
          modelBase: ENV_MODEL_BASE,
          language,
        });
      });
    },
    [ensureWorker]
  );

  // Process pending Voice Inbox recordings whenever modelStatus === 'ready'
  useEffect(() => {
    if (modelStatus !== 'ready' || processingQueueRef.current) return;
    const pendingItems = inboxItems.filter((it) => it.status === 'pending' && it.audioBlob);
    if (pendingItems.length === 0) return;

    processingQueueRef.current = true;

    (async () => {
      try {
        for (const item of pendingItems) {
          if (!item.audioBlob) continue;
          setTranscribingItemId(item.id);
          await db.voiceInbox.update(item.id, { status: 'transcribing' });

          try {
            const { samples, rms, durationSec } = await decodeBlobTo16kHzMono(item.audioBlob);
            if (durationSec < 0.25 || rms < 0.002) {
              await db.voiceInbox.update(item.id, {
                status: 'unclear',
                errorReason: 'சத்தம் கேட்கவில்லை · Audio was silent or unclear',
              });
              await speakAloud('Sorry, marubadiyum sollunga', settings.language);
              continue;
            }

            const rawText = await transcribeFloat32(
              samples,
              settings.language,
              settings.modelId
            );
            const cleaned = rawText
              .replace(/\[BLANK_AUDIO\]|\(blank audio\)/gi, '')
              .trim();

            if (!cleaned) {
              await db.voiceInbox.update(item.id, {
                status: 'unclear',
                errorReason: 'Could not understand speech clearly',
              });
              await speakAloud('Sorry, please say that again', settings.language);
              continue;
            }

            const latestCustomers = await db.customers.toArray();
            const parsed = parseVoiceTranscript(cleaned, latestCustomers);

            // If recording was initiated from a specific customer's drawer and parser had no customer, bind it
            if (!parsed.matchedCustomer && prefillCustomerRef.current) {
              const pc = prefillCustomerRef.current;
              parsed.customerId = pc.id;
              parsed.matchedCustomer = pc;
              parsed.spokenCustomerName = pc.nameRoman;
              if (parsed.clarificationNeeded === 'missing_customer') {
                parsed.clarificationNeeded =
                  (parsed.intent === 'ledger_credit' || parsed.intent === 'ledger_payment') &&
                  !parsed.amount
                    ? 'missing_amount'
                    : undefined;
                parsed.confidence = Math.max(parsed.confidence, parsed.amount ? 0.85 : 0.65);
              }
            }
            prefillCustomerRef.current = undefined;

            await db.voiceInbox.update(item.id, {
              status: 'awaiting_confirmation',
              transcript: cleaned,
              proposedAction: parsed,
            });
            setActiveConfirmId(item.id);
          } catch (err) {
            await db.voiceInbox.update(item.id, {
              status: 'unclear',
              errorReason: err instanceof Error ? err.message : 'Transcription error',
            });
            await speakAloud('Sorry, please say that again', settings.language);
          }
        }
      } finally {
        setTranscribingItemId(null);
        processingQueueRef.current = false;
      }
    })();
  }, [inboxItems, modelStatus, settings.language, settings.modelId, transcribeFloat32]);

  const toggleMainRecording = useCallback(
    async (prefillCustomer?: Customer) => {
      if (isRecording && captureRef.current) {
        captureRef.current.stop();
        return;
      }

      stopSpeaking();
      prefillCustomerRef.current = prefillCustomer;

      try {
        setIsRecording(true);
        const handle = await startVoiceCapture({
          silenceTimeoutMs: 1500,
          maxDurationMs: 25000,
          onLevel: (lvl) => setMicLevel(lvl),
        });
        captureRef.current = handle;

        const result = await handle.promise;
        captureRef.current = null;
        setIsRecording(false);
        setMicLevel(0);

        if (!result) return;

        // 1. CAPTURE (offline): Save audio blob + timestamp to IndexedDB as "pending" immediately!
        const itemId = `vox-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const inboxEntry: VoiceInboxItem = {
          id: itemId,
          audioBlob: result.blob,
          mimeType: result.mimeType,
          durationMs: result.durationMs,
          createdAt: Date.now(),
          status: 'pending',
          source: 'voice',
        };

        await db.voiceInbox.put(inboxEntry);
        playGentleTone('saved');
        setSavedToastVisible(true);
        window.setTimeout(() => setSavedToastVisible(false), 2600);
      } catch {
        captureRef.current = null;
        setIsRecording(false);
        setMicLevel(0);
        await speakAloud('Microphone permission is required', settings.language);
      }
    },
    [isRecording]
  );

  /**
   * Records a short up-to-3s voice clip and runs it through Whisper immediately
   * (used for spoken yes/no confirmation and single-field voice correction).
   */
  const captureShortSnippet = useCallback(
    async (maxDurationMs = 3000): Promise<string | null> => {
      if (modelStatus !== 'ready') return null;
      try {
        const handle = await startVoiceCapture({
          silenceTimeoutMs: 1200,
          maxDurationMs,
          onLevel: (lvl) => setMicLevel(lvl),
        });
        captureRef.current = handle;
        const result = await handle.promise;
        captureRef.current = null;
        setMicLevel(0);
        if (!result) return null;

        const { samples, rms, durationSec } = await decodeBlobTo16kHzMono(result.blob);
        if (durationSec < 0.2 || rms < 0.002) return null;

        const text = await transcribeFloat32(samples, settings.language, settings.modelId);
        return text.replace(/\[BLANK_AUDIO\]|\(blank audio\)/gi, '').trim() || null;
      } catch {
        captureRef.current = null;
        setMicLevel(0);
        return null;
      }
    },
    [modelStatus, settings.language, settings.modelId, transcribeFloat32]
  );

  const runSamplePhrase = useCallback(async (phrase: string) => {
    setSampleDrawerOpen(false);
    const latestCustomers = await db.customers.toArray();
    const parsed = parseVoiceTranscript(phrase, latestCustomers);
    const itemId = `smp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const inboxItem: VoiceInboxItem = {
      id: itemId,
      createdAt: Date.now(),
      status: 'awaiting_confirmation',
      source: 'sample',
      transcript: phrase,
      proposedAction: parsed,
    };
    await db.voiceInbox.put(inboxItem);
    setActiveConfirmId(itemId);
  }, []);

  const openConfirmForItem = useCallback((item: VoiceInboxItem) => {
    setActiveConfirmId(item.id);
  }, []);

  const closeConfirmModal = useCallback(() => {
    stopSpeaking();
    captureRef.current?.cancel();
    setActiveConfirmId(null);
  }, []);

  const confirmActiveItem = useCallback(
    async (updatedAction?: VoiceInboxItem['proposedAction']) => {
      if (!activeConfirmItem) return;
      stopSpeaking();
      captureRef.current?.cancel();

      const actionToRun = updatedAction || activeConfirmItem.proposedAction;
      if (!actionToRun) return;

      const outcome = await executeConfirmedAction(actionToRun, activeConfirmItem.source);
      // Remove audio blob once confirmed so storage stays lean
      await db.voiceInbox.delete(activeConfirmItem.id);
      playGentleTone('saved');
      setActiveConfirmId(null);
      setLastOutcome(outcome);
    },
    [activeConfirmItem]
  );

  const discardInboxItem = useCallback(
    async (id: string) => {
      if (activeConfirmId === id) {
        stopSpeaking();
        captureRef.current?.cancel();
        setActiveConfirmId(null);
      }
      await db.voiceInbox.delete(id);
    },
    [activeConfirmId]
  );

  const retryTranscribeItem = useCallback(
    async (id: string) => {
      const item = await db.voiceInbox.get(id);
      if (!item) return;
      if (item.audioBlob) {
        await db.voiceInbox.update(id, { status: 'pending', errorReason: undefined });
        if (modelStatus === 'not_downloaded' || modelStatus === 'error') {
          downloadModel();
        }
      } else if (item.transcript) {
        const latestCustomers = await db.customers.toArray();
        const parsed = parseVoiceTranscript(item.transcript, latestCustomers);
        await db.voiceInbox.update(id, {
          status: 'awaiting_confirmation',
          proposedAction: parsed,
        });
        setActiveConfirmId(id);
      }
    },
    [downloadModel, modelStatus]
  );

  const clearLastOutcome = useCallback(() => {
    setLastOutcome(null);
  }, []);

  const updateSettings = useCallback(
    async (patch: Partial<AppSettings>) => {
      const curr = await getOrInitSettings();
      const next = { ...curr, ...patch };
      await db.settings.put(next);
      if (patch.modelId && patch.modelId !== curr.modelId) {
        if (curr.modelCachedIds.includes(patch.modelId)) {
          downloadModel(patch.modelId);
        } else {
          setModelStatus('not_downloaded');
          setDownloadPercent(0);
        }
      }
    },
    [downloadModel]
  );

  return (
    <VoiceEngineContext.Provider
      value={{
        settings,
        customers,
        modelStatus,
        downloadPercent,
        modelBackend,
        modelError,
        isRecording,
        micLevel,
        savedToastVisible,
        transcribingItemId,
        activeConfirmItem,
        lastOutcome,
        sampleDrawerOpen,
        setSampleDrawerOpen,
        downloadModel,
        toggleMainRecording,
        captureShortSnippet,
        runSamplePhrase,
        openConfirmForItem,
        closeConfirmModal,
        confirmActiveItem,
        discardInboxItem,
        retryTranscribeItem,
        clearLastOutcome,
        updateSettings,
      }}
    >
      {children}
    </VoiceEngineContext.Provider>
  );
};

export function useVoiceEngine(): VoiceEngineContextValue {
  const ctx = useContext(VoiceEngineContext);
  if (!ctx) {
    throw new Error('useVoiceEngine must be used inside VoiceEngineProvider');
  }
  return ctx;
}
