'use client';

import { useState, useEffect, useRef } from 'react';
import type { RoundResult, GameMode } from '@/lib/types';
import { getRankFromLevel } from '@/lib/rank';
import { updateWeaknessHistory, getWeakPoints } from '@/lib/weakness-tracker';
import { usePlayer } from '@/lib/usePlayer';
import { Hardware, Workstation } from './Workstation';
import { LevelMeter } from './LevelMeter';
import { AuthFlow } from './AuthFlow';
import { AchievementToast } from './AchievementToast';
import { getXpForRound } from '@/lib/xp';
import { playLevelUp } from '@/lib/sounds';
import { useSoundEnabled } from '@/lib/useSoundEnabled';

interface Props {
  score: number;
  total: number;
  totalScore: number;
  results: RoundResult[];
  mode: GameMode;
  sessionId: string;
  onPlayAgain: () => void;
  /** Promise that resolves when the session PATCH has completed (final_score written) */
  sessionReady?: Promise<void>;
}

function getTier(score: number, total: number): { label: string; sub: string; color: string } {
  const pct = score / total;
  if (pct === 1) return { label: 'PERFECT_SCORE', color: 'text-[var(--c-primary)]', sub: 'Zero breaches. Clean sweep.' };
  if (pct >= 0.8) return { label: 'SHARP_ANALYST', color: 'text-[var(--c-primary)]', sub: 'Strong instincts. A couple slipped through.' };
  if (pct >= 0.6) return { label: 'NEEDS_CALIBRATION', color: 'text-[#ffaa00]', sub: 'Decent, but a few got past you.' };
  if (pct >= 0.4) return { label: 'HOOKED', color: 'text-[#ff3333]', sub: 'You took the bait more than once.' };
  return { label: 'COMPROMISED', color: 'text-[#ff3333]', sub: 'The phishers owned you this round.' };
}

const SHARE_URL = 'https://research.scottaltiparmak.com/?ref=share';

function buildShareText(opts: {
  label: string;
  score: number;
  total: number;
  totalScore: number;
  mode: GameMode;
}): { text: string; url: string } {
  let headline = `🎣 ${opts.label} · ${opts.score}/${opts.total} · ${opts.totalScore.toLocaleString()} pts`;

  if (opts.mode === 'daily') {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    headline += ` · ${dateStr} Daily`;
  } else if (opts.mode === 'expert') {
    headline += ' · Expert';
  }

  const text = `${headline}\nCan you spot the phish? Most people can't.`;
  return { text, url: SHARE_URL };
}

export function RoundSummary({ score, total, totalScore, results, mode, sessionId, onPlayAgain, sessionReady }: Props) {
  const { soundEnabled } = useSoundEnabled();
  const tier = getTier(score, total);
  const [displayScore, setDisplayScore] = useState(0);
  useEffect(() => {
    if (totalScore === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayScore(totalScore);
      return;
    }
    const duration = 900;
    const start = performance.now();
    function tick(now: number) {
      const elapsed = now - start;
      const t = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayScore(Math.round(eased * totalScore));
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }, [totalScore]);
  const [weakPoints, setWeakPoints] = useState<{ technique: string; missRate: number; missed: number; attempts: number }[]>([]);
  const { profile, signedIn, refreshProfile, signInWithEmail, verifyOtp } = usePlayer();
  const rank = profile ? getRankFromLevel(profile.level) : null;
  const [xpResult, setXpResult] = useState<{
    xpEarned: number; level: number; levelUp: boolean; graduated: boolean; newAchievements?: string[];
    streakDay?: number; streakBonusXp?: number;
  } | null>(null);
  const [rateLimited, setRateLimited] = useState(false);
  const [copied, setCopied] = useState(false);
  const xpFired = useRef(false);
  useEffect(() => {
    if (mode !== 'research') return;
    const techniqueResults = results.map((r) => ({
      technique: r.card.technique ?? null,
      correct: r.correct,
    }));
    const updated = updateWeaknessHistory(techniqueResults);
    setWeakPoints(getWeakPoints(updated));
  }, [mode, results]);

  const correctCount = results.filter(r => r.correct).length;
  const xpEarned = getXpForRound(correctCount, total, mode);

  async function handleShare() {
    const label = rank ? rank.label : tier.label;
    const { text, url } = buildShareText({ label, score, total, totalScore, mode });

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: 'Threat Terminal', text, url });
      } catch {
        // User dismissed share sheet or error — silently ignore
      }
    } else {
      try {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // Clipboard API failed — silently ignore
      }
    }
  }

  useEffect(() => {
    if (!signedIn || xpFired.current) return;
    xpFired.current = true;
    // Wait for session finalization (final_score write) before XP call,
    // so the server can read the verified score for leaderboard submission.
    (sessionReady ?? Promise.resolve()).then(() =>
      fetch('/api/player/xp', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ xpEarned, score: totalScore, gameMode: mode, sessionCompleted: true, sessionId }),
      })
        .then(async (r) => {
          if (r.status === 429) {
            // Cooldown is now read from profile.cooldown (server-side)
            setRateLimited(true);
            return null;
          }
          if (!r.ok) { console.error('[player/xp] non-ok response:', r.status); return null; }
          return r.json();
        })
        .then(data => {
          if (data) {
            setXpResult(data);
            refreshProfile();
          }
        })
    ).catch((err) => { console.error('[player/xp] award failed:', err); });
  }, [signedIn]); // eslint-disable-line react-hooks/exhaustive-deps

  // Play level-up sound when XP result arrives with a level up
  useEffect(() => {
    if (xpResult?.levelUp && soundEnabled) {
      playLevelUp();
    }
  }, [xpResult?.levelUp]); // eslint-disable-line react-hooks/exhaustive-deps

  const phishingCaught = results.filter((r) => r.card.isPhishing && r.correct).length;
  const legitCorrect = results.filter((r) => !r.card.isPhishing && r.correct).length;
  const phishingTotal = results.filter((r) => r.card.isPhishing).length;
  const legitTotal = results.filter((r) => !r.card.isPhishing).length;
  const maxPossible = results.length * 300;
  const efficiency = Math.round((totalScore / maxPossible) * 100);

  return (
    <Workstation
      screen="results"
      title="Shift report"
      prompt="Report printed"
      info={mode === 'daily' ? 'DAILY_COMPLETE' : 'SESSION_COMPLETE'}
    >
      <div className="screen printout">
        <section className="score">
          <Hardware part="printer" />
          <h1>Shift report</h1>
          <strong className="total">
            {score}
            <span>/{total}</span>
          </strong>
          <h2>{tier.label.replaceAll('_', ' ')}</h2>
          <p>{tier.sub}</p>
          {rank && <small>Analyst rank · {rank.label}</small>}
          <dl>
            <dt>Phishing caught</dt>
            <dd>
              {phishingCaught} of {phishingTotal}
            </dd>
            <dt>Legit cleared</dt>
            <dd>
              {legitCorrect} of {legitTotal}
            </dd>
            <dt>Total points</dt>
            <dd>
              {displayScore} / {maxPossible}
            </dd>
            <dt>Efficiency</dt>
            <dd>{efficiency}%</dd>
          </dl>
          {/* XP award — only shown when signed in and API has responded */}
          {signedIn && xpResult && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-mono">
                <span className="text-[var(--c-secondary)]">XP EARNED</span>
                <span className="text-[var(--c-primary)] font-bold anim-xp-pop">+{xpResult.xpEarned} XP</span>
              </div>
              {xpResult.levelUp && (
                <>
                  <div className="anim-level-up text-[var(--c-accent)] text-sm font-mono text-center">
                    LEVEL UP → {xpResult.level}
                  </div>
                  <div className="level-flash-overlay" />
                </>
              )}
              {xpResult.graduated && (
                <div className="term-border border-[color-mix(in_srgb,var(--c-accent)_40%,transparent)] px-2 py-2 text-center">
                  <div className="text-[var(--c-accent)] text-sm font-mono font-bold">
                    HEAD-TO-HEAD UNLOCKED
                  </div>
                  <div className="text-[var(--c-dark)] text-sm font-mono mt-0.5">
                    1v1 ranked matches unlocked! Submit 20 research answers to unlock all game modes.
                  </div>
                </div>
              )}
              {profile && <LevelMeter xp={profile.xp} level={profile.level} xpEarned={xpResult.xpEarned} />}
              {/* Daily streak */}
              {(xpResult.streakDay ?? 0) > 0 && (
                <div className="flex justify-between gap-2 text-sm font-mono">
                  <span className="text-[var(--c-secondary)] shrink-0">
                    {(xpResult.streakBonusXp ?? 0) > 0 ? 'STREAK BONUS' : 'STREAK'}
                  </span>
                  <span className="text-[var(--c-primary)] text-right">
                    {(xpResult.streakBonusXp ?? 0) > 0
                      ? `+${xpResult.streakBonusXp} XP · Day ${xpResult.streakDay}`
                      : `Day ${xpResult.streakDay} (bonus already earned today)`}
                  </span>
                </div>
              )}
            </div>
          )}
          {/* Achievement unlocks */}
          {xpResult?.newAchievements && xpResult.newAchievements.length > 0 && (
            <AchievementToast achievementIds={xpResult.newAchievements} />
          )}
          {/* Rate limit notice */}
          {signedIn && rateLimited && (
            <div className="term-border border-[rgba(255,170,0,0.4)] bg-[var(--c-bg)] px-3 py-3 space-y-1">
              <div className="text-[#ffaa00] text-sm font-mono font-bold tracking-widest">
                COOLDOWN_ACTIVE
              </div>
              <div className="text-[var(--c-muted)] text-sm font-mono">
                XP earning is paused. You can still play — XP resumes after cooldown.
              </div>
            </div>
          )}

          <div className="actions">
            <button className="primary" onClick={handleShare}>
              {copied ? 'Copied ✓' : 'Share results'}
            </button>
            <button className="plain" onClick={onPlayAgain}>
              Back to terminal
            </button>
          </div>
          {/* Sign-in prompt for guests */}
          {!signedIn && (
            <div className="term-border bg-[var(--c-bg)]">
              <div className="border-b border-[color-mix(in_srgb,var(--c-primary)_35%,transparent)] px-3 py-1.5">
                <span className="text-[var(--c-secondary)] text-sm tracking-widest">XP_TRACKING</span>
              </div>
              <div className="px-3 py-3 space-y-3">
                <div className="text-[var(--c-dark)] text-sm font-mono">SIGN IN TO TRACK XP AND RANK UP</div>
                <AuthFlow onSignIn={signInWithEmail} onVerifyCode={verifyOtp} onCancel={() => {}} />
              </div>
            </div>
          )}

          {/* Weakness tracking — research mode only */}
          {mode === 'research' && weakPoints.length > 0 && (
            <div className="term-border bg-[var(--c-bg)] mt-4">
              <div className="border-b border-[color-mix(in_srgb,var(--c-primary)_35%,transparent)] px-3 py-1.5">
                <span className="text-[var(--c-secondary)] text-sm tracking-widest">
                  COGNITIVE_BLIND_SPOTS
                </span>
              </div>
              <div className="divide-y divide-[color-mix(in_srgb,var(--c-primary)_8%,transparent)]">
                {weakPoints.map(({ technique, missRate, missed, attempts }) => (
                  <div key={technique} className="flex items-center px-3 py-2 gap-3">
                    <span className="text-[#ff9d97] text-sm font-mono flex-1">{technique}</span>
                    <span className="text-[var(--c-dark)] text-sm font-mono">
                      {missed}/{attempts}
                    </span>
                    <span className="text-[#ff9d97] text-sm font-mono font-bold">{missRate}% miss</span>
                  </div>
                ))}
              </div>
              <div className="px-3 py-2 text-sm font-mono text-[var(--c-dark)]">
                Based on your session history. Stored locally.
              </div>
            </div>
          )}
        </section>
        <section className="receipt">
          <h2>
            Round log{' '}
            <span>
              {profile?.displayName} / {results.length} MESSAGES
            </span>
          </h2>
          {results.map((result, index) => (
            <div key={result.card.id} className={result.correct ? 'record' : 'record miss'}>
              <strong>{String(index + 1).padStart(2, '0')}</strong>
              <div>
                <b>{result.card.subject ?? result.card.from}</b>
                <small>
                  {result.card.isPhishing ? 'Phishing' : 'Legit'} / {result.card.difficulty} /{' '}
                  {result.confidence}
                </small>
              </div>
              <b>
                {result.correct ? '✓' : '✗'} {result.pointsEarned > 0 ? '+' : ''}
                {result.pointsEarned}
              </b>
            </div>
          ))}
          <div className="tear">
            <i />
            END OF SHIFT
          </div>
        </section>
      </div>
    </Workstation>
  );
}
