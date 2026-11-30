import React, { useMemo, useState } from 'react';
import { useVoiceEngine } from '../context/VoiceEngineContext';
import { formatINR } from '../lib/ledgerActions';
import type { Customer, LedgerEntry } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

interface AreaChartProps {
  customers: Customer[];
  entries: LedgerEntry[];
}

export const OutstandingAreaChart: React.FC<AreaChartProps> = ({
  customers,
  entries,
}) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const series = useMemo(() => {
    const now = new Date();
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();
    const currentTotal = customers.reduce((sum, c) => sum + Math.max(0, c.balance), 0);

    const days: Array<{ label: string; ts: number; total: number }> = [];
    let running = currentTotal;

    const sortedDesc = [...entries].sort((a, b) => b.createdAt - a.createdAt);
    let entryPtr = 0;

    for (let d = 0; d < 30; d++) {
      const dayEnd = endOfToday - d * DAY_MS;
      const dayStart = dayEnd - DAY_MS + 1;

      const dateObj = new Date(dayStart);
      const label = dateObj.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
      });

      days.unshift({ label, ts: dayStart, total: Math.max(0, Math.round(running)) });

      while (entryPtr < sortedDesc.length && sortedDesc[entryPtr].createdAt >= dayStart) {
        const ev = sortedDesc[entryPtr];
        if (ev.createdAt <= dayEnd) {
          if (ev.type === 'credit') {
            running -= ev.amount;
          } else if (ev.type === 'payment') {
            running += ev.amount;
          }
        }
        entryPtr++;
      }
    }

    return days;
  }, [customers, entries]);

  const width = 640;
  const height = 216;
  const padLeft = 64;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(1000, ...series.map((s) => s.total));
  const niceMax = Math.ceil(maxVal / 2000) * 2000;

  const points = series.map((pt, idx) => {
    const x = padLeft + (idx / Math.max(1, series.length - 1)) * plotW;
    const y = padTop + plotH - (pt.total / niceMax) * plotH;
    return { ...pt, x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const yTicks = [0, 0.5, 1].map((ratio) => ({
    val: Math.round(niceMax * ratio),
    y: padTop + plotH - ratio * plotH,
  }));

  const inspected = activeIdx !== null ? points[activeIdx] : points[points.length - 1];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, fontSize: '0.85rem' }}>
        <span style={{ color: 'var(--ink-muted)' }}>
          {inspected ? `${inspected.label}` : ''}
        </span>
        <span style={{ fontWeight: 700, color: 'var(--accent)' }}>
          {inspected ? formatINR(inspected.total) : ''}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
        role="img"
        aria-label="Outstanding credit balance over the last 30 days"
      >
        {yTicks.map((t) => (
          <g key={t.val}>
            <line
              x1={padLeft}
              y1={t.y}
              x2={width - padRight}
              y2={t.y}
              stroke="#E8E3DA"
              strokeWidth="1"
            />
            <text
              x={padLeft - 8}
              y={t.y + 4}
              textAnchor="end"
              fontSize="11"
              fill="#555D6B"
            >
              {formatINR(t.val)}
            </text>
          </g>
        ))}

        {areaPath && (
          <path d={areaPath} fill="#2F6F5E" fillOpacity="0.12" />
        )}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="#2F6F5E"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {[0, 7, 14, 21, 29].map((idx) => {
          const p = points[idx];
          if (!p) return null;
          return (
            <text
              key={idx}
              x={p.x}
              y={height - 8}
              textAnchor={idx === 0 ? 'start' : idx === 29 ? 'end' : 'middle'}
              fontSize="11"
              fill="#555D6B"
            >
              {p.label}
            </text>
          );
        })}

        {inspected && (
          <g>
            <line
              x1={inspected.x}
              y1={padTop}
              x2={inspected.x}
              y2={padTop + plotH}
              stroke="#2F6F5E"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
            <circle
              cx={inspected.x}
              cy={inspected.y}
              r="5"
              fill="#2F6F5E"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
          </g>
        )}

        {points.map((p, idx) => (
          <rect
            key={p.ts}
            x={p.x - plotW / 60}
            y={padTop}
            width={plotW / 30}
            height={plotH}
            fill="transparent"
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => setActiveIdx(idx)}
            onClick={() => setActiveIdx(idx)}
          />
        ))}
      </svg>
    </div>
  );
};

interface TopDebtorsProps {
  customers: Customer[];
  onSelectCustomer: (customer: Customer) => void;
}

export const TopDebtorsBars: React.FC<TopDebtorsProps> = ({
  customers,
  onSelectCustomer,
}) => {
  const { settings } = useVoiceEngine();
  const isTa = settings.language === 'ta';
  const now = Date.now();

  const top5 = useMemo(
    () =>
      [...customers]
        .filter((c) => c.balance > 0)
        .sort((a, b) => b.balance - a.balance)
        .slice(0, 5),
    [customers]
  );

  const maxBal = Math.max(1, top5[0]?.balance || 1);

  if (top5.length === 0) {
    return (
      <p style={{ color: 'var(--ink-muted)', margin: 0 }}>
        {isTa ? 'நிலுவை கடன் இல்லை · No outstanding credit' : 'No outstanding credit'}
      </p>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {top5.map((c) => {
        const ageDays = c.oldestUnpaidAt
          ? Math.floor((now - c.oldestUnpaidAt) / DAY_MS)
          : 0;
        const isOverdue = ageDays > 30;
        const barPct = Math.max(8, Math.round((c.balance / maxBal) * 100));

        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onSelectCustomer(c)}
            style={{
              minHeight: 56,
              padding: '8px 10px',
              borderRadius: 10,
              border: '1px solid var(--border)',
              background: 'var(--bg-warm)',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', width: '100%', gap: 8 }}>
              <span style={{ fontWeight: 600, fontSize: '0.94rem', color: 'var(--ink)' }}>
                {isTa ? c.nameTamil : c.nameRoman}{' '}
                <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', fontWeight: 500 }}>
                  ({isTa ? c.nameRoman : c.nameTamil})
                </span>
              </span>
              <span
                style={{
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  color: isOverdue ? 'var(--overdue)' : 'var(--ink)',
                }}
              >
                {formatINR(c.balance)}
              </span>
            </div>

            <svg
              viewBox="0 0 300 10"
              style={{ width: '100%', height: 10, display: 'block' }}
              aria-hidden="true"
            >
              <rect x="0" y="0" width="300" height="10" rx="5" fill="#E8E3DA" />
              <rect
                x="0"
                y="0"
                width={(barPct / 100) * 300}
                height="10"
                rx="5"
                fill={isOverdue ? '#B3412E' : '#2F6F5E'}
              />
            </svg>
          </button>
        );
      })}
    </div>
  );
};

interface AgeingBucketsProps {
  customers: Customer[];
}

export const AgeingBucketsBar: React.FC<AgeingBucketsProps> = ({ customers }) => {
  const { settings } = useVoiceEngine();
  const isTa = settings.language === 'ta';
  const now = Date.now();

  const buckets = useMemo(() => {
    let b0_7 = 0;
    let c0_7 = 0;
    let b8_30 = 0;
    let c8_30 = 0;
    let b30Plus = 0;
    let c30Plus = 0;

    for (const c of customers) {
      if (c.balance <= 0) continue;
      const ageDays = c.oldestUnpaidAt
        ? Math.floor((now - c.oldestUnpaidAt) / DAY_MS)
        : 0;
      if (ageDays <= 7) {
        b0_7 += c.balance;
        c0_7 += 1;
      } else if (ageDays <= 30) {
        b8_30 += c.balance;
        c8_30 += 1;
      } else {
        b30Plus += c.balance;
        c30Plus += 1;
      }
    }

    return {
      total: Math.max(1, b0_7 + b8_30 + b30Plus),
      items: [
        {
          key: '0-7',
          title: isTa ? '0–7 நாட்கள்' : '0–7 days',
          sub: isTa ? `${c0_7} customers` : `${c0_7} customers · 0–7 நாட்கள்`,
          amount: b0_7,
          color: '#2F6F5E',
          isOverdue: false,
        },
        {
          key: '8-30',
          title: isTa ? '8–30 நாட்கள்' : '8–30 days',
          sub: isTa ? `${c8_30} customers` : `${c8_30} customers · 8–30 நாட்கள்`,
          amount: b8_30,
          color: '#739B8F',
          isOverdue: false,
        },
        {
          key: '30+',
          title: isTa ? '30+ நாட்கள் (தாமதம்)' : '30+ days overdue',
          sub: isTa ? `${c30Plus} overdue` : `${c30Plus} customers · தாமதம்`,
          amount: b30Plus,
          color: '#B3412E',
          isOverdue: true,
        },
      ],
    };
  }, [customers, now, isTa]);

  const totalWidth = 600;
  let offsetX = 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <svg
        viewBox={`0 0 ${totalWidth} 28`}
        style={{ width: '100%', height: 28, borderRadius: 8, overflow: 'hidden', display: 'block' }}
        role="img"
        aria-label="Ageing buckets 0 to 7 days, 8 to 30 days, and 30 plus days overdue"
      >
        <rect x="0" y="0" width={totalWidth} height="28" fill="#E8E3DA" />
        {buckets.items.map((seg) => {
          const w = (seg.amount / buckets.total) * totalWidth;
          const x = offsetX;
          offsetX += w;
          if (w <= 0) return null;
          return (
            <rect
              key={seg.key}
              x={x}
              y={0}
              width={w}
              height={28}
              fill={seg.color}
            />
          );
        })}
      </svg>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        {buckets.items.map((seg) => (
          <div
            key={seg.key}
            style={{
              border: `1px solid ${seg.isOverdue && seg.amount > 0 ? '#E7B9B1' : 'var(--border)'}`,
              background: seg.isOverdue && seg.amount > 0 ? 'var(--overdue-tint)' : 'var(--bg-warm)',
              borderRadius: 10,
              padding: '10px 12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 3,
                  background: seg.color,
                  display: 'inline-block',
                }}
              />
              <span
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  color: seg.isOverdue && seg.amount > 0 ? 'var(--overdue)' : 'var(--ink)',
                }}
              >
                {seg.title}
              </span>
            </div>
            <div
              style={{
                fontSize: '1.15rem',
                fontWeight: 700,
                color: seg.isOverdue && seg.amount > 0 ? 'var(--overdue)' : 'var(--ink)',
              }}
            >
              {formatINR(seg.amount)}
            </div>
            <div style={{ fontSize: '0.73rem', color: 'var(--ink-muted)' }}>
              {seg.sub}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
