'use client';

// A copy of the Phase 2 Research Mode email view (EmailDisplay in
// components/GameCard.tsx), kept separate so the live game file is untouched.
// Same markup and behaviour: sender name with address reveal, subject,
// attachment row, body with tap-to-inspect link destinations. No auth
// headers, reply-to or send time, matching what Phase 2 participants saw.
// If the game view changes, this copy intentionally does not follow it.

import { useState, useRef, useEffect } from 'react';
import { parseFrom } from '@/lib/parseFrom';

export interface BlindEmail {
  from: string;
  subject: string | null;
  body: string;
  attachmentName: string | null;
}

type Segment =
  | { type: 'text'; content: string }
  | { type: 'url'; display: string; actual: string };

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

export function BlindCodingEmail({ email: card }: { email: BlindEmail }) {
  const [inspectedUrl, setInspectedUrl] = useState<string | null>(null);
  const [showFromEmail, setShowFromEmail] = useState(false);
  const [bodyExpanded, setBodyExpanded] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [bodyOverflows, setBodyOverflows] = useState(false);

  const urlInspectorRef = (el: HTMLDivElement | null) => {
    if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'end' }), 50);
  };

  function toggleUrl(url: string) {
    setInspectedUrl((prev) => (prev === url ? null : url));
  }

  const segments = parseBody(card.body);
  const { displayName, email } = parseFrom(card.from);

  useEffect(() => {
    const el = bodyRef.current;
    if (el) setBodyOverflows(el.scrollHeight > el.clientHeight);
  }, [card.body]);

  return (
    <div className="term-border bg-[var(--c-bg)] select-none scanline">
      <div className="border-b border-[color-mix(in_srgb,var(--c-primary)_35%,transparent)] px-3 py-2 flex items-center justify-between">
        <span className="text-[var(--c-secondary)] text-sm tracking-widest">INCOMING_EMAIL</span>
        <span className="text-[var(--c-dark)] text-sm font-mono">■ □ □</span>
      </div>
      <div className="px-3 py-2 border-b border-[color-mix(in_srgb,var(--c-primary)_20%,transparent)] space-y-1">
        <div className="flex gap-2 text-sm">
          <span className="text-[var(--c-secondary)] w-10 shrink-0">FROM:</span>
          <span className="text-[var(--c-primary)] font-mono">
            {displayName ? (
              <>
                <span className="break-all">{displayName}</span>
                <button
                  onClick={() => setShowFromEmail((o) => !o)}
                  className="ml-1 text-sm text-[var(--c-dark)] hover:text-[#ffaa00] transition-colors"
                  aria-label={showFromEmail ? 'Hide sender email address' : 'Show sender email address'}
                >
                  {showFromEmail ? '[−]' : '[↗]'}
                </button>
                {showFromEmail && (
                  <span className="block text-[#ffaa00] text-sm break-all mt-0.5">&lt;{email}&gt;</span>
                )}
              </>
            ) : (
              <span className="break-all">{email}</span>
            )}
          </span>
        </div>
        {card.subject && (
          <div className="flex gap-2 text-sm">
            <span className="text-[var(--c-secondary)] w-10 shrink-0">SUBJ:</span>
            <span className="text-[var(--c-primary)] font-mono">{card.subject}</span>
          </div>
        )}
        {card.attachmentName && (
          <div className="flex gap-2 text-sm">
            <span className="text-[var(--c-secondary)] w-10 shrink-0">ATCH:</span>
            <span className="text-[#ffaa00] font-mono">📎 {card.attachmentName}</span>
          </div>
        )}
      </div>
      <div className="relative">
        <div
          ref={bodyRef}
          className={`px-3 py-3 text-sm text-[var(--c-secondary)] leading-relaxed whitespace-pre-wrap font-mono ${bodyExpanded ? '' : 'max-h-52 lg:max-h-none momentum-scroll lg:overflow-auto scroll-fade-bottom lg:scroll-fade-none'}`}
        >
          {segments.map((seg, i) =>
            seg.type === 'url' ? (
              <span
                key={i}
                className="text-[#ffaa00] underline cursor-pointer hover:text-[#ffcc44] transition-colors"
                onClick={() => toggleUrl(seg.actual)}
              >
                {seg.display}<span className="opacity-50 text-sm ml-0.5">{inspectedUrl === seg.actual ? '[−]' : '[↗]'}</span>
              </span>
            ) : (
              <span key={i}>{seg.content}</span>
            )
          )}
        </div>
        {(bodyOverflows || bodyExpanded) && (
          <button
            onClick={() => setBodyExpanded((o) => !o)}
            className="lg:hidden w-full py-1.5 border-t border-[color-mix(in_srgb,var(--c-primary)_15%,transparent)] text-[var(--c-muted)] hover:text-[var(--c-secondary)] text-xs font-mono tracking-widest transition-colors"
          >
            {bodyExpanded ? '[ COLLAPSE ]' : '[ EXPAND ]'}
          </button>
        )}
      </div>
      {inspectedUrl && (
        <div ref={urlInspectorRef} className="border-t border-[rgba(255,170,0,0.3)] px-3 py-2 bg-[rgba(255,170,0,0.04)]">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[#ffaa00] text-sm font-mono tracking-widest">URL_INSPECTOR</span>
            <button onClick={() => setInspectedUrl(null)} className="text-[var(--c-dark)] text-sm font-mono hover:text-[var(--c-secondary)] transition-colors p-2 -m-2" aria-label="Close URL inspector">[ × ]</button>
          </div>
          <span className="text-[#ffaa00] font-mono text-sm break-all">{inspectedUrl}</span>
        </div>
      )}
      <div className="border-t border-[color-mix(in_srgb,var(--c-primary)_10%,transparent)] px-3 py-1.5">
        <p className="text-[var(--c-muted)] text-[9px] font-mono opacity-50 text-center">AI-generated for research. Brand names used for realism only — no affiliation.</p>
      </div>
    </div>
  );
}
