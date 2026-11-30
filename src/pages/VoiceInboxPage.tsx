import React, { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { useVoiceEngine } from '../context/VoiceEngineContext';
import { formatINR } from '../lib/ledgerActions';
import {
  CheckIcon,
  DownloadIcon,
  ListPhraseIcon,
  MicIcon,
  PlayIcon,
  TrashIcon,
} from '../components/Icons';
import type { VoiceInboxItem } from '../types';

const AudioReplayButton: React.FC<{ blob: Blob }> = ({ blob }) => {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    const objectUrl = URL.createObjectURL(blob);
    setUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [blob]);

  const handlePlay = () => {
    if (!url) return;
    const audio = new Audio(url);
    audio.play().catch(() => undefined);
  };

  return (
    <button type="button" className="btn btn-compact" onClick={handlePlay}>
      <PlayIcon size={16} />
      <span>குரல் கேள் · Play audio</span>
    </button>
  );
};

export const VoiceInboxPage: React.FC = () => {
  const {
    modelStatus,
    downloadPercent,
    isRecording,
    toggleMainRecording,
    downloadModel,
    openConfirmForItem,
    discardInboxItem,
    retryTranscribeItem,
    setSampleDrawerOpen,
  } = useVoiceEngine();

  const items =
    useLiveQuery(
      () => db.voiceInbox.orderBy('createdAt').reverse().toArray(),
      [],
      []
    ) || [];

  const statusLabel = (item: VoiceInboxItem) => {
    switch (item.status) {
      case 'pending':
        return 'காத்திருக்கிறது · Pending Whisper model';
      case 'transcribing':
        return 'கேட்கிறது / புரிந்துகொள்கிறது · Listening / Understanding...';
      case 'awaiting_confirmation':
        return 'உறுதிப்படுத்தல் தேவை · Awaiting confirmation';
      case 'unclear':
        return item.errorReason || 'மறுபடியும் சொல்லுங்க · Audio unclear';
      default:
        return item.status;
    }
  };

  return (
    <div className="page-container">
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 className="section-title-ta" style={{ fontSize: '1.35rem' }}>
            குரல் பெட்டி
            <span className="section-title-en">Voice inbox</span>
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
            ஆஃப்லைன் குரல் பதிவுகள் உறுதிப்படுத்தப்படும் வரை இங்கே பாதுகாப்பாக இருக்கும் · Original audio is kept safely until confirmed.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => toggleMainRecording()}
          >
            <MicIcon size={20} />
            <span>{isRecording ? 'நிறுத்து · Stop' : 'புதிய குரல் பதிவு · Record'}</span>
          </button>
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => setSampleDrawerOpen(true)}
          >
            <ListPhraseIcon size={18} />
            <span>மாதிரி வாக்கியம் · Sample phrases</span>
          </button>
        </div>
      </div>

      {modelStatus !== 'ready' && items.some((i) => i.status === 'pending') && (
        <div className="demo-banner">
          <div>
            <strong>குரல் பதிவுகள் சேமிக்கப்பட்டுள்ளன ✓</strong>{' '}
            <span style={{ color: 'var(--ink-muted)', fontSize: '0.88rem' }}>
              உரையாக மாற்ற Whisper மாதிரியைப் பதிவிறக்கவும் · Download Whisper once to transcribe queued offline audio.
            </span>
          </div>
          {modelStatus === 'downloading' ? (
            <span className="badge badge-voice">Downloading {downloadPercent}%</span>
          ) : (
            <button type="button" className="btn btn-primary btn-compact" onClick={() => downloadModel()}>
              <DownloadIcon size={16} />
              <span>Download Whisper</span>
            </button>
          )}
        </div>
      )}

      {items.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '44px 20px' }}>
          <p style={{ fontSize: '1.1rem', fontWeight: 600, margin: '0 0 6px' }}>
            நிலுவையில் குரல் பதிவுகள் இல்லை
          </p>
          <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
            No pending recordings or unconfirmed actions in your Voice Inbox.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {items.map((item) => (
            <div key={item.id} className="customer-card-row">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1, minWidth: 240 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span
                    className={`badge ${
                      item.source === 'voice' ? 'badge-voice' : 'badge-sample'
                    }`}
                  >
                    {item.source === 'voice' ? 'by voice' : 'typed sample, not voice'}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                    {new Date(item.createdAt).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--accent)' }}>
                    {statusLabel(item)}
                  </span>
                </div>

                {item.transcript && (
                  <div style={{ fontSize: '1.02rem', fontWeight: 600 }}>
                    "{item.transcript}"
                  </div>
                )}

                {item.proposedAction && (
                  <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                    பரிந்துரை · Proposed:{' '}
                    <strong>
                      {item.proposedAction.matchedCustomer?.nameTamil ||
                        item.proposedAction.spokenCustomerName ||
                        'வாடிக்கையாளர்'}
                    </strong>
                    {item.proposedAction.amount
                      ? ` · ${formatINR(item.proposedAction.amount)}`
                      : ''}{' '}
                    ({item.proposedAction.intent.replace('ledger_', '')})
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {item.audioBlob && <AudioReplayButton blob={item.audioBlob} />}

                {item.status === 'awaiting_confirmation' && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => openConfirmForItem(item)}
                  >
                    <CheckIcon size={18} />
                    <span>உறுதிப்படுத்து · Confirm</span>
                  </button>
                )}

                {(item.status === 'unclear' || item.status === 'pending') && (
                  <button
                    type="button"
                    className="btn btn-soft"
                    onClick={() => retryTranscribeItem(item.id)}
                  >
                    <span>மீண்டும் முயற்சி · Transcribe</span>
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-compact"
                  onClick={() => discardInboxItem(item.id)}
                  aria-label="Delete recording"
                >
                  <TrashIcon size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
