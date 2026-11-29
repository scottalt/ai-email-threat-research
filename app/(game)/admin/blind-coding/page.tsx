'use client';

// Blind coding screen. BLINDNESS: this page only ever holds what the API
// sends, which is the email's display fields and a position number. It shows
// no feedback after an answer, no tally of the coder's own choices, and no
// agreement figure. Do not add any of those.

import { useState, useEffect, useRef, useCallback } from 'react';
import { BlindCodingEmail, type BlindEmail } from '@/components/BlindCodingEmail';
import {
  TECHNIQUES, DIFFICULTIES, CONFIDENCES,
  TECHNIQUE_DEFINITIONS, DIFFICULTY_DEFINITIONS, NOTE_MAX_LENGTH,
  type Technique, type Difficulty, type CodingConfidence,
} from '@/lib/blindCoding';

interface State {
  drawn: boolean;
  started: boolean;
  coded: number;
  total: number;
  definitionsVersion: string;
  item: (BlindEmail & { position: number }) | null;
}

const API = '/api/admin/blind-coding';

function choiceClass(selected: boolean) {
  return `px-2 py-2 font-mono text-xs tracking-wider border transition-all text-left ${
    selected
      ? 'text-[var(--c-primary)] border-[color-mix(in_srgb,var(--c-primary)_80%,transparent)] bg-[color-mix(in_srgb,var(--c-primary)_10%,transparent)]'
      : 'text-[var(--c-secondary)] border-[color-mix(in_srgb,var(--c-primary)_25%,transparent)] hover:bg-[color-mix(in_srgb,var(--c-primary)_5%,transparent)]'
  }`;
}

function Label({ children, required }: { children: string; required?: boolean }) {
  return (
    <div className="text-[var(--c-secondary)] text-xs font-mono tracking-widest mb-1.5">
      {children}
      <span className="text-[var(--c-dark)] ml-2">{required ? 'REQUIRED' : 'OPTIONAL'}</span>
    </div>
  );
}

function Definitions({ version }: { version: string }) {
  return (
    <aside className="term-border px-3 py-3 space-y-3 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-auto">
      <div>
        <div className="text-[var(--c-accent)] text-xs font-mono tracking-widest mb-2">TECHNIQUES</div>
        <dl className="space-y-2">
          {TECHNIQUES.map((t) => (
            <div key={t}>
              <dt className="text-[var(--c-primary)] text-xs font-mono">{t}</dt>
              <dd className="text-[var(--c-secondary)] text-xs font-mono leading-snug">{TECHNIQUE_DEFINITIONS[t]}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div>
        <div className="text-[var(--c-accent)] text-xs font-mono tracking-widest mb-2">DIFFICULTY</div>
        <dl className="space-y-2">
          {DIFFICULTIES.map((d) => (
            <div key={d}>
              <dt className="text-[var(--c-primary)] text-xs font-mono">{d}</dt>
              <dd className="text-[var(--c-secondary)] text-xs font-mono leading-snug">{DIFFICULTY_DEFINITIONS[d]}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="text-[var(--c-dark)] text-[10px] font-mono">definitions: {version}</div>
    </aside>
  );
}

export default function BlindCoding() {
  const [state, setState] = useState<State | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [coding, setCoding] = useState(false); // false = paused / landing

  const [technique, setTechnique] = useState<Technique | null>(null);
  const [second, setSecond] = useState<Technique | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [confidence, setConfidence] = useState<CodingConfidence | null>(null);
  const [note, setNote] = useState('');

  // Time the current item was actually on screen, excluding pauses.
  const activeMs = useRef(0);
  const visibleSince = useRef<number | null>(null);

  const load = useCallback(async (withItem: boolean) => {
    const res = await fetch(withItem ? `${API}?item=1` : API, { cache: 'no-store' });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) throw new Error(data?.error ?? 'Failed to load');
    setState(data as State);
    return data as State;
  }, []);

  useEffect(() => {
    load(false).catch((e: Error) => setError(e.message));
  }, [load]);

  function resetForm() {
    setTechnique(null);
    setSecond(null);
    setDifficulty(null);
    setConfidence(null);
    setNote('');
  }

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function post(path: string, body?: unknown) {
    const res = await fetch(`${API}${path}`, {
      method: 'POST',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error ?? 'Request failed');
  }

  const draw = () => run(async () => { await post('/draw'); await load(false); });
  const start = () => run(async () => { await post('/start'); await load(false); });

  const resume = () => run(async () => {
    const prevPosition = state?.item?.position;
    const next = await load(true);
    // A different item than the one paused on means the timer starts fresh.
    if (next.item?.position !== prevPosition) {
      activeMs.current = 0;
      resetForm();
    }
    visibleSince.current = Date.now();
    setCoding(true);
  });

  function pause() {
    if (visibleSince.current !== null) {
      activeMs.current += Date.now() - visibleSince.current;
      visibleSince.current = null;
    }
    setCoding(false);
  }

  const submit = () => run(async () => {
    if (!state?.item || !technique || !difficulty) return;
    const elapsed = activeMs.current + (visibleSince.current !== null ? Date.now() - visibleSince.current : 0);
    await post('', {
      position: state.item.position,
      technique,
      difficulty,
      secondTechnique: second,
      confidence,
      note,
      timeOnItemMs: elapsed,
    });
    resetForm();
    activeMs.current = 0;
    const next = await load(true);
    visibleSince.current = next.item ? Date.now() : null;
    if (!next.item) setCoding(false);
    window.scrollTo({ top: 0 });
  });

  if (!state) {
    return (
      <div className={`font-mono text-sm text-center py-8 ${error ? 'text-[#ff3333]' : 'text-[var(--c-muted)] animate-pulse'}`}>
        {error ?? 'LOADING...'}
      </div>
    );
  }

  const done = state.started && state.coded >= state.total;
  const errorLine = error && <div className="text-[#ff3333] font-mono text-xs">{error}</div>;
  const bigButton = 'w-full py-3 term-border font-mono text-xs tracking-widest text-[var(--c-primary)] hover:bg-[color-mix(in_srgb,var(--c-primary)_5%,transparent)] transition-all disabled:opacity-40';

  // ── Coding view ──────────────────────────────────────────────────────────
  if (coding && state.item) {
    const item = state.item;
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between font-mono text-xs">
          <span className="text-[var(--c-secondary)] tracking-widest">
            BLIND_CODING <span className="text-[var(--c-primary)]">{item.position}</span> / {state.total}
          </span>
          <button onClick={pause} disabled={busy} className="text-[var(--c-accent)] hover:text-[var(--c-primary)] tracking-widest">
            [ PAUSE ]
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_17rem] items-start">
          <div className="space-y-4">
            {/* key resets the sender reveal and link inspector for each email */}
            <BlindCodingEmail key={item.position} email={item} />

            <div className="term-border px-3 py-3 space-y-4">
              <div>
                <Label required>PRIMARY TECHNIQUE</Label>
                <div className="grid grid-cols-2 gap-1.5">
                  {TECHNIQUES.map((t) => (
                    <button
                      key={t}
                      onClick={() => { setTechnique(t); if (second === t) setSecond(null); }}
                      className={choiceClass(technique === t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label required>DIFFICULTY</Label>
                <div className="grid grid-cols-4 gap-1.5">
                  {DIFFICULTIES.map((d) => (
                    <button key={d} onClick={() => setDifficulty(d)} className={choiceClass(difficulty === d)}>{d}</button>
                  ))}
                </div>
              </div>

              <div>
                <Label>SECOND-CHOICE TECHNIQUE</Label>
                <div className="grid grid-cols-2 gap-1.5">
                  {TECHNIQUES.map((t) => (
                    <button
                      key={t}
                      disabled={technique === t}
                      onClick={() => setSecond(second === t ? null : t)}
                      className={`${choiceClass(second === t)} disabled:opacity-25`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label>CONFIDENCE</Label>
                <div className="grid grid-cols-3 gap-1.5">
                  {CONFIDENCES.map((c) => (
                    <button key={c} onClick={() => setConfidence(confidence === c ? null : c)} className={choiceClass(confidence === c)}>{c}</button>
                  ))}
                </div>
              </div>

              <div>
                <Label>NOTE</Label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={NOTE_MAX_LENGTH}
                  rows={2}
                  className="w-full bg-transparent border border-[color-mix(in_srgb,var(--c-primary)_25%,transparent)] px-2 py-1.5 font-mono text-xs text-[var(--c-secondary)] focus:outline-none focus:border-[var(--c-primary)]"
                />
              </div>

              {errorLine}

              <button onClick={submit} disabled={busy || !technique || !difficulty} className={bigButton}>
                {busy ? 'SAVING...' : '[ SUBMIT AND LOCK ]'}
              </button>
              <p className="text-[var(--c-dark)] text-[10px] font-mono text-center">
                An answer is final once submitted. It cannot be viewed or changed afterwards.
              </p>
            </div>
          </div>

          <Definitions version={state.definitionsVersion} />
        </div>
      </div>
    );
  }

  // ── Landing / paused / finished ──────────────────────────────────────────
  return (
    <div className="space-y-4">
      <div className="term-border px-4 py-3 space-y-3">
        <div className="text-[var(--c-secondary)] text-xs font-mono tracking-widest">BLIND_CODING</div>

        {!state.drawn && (
          <>
            <p className="text-[var(--c-secondary)] text-xs font-mono leading-relaxed">
              Step 1 of 2. Draw the sample: {state.total} v1 phishing emails, 20 per technique, from a fixed seed.
              This happens once and cannot be repeated.
            </p>
            <button onClick={draw} disabled={busy} className={bigButton}>{busy ? 'DRAWING...' : '[ DRAW SAMPLE ]'}</button>
          </>
        )}

        {state.drawn && !state.started && (
          <>
            <p className="text-[var(--c-secondary)] text-xs font-mono leading-relaxed">
              Step 2 of 2. The sample is saved. Starting fixes a random presentation order for good.
            </p>
            <button onClick={start} disabled={busy} className={bigButton}>{busy ? 'STARTING...' : '[ START CODING ]'}</button>
          </>
        )}

        {state.started && !done && (
          <>
            <div className="font-mono text-sm text-[var(--c-secondary)]">
              <span className="text-[var(--c-primary)] font-black text-lg">{state.coded}</span> of {state.total} coded
            </div>
            <button onClick={resume} disabled={busy} className={bigButton}>
              {busy ? 'LOADING...' : state.coded === 0 && !state.item ? '[ BEGIN ]' : '[ RESUME ]'}
            </button>
            <p className="text-[var(--c-dark)] text-[10px] font-mono">
              Progress is saved after every answer. You can close this page and come back at any time.
            </p>
          </>
        )}

        {done && (
          <>
            <div className="font-mono text-sm text-[var(--c-primary)]">All {state.total} items coded.</div>
            <div className="flex gap-2">
              <a href={`${API}/export?file=codings`} className={`${bigButton} text-center`}>[ DOWNLOAD CODINGS CSV ]</a>
              <a href={`${API}/export?file=key`} className={`${bigButton} text-center !text-[var(--c-accent)]`}>[ DOWNLOAD KEY CSV ]</a>
            </div>
          </>
        )}

        {errorLine}
      </div>
    </div>
  );
}
