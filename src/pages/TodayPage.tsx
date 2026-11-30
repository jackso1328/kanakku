import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { useVoiceEngine } from '../context/VoiceEngineContext';
import { getUiStrings } from '../lib/i18n';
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

  const t = getUiStrings(settings.uiLanguage);
  const isTa = settings.uiLanguage === 'ta';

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
            <span className="demo-banner-tag">{t.demoTag}</span>
            <span style={{ fontSize: '0.9rem', color: 'var(--ink)' }}>
              {t.demoDesc}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-compact btn-soft"
            onClick={() => setSampleDrawerOpen(true)}
          >
            <ListPhraseIcon size={16} />
            <span>{t.trySamplesBtn}</span>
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
                  ? t.listeningNow
                  : transcribingItemId
                    ? t.understandingNow
                    : t.tapAndSpeak}
              </h1>
              {savedToastVisible && (
                <span className="saved-pill" role="status">
                  {t.savedToast}
                </span>
              )}
            </div>

            <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.95rem' }}>
              {isRecording
                ? t.listeningHint
                : transcribingItemId
                  ? t.understandingHint
                  : t.tapSpeakHint}
            </p>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
              <button
                type="button"
                className="btn btn-soft btn-compact"
                onClick={() => setSampleDrawerOpen(true)}
              >
                <ListPhraseIcon size={16} />
                <span>{t.trySamplesBtn} (typed sample, not voice)</span>
              </button>
              {inboxPending > 0 && (
                <button
                  type="button"
                  className="btn btn-compact"
                  onClick={() => navigate('/inbox')}
                >
                  <span>
                    {t.navInbox} ({inboxPending})
                  </span>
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
              aria-label={isRecording ? t.stopRecording : t.tapAndSpeak}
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
                {t.modelSectionLabel}
              </span>
              <span className="badge">
                {settings.modelId.replace('onnx-community/', '')}
              </span>
            </div>

            <div style={{ fontSize: '1.18rem', fontWeight: 700, marginTop: 8 }}>
              {modelStatus === 'not_downloaded' && t.modelNotDownloaded}
              {modelStatus === 'downloading' && `${t.modelDownloading} ${downloadPercent}%`}
              {modelStatus === 'ready' && t.modelReady}
              {modelStatus === 'error' && t.modelError}
            </div>

            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              {modelStatus === 'ready'
                ? `${t.modelReadyDesc} (${modelBackend?.toUpperCase() || 'WASM'})`
                : t.modelOfflineDesc}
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
              <span>{t.downloadModel}</span>
            </button>
          ) : (
            <div className="saved-pill" style={{ alignSelf: 'flex-start' }}>
              {t.modelReady} ✓
            </div>
          )}
        </div>
      </div>

      {/* FOUR STAT TILES */}
      <div className="stats-grid">
        <div className="stat-tile">
          <span className="stat-label-ta">{t.statTotalOutstanding}</span>
          <div className="stat-value">{formatINR(stats.totalOutstanding)}</div>
          <div className="stat-delta">
            {stats.outstandingDelta >= 0
              ? `+${formatINR(stats.outstandingDelta)} vs last week`
              : `-${formatINR(Math.abs(stats.outstandingDelta))} vs last week`}
          </div>
        </div>

        <div className="stat-tile">
          <span className="stat-label-ta">{t.statCustomersOwing}</span>
          <div className="stat-value">{stats.customersOwing}</div>
          <div className="stat-delta">
            +{stats.creditsThisWeek} entries vs last week
          </div>
        </div>

        <div className="stat-tile">
          <span className="stat-label-ta">{t.statDueToday}</span>
          <div className="stat-value">{formatINR(stats.dueTodayAmount)}</div>
          <div className="stat-delta">
            {stats.dueTodayCount} reminders · -1 vs last week
          </div>
        </div>

        <div className="stat-tile">
          <span className="stat-label-ta">{t.statCollectedWeek}</span>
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
            <h2 className="section-title-ta">{t.chart30Days}</h2>
          </div>
          <OutstandingAreaChart customers={customers} entries={entries} />
        </section>

        <section className="card">
          <div className="section-header">
            <h2 className="section-title-ta">{t.chartTop5}</h2>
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
            <h2 className="section-title-ta">{t.chartAgeing}</h2>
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
                {t.timeSavedTitle}
              </h2>
            </div>

            <div style={{ fontSize: '2rem', fontWeight: 700, marginTop: 14, color: 'var(--ink)' }}>
              {formatTimeSaved(stats.totalSecondsSaved)}
            </div>
            <p style={{ margin: '6px 0 0', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
              Estimated across {stats.voiceCount} voice entries (~28s saved per voice entry vs manual typing at the counter).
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
            {t.timeSavedZeroTyping}
          </div>
        </section>
      </div>

      {/* RECENT ACTIVITY TIMELINE */}
      <section className="card">
        <div className="section-header">
          <h2 className="section-title-ta">{t.recentActivityTitle}</h2>
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => navigate('/kadan')}
          >
            {t.viewAllLedgers}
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
                    <span
                      className={`badge ${
                        entry.source === 'sample' ? 'badge-sample' : 'badge-voice'
                      }`}
                    >
                      {entry.source === 'sample' ? t.typedSample : t.byVoice}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                    {isPayment
                      ? t.paymentReceived
                      : entry.items
                        ? `${t.creditGiven} · ${entry.items}`
                        : t.creditGiven}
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
