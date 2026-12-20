'use client';

import { useEffect, useState } from 'react';
import styles from './Deadlock.module.css';
import { BOSS_BONUS, BREACH_BONUS, SWEEP_COST, SWEEP_REWARD, PERK_DEFS, GIMMICK_DEFS } from '@/lib/roguelike';
import type { PerkId, GimmickId } from '@/lib/roguelike';
import { playClick, playPerkBuy } from '@/lib/sounds';
import { useSoundEnabled } from '@/lib/useSoundEnabled';

interface Props {
  perks: PerkId[];          // IDs of offered perks (3 items)
  intel: number;
  lives: number;
  floor: number;            // just-cleared floor (0-indexed)
  nextGimmick: GimmickId | null;
  sigintLine?: string;
  synergies?: Record<string, { name: string; description: string }>;
  onBuy: (perkId: PerkId) => Promise<void>;
  onSkip: (sweep: boolean, breach: boolean) => Promise<void>;
  onPause?: () => void;
}

export function RoguelikePerkShop({
  perks,
  intel,
  lives,
  floor,
  nextGimmick,
  sigintLine,
  synergies,
  onBuy,
  onSkip,
  onPause,
}: Props) {
  const { soundEnabled } = useSoundEnabled();
  const [buying, setBuying] = useState<PerkId | null>(null);
  const [purchased, setPurchased] = useState<PerkId | null>(null);
  // Absorb the 300ms ghost-click that mobile browsers synthesize from the
  // preceding "TAP TO CONTINUE" screen; otherwise the first real tap can land
  // on a button that's mid-mount and appear to do nothing.
  const [breach, setBreach] = useState(false);
  const [sweep, setSweep] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState('');
  const eligible = intel >= SWEEP_COST;
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setArmed(true), 250);
    return () => clearTimeout(t);
  }, []);

  async function handleBuy(perkId: PerkId) {
    if (!armed || buying || purchased) return;
    setBuying(perkId);
    try {
      setSweep(false);
      await onBuy(perkId);
      if (soundEnabled) playPerkBuy();
      setPurchased(perkId);
    } catch (err) {
      console.error('[PerkShop] Purchase failed:', err);
      // Don't set purchased — the purchase failed
    } finally {
      setBuying(null);
    }
  }

  const nextGimmickDef = nextGimmick ? GIMMICK_DEFS[nextGimmick] : null;

  return (
    <div className="flex flex-col items-center gap-5 p-6 font-mono max-w-md mx-auto anim-fade-in-up">
      {/* Header */}
      <div className="text-center space-y-1">
        <h2
          className="text-xl font-bold tracking-widest"
          style={{ color: '#ffaa00' }}
        >
          FIELD REQUISITION
        </h2>
        <p className="text-sm text-[var(--c-muted)] tracking-wide">
          Floor {floor + 1} cleared
        </p>
      </div>

      {/* SIGINT line */}
      {sigintLine && (
        <p className="text-xs italic text-[var(--c-secondary)] text-center px-4 leading-relaxed">
          &ldquo;{sigintLine}&rdquo;
        </p>
      )}

      {/* Stats bar */}
      <div className="flex items-center gap-4 text-sm">
        <span className="font-bold tabular-nums" style={{ color: '#ffaa00' }}>
          {intel} INTEL
        </span>
        <span className="text-[var(--c-muted)]">·</span>
        <span className="tracking-tight" aria-label={`${lives} lives`}>
          {Array.from({ length: lives }, (_, i) => (
            <span key={i} style={{ color: '#ff3333' }}>♥</span>
          ))}
        </span>
      </div>

      {/* Next floor preview */}
      {nextGimmickDef && (
        <div className="w-full term-border px-4 py-3 space-y-1">
          <p className="text-xs text-[var(--c-muted)] tracking-widest">NEXT FLOOR INTEL</p>
          <p
            className="text-sm font-bold tracking-wide"
            style={{ color: nextGimmickDef.tier === 1 ? '#00ff41' : '#00d4ff' }}
          >
            {nextGimmickDef.label.toUpperCase()}
          </p>
          <p className="text-xs text-[var(--c-secondary)] leading-relaxed">
            {nextGimmickDef.description}
          </p>
        </div>
      )}

      {/* Perk cards */}
      {perks.length === 0 && (
        <div className="term-border p-4 text-center text-sm text-[var(--c-muted)]">
          No offers available this floor.
        </div>
      )}
      <div className="w-full flex flex-col sm:flex-row gap-3">
        {perks.map((perkId) => {
          const def = PERK_DEFS.find((p) => p.id === perkId);
          if (!def) return null;
          const canAfford = intel >= def.cost;
          const isBuying = buying === perkId;
          const isPurchased = purchased === perkId;
          const isDisabled = leaving || !armed || !canAfford || !!buying || !!purchased;

          return (
            <button
              key={perkId}
              onClick={() => !isDisabled && handleBuy(perkId)}
              disabled={isDisabled}
              aria-label={`${def.label} — costs ${def.cost} Intel. ${def.description}`}
              style={{ touchAction: 'manipulation' }}
              className={`
                flex-1 term-border px-3 py-4 text-left space-y-2 transition-all active:scale-95
                ${isPurchased
                  ? 'border-[color-mix(in_srgb,#00ff41_50%,transparent)] bg-[#00ff4110]'
                  : canAfford && !purchased
                    ? 'hover:bg-[color-mix(in_srgb,var(--c-primary)_6%,transparent)] hover:shadow-[0_0_10px_1px_color-mix(in_srgb,var(--c-primary)_20%,transparent)] hover:border-[color-mix(in_srgb,var(--c-primary)_60%,transparent)] cursor-pointer'
                    : 'opacity-50 cursor-not-allowed'
                }
              `}
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className="text-xs font-bold tracking-widest"
                  style={{ color: isPurchased ? '#00ff41' : canAfford ? '#00ff41' : 'var(--c-muted)' }}
                >
                  {isPurchased ? '✓ ' : ''}{def.label.toUpperCase()}
                </span>
                {def.cost > 0 && (
                  <span
                    className="text-xs font-bold tabular-nums shrink-0"
                    style={{ color: isPurchased ? '#00ff41' : canAfford ? '#ffaa00' : 'var(--c-muted)' }}
                  >
                    {def.cost} INTEL
                  </span>
                )}
                {def.cost === 0 && (
                  <span className="text-xs font-bold" style={{ color: '#00ff41' }}>
                    FREE
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--c-secondary)] leading-relaxed">
                {def.description}
              </p>
              {synergies?.[perkId] && (
                <p className="text-[10px] tracking-widest" style={{ color: '#ffaa00' }}>
                  SYNERGY: {synergies[perkId].name} — {synergies[perkId].description}
                </p>
              )}
              {isBuying && (
                <p className="text-xs text-[var(--c-muted)] animate-pulse tracking-widest">
                  ACQUIRING...
                </p>
              )}
            </button>
          );
        })}
      </div>

      {/* Skip / Continue button */}
      <fieldset disabled={!armed || leaving || !!buying} className={`${styles.routes} grid grid-cols-2 gap-2 text-xs`}>
        <legend className="mb-2 tracking-widest text-[var(--c-secondary)]">FLOOR {floor + 2} · CHOOSE A ROUTE</legend>
        {[false, true].map(risk => (
          <label key={String(risk)} className={`term-border p-3 cursor-pointer ${risk === breach ? 'text-[var(--c-primary)] bg-current/5' : 'text-[var(--c-secondary)]'}`}>
            <strong className="block mb-1 tracking-wider">
              <input type="radio" name="route" checked={breach === risk} onChange={() => setBreach(risk)} /> {risk ? 'BREACH' : 'PATROL'}
            </strong>
            {risk && lives <= 2 && <span className="block text-orange-300">Lethal without shield</span>}
            {risk ? `Elite deck · +${BREACH_BONUS} Intel for the boss. Miss costs 2 lives.` :
              `Standard deck · +${BOSS_BONUS} Intel for the boss. Miss costs 1 life.`}
          </label>
        ))}
      </fieldset>
      <label className="term-border flex items-center gap-3 p-3 text-xs text-[var(--c-secondary)]">
        <input type="checkbox" checked={eligible && sweep} disabled={!armed || !eligible || leaving || !!buying}
          onChange={e => setSweep(e.target.checked)} />
        <span><strong className="block tracking-widest">CLEAN SWEEP · OPTIONAL</strong>
          Stake {SWEEP_COST} Intel on the next floor. Get {SWEEP_REWARD} back for 5/5, zero for a miss.
          {!eligible && ' Insufficient Intel.'}
        </span>
      </label>
      {error && <p role="alert">{error}</p>}
      <button
        disabled={!armed || leaving || !!buying}
        onClick={async () => {
          if (soundEnabled) playClick();
          setLeaving(true);
          setError('');
          try { await onSkip(eligible && sweep, breach); }
          catch { setError('Could not start floor. Check your connection and retry.'); }
          finally { setLeaving(false); }
        }}
        className={`w-full py-3 px-6 text-sm tracking-widest active:scale-95 transition-all ${
          purchased
            ? 'term-border-bright text-[var(--c-primary)] font-bold hover:bg-[color-mix(in_srgb,var(--c-primary)_8%,transparent)]'
            : 'term-border text-[var(--c-secondary)] hover:text-[var(--c-primary)] hover:bg-[color-mix(in_srgb,var(--c-primary)_5%,transparent)]'
        }`}
      >
        {leaving ? 'CONNECTING…' : eligible && sweep ? `[ STAKE ${SWEEP_COST} · NEXT FLOOR ]` : breach ? '[ ENTER BREACH ]' : purchased ? '[ NEXT FLOOR ]' : '[ SKIP — SAVE INTEL ]'}
      </button>

      {/* Pause mission */}
      {onPause && (
        <button
          disabled={leaving || !!buying}
          onClick={() => { if (soundEnabled) playClick(); onPause(); }}
          className="text-xs text-[var(--c-muted)] hover:text-[var(--c-secondary)] tracking-widest text-center pt-1 transition-colors"
        >
          [ PAUSE MISSION ]
        </button>
      )}
    </div>
  );
}
