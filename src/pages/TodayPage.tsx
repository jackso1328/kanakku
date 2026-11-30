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

  const isTa = settings.language === 'ta';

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
    const endToday = new Date();
    endToday.setHours(23, 59, 59, 999);

    const sevenDaysAgo = now - 7 * DAY_MS;
    const fourteenDaysAgo = now - 14 * DAY_MS;

    const totalOutstanding = customers.reduce(
      (sum, c) => sum + Math.max(0, c.balance),
      0
    );
    const customersOwing = customers.filter((c) => c.balance > 0).length;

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
    if (sec < 60) return `${sec}s saved`;
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return rem > 0 ? `${mins}m ${rem}s` : `${mins} mins`;
  };

  return (
    <div className="page-container">
      {!settings.hasRealEntry && (
        <div className="demo-banner" role="status">
          <div>
            <span className="demo-banner-tag">Demo data</span>
            <strong style={{ fontSize: '0.92rem' }}>
              {isTa
                ? 'மாதிரி தரவு (12 வாடிக்கையாளர்கள், 30 நாட்கள் கணக்கு)'
                : 'Seeded store history (12 customers, 30 days of transactions)'}
            </strong>
            <span style={{ fontSize: '0.85rem', color: 'var(--ink-muted)', marginLeft: 8 }}>
              {isTa
                ? 'முதல் குரல் பதிவுக்குப் பிறகு மறையும்'
                : 'Shown until your first real voice entry.'}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-compact btn-soft"
            onClick={() => setSampleDrawerOpen(true)}
          >
            <ListPhraseIcon size={16} />
            <span>Try sample phrases</span>
          </button>
        </div>
      )}

      {/* HERO ROW */}
      <div className="hero-grid">
        <div className="card card-elevated mic-hero-card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700 }}>
                {isRecording
                  ? isTa
                    ? 'பேசுங்கள்... கேட்கிறது'
                    : 'Listening... speak now'
                  : transcribingItemId
                    ? isTa
                      ? 'புரிந்துகொள்கிறது...'
                      : 'Listening / Understanding...'
                    : isTa
                      ? 'தட்டிப் பேசுங்கள்'
                      : 'Tap and speak'}
              </h1>
              {savedToastVisible && (
                <span className="saved-pill" role="status">
                  Saved ✓ · சேமிக்கப்பட்டது ✓
                </span>
              )}
            </div>

            <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.95rem' }}>
              {isRecording
                ? 'Tap again or pause 1.5s to save offline immediately'
                : transcribingItemId
                  ? 'Transcribing your recording privately on device...'
                  : 'Speak in English, Tanglish, or Tamil — e.g. "Selvi akka, 180 rupees, kadan"'}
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
                  <span>Voice inbox ({inboxPending})</span>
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

        {/* Whisper Model Status Card */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                ON-DEVICE WHISPER SPEECH MODEL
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
                ? `Running offline in browser (${modelBackend?.toUpperCase() || 'WASM'}) · No cloud audio uploads.`
                : 'Audio recordings save to IndexedDB immediately even before the model downloads.'}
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
              <span>Download model</span>
            </button>
          ) : (
            <div className="saved-pill" style={{ alignSelf: 'flex-start' }}>
              Ready, works offline ✓
            </div>
          )}
        </div>
      </div>

      {/* FOUR STAT TILES */}
      <div className="stats-grid">
        <div className="stat-tile">
          <span className="stat-label-ta">
            {isTa ? 'மொத்த பாக்கி' : 'Total outstanding'}
          </span>
          <span className="stat-label-en">
            {isTa ? 'Total outstanding' : 'மொத்த பாக்கி'}
          </span>
          <div className="stat-value">{formatINR(stats.totalOutstanding)}</div>
          <div className="stat-delta">
            {stats.outstandingDelta >= 0
              ? `+${formatINR(stats.outstandingDelta)} vs last week`
              : `-${formatINR(Math.abs(stats.outstandingDelta))} vs last week`}
          </div>
        </div>

        <div className="stat-tile">
          <span className="stat-label-ta">
            {isTa ? 'கடன் உள்ளவர்கள்' : 'Customers owing'}
          </span>
          <span className="stat-label-en">
            {isTa ? 'Customers owing' : 'கடன் உள்ளவர்கள்'}
          </span>
          <div className="stat-value">{stats.customersOwing}</div>
          <div className="stat-delta">
            +{stats.creditsThisWeek} entries vs last week
          </div>
        </div>

        <div className="stat-tile">
          <span className="stat-label-ta">
            {isTa ? 'இன்று வரவேண்டியது' : 'Due today'}
          </span>
          <span className="stat-label-en">
            {isTa ? 'Due today' : 'இன்று வரவேண்டியது'}
          </span>
          <div className="stat-value">{formatINR(stats.dueTodayAmount)}</div>
          <div className="stat-delta">
            {stats.dueTodayCount} reminders · -1 vs last week
          </div>
        </div>

        <div className="stat-tile">
          <span className="stat-label-ta">
            {isTa ? 'இந்த வார வசூல்' : 'Collected this week'}
          </span>
          <span className="stat-label-en">
            {isTa ? 'Collected this week' : 'இந்த வார வசூல்'}
          </span>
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

      {/* ANALYTICS ROW 1 */}
      <div className="analytics-grid">
        <section className="card">
          <div className="section-header">
            <h2 className="section-title-ta">
              {isTa ? 'கடந்த 30 நாட்கள் பாக்கி' : 'Outstanding over last 30 days'}
              <span className="section-title-en">
                {isTa ? 'Last 30 days' : 'கடந்த 30 நாட்கள்'}
              </span>
            </h2>
          </div>
          <OutstandingAreaChart customers={customers} entries={entries} />
        </section>

        <section className="card">
          <div className="section-header">
            <h2 className="section-title-ta">
              {isTa ? 'முதல் 5 கடனாளிகள்' : 'Top 5 debtors'}
              <span className="section-title-en">
                {isTa ? 'Top 5 debtors' : 'முதல் 5 கடனாளிகள்'}
              </span>
            </h2>
          </div>
          <TopDebtorsBars
            customers={customers}
            onSelectCustomer={(c) => navigate(`/kadan?customer=${c.id}`)}
          />
        </section>
      </div>

      {/* ANALYTICS ROW 2 */}
      <div className="bottom-analytics-grid">
        <section className="card">
          <div className="section-header">
            <h2 className="section-title-ta">
              {isTa ? 'கால அளவு நிலுவை' : 'Ageing buckets (0–7, 8–30, 30+ days)'}
              <span className="section-title-en">
                {isTa ? 'Ageing buckets' : 'கால அளவு நிலுவை'}
              </span>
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
                {isTa ? 'மிச்சமான நேரம்' : 'Time saved'}
                <span className="section-title-en">
                  {isTa ? 'Time saved' : 'மிச்சமான நேரம்'}
                </span>
              </h2>
            </div>

            <div style={{ fontSize: '2rem', fontWeight: 700, marginTop: 14, color: 'var(--ink)' }}>
              {formatTimeSaved(stats.totalSecondsSaved)}
            </div>
            <p style={{ margin: '6px 0 0', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
              Estimated across {stats.voiceCount} voice entries (~28s saved per voice entry vs manual typing at the shop counter).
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
            Zero typing screens — every action is a tap or spoken sentence.
          </div>
        </section>
      </div>

      {/* RECENT ACTIVITY TIMELINE */}
      <section className="card">
        <div className="section-header">
          <h2 className="section-title-ta">
            {isTa ? 'சமீபத்திய கணக்கு பதிவுகள்' : 'Recent activity'}
            <span className="section-title-en">
              {isTa ? 'Recent activity' : 'சமீபத்திய பதிவுகள்'}
            </span>
          </h2>
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => navigate('/kadan')}
          >
            View all ledgers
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
                    <strong style={{ fontSize: '1rem' }}>
                      {isTa ? entry.customerNameTamil : entry.customerName}
                    </strong>
                    <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                      ({isTa ? entry.customerName : entry.customerNameTamil})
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
                      ? 'Payment received (thiruppi kuduthaanga)'
                      : entry.items
                        ? `Credit · ${entry.items}`
                        : 'Credit entry (kadan)'}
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
