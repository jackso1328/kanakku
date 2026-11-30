import React, { useEffect, useRef, useState } from 'react';
import { SAMPLE_PHRASES, useVoiceEngine } from '../context/VoiceEngineContext';
import { formatINR } from '../lib/ledgerActions';
import {
  buildConfirmationSummary,
  extractDueDate,
  matchCustomerInTranscript,
  parseConfirmationReply,
} from '../lib/parser';
import { speakAloud, stopSpeaking } from '../lib/speech';
import { parseTamilNumberWords, extractNumberSpans } from '../lib/tamilNumbers';
import type { ActionIntent, Customer, ParsedAction } from '../types';
import {
  CheckIcon,
  CloseIcon,
  MessageIcon,
  MicIcon,
  VolumeIcon,
} from './Icons';

type ModalStage =
  | 'clarify'
  | 'confirm'
  | 'choose_field'
  | 'edit_customer'
  | 'edit_amount'
  | 'edit_intent'
  | 'edit_date';

const COMMON_RUPEE_CHIPS = [50, 100, 150, 180, 200, 250, 300, 500, 1000];

const INTENT_OPTIONS: Array<{ intent: ActionIntent; en: string; ta: string }> = [
  { intent: 'ledger_credit', en: 'Credit given (Kadan)', ta: 'கடன் (உதார்)' },
  { intent: 'ledger_payment', en: 'Payment received', ta: 'வரவு (திரும்ப கொடுத்தாங்க)' },
  { intent: 'reminder', en: 'Reminder only', ta: 'நினைவூட்டல்' },
  { intent: 'customer_message', en: 'WhatsApp message draft', ta: 'வாட்ஸ்அப் செய்தி' },
];

export const ConfirmationModal: React.FC = () => {
  const {
    settings,
    activeConfirmItem,
    customers,
    modelStatus,
    closeConfirmModal,
    confirmActiveItem,
    discardInboxItem,
    captureShortSnippet,
  } = useVoiceEngine();

  const isTa = settings.language === 'ta';

  const [draftAction, setDraftAction] = useState<ParsedAction | null>(null);
  const [stage, setStage] = useState<ModalStage>('confirm');
  const [listeningReply, setListeningReply] = useState(false);
  const [heardReplyText, setHeardReplyText] = useState<string | null>(null);
  const spokenOnceForStageRef = useRef<string>('');

  useEffect(() => {
    if (!activeConfirmItem?.proposedAction) {
      setDraftAction(null);
      return;
    }
    const act = { ...activeConfirmItem.proposedAction };
    setDraftAction(act);
    setHeardReplyText(null);
    spokenOnceForStageRef.current = '';

    if (act.clarificationNeeded) {
      setStage('clarify');
    } else {
      setStage('confirm');
    }
  }, [activeConfirmItem]);

  useEffect(() => {
    if (!activeConfirmItem || !draftAction) return;

    let cancelled = false;
    const stageKey = `${activeConfirmItem.id}-${stage}-${draftAction.customerId}-${draftAction.amount}-${draftAction.intent}`;
    if (spokenOnceForStageRef.current === stageKey) return;
    spokenOnceForStageRef.current = stageKey;

    (async () => {
      if (stage === 'clarify') {
        const q =
          draftAction.clarificationQuestionSpeech ||
          'Could not understand clearly. Please say again.';
        await speakAloud(q, isTa);
        return;
      }

      if (stage === 'choose_field') {
        await speakAloud(isTa ? 'Enna maatharanum?' : 'Which field should be changed? Enna maatharanum?', isTa);
        return;
      }

      if (stage === 'confirm') {
        const summary = buildConfirmationSummary(draftAction);
        await speakAloud(summary.speechText, isTa);

        if (!cancelled && modelStatus === 'ready' && activeConfirmItem.source === 'voice') {
          setListeningReply(true);
          const reply = await captureShortSnippet(3000);
          if (cancelled) return;
          setListeningReply(false);
          if (reply) {
            setHeardReplyText(reply);
            const decision = parseConfirmationReply(reply);
            if (decision === 'yes') {
              await confirmActiveItem(draftAction);
            } else if (decision === 'no') {
              setStage('choose_field');
            }
          }
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    activeConfirmItem,
    draftAction,
    stage,
    isTa,
    modelStatus,
    captureShortSnippet,
    confirmActiveItem,
  ]);

  if (!activeConfirmItem || !draftAction) return null;

  const summary = buildConfirmationSummary(draftAction);

  const applyCustomer = (cust: Customer) => {
    const updated: ParsedAction = {
      ...draftAction,
      customerId: cust.id,
      matchedCustomer: cust,
      spokenCustomerName: cust.nameRoman,
      ambiguousCustomers: undefined,
      clarificationNeeded:
        (draftAction.intent === 'ledger_credit' || draftAction.intent === 'ledger_payment') &&
        !draftAction.amount
          ? 'missing_amount'
          : undefined,
      clarificationQuestionTamil:
        (draftAction.intent === 'ledger_credit' || draftAction.intent === 'ledger_payment') &&
        !draftAction.amount
          ? 'How many rupees? · எவ்வளவு ரூபாய்?'
          : undefined,
      clarificationQuestionSpeech:
        (draftAction.intent === 'ledger_credit' || draftAction.intent === 'ledger_payment') &&
        !draftAction.amount
          ? 'Evvalavu rupa? How many rupees?'
          : undefined,
      confidence: Math.max(0.88, draftAction.confidence),
    };
    setDraftAction(updated);
    setStage(updated.clarificationNeeded ? 'clarify' : 'confirm');
  };

  const applyAmount = (amt: number) => {
    const updated: ParsedAction = {
      ...draftAction,
      amount: amt,
      clarificationNeeded:
        !draftAction.matchedCustomer && !draftAction.spokenCustomerName
          ? 'missing_customer'
          : undefined,
      confidence: Math.max(0.9, draftAction.confidence),
    };
    setDraftAction(updated);
    setStage(updated.clarificationNeeded ? 'clarify' : 'confirm');
  };

  const handleVoiceListenYesNo = async () => {
    stopSpeaking();
    setListeningReply(true);
    const reply = await captureShortSnippet(3000);
    setListeningReply(false);
    if (!reply) return;
    setHeardReplyText(reply);
    const decision = parseConfirmationReply(reply);
    if (decision === 'yes') {
      await confirmActiveItem(draftAction);
    } else if (decision === 'no') {
      setStage('choose_field');
    }
  };

  const handleSpeakFieldValue = async (targetField: 'customer' | 'amount' | 'date') => {
    stopSpeaking();
    setListeningReply(true);
    const spoken = await captureShortSnippet(3500);
    setListeningReply(false);
    if (!spoken) {
      await speakAloud('Sorry, marubadiyum sollunga', isTa);
      return;
    }
    setHeardReplyText(spoken);

    if (targetField === 'customer') {
      const m = matchCustomerInTranscript(spoken, customers);
      if (m.matchedCustomer) {
        applyCustomer(m.matchedCustomer);
      } else {
        const cleanSpoken = spoken.trim();
        setDraftAction({
          ...draftAction,
          customerId: undefined,
          matchedCustomer: undefined,
          spokenCustomerName: cleanSpoken,
          clarificationNeeded: undefined,
          confidence: 0.85,
        });
        setStage('confirm');
      }
    } else if (targetField === 'amount') {
      const spans = extractNumberSpans(spoken);
      const val = spans[0]?.value ?? parseTamilNumberWords(spoken);
      if (val && val > 0) {
        applyAmount(val);
      } else {
        await speakAloud('Evvalavu rupa? Marubadiyum sollunga', isTa);
      }
    } else if (targetField === 'date') {
      const d = extractDueDate(spoken);
      if (d.dueDate) {
        setDraftAction({
          ...draftAction,
          dueDate: d.dueDate,
          dueLabel: d.dueLabel,
          alsoScheduleReminder: true,
        });
        setStage('confirm');
      }
    }
  };

  const candidateCustomers =
    draftAction.ambiguousCustomers && draftAction.ambiguousCustomers.length > 0
      ? draftAction.ambiguousCustomers
      : customers;

  return (
    <div className="overlay-backdrop" role="dialog" aria-modal="true" aria-label="Confirm entry">
      <div className="modal-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <span
            className={`badge ${
              activeConfirmItem.source === 'voice' ? 'badge-voice' : 'badge-sample'
            }`}
          >
            {activeConfirmItem.source === 'voice'
              ? 'By voice · குரல் பதிவு'
              : 'Typed sample, not voice'}
          </span>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-compact"
              onClick={() =>
                speakAloud(
                  stage === 'clarify'
                    ? draftAction.clarificationQuestionSpeech || summary.speechText
                    : summary.speechText,
                  isTa
                )
              }
              title="Read aloud again"
            >
              <VolumeIcon size={18} />
              <span>{isTa ? 'கேள்' : 'Read aloud'}</span>
            </button>
            <button
              type="button"
              className="btn btn-compact"
              onClick={closeConfirmModal}
              aria-label="Later / Keep in Inbox"
            >
              <CloseIcon size={18} />
            </button>
          </div>
        </div>

        <div
          style={{
            marginTop: 14,
            padding: '10px 14px',
            borderRadius: 10,
            background: 'var(--bg-warm)',
            border: '1px solid var(--border)',
            fontSize: '0.9rem',
            color: 'var(--ink-muted)',
          }}
        >
          "{draftAction.rawTranscript}"
        </div>

        {stage === 'clarify' && (
          <div style={{ marginTop: 16 }}>
            <div className="confirm-display-ta">
              {isTa
                ? draftAction.clarificationQuestionTamil || 'யாருக்கு, எவ்வளவு ரூபாய்?'
                : draftAction.clarificationQuestionSpeech || 'Who is this for, and how many rupees?'}
            </div>
            <p className="confirm-display-sub">
              {isTa ? draftAction.clarificationQuestionSpeech : draftAction.clarificationQuestionTamil}
            </p>

            {(draftAction.clarificationNeeded === 'ambiguous_customer' ||
              draftAction.clarificationNeeded === 'missing_customer' ||
              draftAction.clarificationNeeded === 'low_confidence') && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
                {modelStatus === 'ready' && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleSpeakFieldValue('customer')}
                  >
                    <MicIcon size={20} />
                    <span>{listeningReply ? 'Listening...' : 'Speak customer name'}</span>
                  </button>
                )}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                  {candidateCustomers.slice(0, 8).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className="btn"
                      onClick={() => applyCustomer(c)}
                    >
                      {isTa ? c.nameTamil : `${c.nameRoman} (${c.nameTamil})`}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {draftAction.clarificationNeeded === 'missing_amount' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
                {modelStatus === 'ready' && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleSpeakFieldValue('amount')}
                  >
                    <MicIcon size={20} />
                    <span>{listeningReply ? 'Listening...' : 'Speak amount'}</span>
                  </button>
                )}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {COMMON_RUPEE_CHIPS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      className="btn"
                      onClick={() => applyAmount(amt)}
                    >
                      {formatINR(amt)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {stage === 'confirm' && (
          <div>
            <div className="confirm-display-ta">
              {isTa ? summary.displayTamil : summary.speechText}
            </div>
            <p className="confirm-display-sub">
              {isTa ? summary.speechText : summary.displayTamil}
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 10,
                padding: 14,
                borderRadius: 10,
                background: 'var(--bg-warm)',
                border: '1px solid var(--border)',
              }}
            >
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>Customer · யாருக்கு</div>
                <div style={{ fontWeight: 700 }}>
                  {isTa
                    ? draftAction.matchedCustomer?.nameTamil || draftAction.spokenCustomerName
                    : draftAction.spokenCustomerName || draftAction.matchedCustomer?.nameRoman}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>Amount · தொகை</div>
                <div style={{ fontWeight: 700 }}>
                  {draftAction.amount ? formatINR(draftAction.amount) : '—'}
                </div>
              </div>
              {draftAction.items && (
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>Items · பொருட்கள்</div>
                  <div style={{ fontWeight: 600 }}>{draftAction.items}</div>
                </div>
              )}
              {draftAction.dueLabel && (
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>Due / Reminder · தேதி</div>
                  <div style={{ fontWeight: 600 }}>{draftAction.dueLabel}</div>
                </div>
              )}
            </div>

            <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                {listeningReply
                  ? 'Listening (3s): say "Yes / Aama" or "No / Illa"...'
                  : heardReplyText
                    ? `Heard: "${heardReplyText}"`
                    : `Confidence: ${Math.round(draftAction.confidence * 100)}%`}
              </span>
              {modelStatus === 'ready' && !listeningReply && (
                <button
                  type="button"
                  className="btn btn-compact btn-soft"
                  onClick={handleVoiceListenYesNo}
                >
                  <MicIcon size={16} />
                  <span>Speak Yes / No</span>
                </button>
              )}
            </div>

            <div className="confirm-yes-no-grid">
              <button
                type="button"
                className="btn-huge-yes"
                onClick={() => confirmActiveItem(draftAction)}
              >
                <span>{isTa ? 'ஆமா' : 'Yes · ஆமா'}</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 500, opacity: 0.92 }}>
                  Confirm & save
                </span>
              </button>

              <button
                type="button"
                className="btn-huge-no"
                onClick={() => setStage('choose_field')}
              >
                <span>{isTa ? 'இல்ல' : 'No · இல்ல'}</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--ink-muted)' }}>
                  Change a field
                </span>
              </button>
            </div>
          </div>
        )}

        {stage === 'choose_field' && (
          <div style={{ marginTop: 16 }}>
            <div className="confirm-display-ta">
              {isTa ? 'என்ன மாத்தணும்?' : 'What should be changed?'}
            </div>
            <p className="confirm-display-sub">
              Enna maatharanum? · Tap only the wrong field to re-capture
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              <button type="button" className="btn" onClick={() => setStage('edit_customer')}>
                Customer · யாருக்கு
              </button>
              <button type="button" className="btn" onClick={() => setStage('edit_amount')}>
                Amount ₹ · தொகை
              </button>
              <button type="button" className="btn" onClick={() => setStage('edit_intent')}>
                Type · Credit / Paid
              </button>
              <button type="button" className="btn" onClick={() => setStage('edit_date')}>
                Due Date · தேதி
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16, gap: 10 }}>
              <button type="button" className="btn" onClick={() => setStage('confirm')}>
                Back
              </button>
              <button
                type="button"
                className="btn"
                style={{ color: 'var(--overdue)', borderColor: '#E7B9B1' }}
                onClick={() => discardInboxItem(activeConfirmItem.id)}
              >
                Discard entry · வேண்டாம்
              </button>
            </div>
          </div>
        )}

        {stage === 'edit_customer' && (
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>Select or speak customer</div>
            {modelStatus === 'ready' && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleSpeakFieldValue('customer')}
              >
                <MicIcon size={20} />
                <span>{listeningReply ? 'Listening...' : 'Speak customer name'}</span>
              </button>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
              {customers.map((c) => (
                <button key={c.id} type="button" className="btn" onClick={() => applyCustomer(c)}>
                  {isTa ? c.nameTamil : `${c.nameRoman} (${c.nameTamil})`}
                </button>
              ))}
            </div>
          </div>
        )}

        {stage === 'edit_amount' && (
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>
              Change amount · Current: {formatINR(draftAction.amount || 0)}
            </div>
            {modelStatus === 'ready' && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleSpeakFieldValue('amount')}
              >
                <MicIcon size={20} />
                <span>{listeningReply ? 'Listening...' : 'Speak new amount'}</span>
              </button>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {COMMON_RUPEE_CHIPS.map((amt) => (
                <button key={amt} type="button" className="btn" onClick={() => applyAmount(amt)}>
                  {formatINR(amt)}
                </button>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {[-50, -10, +10, +50].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  className="btn btn-soft"
                  onClick={() =>
                    setDraftAction({
                      ...draftAction,
                      amount: Math.max(10, (draftAction.amount || 0) + delta),
                    })
                  }
                >
                  {delta > 0 ? `+₹${delta}` : `-₹${Math.abs(delta)}`}
                </button>
              ))}
            </div>
            <button type="button" className="btn btn-primary" onClick={() => setStage('confirm')}>
              <CheckIcon size={18} />
              <span>Done ({formatINR(draftAction.amount || 0)})</span>
            </button>
          </div>
        )}

        {stage === 'edit_intent' && (
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>Select entry type</div>
            {INTENT_OPTIONS.map((opt) => (
              <button
                key={opt.intent}
                type="button"
                className="btn"
                style={{ justifyContent: 'space-between' }}
                onClick={() => {
                  setDraftAction({ ...draftAction, intent: opt.intent });
                  setStage('confirm');
                }}
              >
                <span>{opt.en}</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{opt.ta}</span>
              </button>
            ))}
          </div>
        )}

        {stage === 'edit_date' && (
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>Choose reminder day</div>
            {modelStatus === 'ready' && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleSpeakFieldValue('date')}
              >
                <MicIcon size={20} />
                <span>{listeningReply ? 'Listening...' : 'Speak day'}</span>
              </button>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
              {['inniki', 'naalaikku', 'Friday', 'adutha vaaram'].map((word) => {
                const parsedDate = extractDueDate(word);
                return (
                  <button
                    key={word}
                    type="button"
                    className="btn"
                    onClick={() => {
                      setDraftAction({
                        ...draftAction,
                        dueDate: parsedDate.dueDate,
                        dueLabel: parsedDate.dueLabel,
                        alsoScheduleReminder: true,
                      });
                      setStage('confirm');
                    }}
                  >
                    {parsedDate.dueLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const OutcomeReceiptModal: React.FC = () => {
  const { lastOutcome, clearLastOutcome } = useVoiceEngine();
  if (!lastOutcome) return null;

  return (
    <div className="overlay-backdrop" role="dialog" aria-modal="true" aria-label="Entry saved">
      <div className="modal-panel" style={{ maxWidth: 480 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span className="saved-pill">Saved ✓ · சேமிக்கப்பட்டது</span>
          <button type="button" className="btn btn-compact" onClick={clearLastOutcome}>
            <CloseIcon size={18} />
          </button>
        </div>

        <h3 style={{ margin: '14px 0 4px', fontSize: '1.25rem' }}>
          {lastOutcome.customer.nameRoman} ({lastOutcome.customer.nameTamil})
        </h3>
        <p style={{ margin: '0 0 14px', color: 'var(--ink-muted)', fontSize: '0.92rem' }}>
          Updated balance:{' '}
          <strong style={{ color: 'var(--ink)' }}>{formatINR(lastOutcome.customer.balance)}</strong>
        </p>

        {lastOutcome.whatsappDraft && (
          <div
            style={{
              padding: 14,
              borderRadius: 10,
              background: 'var(--bg-warm)',
              border: '1px solid var(--border)',
              marginBottom: 16,
            }}
          >
            <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 6 }}>
              Prefilled WhatsApp draft (never auto-sent)
            </div>
            <div style={{ fontSize: '0.95rem', whiteSpace: 'pre-wrap', marginBottom: 12 }}>
              {lastOutcome.whatsappDraft.message}
            </div>
            <a
              href={lastOutcome.whatsappDraft.waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={clearLastOutcome}
            >
              <MessageIcon size={20} />
              <span>Open in WhatsApp</span>
            </a>
          </div>
        )}

        <button
          type="button"
          className="btn"
          style={{ width: '100%' }}
          onClick={clearLastOutcome}
        >
          Done
        </button>
      </div>
    </div>
  );
};

export const SamplePhrasesDrawer: React.FC = () => {
  const { sampleDrawerOpen, setSampleDrawerOpen, runSamplePhrase } = useVoiceEngine();
  if (!sampleDrawerOpen) return null;

  return (
    <div
      className="drawer-backdrop"
      onClick={() => setSampleDrawerOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Try sample phrases"
    >
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span className="badge badge-sample">Typed sample, not voice</span>
            <h2 style={{ margin: '8px 0 2px', fontSize: '1.25rem' }}>
              Try sample phrases
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => setSampleDrawerOpen(false)}
            aria-label="Close sample phrases drawer"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
          Each phrase runs through the exact same Tanglish/English rule parser and voice confirmation flow, clearly labelled as a typed sample rather than live microphone transcription.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {SAMPLE_PHRASES.map((item) => (
            <button
              key={item.phrase}
              type="button"
              onClick={() => runSamplePhrase(item.phrase)}
              style={{
                textAlign: 'left',
                padding: '16px',
                borderRadius: 12,
                border: '1px solid var(--border)',
                background: 'var(--bg-warm)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                minHeight: 72,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent)' }}>
                  {item.tag}
                </span>
                <span className="badge badge-sample">typed sample</span>
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--ink)' }}>
                "{item.phrase}"
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                {item.tamilHint}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
