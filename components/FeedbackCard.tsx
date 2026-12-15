'use client';

import { useEffect, useState } from 'react';
import type { RoundResult, GameMode } from '@/lib/types';
import { XP_PER_CORRECT } from '@/lib/xp';
import { highlightBody } from '@/lib/highlightBody';
import { RoundDisplay, Attachment, Destination, InspectLink } from './RoundDisplay';
import { Hardware, Icon } from './Workstation';
import { parseFrom } from '@/lib/parseFrom';

interface Props {
  result: RoundResult;
  streak: number;
  totalScore: number;
  onNext: () => void;
  questionNumber: number;
  total: number;
  sessionId: string;
  mode: GameMode;
}

const CONFIDENCE_LABEL = { guessing: 'GUESSING', likely: 'LIKELY', certain: 'CERTAIN' };
const CONFIDENCE_MULTI = { guessing: '1x', likely: '2x', certain: '3x' };

type BodySegment = { type: 'text'; content: string } | { type: 'url'; display: string; actual: string };

function parseBodySegments(text: string): BodySegment[] {
  const urlRe = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)|(https?:\/\/[^\s]+)/g;
  const segments: BodySegment[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = urlRe.exec(text)) !== null) {
    if (m.index > last) segments.push({ type: 'text', content: text.slice(last, m.index) });
    if (m[1] && m[2]) segments.push({ type: 'url', display: m[1], actual: m[2] });
    else segments.push({ type: 'url', display: m[3], actual: m[3] });
    last = m.index + m[0].length;
  }
  if (last < text.length) segments.push({ type: 'text', content: text.slice(last) });
  return segments;
}

export function FeedbackCard({
  result,
  streak,
  totalScore,
  onNext,
  questionNumber,
  total,
  sessionId,
  mode,
}: Props) {
  const { card, correct, userAnswer, confidence, pointsEarned } = result;
  const xpMultiplier = mode === 'expert' ? 2 : 1;
  const xpThisAnswer = correct ? XP_PER_CORRECT * xpMultiplier : 0;
  const wasPhishing = card.isPhishing;
  const streakMilestone = streak > 0 && streak % 3 === 0;

  const [showFlash, setShowFlash] = useState(true);
  const [showFlag, setShowFlag] = useState(false);
  const [flagReason, setFlagReason] = useState('');
  const [flagComment, setFlagComment] = useState('');
  const [flagDone, setFlagDone] = useState(false);
  const [displayedHeadline, setDisplayedHeadline] = useState('');
  const [headlineDone, setHeadlineDone] = useState(false);
  const [inspectedUrl, setInspectedUrl] = useState<string | null>(null);
  const [showSignals, setShowSignals] = useState(false);
  const [showClues, setShowClues] = useState(false);

  const headline = correct
    ? wasPhishing
      ? 'THREAT NEUTRALIZED'
      : 'ASSET CLEARED'
    : wasPhishing
      ? 'BREACH DETECTED'
      : 'FALSE POSITIVE';

  useEffect(() => {
    const t = setTimeout(() => setShowFlash(false), 600);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    setDisplayedHeadline('');
    setHeadlineDone(false);
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setDisplayedHeadline(headline.slice(0, i));
      if (i >= headline.length) {
        clearInterval(interval);
        setHeadlineDone(true);
      }
    }, 35);
    return () => clearInterval(interval);
  }, [headline]);

  const { displayName, email } = parseFrom(card.from);
  const highlight = (text: string) =>
    wasPhishing && card.highlights?.length
      ? highlightBody(text, card.highlights).map((part, index) =>
          part.highlighted ? <mark key={index}>{part.text}</mark> : <span key={index}>{part.text}</span>,
        )
      : text;
  const verdict = wasPhishing ? (correct ? 'FLAGGED' : 'MISSED') : correct ? 'CLEARED' : 'FALSE ALARM';

  return (
    <RoundDisplay
      mode={mode}
      questionNumber={questionNumber}
      total={total}
      streak={streak}
      totalScore={totalScore}
      prompt="Review complete"
    >
      {showFlash && (
        <div
          className={`fixed inset-0 pointer-events-none z-50 ${
            correct
              ? 'bg-[color-mix(in_srgb,var(--c-primary)_7%,transparent)] clear-overlay'
              : 'bg-[rgba(255,0,0,0.12)] breach-overlay'
          }`}
        />
      )}
      <article className="message">
        <div className="details">
          <h1>{highlight(card.subject || (card.type === 'sms' ? 'Incoming SMS' : 'Incoming email'))}</h1>
          <div className="from">
            <span>From</span>
            <b>{highlight(displayName || email)}</b>
            {displayName && <code>&lt;{highlight(email)}&gt;</code>}
          </div>
          {card.attachmentName && <Attachment name={card.attachmentName} />}
        </div>
        <pre className="feedback-body whitespace-pre-wrap max-h-40 lg:max-h-52 momentum-scroll">
          {parseBodySegments(card.body).map((seg, i) =>
            seg.type === 'url' ? (
              <InspectLink
                key={i}
                display={seg.display}
                open={seg.actual === inspectedUrl}
                onToggle={() => setInspectedUrl(seg.actual === inspectedUrl ? null : seg.actual)}
              />
            ) : (
              <span key={i}>{highlight(seg.content)}</span>
            ),
          )}
        </pre>
        {inspectedUrl && <Destination url={inspectedUrl} close={() => setInspectedUrl(null)} />}
      </article>
      <section className="debrief">
        <div className="illustration">
          <Hardware part="tray" />
          <strong className={correct ? 'stamp' : 'stamp wrong'}>{verdict}</strong>
        </div>
        <h2 className={correct ? '' : 'wrong'} aria-label={headline}>
          <span className="typed" aria-hidden="true">
            {displayedHeadline}
            {!headlineDone && <i className="cursor" />}
          </span>
          <span className="static-headline">{headline}</span>
        </h2>
        <div className="points">
          <b>
            {pointsEarned > 0 ? '+' : ''}
            {pointsEarned} pts
          </b>
          <b>+{xpThisAnswer} XP</b>
          {headlineDone && (
            <span>{correct ? (streak >= 6 ? '[^_^]' : streak >= 3 ? '[o_o]' : '[._.]') : '[x_x]'}</span>
          )}
        </div>
        {streakMilestone && <strong>★ Streak bonus x{streak / 3} · +50 pts included</strong>}
        <p>
          This was {wasPhishing ? 'a PHISHING attempt' : 'LEGIT'}. You chose {userAnswer.toUpperCase()} with{' '}
          {CONFIDENCE_LABEL[confidence]} confidence ({CONFIDENCE_MULTI[confidence]}).
        </p>
        {wasPhishing && card.technique && (
          <small>
            Technique · {card.technique.toUpperCase().replace(/-/g, ' ')} · {card.difficulty.toUpperCase()}
          </small>
        )}
        <div className="notes">
          <h3>Analyst notes</h3>
          <p>{card.explanation}</p>
        </div>
        {/https?:\/\/\S+/.test(card.body) && (
          <>
            <button className="signals" aria-expanded={showSignals} onClick={() => setShowSignals((o) => !o)}>
              Forensic signals <Icon name="down" />
            </button>
            {showSignals && (
              <p>
                This {card.type === 'sms' ? 'message' : 'email'} contained URLs. The URL inspector reveals the
                full destination before clicking.
              </p>
            )}
          </>
        )}
        {wasPhishing && card.clues.length > 0 && (
          <>
            <button
              className="signals wrong"
              aria-expanded={showClues}
              onClick={() => setShowClues((o) => !o)}
            >
              Red flags detected <Icon name="down" />
            </button>
            {showClues && (
              <ul>
                {card.clues.map((clue, i) => (
                  <li key={i}>▸ {clue}</li>
                ))}
              </ul>
            )}
          </>
        )}
        <button onClick={onNext} className="primary">
          {questionNumber === total ? 'View results' : 'Next transmission'} <Icon name="right" />
        </button>
        {/* Flag */}
        {!flagDone ? (
          <div className="text-center">
            {!showFlag ? (
              <button
                onClick={() => setShowFlag(true)}
                className="text-[var(--c-dark)] hover:text-[var(--c-secondary)] font-mono text-sm transition-colors"
              >
                <Icon name="flag" /> Report issue
              </button>
            ) : (
              <div className="term-border bg-[var(--c-bg)] border-[rgba(255,51,51,0.2)] px-3 py-3 space-y-2 text-left">
                <div className="text-[#ff9d97] text-sm font-mono tracking-widest">REPORT_ISSUE</div>
                <select
                  aria-label="Issue reason"
                  value={flagReason}
                  onChange={(e) => setFlagReason(e.target.value)}
                  className="w-full bg-[var(--c-bg)] border border-[rgba(255,51,51,0.3)] text-[var(--c-secondary)] font-mono text-sm px-2 py-1.5 focus:outline-none"
                >
                  <option value="">-- SELECT REASON --</option>
                  <option value="wrong_answer">Wrong answer (misclassified)</option>
                  <option value="too_obvious">Too obvious / not challenging</option>
                  <option value="poor_quality">Poor quality content</option>
                  <option value="other">Other</option>
                </select>
                <input
                  aria-label="Comment (optional)"
                  value={flagComment}
                  onChange={(e) => setFlagComment(e.target.value)}
                  placeholder="Comment (optional)"
                  className="w-full bg-transparent border border-[rgba(255,51,51,0.2)] text-[var(--c-secondary)] font-mono text-sm px-2 py-1 focus:outline-none placeholder:text-[var(--c-dark)]"
                />
                <div className="flex gap-2">
                  <button
                    onClick={async () => {
                      await fetch('/api/flag', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          cardId: card.id,
                          sessionId,
                          reason: flagReason || null,
                          comment: flagComment || null,
                        }),
                      });
                      setFlagDone(true);
                    }}
                    disabled={!flagReason}
                    className="flex-1 py-1.5 border border-[rgba(255,51,51,0.4)] text-[#ff9d97] font-mono text-sm hover:bg-[rgba(255,51,51,0.08)] disabled:opacity-30 transition-all"
                  >
                    SUBMIT
                  </button>
                  <button
                    onClick={() => setShowFlag(false)}
                    className="px-3 py-1.5 border border-[color-mix(in_srgb,var(--c-primary)_20%,transparent)] text-[var(--c-dark)] font-mono text-sm hover:text-[var(--c-secondary)] transition-all"
                  >
                    CANCEL
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center text-[var(--c-dark)] font-mono text-sm">FLAG SUBMITTED</div>
        )}
      </section>
    </RoundDisplay>
  );
}
