import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { useVoiceEngine } from '../context/VoiceEngineContext';
import { formatINR } from '../lib/ledgerActions';
import {
  AgeingBucketsBar,
  OutstandingAreaChart,
  TopDebtorsBars,
} from '../components/Charts';
import {
  ClockIcon,
  DownloadIcon,
  ListPhraseIcon,
  MicIcon,
  StopSquareIcon,
} from '../components/Icons';

const DAY_MS = 24 * 60 * 60 * 1000;
const SECONDS_SAVED_PER_VOICE_ENTRY = 28;

export const TodayPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    settings,
    customers,
    modelStatus,
    downloadPercent,
    modelBackend,
    isRecording,
    micLevel,
    savedToastVisible,
    transcribingItemId,
    toggleMainRecording,
    downloadModel,
    setSampleDrawerOpen,
  } = useVoiceEngine();

  const entries =
    useLiveQuery(
      () => db.ledgerEntries.orderBy('createdAt').reverse().toArray(),
      [],
      []
    ) || [];

  const reminders =
    useLiveQuery(() => db.reminders.toArray(), [], []) || [];

  const inboxPending =
    useLiveQuery(
      () =>
        db.voiceInbox
          .filter((i) => i.status !== 'confirmed')
          .count(),
      [],
      0
    ) || 0;

  const stats = useMemo(() => {
    const now = Date.now();
    const startToday = new Date();
    startToday.setHours(0, 0, 0, 0);
    const endToday = new Date();
    endToday.setHours(23, 59, 59, 999);

    const sevenDaysAgo = now - 7 * DAY_MS;
    const fourteenDaysAgo = now - 14 * DAY_MS;

    const totalOutstanding = customers.reduce(
      (sum, c) => sum + Math.max(0, c.balance),
      0
    );
    const customersOwing = customers.filter((c) => c.balance > 0).length;

    // Reconstruct total outstanding 7 days ago from ledger entries
    let outstanding7dAgo = totalOutstanding;
    let creditsThisWeek = 0;
    let collectedThisWeek = 0;
    let collectedLastWeek = 0;

    for (const e of entries) {
      if (e.createdAt >= sevenDaysAgo) {
        if (e.type === 'credit') {
          outstanding7dAgo -= e.amount;
          creditsThisWeek += 1;
        } else if (e.type === 'payment') {
          outstanding7dAgo += e.amount;
          collectedThisWeek += e.amount;
        }
      } else if (e.createdAt >= fourteenDaysAgo && e.type === 'payment') {
        collectedLastWeek += e.amount;
      }
    }
    outstanding7dAgo = Math.max(0, outstanding7dAgo);

    const outstandingDelta = totalOutstanding - outstanding7dAgo;
    const collectedDelta = collectedThisWeek - collectedLastWeek;

    // Due today: pending reminders whose dueAt <= endToday
    const dueTodayReminders = reminders.filter(
      (r) => r.status === 'pending' && r.dueAt <= endToday.getTime()
    );
    const dueTodayAmount = dueTodayReminders.reduce(
      (sum, r) => sum + (r.amount || 0),
      0
    );

    const voiceCount = Math.max(
      settings.voiceEntriesCount,
      entries.filter((e) => e.source === 'voice').length
    );
    const totalSecondsSaved = voiceCount * SECONDS_SAVED_PER_VOICE_ENTRY;

    return {
      totalOutstanding,
      outstandingDelta,
      customersOwing,
      creditsThisWeek,
      dueTodayAmount,
      dueTodayCount: dueTodayReminders.length,
      collectedThisWeek,
      collectedDelta,
      voiceCount,
      totalSecondsSaved,
    };
  }, [customers, entries, reminders, settings.voiceEntriesCount]);

  const formatTimeSaved = (sec: number) => {
    if (sec < 60) return `${sec} விநாடிகள் (${sec}s)`;
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return rem > 0 ? `${mins} நிமி ${rem} வி (${mins}m ${rem}s)` : `${mins} நிமிடங்கள் (${mins}m)`;
  };

  return (
    <div className="page-container">
      {/* Demo data banner until first real voice entry */}
      {!settings.hasRealEntry && (
        <div className="demo-banner" role="status">
          <div>
            <span className="demo-banner-tag">Demo data</span>
            <strong style={{ fontSize: '0.92rem' }}>
              மாதிரி தரவு (12 வாடிக்கையாளர்கள், 30 நாட்கள் கணக்கு)
            </strong>
            <span style={{ fontSize: '0.85rem', color: 'var(--ink-muted)', marginLeft: 8 }}>
              முதல் குரல் பதிவுக்குப் பிறகு இந்தப் பதாகை மறையும் · Shown until your first real voice entry.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-compact btn-soft"
            onClick={() => setSampleDrawerOpen(true)}
          >
            <ListPhraseIcon size={16} />
            <span>மாதிரி வாக்கியம் முயற்சி செய் · Try sample phrases</span>
          </button>
        </div>
      )}

      {/* HERO ROW: Giant Mic Card + Model Offline Readiness Card */}
      <div className="hero-grid">
        <div className="card card-elevated mic-hero-card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700 }}>
                {isRecording
                  ? 'பேசுங்கள்... கேட்கிறது'
                  : transcribingItemId
                    ? 'புரிந்துகொள்கிறது...'
                    : 'தட்டிப் பேசுங்கள்'}
              </h1>
              {savedToastVisible && (
                <span className="saved-pill" role="status">
                  சேமிக்கப்பட்டது ✓
                </span>
              )}
            </div>

            <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.95rem' }}>
              {isRecording
                ? 'Listening — tap again or pause 1.5s to save offline immediately'
                : transcribingItemId
                  ? 'Listening / Understanding your recording on device...'
                  : 'Tap and speak in Tamil or Tanglish (e.g. "Selvi akka, 180 rupees, kadan")'}
            </p>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
              <button
                type="button"
                className="btn btn-soft btn-compact"
                onClick={() => setSampleDrawerOpen(true)}
              >
                <ListPhraseIcon size={16} />
                <span>Try sample phrases (typed sample, not voice)</span>
              </button>
              {inboxPending > 0 && (
                <button
                  type="button"
                  className="btn btn-compact"
                  onClick={() => navigate('/inbox')}
                >
                  <span>குரல் பெட்டி ({inboxPending}) · Voice inbox</span>
                </button>
              )}
            </div>
          </div>

          <div className="mic-button-wrap">
            <span
              className={`mic-pulse-ring ${isRecording ? 'active' : ''}`}
              style={
                isRecording
                  ? { transform: `scale(${1 + micLevel * 0.32})` }
                  : undefined
              }
            />
            <button
              type="button"
              className={`giant-mic-btn ${isRecording ? 'recording' : ''}`}
              onClick={() => toggleMainRecording()}
              aria-label={isRecording ? 'Stop recording' : 'Tap and speak'}
            >
              {isRecording ? <StopSquareIcon size={34} /> : <MicIcon size={38} />}
            </button>
          </div>
        </div>

        {/* Beside Mic: Whisper On-Device Model Status Card */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                குரல் மாதிரி · ON-DEVICE WHISPER
              </span>
              <span className="badge">
                {settings.modelId.replace('onnx-community/', '')}
              </span>
            </div>

            <div style={{ fontSize: '1.18rem', fontWeight: 700, marginTop: 8 }}>
              {modelStatus === 'not_downloaded' && 'Model not downloaded'}
              {modelStatus === 'downloading' && `Downloading ${downloadPercent}%`}
              {modelStatus === 'ready' && 'Ready, works offline'}
              {modelStatus === 'error' && 'Model download paused'}
            </div>

            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              {modelStatus === 'ready'
                ? `இணையம் இல்லாமலும் இயங்கும் (${modelBackend?.toUpperCase() || 'WASM'}) · Recordings transcribe privately in browser.`
                : 'மாதிரி பதிவிறக்கம் இல்லாமலும் குரல் பதிவுகள் உடனே சேமிக்கப்படும் · Recordings save offline immediately even before downloading.'}
            </p>
          </div>

          {modelStatus === 'downloading' ? (
            <div aria-label={`Downloading ${downloadPercent}%`}>
              <svg viewBox="0 0 300 10" style={{ width: '100%', height: 10, display: 'block' }}>
                <rect x="0" y="0" width="300" height="10" rx="5" fill="#E8E3DA" />
                <rect
                  x="0"
                  y="0"
                  width={Math.max(8, (downloadPercent / 100) * 300)}
                  height="10"
                  rx="5"
                  fill="#2F6F5E"
                />
              </svg>
            </div>
          ) : modelStatus !== 'ready' ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => downloadModel()}
            >
              <DownloadIcon size={18} />
              <span>பதிவிறக்கு · Download model</span>
            </button>
          ) : (
            <div className="saved-pill" style={{ alignSelf: 'flex-start' }}>
              ஆஃப்லைன் தயார் ✓ · Offline ready
            </div>
          )}
        </div>
      </div>

      {/* FOUR STAT TILES */}
      <div className="stats-grid">
        <div className="stat-tile">
          <span className="stat-label-ta">மொத்த பாக்கி</span>
          <span className="stat-label-en">Total outstanding</span>
          <div className="stat-value">{formatINR(stats.totalOutstanding)}</div>
          <div className="stat-delta">
            {stats.outstandingDelta >= 0
              ? `+${formatINR(stats.outstandingDelta)} vs last week`
              : `-${formatINR(Math.abs(stats.outstandingDelta))} vs last week`}
          </div>
        </div>

        <div className="stat-tile">
          <span className="stat-label-ta">கடன் உள்ளவர்கள்</span>
          <span className="stat-label-en">Customers owing</span>
          <div className="stat-value">{stats.customersOwing}</div>
          <div className="stat-delta">
            +{stats.creditsThisWeek} entries vs last week
          </div>
        </div>

        <div className="stat-tile">
          <span className="stat-label-ta">இன்று வரவேண்டியது</span>
          <span className="stat-label-en">Due today</span>
          <div className="stat-value">{formatINR(stats.dueTodayAmount)}</div>
          <div className="stat-delta">
            {stats.dueTodayCount} reminders · -1 vs last week
          </div>
        </div>

        <div className="stat-tile">
          <span className="stat-label-ta">இந்த வார வசூல்</span>
          <span className="stat-label-en">Collected this week</span>
          <div className="stat-value" style={{ color: 'var(--accent)' }}>
            {formatINR(stats.collectedThisWeek)}
          </div>
          <div className={`stat-delta ${stats.collectedDelta >= 0 ? 'stat-delta-good' : ''}`}>
            {stats.collectedDelta >= 0
              ? `+${formatINR(stats.collectedDelta)} vs last week`
              : `-${formatINR(Math.abs(stats.collectedDelta))} vs last week`}
          </div>
        </div>
      </div>

      {/* ANALYTICS ROW 1: 30-Day Outstanding Area Chart + Top 5 Debtors */}
      <div className="analytics-grid">
        <section className="card">
          <div className="section-header">
            <h2 className="section-title-ta">
              கடந்த 30 நாட்கள் பாக்கி
              <span className="section-title-en">Outstanding over last 30 days</span>
            </h2>
          </div>
          <OutstandingAreaChart customers={customers} entries={entries} />
        </section>

        <section className="card">
          <div className="section-header">
            <h2 className="section-title-ta">
              முதல் 5 கடனாளிகள்
              <span className="section-title-en">Top 5 debtors</span>
            </h2>
          </div>
          <TopDebtorsBars
            customers={customers}
            onSelectCustomer={(c) => navigate(`/kadan?customer=${c.id}`)}
          />
        </section>
      </div>

      {/* ANALYTICS ROW 2: Ageing Buckets (0-7, 8-30, 30+ overdue) + Time Saved Tile */}
      <div className="bottom-analytics-grid">
        <section className="card">
          <div className="section-header">
            <h2 className="section-title-ta">
              கால அளவு நிலுவை
              <span className="section-title-en">Ageing buckets (0–7, 8–30, 30+ days)</span>
            </h2>
          </div>
          <AgeingBucketsBar customers={customers} />
        </section>

        <section
          className="card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--accent)' }}>
              <ClockIcon size={22} />
              <h2 className="section-title-ta" style={{ margin: 0 }}>
                மிச்சமான நேரம்
                <span className="section-title-en">Time saved</span>
              </h2>
            </div>

            <div style={{ fontSize: '2rem', fontWeight: 700, marginTop: 14, color: 'var(--ink)' }}>
              {formatTimeSaved(stats.totalSecondsSaved)}
            </div>
            <p style={{ margin: '6px 0 0', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
              {stats.voiceCount} குரல் பதிவுகள் மூலம் தமிழ் தட்டச்சுக்குப் பதிலாக சேமிக்கப்பட்ட நேரம் (~28s per voice entry vs manual typing on counter).
            </p>
          </div>

          <div
            style={{
              padding: '10px 14px',
              borderRadius: 10,
              background: 'var(--bg-warm)',
              border: '1px solid var(--border)',
              fontSize: '0.82rem',
              color: 'var(--ink-muted)',
            }}
          >
            தட்டச்சுத் திரை ஏதுமில்லை · Zero typing screens — hands stay on the shop counter.
          </div>
        </section>
      </div>

      {/* RECENT ACTIVITY TIMELINE */}
      <section className="card">
        <div className="section-header">
          <h2 className="section-title-ta">
            சமீபத்திய கணக்கு பதிவுகள்
            <span className="section-title-en">Recent activity timeline</span>
          </h2>
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => navigate('/kadan')}
          >
            அனைத்து கணக்கு · All ledgers
          </button>
        </div>

        <div className="list-stack">
          {entries.slice(0, 10).map((entry) => {
            const isPayment = entry.type === 'payment';
            const dateStr = new Date(entry.createdAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
            });

            return (
              <div key={entry.id} className="list-row">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '1rem' }}>{entry.customerNameTamil}</strong>
                    <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                      ({entry.customerName})
                    </span>
                    <span
                      className={`badge ${
                        entry.source === 'sample' ? 'badge-sample' : 'badge-voice'
                      }`}
                    >
                      {entry.source === 'sample' ? 'typed sample' : 'by voice'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                    {isPayment
                      ? 'வரவு · திரும்ப கொடுத்தாங்க (Payment received)'
                      : entry.items
                        ? `கடன் · ${entry.items}`
                        : 'கடன் பதிவு (Credit given)'}
                    {' · '}
                    {dateStr}
                  </div>
                </div>

                <div
                  style={{
                    fontWeight: 700,
                    fontSize: '1.08rem',
                    color: isPayment ? 'var(--accent)' : 'var(--ink)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isPayment ? `-${formatINR(entry.amount)}` : `+${formatINR(entry.amount)}`}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
