'use client';

// Entry point to the blind coding tool on the admin Research tab.
// BLINDNESS: this panel shows progress and nothing else. The export buttons
// stay locked until every item is coded, and the server refuses the export
// until then regardless of what this panel renders.

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Progress {
  drawn: boolean;
  started: boolean;
  coded: number;
  total: number;
}

const API = '/api/admin/blind-coding';
const button = 'flex-1 py-3 term-border font-mono text-xs tracking-widest text-center transition-all';

export function BlindCodingPanel() {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch(API, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((p: Progress) => setProgress(p))
      .catch(() => setFailed(true));
  }, []);

  const done = !!progress && progress.started && progress.coded >= progress.total;
  const status = failed
    ? 'STATUS UNAVAILABLE'
    : !progress
      ? 'LOADING...'
      : !progress.drawn
        ? 'SAMPLE NOT DRAWN'
        : !progress.started
          ? 'SAMPLE DRAWN, NOT STARTED'
          : `${progress.coded} OF ${progress.total} CODED`;

  return (
    <div className="term-border px-4 py-3 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[var(--c-secondary)] text-xs font-mono tracking-widest">BLIND_CODING</span>
        <span className={`text-xs font-mono ${done ? 'text-[var(--c-primary)]' : 'text-[var(--c-muted)]'}`}>{status}</span>
      </div>

      <div className="flex gap-2">
        <Link
          href="/admin/blind-coding"
          className={`${button} text-[var(--c-primary)] hover:bg-[color-mix(in_srgb,var(--c-primary)_5%,transparent)]`}
        >
          {done ? '[ OPEN BLIND CODING ]' : progress?.started ? '[ RESUME BLIND CODING ]' : '[ OPEN BLIND CODING ]'}
        </Link>
      </div>

      <div className="flex gap-2">
        {done ? (
          <>
            <a href={`${API}/export?file=codings`} className={`${button} text-[var(--c-primary)] hover:bg-[color-mix(in_srgb,var(--c-primary)_5%,transparent)]`}>
              [ EXPORT CODINGS CSV ]
            </a>
            <a href={`${API}/export?file=key`} className={`${button} text-[var(--c-accent)] hover:bg-[color-mix(in_srgb,var(--c-accent)_5%,transparent)]`}>
              [ EXPORT KEY CSV ]
            </a>
          </>
        ) : (
          <>
            <span aria-disabled="true" className={`${button} text-[var(--c-dark)] cursor-not-allowed`}>[ EXPORT CODINGS CSV: LOCKED ]</span>
            <span aria-disabled="true" className={`${button} text-[var(--c-dark)] cursor-not-allowed`}>[ EXPORT KEY CSV: LOCKED ]</span>
          </>
        )}
      </div>
      {!done && (
        <p className="text-[var(--c-dark)] text-[10px] font-mono">Exports unlock when all items are coded.</p>
      )}
    </div>
  );
}
