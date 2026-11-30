import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { useVoiceEngine } from '../context/VoiceEngineContext';
import { getUiStrings } from '../lib/i18n';
import { formatINR } from '../lib/ledgerActions';
import { buildCustomerWhatsAppUrl } from '../lib/parser';
import {
  BellIcon,
  CloseIcon,
  MessageIcon,
  MicIcon,
} from '../components/Icons';
import type { Customer, LedgerEntry } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

type FilterMode = 'all' | 'owing' | 'overdue' | 'settled';

export const KadanPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { settings, customers, isRecording, toggleMainRecording } = useVoiceEngine();
  const [filter, setFilter] = useState<FilterMode>('all');
  const [reminderToast, setReminderToast] = useState<string | null>(null);

  const t = getUiStrings(settings.uiLanguage);
  const isTa = settings.uiLanguage === 'ta';

  const selectedCustomerId = searchParams.get('customer');
  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId) || null;

  const customerEntries =
    useLiveQuery(
      async (): Promise<LedgerEntry[]> =>
        selectedCustomerId
          ? db.ledgerEntries
              .where('customerId')
              .equals(selectedCustomerId)
              .reverse()
              .sortBy('createdAt')
          : [],
      [selectedCustomerId],
      [] as LedgerEntry[]
    ) || [];

  const now = Date.now();

  const filteredCustomers = useMemo(() => {
    const sorted = [...customers].sort((a, b) => b.balance - a.balance);
    return sorted.filter((c) => {
      const ageDays = c.oldestUnpaidAt ? Math.floor((now - c.oldestUnpaidAt) / DAY_MS) : 0;
      if (filter === 'owing') return c.balance > 0;
      if (filter === 'overdue') return c.balance > 0 && ageDays > 30;
      if (filter === 'settled') return c.balance <= 0;
      return true;
    });
  }, [customers, filter, now]);

  const scheduleOneTapReminder = async (cust: Customer) => {
    const tomorrowNine = new Date();
    tomorrowNine.setDate(tomorrowNine.getDate() + 1);
    tomorrowNine.setHours(9, 0, 0, 0);

    await db.reminders.put({
      id: `rem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      customerId: cust.id,
      customerName: cust.nameRoman,
      customerNameTamil: cust.nameTamil,
      amount: cust.balance > 0 ? cust.balance : undefined,
      dueAt: tomorrowNine.getTime(),
      note: `${cust.nameRoman} — Credit balance reminder`,
      status: 'pending',
      source: 'voice',
      createdAt: Date.now(),
      isSeed: false,
    });

    setReminderToast(`${cust.nameRoman} — Reminder scheduled ✓`);
    window.setTimeout(() => setReminderToast(null), 2800);
  };

  return (
    <div className="page-container">
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h1 className="section-title-ta" style={{ fontSize: '1.35rem' }}>
              {t.customersTitle} ({customers.length})
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
              {t.customersDesc}
            </p>
          </div>

          {reminderToast && <span className="saved-pill">{reminderToast}</span>}
        </div>

        <div className="filter-pills" role="tablist" aria-label="Filter customers">
          <button
            type="button"
            className={`pill-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            {t.filterAll} ({customers.length})
          </button>
          <button
            type="button"
            className={`pill-btn ${filter === 'owing' ? 'active' : ''}`}
            onClick={() => setFilter('owing')}
          >
            {t.filterOwes} ({customers.filter((c) => c.balance > 0).length})
          </button>
          <button
            type="button"
            className={`pill-btn ${filter === 'overdue' ? 'overdue-active' : ''}`}
            onClick={() => setFilter('overdue')}
          >
            {t.filterOverdue} (
            {
              customers.filter(
                (c) =>
                  c.balance > 0 &&
                  c.oldestUnpaidAt &&
                  Math.floor((now - c.oldestUnpaidAt) / DAY_MS) > 30
              ).length
            }
            )
          </button>
          <button
            type="button"
            className={`pill-btn ${filter === 'settled' ? 'active' : ''}`}
            onClick={() => setFilter('settled')}
          >
            {t.filterSettled} ({customers.filter((c) => c.balance <= 0).length})
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filteredCustomers.map((cust) => {
          const ageDays = cust.oldestUnpaidAt
            ? Math.floor((now - cust.oldestUnpaidAt) / DAY_MS)
            : 0;
          const isOverdue = cust.balance > 0 && ageDays > 30;
          const lastPaidLabel = cust.lastPaymentAt
            ? new Date(cust.lastPaymentAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
              })
            : t.noneYet;

          const wa =
            cust.balance > 0
              ? buildCustomerWhatsAppUrl({
                  phone: cust.phone,
                  customerNameTamil: cust.nameTamil,
                  customerNameRoman: cust.nameRoman,
                  amount: cust.balance,
                  upiId: settings.upiId,
                  shopName: settings.shopName,
                  lang: settings.language,
                })
              : null;

          return (
            <div key={cust.id} className="customer-card-row">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 210 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '1.08rem' }}>
                    {isTa ? cust.nameTamil : cust.nameRoman}
                  </strong>
                  {isOverdue && (
                    <span className="badge badge-overdue">{ageDays}d overdue</span>
                  )}
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                  {t.lastPayment}: {lastPaidLabel}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div
                  style={{
                    fontSize: '1.25rem',
                    fontWeight: 700,
                    color: isOverdue
                      ? 'var(--overdue)'
                      : cust.balance > 0
                        ? 'var(--ink)'
                        : 'var(--accent)',
                    minWidth: 96,
                    textAlign: 'right',
                  }}
                >
                  {formatINR(cust.balance)}
                </div>

                {cust.balance > 0 && (
                  <button
                    type="button"
                    className="btn btn-soft"
                    onClick={() => scheduleOneTapReminder(cust)}
                  >
                    <BellIcon size={18} />
                    <span>{t.remindBtn}</span>
                  </button>
                )}

                {wa && (
                  <a
                    href={wa.waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn"
                  >
                    <MessageIcon size={18} />
                    <span>{t.whatsappBtn}</span>
                  </a>
                )}

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setSearchParams({ customer: cust.id })}
                >
                  <span>{t.ledgerBtn}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {selectedCustomer && (
        <div
          className="drawer-backdrop"
          onClick={() => setSearchParams({})}
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedCustomer.nameRoman} ledger`}
        >
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.35rem' }}>
                  {isTa ? selectedCustomer.nameTamil : selectedCustomer.nameRoman}
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-compact"
                onClick={() => setSearchParams({})}
                aria-label="Close ledger drawer"
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <div
              style={{
                padding: 16,
                borderRadius: 12,
                background: 'var(--bg-warm)',
                border: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                  {t.currentBalance}
                </div>
                <div style={{ fontSize: '1.65rem', fontWeight: 700 }}>
                  {formatINR(selectedCustomer.balance)}
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => toggleMainRecording(selectedCustomer)}
              >
                <MicIcon size={20} />
                <span>{isRecording ? t.stopRecording : t.speakEntry}</span>
              </button>
            </div>

            {selectedCustomer.balance > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-soft"
                  onClick={() => scheduleOneTapReminder(selectedCustomer)}
                >
                  <BellIcon size={18} />
                  <span>{t.remindTomorrow}</span>
                </button>
                <a
                  href={
                    buildCustomerWhatsAppUrl({
                      phone: selectedCustomer.phone,
                      customerNameTamil: selectedCustomer.nameTamil,
                      customerNameRoman: selectedCustomer.nameRoman,
                      amount: selectedCustomer.balance,
                      upiId: settings.upiId,
                      shopName: settings.shopName,
                      lang: settings.language,
                    }).waUrl
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn"
                >
                  <MessageIcon size={18} />
                  <span>{t.whatsappDraft}</span>
                </a>
              </div>
            )}

            <div>
              <h3 style={{ fontSize: '1rem', margin: '4px 0 10px' }}>
                {t.ledgerHistory} ({customerEntries.length})
              </h3>
              <div className="list-stack">
                {customerEntries.map((ev) => (
                  <div key={ev.id} className="list-row">
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>
                        {ev.type === 'payment'
                          ? t.paymentReceived
                          : ev.items || t.creditGiven}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                        {new Date(ev.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                        {' · '}
                        {ev.source === 'sample' ? t.typedSample : t.byVoice}
                      </div>
                    </div>
                    <div
                      style={{
                        fontWeight: 700,
                        color: ev.type === 'payment' ? 'var(--accent)' : 'var(--ink)',
                      }}
                    >
                      {ev.type === 'payment'
                        ? `-${formatINR(ev.amount)}`
                        : `+${formatINR(ev.amount)}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
