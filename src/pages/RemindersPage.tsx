import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { useVoiceEngine } from '../context/VoiceEngineContext';
import { formatINR } from '../lib/ledgerActions';
import { buildCustomerWhatsAppUrl } from '../lib/parser';
import { BellIcon, CheckIcon, MessageIcon } from '../components/Icons';

const DAY_MS = 24 * 60 * 60 * 1000;

export const RemindersPage: React.FC = () => {
  const { settings, customers } = useVoiceEngine();
  const isTa = settings.language === 'ta';

  const [notifStatus, setNotifStatus] = useState<string>(
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  const reminders =
    useLiveQuery(() => db.reminders.orderBy('dueAt').toArray(), [], []) || [];

  const pendingReminders = reminders.filter((r) => r.status === 'pending');
  const completedReminders = reminders.filter((r) => r.status === 'done');

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  const enableNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    setNotifStatus(perm);
  };

  const markDone = async (id: string) => {
    await db.reminders.update(id, { status: 'done' });
  };

  const snoozeTomorrow = async (id: string) => {
    const tomorrow = new Date(Date.now() + DAY_MS);
    tomorrow.setHours(9, 0, 0, 0);
    await db.reminders.update(id, { dueAt: tomorrow.getTime() });
  };

  return (
    <div className="page-container">
      <div
        className="card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1 className="section-title-ta" style={{ fontSize: '1.35rem' }}>
            {isTa ? 'நினைவூட்டல்கள்' : `Reminders (${pendingReminders.length} open)`}
            <span className="section-title-en">
              {isTa ? `Reminders (${pendingReminders.length})` : 'நினைவூட்டல்'}
            </span>
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
            Local notifications and prefilled WhatsApp links (never auto-sent).
          </p>
        </div>

        {notifStatus !== 'granted' && notifStatus !== 'unsupported' && (
          <button type="button" className="btn btn-soft" onClick={enableNotifications}>
            <BellIcon size={18} />
            <span>Enable local notifications</span>
          </button>
        )}
      </div>

      {pendingReminders.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <p style={{ fontSize: '1.08rem', fontWeight: 600, margin: '0 0 6px' }}>
            No pending reminders
          </p>
          <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
            Say e.g. "Ramesh-ku 500 udhaar, naalaikku reminder" to schedule one by voice.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {pendingReminders.map((rem) => {
            const cust = customers.find((c) => c.id === rem.customerId);
            const isOverdue = rem.dueAt < startOfToday.getTime();
            const isToday =
              rem.dueAt >= startOfToday.getTime() && rem.dueAt <= endOfToday.getTime();

            const amt = rem.amount || cust?.balance || 0;
            const wa =
              amt > 0
                ? buildCustomerWhatsAppUrl({
                    phone: cust?.phone,
                    customerNameTamil: rem.customerNameTamil,
                    amount: amt,
                    upiId: settings.upiId,
                    shopName: settings.shopName,
                  })
                : null;

            const dueStr = new Date(rem.dueAt).toLocaleDateString('en-IN', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
            });

            return (
              <div key={rem.id} className="customer-card-row">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '1.08rem' }}>
                      {isTa ? rem.customerNameTamil : rem.customerName}
                    </strong>
                    <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                      ({isTa ? rem.customerName : rem.customerNameTamil})
                    </span>
                    {isOverdue && (
                      <span className="badge badge-overdue">Overdue ({dueStr})</span>
                    )}
                    {isToday && (
                      <span className="badge badge-voice">Due today</span>
                    )}
                    {!isOverdue && !isToday && (
                      <span className="badge">{dueStr}</span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
                    {amt > 0 ? `${formatINR(amt)} · ` : ''}
                    {rem.note}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {wa && (
                    <a
                      href={wa.waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-soft"
                    >
                      <MessageIcon size={18} />
                      <span>WhatsApp</span>
                    </a>
                  )}

                  <button
                    type="button"
                    className="btn"
                    onClick={() => snoozeTomorrow(rem.id)}
                  >
                    <span>Snooze tomorrow</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => markDone(rem.id)}
                  >
                    <CheckIcon size={18} />
                    <span>Mark done</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {completedReminders.length > 0 && (
        <section className="card">
          <h2 className="section-title-ta" style={{ marginBottom: 10 }}>
            Completed ({completedReminders.length})
          </h2>
          <div className="list-stack">
            {completedReminders.slice(0, 6).map((r) => (
              <div key={r.id} className="list-row">
                <span>
                  {r.customerName} ({r.customerNameTamil})
                </span>
                <span className="badge">Done ✓</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
