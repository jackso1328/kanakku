import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { seedDemoData } from '../db/seed';
import { useVoiceEngine } from '../context/VoiceEngineContext';
import { getUiStrings } from '../lib/i18n';
import { exportLedgerCsv } from '../lib/ledgerActions';
import { CheckIcon, DownloadIcon, MicIcon, TrashIcon } from '../components/Icons';
import type { AppLanguage, SpeechLanguage, WhisperModelId } from '../types';

const DISPLAY_LANG_OPTIONS: Array<{
  id: AppLanguage;
  primary: string;
  secondary: string;
}> = [
  { id: 'en', primary: 'English (Default)', secondary: 'All menus, charts & labels in English' },
  { id: 'ta', primary: 'Tamil (தமிழ்)', secondary: 'அனைத்து மெனுக்களும் தமிழில்' },
  { id: 'hi', primary: 'Hindi (हिन्दी)', secondary: 'सभी मेनू और लेबल हिन्दी में' },
];

const AGENT_RESPONSE_LANG_OPTIONS: Array<{
  id: SpeechLanguage;
  primary: string;
  secondary: string;
}> = [
  { id: 'en', primary: 'English (Default)', secondary: 'Agent responds & listens in English' },
  { id: 'ta', primary: 'Tamil (தமிழ்)', secondary: 'Agent responds & listens in Tamil' },
  { id: 'hi', primary: 'Hindi (हिन्दी)', secondary: 'Agent responds & listens in Hindi' },
];

const MODEL_OPTIONS: Array<{
  id: WhisperModelId;
  title: string;
  sizeNote: string;
  desc: string;
}> = [
  {
    id: 'onnx-community/whisper-tiny',
    title: 'whisper-tiny',
    sizeNote: '~40 MB · Fastest',
    desc: 'Quickest download, lowest memory usage',
  },
  {
    id: 'onnx-community/whisper-base',
    title: 'whisper-base (Default)',
    sizeNote: '~75 MB · Balanced',
    desc: 'Balanced English, Hindi & Tamil accuracy',
  },
  {
    id: 'onnx-community/whisper-small',
    title: 'whisper-small',
    sizeNote: '~240 MB · Higher accuracy',
    desc: 'Best multilingual recognition',
  },
];

function normalizeSpokenUpi(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/\s+at\s+/gi, '@')
    .replace(/\s+dot\s+/gi, '.')
    .replace(/[^a-z0-9@._-]/g, '');
  if (cleaned.includes('@')) return cleaned;
  return cleaned ? `${cleaned}@okicici` : '';
}

export const SettingsPage: React.FC = () => {
  const {
    settings,
    customers,
    modelStatus,
    downloadPercent,
    downloadModel,
    updateSettings,
    captureShortSnippet,
  } = useVoiceEngine();

  const t = getUiStrings(settings.uiLanguage);

  const entries =
    useLiveQuery(() => db.ledgerEntries.toArray(), [], []) || [];

  const [confirmReset, setConfirmReset] = useState(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [listeningUpi, setListeningUpi] = useState(false);

  const showToast = (msg: string) => {
    setStatusToast(msg);
    window.setTimeout(() => setStatusToast(null), 3000);
  };

  const handlePasteUpiFromClipboard = async () => {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (text && text.includes('@') && text.length <= 64) {
        await updateSettings({ upiId: text.replace(/\s+/g, '') });
        showToast('UPI ID saved from clipboard ✓');
      } else {
        showToast('Copy a valid name@bank UPI ID to clipboard first');
      }
    } catch {
      showToast('Clipboard permission required');
    }
  };

  const handleSpeakUpi = async () => {
    if (modelStatus !== 'ready') {
      showToast('Download the Whisper model first');
      return;
    }
    setListeningUpi(true);
    const spoken = await captureShortSnippet(4500);
    setListeningUpi(false);
    if (!spoken) return;
    const upi = normalizeSpokenUpi(spoken);
    if (upi) {
      await updateSettings({ upiId: upi });
      showToast(`Saved UPI ID: ${upi} ✓`);
    }
  };

  const handleResetDemo = async () => {
    await seedDemoData();
    setConfirmReset(false);
    showToast('Demo data restored ✓');
  };

  return (
    <div className="page-container">
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="section-title-ta" style={{ fontSize: '1.35rem' }}>
            {t.settingsTitle}
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
            {t.settingsDesc}
          </p>
        </div>
        {statusToast && <span className="saved-pill">{statusToast}</span>}
      </div>

      {/* SECTION 1: DISPLAY TEXT LANGUAGE (English, Tamil, Hindi) */}
      <section className="card">
        <div className="section-header" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
          <h2 className="section-title-ta">{t.displayLangTitle}</h2>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
            {t.displayLangDesc}
          </p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
          {DISPLAY_LANG_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`pill-btn ${settings.uiLanguage === opt.id ? 'active' : ''}`}
              onClick={() => updateSettings({ uiLanguage: opt.id })}
            >
              <div>{opt.primary}</div>
              <div style={{ fontSize: '0.75rem', opacity: 0.85 }}>{opt.secondary}</div>
            </button>
          ))}
        </div>
      </section>

      {/* SECTION 2: AGENT RESPONSE & VOICE LANGUAGE (English, Tamil, Hindi) */}
      <section className="card">
        <div className="section-header" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
          <h2 className="section-title-ta">{t.agentLangTitle}</h2>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
            {t.agentLangDesc}
          </p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
          {AGENT_RESPONSE_LANG_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`pill-btn ${settings.language === opt.id ? 'active' : ''}`}
              onClick={() => updateSettings({ language: opt.id })}
            >
              <div>{opt.primary}</div>
              <div style={{ fontSize: '0.75rem', opacity: 0.85 }}>{opt.secondary}</div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. WHISPER MODEL CHOICE */}
      <section className="card">
        <div className="section-header">
          <h2 className="section-title-ta">
            {t.whisperModelTitle}
            <span className="section-title-en">WebGPU / WASM</span>
          </h2>
          <span className="badge badge-voice">
            {modelStatus === 'ready'
              ? t.modelReady
              : modelStatus === 'downloading'
                ? `${t.modelDownloading} ${downloadPercent}%`
                : t.modelNotDownloaded}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
          {MODEL_OPTIONS.map((m) => {
            const selected = settings.modelId === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => updateSettings({ modelId: m.id })}
                style={{
                  minHeight: 84,
                  padding: 16,
                  borderRadius: 12,
                  border: selected ? '2px solid var(--accent)' : '1px solid var(--border)',
                  background: selected ? 'var(--accent-tint)' : 'var(--bg-warm)',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{m.title}</div>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--accent)' }}>
                  {m.sizeNote}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{m.desc}</div>
              </button>
            );
          })}
        </div>

        <div style={{ marginTop: 14 }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={modelStatus === 'downloading'}
            onClick={() => downloadModel()}
          >
            <DownloadIcon size={18} />
            <span>
              {modelStatus === 'downloading'
                ? `${t.modelDownloading} ${downloadPercent}%...`
                : modelStatus === 'ready'
                  ? `${t.modelReady} ✓`
                  : t.downloadModel}
            </span>
          </button>
        </div>
      </section>

      {/* 4. UPI ID */}
      <section className="card">
        <div className="section-header">
          <h2 className="section-title-ta">
            {t.upiTitle}
            <span className="section-title-en">{t.upiDesc}</span>
          </h2>
        </div>

        <div
          style={{
            padding: 14,
            borderRadius: 10,
            background: 'var(--bg-warm)',
            border: '1px solid var(--border)',
            marginBottom: 14,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
              {t.savedUpiLabel}
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>
              {settings.upiId || t.upiNotSet}
            </div>
          </div>

          {settings.upiId && (
            <button
              type="button"
              className="btn btn-compact"
              onClick={() => updateSettings({ upiId: '' })}
            >
              <TrashIcon size={16} />
              <span>{t.clearBtn}</span>
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handlePasteUpiFromClipboard}
          >
            <CheckIcon size={18} />
            <span>{t.pasteUpiBtn}</span>
          </button>

          <button
            type="button"
            className="btn btn-soft"
            onClick={handleSpeakUpi}
          >
            <MicIcon size={18} />
            <span>{listeningUpi ? t.listeningNow : t.speakUpiBtn}</span>
          </button>

          <button
            type="button"
            className="btn"
            onClick={() => {
              updateSettings({ upiId: 'muruganstores@okicici' });
              showToast('Set sample UPI: muruganstores@okicici ✓');
            }}
          >
            <span>{t.useSampleUpiBtn}</span>
          </button>
        </div>
      </section>

      {/* 5. EXPORT CSV & RESET DEMO DATA */}
      <section className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h2 className="section-title-ta">{t.exportResetTitle}</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
            {t.exportResetDesc}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => exportLedgerCsv(customers, entries)}
          >
            <DownloadIcon size={18} />
            <span>{t.exportCsvBtn}</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              className="btn"
              onClick={() => setConfirmReset(true)}
            >
              <span>{t.resetDemoBtn}</span>
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-primary"
                style={{ background: 'var(--overdue)', borderColor: 'var(--overdue)' }}
                onClick={handleResetDemo}
              >
                <span>{t.confirmResetBtn}</span>
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setConfirmReset(false)}
              >
                <span>{t.cancelBtn}</span>
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
