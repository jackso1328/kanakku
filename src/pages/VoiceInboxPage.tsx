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
      <span>Play audio</span>
    </button>
  );
};

export const VoiceInboxPage: React.FC = () => {
  const {
    settings,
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

  const isTa = settings.language === 'ta';

  const items =
    useLiveQuery(
      () => db.voiceInbox.orderBy('createdAt').reverse().toArray(),
      [],
      []
    ) || [];

  const statusLabel = (item: VoiceInboxItem) => {
    switch (item.status) {
      case 'pending':
        return 'Pending Whisper model';
      case 'transcribing':
        return 'Listening / Understanding...';
      case 'awaiting_confirmation':
        return 'Awaiting confirmation';
      case 'unclear':
        return item.errorReason || 'Audio unclear — please retry';
      default:
        return item.status;
    }
  };

  return (
    <div className="page-container">
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 className="section-title-ta" style={{ fontSize: '1.35rem' }}>
            {isTa ? 'குரல் பெட்டி' : 'Voice inbox'}
            <span className="section-title-en">
              {isTa ? 'Voice inbox' : 'குரல் பெட்டி'}
            </span>
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
            Offline audio recordings are kept safely in IndexedDB until confirmed.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => toggleMainRecording()}
          >
            <MicIcon size={20} />
            <span>{isRecording ? 'Stop recording' : 'New recording'}</span>
          </button>
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => setSampleDrawerOpen(true)}
          >
            <ListPhraseIcon size={18} />
            <span>Sample phrases</span>
          </button>
        </div>
      </div>

      {modelStatus !== 'ready' && items.some((i) => i.status === 'pending') && (
        <div className="demo-banner">
          <div>
            <strong>Recordings saved offline ✓</strong>{' '}
            <span style={{ color: 'var(--ink-muted)', fontSize: '0.88rem' }}>
              Download the Whisper model once to transcribe queued offline audio.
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
            No pending recordings in your Voice Inbox
          </p>
          <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
            Tap "New recording" or try a sample phrase to preview the confirmation flow.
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
                    Proposed:{' '}
                    <strong>
                      {item.proposedAction.spokenCustomerName ||
                        item.proposedAction.matchedCustomer?.nameRoman ||
                        'Customer'}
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
                    <span>Confirm</span>
                  </button>
                )}

                {(item.status === 'unclear' || item.status === 'pending') && (
                  <button
                    type="button"
                    className="btn btn-soft"
                    onClick={() => retryTranscribeItem(item.id)}
                  >
                    <span>Transcribe</span>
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
