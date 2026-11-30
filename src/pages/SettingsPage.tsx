import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { seedDemoData } from '../db/seed';
import { useVoiceEngine } from '../context/VoiceEngineContext';
import { exportLedgerCsv } from '../lib/ledgerActions';
import { CheckIcon, DownloadIcon, MicIcon, TrashIcon } from '../components/Icons';
import type { SpeechLanguage, WhisperModelId } from '../types';

const MODEL_OPTIONS: Array<{
  id: WhisperModelId;
  title: string;
  sizeNote: string;
  descTa: string;
}> = [
  {
    id: 'onnx-community/whisper-tiny',
    title: 'whisper-tiny',
    sizeNote: '~40 MB · Fastest',
    descTa: 'வேகமான பதிவிறக்கம், குறைந்த நினைவகம்',
  },
  {
    id: 'onnx-community/whisper-base',
    title: 'whisper-base (Default)',
    sizeNote: '~75 MB · Balanced',
    descTa: 'தமிழ் + ஆங்கிலம் சமநிலையான துல்லியம்',
  },
  {
    id: 'onnx-community/whisper-small',
    title: 'whisper-small',
    sizeNote: '~240 MB · Higher accuracy',
    descTa: 'சிறந்த தமிழ் உச்சரிப்பு துல்லியம்',
  },
];

const LANG_OPTIONS: Array<{ id: SpeechLanguage; ta: string; en: string }> = [
  { id: 'ta', ta: 'தமிழ் (இயல்புநிலை)', en: 'Tamil (Default)' },
  { id: 'en', ta: 'ஆங்கிலம்', en: 'English' },
  { id: 'auto', ta: 'தானியங்கி', en: 'Auto detect' },
];

function normalizeSpokenUpi(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/\s+at\s+|\s+அட்\s+/gi, '@')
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
        showToast('UPI முகவரி சேமிக்கப்பட்டது ✓ · UPI ID saved from clipboard');
      } else {
        showToast('கிளிப்போர்டில் செல்லுபடியாகும் UPI ID இல்லை · Copy a valid name@bank UPI ID first');
      }
    } catch {
      showToast('கிளிப்போர்டு அனுமதி தேவை · Clipboard permission required');
    }
  };

  const handleSpeakUpi = async () => {
    if (modelStatus !== 'ready') {
      showToast('முதலில் Whisper மாதிரியைப் பதிவிறக்கவும் · Download Whisper model first');
      return;
    }
    setListeningUpi(true);
    const spoken = await captureShortSnippet(4500);
    setListeningUpi(false);
    if (!spoken) return;
    const upi = normalizeSpokenUpi(spoken);
    if (upi) {
      await updateSettings({ upiId: upi });
      showToast(`UPI சேமிக்கப்பட்டது: ${upi} ✓`);
    }
  };

  const handleResetDemo = async () => {
    await seedDemoData();
    setConfirmReset(false);
    showToast('மாதிரி தரவு மீட்டமைக்கப்பட்டது ✓ · Demo data restored');
  };

  return (
    <div className="page-container">
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="section-title-ta" style={{ fontSize: '1.35rem' }}>
            அமைப்புகள்
            <span className="section-title-en">Settings</span>
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
            அனைத்து தரவும் உங்கள் தொலைபேசியின் உலாவியில் (IndexedDB) மட்டுமே உள்ளது · 100% on-device storage, zero servers.
          </p>
        </div>
        {statusToast && <span className="saved-pill">{statusToast}</span>}
      </div>

      {/* 1. LANGUAGE SETTING */}
      <section className="card">
        <div className="section-header">
          <h2 className="section-title-ta">
            பேச்சு மொழி
            <span className="section-title-en">Speech recognition language</span>
          </h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
          {LANG_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`pill-btn ${settings.language === opt.id ? 'active' : ''}`}
              onClick={() => updateSettings({ language: opt.id })}
            >
              <div>{opt.ta}</div>
              <div style={{ fontSize: '0.75rem', opacity: 0.85 }}>{opt.en}</div>
            </button>
          ))}
        </div>
      </section>

      {/* 2. WHISPER MODEL CHOICE */}
      <section className="card">
        <div className="section-header">
          <h2 className="section-title-ta">
            Whisper குரல் மாதிரி
            <span className="section-title-en">On-device Whisper model (WebGPU / WASM)</span>
          </h2>
          <span className="badge badge-voice">
            {modelStatus === 'ready'
              ? 'Ready, works offline'
              : modelStatus === 'downloading'
                ? `Downloading ${downloadPercent}%`
                : 'Model not downloaded'}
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
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{m.descTa}</div>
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
                ? `Downloading ${downloadPercent}%...`
                : modelStatus === 'ready'
                  ? 'தயாராக உள்ளது ✓ · Model ready offline'
                  : 'தேர்ந்தெடுத்த மாதிரியைப் பதிவிறக்கு · Download selected model'}
            </span>
          </button>
        </div>
      </section>

      {/* 3. UPI ID FOR WHATSAPP PAYMENT LINKS (Zero-typing tap/paste/voice UI!) */}
      <section className="card">
        <div className="section-header">
          <h2 className="section-title-ta">
            கடை UPI முகவரி
            <span className="section-title-en">UPI ID for WhatsApp payment links (no typing)</span>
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
              தற்போதைய UPI ID · Saved UPI ID
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>
              {settings.upiId || 'இல்லை · Not set (WhatsApp message omits upi:// link)'}
            </div>
          </div>

          {settings.upiId && (
            <button
              type="button"
              className="btn btn-compact"
              onClick={() => updateSettings({ upiId: '' })}
            >
              <TrashIcon size={16} />
              <span>நீக்கு · Clear</span>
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
            <span>கிளிப்போர்டிலிருந்து ஒட்டு · Paste UPI from Clipboard</span>
          </button>

          <button
            type="button"
            className="btn btn-soft"
            onClick={handleSpeakUpi}
          >
            <MicIcon size={18} />
            <span>
              {listeningUpi
                ? 'கேட்கிறது... (Speak UPI)'
                : 'குரலில் சொல் · Speak UPI ID'}
            </span>
          </button>

          <button
            type="button"
            className="btn"
            onClick={() => {
              updateSettings({ upiId: 'muruganstores@okicici' });
              showToast('மாதிரி UPI சேர்க்கப்பட்டது ✓ · Set muruganstores@okicici');
            }}
          >
            <span>மாதிரி UPI · Use muruganstores@okicici</span>
          </button>
        </div>
      </section>

      {/* 4. EXPORT CSV & RESET DEMO DATA */}
      <section className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h2 className="section-title-ta">
            தரவு ஏற்றுமதி & மீட்டமைப்பு
            <span className="section-title-en">Export CSV & Reset demo data</span>
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
            Excel-க்கு ஏற்ற தமிழ் UTF-8 CSV கோப்பாக பதிவிறக்கவும் அல்லது 12 மாதிரி வாடிக்கையாளர்களை மீட்டமைக்கவும்.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => exportLedgerCsv(customers, entries)}
          >
            <DownloadIcon size={18} />
            <span>CSV பதிவிறக்கு · Export CSV</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              className="btn"
              onClick={() => setConfirmReset(true)}
            >
              <span>மாதிரி தரவை மீட்டமை · Reset demo data</span>
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-primary"
                style={{ background: 'var(--overdue)', borderColor: 'var(--overdue)' }}
                onClick={handleResetDemo}
              >
                <span>ஆமா, மீட்டமை · Confirm reset</span>
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setConfirmReset(false)}
              >
                <span>இல்ல · Cancel</span>
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
