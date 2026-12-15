'use client';

import { useState, useRef, useEffect } from 'react';
import type { DealCard, Answer, Confidence, GameMode } from '@/lib/types';
import type { SafeDealCard } from '@/lib/card-utils';

import { parseFrom } from '@/lib/parseFrom';
import { Attachment, Destination, InspectLink, RoundDisplay } from './RoundDisplay';
import { Icon } from './Workstation';
import { playCommit } from '@/lib/sounds';

interface Props {
  card: DealCard | SafeDealCard;
  onAnswer: (
    answer: Answer,
    confidence: Confidence,
    timing?: {
      timeFromRenderMs: number;
      timeFromConfidenceMs: number | null;
      confidenceSelectionTimeMs: number | null;
      scrollDepthPct: number;
      answerMethod: 'button';
      headersOpened: boolean;
      urlInspected: boolean;
    },
  ) => void;
  questionNumber: number;
  total: number;
  streak: number;
  totalScore: number;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  onQuit: () => void;
  mode?: GameMode;
}

const CONFIDENCE_OPTIONS = ['guessing', 'likely', 'certain'] as const;

type Segment = { type: 'text'; content: string } | { type: 'url'; display: string; actual: string };

function parseBody(text: string): Segment[] {
  const re = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)|(https?:\/\/[^\s]+)/g;
  const segments: Segment[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    if (match.index > last) {
      segments.push({ type: 'text', content: text.slice(last, match.index) });
    }
    if (match[1] && match[2]) {
      segments.push({ type: 'url', display: match[1], actual: match[2] });
    } else {
      segments.push({ type: 'url', display: match[3], actual: match[3] });
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) {
    segments.push({ type: 'text', content: text.slice(last) });
  }
  return segments;
}

function Message({
  card,
  onScroll,
  onUrlInspected,
}: {
  card: DealCard | SafeDealCard;
  onScroll?: (pct: number) => void;
  onUrlInspected?: () => void;
}) {
  const [inspectedUrl, setInspectedUrl] = useState<string | null>(null);
  const [showFromEmail, setShowFromEmail] = useState(false);
  const [bodyExpanded, setBodyExpanded] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [bodyOverflows, setBodyOverflows] = useState(false);

  // Callback ref: scroll URL inspector into view when it mounts
  const urlInspectorRef = (el: HTMLDivElement | null) => {
    if (el)
      setTimeout(
        () =>
          el.scrollIntoView({
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
            block: 'end',
          }),
        50,
      );
  };

  function toggleUrl(url: string) {
    onUrlInspected?.();
    setInspectedUrl((prev) => (prev === url ? null : url));
  }

  const segments = parseBody(card.body);
  const { displayName, email } =
    card.type === 'email' ? parseFrom(card.from) : { displayName: '', email: card.from };

  // Detect if body content overflows the max-height
  useEffect(() => {
    const el = bodyRef.current;
    if (el) setBodyOverflows(el.scrollHeight > el.clientHeight);
  }, [card.body]);

  return (
    <article className="measured select-none">
      <div className="details">
        <h1>{card.type === 'email' ? card.subject || 'Incoming email' : 'Incoming SMS'}</h1>
        <div className="from">
          <span>From</span>
          <b>{displayName || email}</b>
          {displayName && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowFromEmail((o) => !o);
                }}
                aria-label={showFromEmail ? 'Hide sender email address' : 'Show sender email address'}
                aria-expanded={showFromEmail}
              >
                {showFromEmail ? 'Hide' : 'Show'} address <Icon name="down" />
              </button>
              {showFromEmail && <code>&lt;{email}&gt;</code>}
            </>
          )}
        </div>
        {card.type === 'email' && card.attachmentName && <Attachment name={card.attachmentName} />}
      </div>
      <div className="relative">
        <div
          ref={bodyRef}
          className={`px-3 py-3 text-sm text-[var(--c-secondary)] leading-relaxed whitespace-pre-wrap font-mono ${bodyExpanded ? '' : 'max-h-52 lg:max-h-none momentum-scroll lg:overflow-auto scroll-fade-bottom lg:scroll-fade-none'}`}
          onScroll={(e) => {
            const el = e.currentTarget;
            const pct = Math.round(((el.scrollTop + el.clientHeight) / el.scrollHeight) * 100);
            onScroll?.(pct);
          }}
        >
          {segments.map((seg, i) =>
            seg.type === 'url' ? (
              <InspectLink
                key={i}
                display={seg.display}
                open={inspectedUrl === seg.actual}
                onToggle={() => toggleUrl(seg.actual)}
              />
            ) : (
              <span key={i}>{seg.content}</span>
            ),
          )}
        </div>
        {(bodyOverflows || bodyExpanded) && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setBodyExpanded((o) => !o);
            }}
            className="lg:hidden w-full py-1.5 border-t border-[color-mix(in_srgb,var(--c-primary)_15%,transparent)] text-[var(--c-muted)] hover:text-[var(--c-secondary)] text-xs font-mono tracking-widest transition-colors"
          >
            {bodyExpanded ? '[ COLLAPSE ]' : '[ EXPAND ]'}
          </button>
        )}
      </div>
      {inspectedUrl && (
        <div ref={urlInspectorRef} className="inspection">
          <Destination url={inspectedUrl} close={() => setInspectedUrl(null)} />
        </div>
      )}
    </article>
  );
}

export function GameCard({ card, onAnswer, questionNumber, total, streak, totalScore, musicEnabled, onToggleMusic, onQuit, mode }: Props) {
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [flying, setFlying] = useState(false);
  const [processing, setProcessing] = useState(false);

  const callHeading = useRef<HTMLHeadingElement>(null);
  const renderTime          = useRef<number>(Date.now());
  const confidenceTime      = useRef<number | null>(null);
  const maxScrollDepth      = useRef<number>(0);
  const headersEverOpened   = useRef(false);
  const urlEverInspected    = useRef(false);
  const answered            = useRef(false);

  function handleButton(answer: Answer) {
    if (!confidence || answered.current) return;
    playCommit();
    answered.current = true;
    setProcessing(true);
    setFlying(true);
    const now = Date.now();
    const timeFromRender = now - renderTime.current;
    const timeFromConfidence = confidenceTime.current !== null ? now - confidenceTime.current : null;
    const confidenceSelectionTime = confidenceTime.current !== null ? confidenceTime.current - renderTime.current : null;
    setTimeout(() => onAnswer(
      answer,
      confidence,
      {
        timeFromRenderMs: timeFromRender,
        timeFromConfidenceMs: timeFromConfidence,
        confidenceSelectionTimeMs: confidenceSelectionTime,
        scrollDepthPct: maxScrollDepth.current,
        answerMethod: 'button',
        headersOpened: headersEverOpened.current,
        urlInspected: urlEverInspected.current,
      }
    ), 230);
  }

  const controls = (
    <section className="deck" aria-label="Message classification">
      <div className="unit">
        <h2>
          <b>1</b>Confidence
          <i />
          {confidence ? (
            <button
              onClick={() => {
                if (!answered.current) {
                  setConfidence(null);
                  confidenceTime.current = null;
                }
              }}
              aria-label="Change confidence level"
            >
              Change
            </button>
          ) : (
            'Choose one'
          )}
        </h2>
        <div className="well">
          {CONFIDENCE_OPTIONS.map((value, index) => (
            <button
              key={value}
              className="rocker"
              aria-pressed={confidence === value}
              disabled={confidence !== null}
              onClick={(event) => {
                setConfidence(value);
                confidenceTime.current = Date.now();
                if (event.detail === 0) callHeading.current?.focus({ preventScroll: true });
              }}
            >
              <i />
              {value}
              <small>{index + 1}× points</small>
            </button>
          ))}
        </div>
      </div>
      <div className="unit">
        <h2 ref={callHeading} tabIndex={-1}>
          <b>2</b>Your call
          <i />
          {confidence ? (
            'Ready'
          ) : (
            <>
              <Icon name="lock" />
              Locked
            </>
          )}
        </h2>
        <div className="well pair">
          {confidence ? (
            <>
              <button className="cap" onClick={() => handleButton('phishing')}>
                <span>PHISHING</span>
              </button>
              <button className="cap" onClick={() => handleButton('legit')}>
                <span>LEGIT</span>
              </button>
            </>
          ) : (
            <>
              <div className="cap blank" aria-hidden="true">
                <span />
              </div>
              <div className="cap blank" aria-hidden="true">
                <span />
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );

  return (
    <RoundDisplay
      mode={mode}
      questionNumber={questionNumber}
      total={total}
      streak={streak}
      totalScore={totalScore}
      actions={
        <nav aria-label="Round">
          <button
            onClick={onToggleMusic}
            aria-label={musicEnabled ? 'Music on' : 'Music off'}
            aria-pressed={musicEnabled}
          >
            <Icon name={musicEnabled ? 'volume' : 'sound'} />
            <span>Music {musicEnabled ? 'on' : 'off'}</span>
          </button>
          <button onClick={onQuit} aria-label="Quit game">
            Quit
          </button>
        </nav>
      }
      prompt={confidence ? 'Make your call' : 'Set confidence first'}
      controls={controls}
    >
      <div
        className={`message anim-card-entry ${processing ? 'card-processing' : ''}`}
        style={{
          opacity: flying ? 0 : 1,
          transition: flying ? 'opacity 0.23s ease-in' : '',
        }}
      >
        <Message
          card={card}
          onScroll={(pct) => {
            maxScrollDepth.current = Math.max(maxScrollDepth.current, pct);
          }}
          onUrlInspected={() => {
            urlEverInspected.current = true;
          }}
        />
      </div>
    </RoundDisplay>
  );
}
