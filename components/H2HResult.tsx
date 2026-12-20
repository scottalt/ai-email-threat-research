'use client';

import { Runback } from './Duel';

import { rankInk } from './rankInk';

import { useState, useEffect, useRef } from 'react';
import { getRankFromPoints, getRandomBotName, H2H_CARDS_PER_MATCH } from '@/lib/h2h';
import { XP_PER_CORRECT } from '@/lib/xp';
import type { H2HRank } from '@/lib/h2h';
import { ACHIEVEMENTS, RARITY_BADGE_CLASS, type AchievementRarity } from '@/lib/achievements';
import { LevelMeter } from './LevelMeter';
import { playVictory, playDefeat, playLevelUp, playStreak } from '@/lib/sounds';
import { useSoundEnabled } from '@/lib/useSoundEnabled';
import { usePlayer } from '@/lib/usePlayer';
import { useSigint } from '@/lib/SigintContext';
import { getRandomToxicLoss } from '@/lib/toxic-sigint';

interface MatchAnswer {
  playerId: string;
  cardIndex: number;
  correct: boolean;
  userAnswer: 'phishing' | 'legit';
  timeFromRenderMs: number | null;
}

function Decision({ answer }: { answer?: MatchAnswer }) {
  if (!answer) return <span aria-label="No answer">—</span>;
  return <span className={answer.correct ? 'text-[var(--c-primary)]' : 'text-[#ff5959]'}>
    {answer.correct ? '✓' : '✗'} {answer.userAnswer === 'phishing' ? 'Phish' : 'Legit'}
    {typeof answer.timeFromRenderMs === 'number' && <small className="block tabular-nums">{(answer.timeFromRenderMs / 1000).toFixed(2)}s</small>}
  </span>;
}

interface Props {
  matchId: string;
  playerId: string;
  winnerId: string | null;
  myPointsDelta: number;
  isBot: boolean;
  reason: string; // 'completed' | 'eliminated' | 'forfeit'
  onRematch: () => void;
  onBack: () => void;
}

interface MatchData {
  myName: string;
  oppName: string;
  myBadgeIcon: string | null;
  myBadgeName: string | null;
  oppBadgeIcon: string | null;
  oppBadgeName: string | null;
  myBadgeRarity: AchievementRarity | null;
  oppBadgeRarity: AchievementRarity | null;
  oppThemeColor: string;
  myCards: number;
  oppCards: number;
  myTimeMs: number;
  oppTimeMs: number;
  missedCard: number | null;
  oppEliminated: boolean;
  oppPointsDelta: number | null;
  myPointsDeltaFromServer: number | null;
  serverWinnerId: string | null;
}

interface StatsData {
  rankPoints: number;
  rank: H2HRank;
  winStreak: number;
  wins: number;
  losses: number;
  ratedMatchesToday: number;
}

function formatTime(ms: number): string {
  return (ms / 1000).toFixed(1) + 's';
}

// playerSummary removed — scoreboard now uses inline JSX with real names

export function H2HResult({
  matchId,
  playerId,
  winnerId,
  myPointsDelta,
  isBot,
  reason,
  onRematch,
  onBack,
}: Props) {
  const [matchData, setMatchData] = useState<MatchData | null>(null);
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [displayPoints, setDisplayPoints] = useState<number | null>(null);

  // XP bar
  const { profile, refreshProfile } = usePlayer();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [reviewCards, setReviewCards] = useState<any[]>([]);
  const [myAnswers, setMyAnswers] = useState<MatchAnswer[]>([]);
  const [theirAnswers, setTheirAnswers] = useState<MatchAnswer[]>([]);

  const { soundEnabled } = useSoundEnabled();
  const { triggerSigint, triggerCustom } = useSigint();

  // Prefer server-fetched winnerId over client prop (client passes null for eliminations/forfeits)
  const resolvedWinnerId = matchData?.serverWinnerId ?? winnerId;
  const isWin = resolvedWinnerId === playerId;
  // For bot matches with no winner_id (elimination), reason='eliminated' means we lost
  const isLoss = (resolvedWinnerId !== null && resolvedWinnerId !== playerId)
    || (resolvedWinnerId === null && (reason === 'eliminated' || reason === 'forfeit'));
  const noResult = !isWin && !isLoss;

  // SIGINT: PvP result moments (non-bot only, fire once per mount)
  // Multiple can fire — SigintContext queue shows them one at a time.
  const sigintFired = useRef(false);
  useEffect(() => {
    if (!matchData || sigintFired.current) return;
    sigintFired.current = true;

    // Standard SIGINT moments
    if (stats) {
      if (isWin) {
        if (matchData.myCards === H2H_CARDS_PER_MATCH) triggerSigint('perfect_match');
        triggerSigint('first_pvp_win');
        if (stats.winStreak >= 10) triggerSigint('win_streak_10');
        else if (stats.winStreak >= 5) triggerSigint('win_streak_5');
        else if (stats.winStreak >= 3) triggerSigint('win_streak_3');
        if (stats.winStreak === 1 && stats.losses > 0) triggerSigint('comeback_win');
        if (stats.rankPoints >= 1400) triggerSigint('rank_up_elite');
        else if (stats.rankPoints >= 1000) triggerSigint('rank_up_master');
        else if (stats.rankPoints >= 700) triggerSigint('rank_up_diamond');
        else if (stats.rankPoints >= 450) triggerSigint('rank_up_platinum');
        else if (stats.rankPoints >= 250) triggerSigint('rank_up_gold');
        else if (stats.rankPoints >= 100) triggerSigint('rank_up_silver');
      } else if (isLoss) {
        if (matchData.missedCard !== null) triggerSigint('first_elimination');
        triggerSigint('first_pvp_loss');
        if (stats.winStreak === 0 && stats.losses >= 3) triggerSigint('loss_streak_3');
      }
    }

    // TOXIC MODE — fires on ALL losses including bot matches
    if (isLoss && profile?.toxicMode) {
      const toxic = getRandomToxicLoss(
        profile.displayName ?? 'operative',
        matchData.oppName ?? (isBot ? 'a f@%king BOT' : 'unknown'),
        matchData.missedCard ?? undefined,
      );
      triggerCustom(toxic.lines, toxic.button, undefined, null);
    }
    // Rated match cap warnings
    if (stats && stats.ratedMatchesToday >= 20) triggerSigint('h2h_daily_cap');
    else if (stats && stats.ratedMatchesToday >= 10) triggerSigint('h2h_half_rate');
  }, [matchData, stats, isWin, isLoss, reason, triggerSigint]);

  // Play victory/defeat sound when server data resolves the winner
  const soundPlayed = useRef(false);
  useEffect(() => {
    if (soundPlayed.current || !soundEnabled || !matchData) return;
    soundPlayed.current = true;
    if (isWin) playVictory();
    else playDefeat();
  }, [matchData, isWin, soundEnabled]);

  // Play bonus sounds (rank-up, streak) after stats load
  const bonusSoundPlayed = useRef(false);
  useEffect(() => {
    if (bonusSoundPlayed.current || !soundEnabled || !stats) return;
    bonusSoundPlayed.current = true;
    if (isWin && stats.winStreak >= 3) setTimeout(() => playStreak(), 400);
  }, [stats, isWin, soundEnabled]);

  useEffect(() => {
    let cancelled = false;

    async function load(attempt = 0) {
      try {
        const [matchRes, statsRes] = await Promise.all([
          fetch(`/api/h2h/match/${matchId}`),
          fetch('/api/h2h/stats'),
        ]);

        if (cancelled) return;

        if (matchRes.ok) {
          const data = await matchRes.json();
          const m = data.match;
          const isP1 = m.player1Id === playerId;
          const myCards = isP1 ? m.player1CardsCompleted : m.player2CardsCompleted;
          const oppCards = isP1 ? m.player2CardsCompleted : m.player1CardsCompleted;
          const myTimeMs = isP1 ? m.player1TimeMs : m.player2TimeMs;
          const oppTimeMs = isP1 ? m.player2TimeMs : m.player1TimeMs;
          const oppId = isP1 ? m.player2Id : m.player1Id;
          // A slower opponent can still have a perfect record when the race ends.
          const answers: MatchAnswer[] = data.answers ?? [];
          const missed = answers.find(a => a.playerId === playerId && a.correct === false);
          const opponentMissed = answers.some(a => a.playerId === oppId && a.correct === false);
          const won = (m.winnerId ?? winnerId) === playerId;
          const oppPointsDelta = isP1 ? m.player2PointsDelta : m.player1PointsDelta;
          const serverMyDelta = isP1 ? m.player1PointsDelta : m.player2PointsDelta;

          const myPlayer = data.players[playerId];
          const oppPlayer = data.players[oppId];
          const myBadgeId = myPlayer?.featuredBadge ?? null;
          const oppBadgeId = oppPlayer?.featuredBadge ?? null;

          const myAch = myBadgeId ? ACHIEVEMENTS.find(a => a.id === myBadgeId) : null;
          const oppAch = oppBadgeId ? ACHIEVEMENTS.find(a => a.id === oppBadgeId) : null;

          setMatchData({
            myName: myPlayer?.displayName ?? 'YOU',
            oppName: oppPlayer?.displayName ?? (isBot ? getRandomBotName(matchId) : 'OPPONENT'),
            myBadgeIcon: myAch?.icon ?? null,
            myBadgeName: myAch?.name ?? null,
            oppBadgeIcon: oppAch?.icon ?? null,
            oppBadgeName: oppAch?.name ?? null,
            myBadgeRarity: myAch?.rarity ?? null,
            oppBadgeRarity: oppAch?.rarity ?? null,
            oppThemeColor: oppPlayer?.themeColor ?? '#00ff41',
            myCards,
            oppCards,
            myTimeMs,
            oppTimeMs,
            missedCard: won ? null : missed?.cardIndex ?? (reason === 'eliminated' ? myCards : null),
            oppEliminated: won && (opponentMissed || (isBot && reason === 'eliminated')),
            oppPointsDelta: oppPointsDelta ?? null,
            myPointsDeltaFromServer: serverMyDelta ?? null,
            serverWinnerId: m.winnerId ?? null,
          });

          // Retry if delta not yet written (PATCH complete still in-flight)
          if (serverMyDelta === null && m.status === 'complete' && attempt < 3) {
            await new Promise((r) => setTimeout(r, 1000));
            if (!cancelled) return load(attempt + 1);
          }

          // Store review cards and player's answers
          if (data.reviewCards) setReviewCards(data.reviewCards);
          setMyAnswers(answers.filter(a => a.playerId === playerId));
          setTheirAnswers(answers.filter(a => a.playerId === oppId));
        }

        if (statsRes.ok) {
          const s = await statsRes.json();
          setStats({
            rankPoints: s.rankPoints,
            rank: getRankFromPoints(s.rankPoints),
            winStreak: s.winStreak ?? 0,
            wins: s.wins ?? 0,
            losses: s.losses ?? 0,
            ratedMatchesToday: s.ratedMatchesToday ?? 0,
          });
        }
      } catch (err) {
        console.error('[H2HResult] Failed to load match results:', err);
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) {
          setLoading(false);
          // Refresh profile to get updated XP after match
          refreshProfile();
        }
      }
    }

    load();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchId, playerId, winnerId, isBot, reason, loading]);

  // Derive old rank from current points minus delta (prefer server-computed delta)
  const effectiveDelta = matchData?.myPointsDeltaFromServer ?? myPointsDelta;
  const oldPoints = stats ? stats.rankPoints - effectiveDelta : 0;
  const oldRank = getRankFromPoints(Math.max(0, oldPoints));
  const newRank = stats?.rank ?? getRankFromPoints(0);
  const rankedUp = newRank.tier !== oldRank.tier && effectiveDelta > 0;

  // Animate rank points counter (count from old to new over 1s)
  useEffect(() => {
    if (!stats || displayPoints !== null) return;
    const start = Math.max(0, oldPoints);
    const end = stats.rankPoints;
    if (start === end) { setDisplayPoints(end); return; }
    const duration = 1000;
    const startTime = performance.now();
    function tick(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      setDisplayPoints(Math.round(start + (end - start) * eased));
      if (progress < 1) requestAnimationFrame(tick);
    }
    // Delay start to sync with staged reveal
    const timer = setTimeout(() => requestAnimationFrame(tick), 400);
    return () => clearTimeout(timer);
  }, [stats, oldPoints, displayPoints]);

  // Rank-up fanfare sound (delayed to land after points counter finishes)
  const rankUpSoundPlayed = useRef(false);
  useEffect(() => {
    if (rankUpSoundPlayed.current || !soundEnabled || !rankedUp) return;
    rankUpSoundPlayed.current = true;
    setTimeout(() => playLevelUp(), 1200);
  }, [rankedUp, soundEnabled]);

  // Header
  const headerText = isWin ? 'VICTORY' : (isBot || isLoss) ? 'DEFEATED' : 'MATCH OVER';
  const headerColor = isWin ? 'text-[var(--c-primary)]' : (isBot || isLoss) ? 'text-[#ff3333]' : 'text-[var(--c-muted)]';

  // Subtitle
  let subtitle = '';
  if (matchData) {
    if (isWin) {
      subtitle = `${matchData.myCards}/${H2H_CARDS_PER_MATCH} correct in ${formatTime(matchData.myTimeMs)}`;
    } else if (matchData.missedCard !== null) {
      subtitle = `Wrong answer on card ${matchData.missedCard + 1}/${H2H_CARDS_PER_MATCH}`;
    } else if (reason === 'forfeit') {
      subtitle = 'Match forfeited';
    } else if (isLoss && matchData.oppCards === H2H_CARDS_PER_MATCH) {
      subtitle = `${matchData.oppName} finished first. You got ${matchData.myCards}/${H2H_CARDS_PER_MATCH} correct.`;
    } else {
      subtitle = `${matchData.myCards}/${H2H_CARDS_PER_MATCH} correct in ${formatTime(matchData.myTimeMs)}`;
    }
  }

  // Points display
  const deltaSign = effectiveDelta >= 0 ? '+' : '';


  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-8 font-mono">
        <p className="text-[var(--c-muted)] animate-pulse">LOADING RESULTS...</p>
      </div>
    );
  }

  if (loadError && !matchData) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-8 font-mono">
        <p className="text-[var(--c-danger)]">FAILED TO LOAD RESULTS</p>
        <button
          onClick={() => { setLoadError(false); setLoading(true); }}
          className="px-4 py-2 border border-[var(--c-primary)] text-[var(--c-primary)] text-sm tracking-widest hover:bg-[var(--c-primary)]/10"
        >
          RETRY
        </button>
        <button
          onClick={onBack}
          className="px-4 py-2 text-[var(--c-muted)] text-sm tracking-widest hover:text-[var(--c-secondary)]"
        >
          BACK
        </button>
      </div>
    );
  }

  const missed = myAnswers.find(a => !a.correct);
  const retry = missed && reviewCards.find(c => c.index === missed.cardIndex);
  const shared = myAnswers.flatMap(a => {
    const other = theirAnswers.find(b => b.cardIndex === a.cardIndex);
    if (!a.correct || !other?.correct || a.timeFromRenderMs == null || other.timeFromRenderMs == null) return [];
    return [{ index: a.cardIndex, delta: a.timeFromRenderMs - other.timeFromRenderMs }];
  }).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  const swing = shared[0];

  return (
    <div className="flex flex-col items-center gap-5 p-6 font-mono max-w-md mx-auto anim-fade-in-up">
      {/* Header */}
      <div className="text-center">
        <h2
          className={`text-2xl font-bold tracking-wider ${headerColor} ${isWin ? 'anim-level-up' : ''}`}
          style={isWin ? { textShadow: '0 0 12px var(--c-primary), 0 0 30px rgba(0,255,65,0.3)' } : undefined}
        >
          {headerText}
        </h2>
        {subtitle && (
          <p className="text-sm text-[var(--c-muted)] font-mono mt-1">{subtitle}</p>
        )}
      </div>

      {/* Scoreboard */}
      {matchData && (
        <div className="w-full term-border p-4 space-y-3 anim-fade-in-up" style={{ animationDelay: '150ms', animationFillMode: 'both' }}>
          {/* You */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              {matchData.myBadgeIcon && <span className={`text-lg text-[var(--c-primary)] ${matchData.myBadgeRarity ? RARITY_BADGE_CLASS[matchData.myBadgeRarity] : ''}`}>{matchData.myBadgeIcon}</span>}
              <div className="min-w-0">
                <div className="text-[var(--c-primary)] font-bold text-sm truncate">{matchData.myName}</div>
                {matchData.myBadgeName && <div className="text-[var(--c-accent)] text-[10px] tracking-widest">{matchData.myBadgeName}</div>}
              </div>
            </div>
            <span className={`text-xs font-mono shrink-0 ${matchData.missedCard !== null ? 'text-[#ff3333]' : 'text-[var(--c-primary)]'}`}>
              {matchData.missedCard !== null
                ? `${matchData.myCards}/${H2H_CARDS_PER_MATCH} eliminated`
                : `${matchData.myCards}/${H2H_CARDS_PER_MATCH} · ${formatTime(matchData.myTimeMs)}`
              }
            </span>
          </div>
          {/* Opponent */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              {matchData.oppBadgeIcon && <span className={`text-lg ${matchData.oppBadgeRarity ? RARITY_BADGE_CLASS[matchData.oppBadgeRarity] : ''}`} style={{ color: matchData.oppThemeColor }}>{matchData.oppBadgeIcon}</span>}
              <div className="min-w-0">
                <div className="font-bold text-sm truncate" style={{ color: matchData.oppThemeColor }}>{matchData.oppName}</div>
                {matchData.oppBadgeName && <div className="text-[10px] tracking-widest" style={{ color: matchData.oppThemeColor, opacity: 0.7 }}>{matchData.oppBadgeName}</div>}
              </div>
            </div>
            <span className={`text-xs font-mono shrink-0 ${matchData.oppEliminated ? 'text-[#ff3333]' : 'text-[var(--c-secondary)]'}`}>
              {matchData.oppEliminated
                ? `${matchData.oppCards}/${H2H_CARDS_PER_MATCH} eliminated`
                : `${matchData.oppCards}/${H2H_CARDS_PER_MATCH} · ${formatTime(matchData.oppTimeMs)}`
              }
            </span>
          </div>
        </div>
      )}

      {/* Rank + Points */}
      {stats ? (
        <div className="w-full term-border p-4 anim-fade-in-up" style={{ animationDelay: '300ms', animationFillMode: 'both' }}>
          {/* Rank tier transition */}
          <div className="text-center text-sm font-mono">
            <span style={{ color: rankInk(oldRank.color) }}>{oldRank.label.toUpperCase()}</span>
            {rankedUp && (
              <>
                <span className="text-[var(--c-muted)] mx-2">→</span>
                <span className="font-bold" style={{ color: rankInk(newRank.color) }}>{newRank.label.toUpperCase()}</span>
              </>
            )}
          </div>

          {/* Points delta bar */}
          <div className="flex items-center justify-center gap-3 mt-2 font-mono">
            {/* Old points */}
            <span className="text-[var(--c-muted)] text-sm tabular-nums">
              {Math.max(0, oldPoints)}
            </span>

            {/* Delta badge */}
            <span
              className="text-sm font-bold px-2 py-0.5 rounded-sm tabular-nums"
              style={{
                color: isWin ? 'var(--c-primary)' : '#ff3333',
                background: isWin
                  ? 'color-mix(in srgb, var(--c-primary) 12%, transparent)'
                  : 'rgba(255, 51, 51, 0.12)',
                border: `1px solid ${isWin ? 'color-mix(in srgb, var(--c-primary) 30%, transparent)' : 'rgba(255, 51, 51, 0.3)'}`,
                textShadow: isWin
                  ? '0 0 8px color-mix(in srgb, var(--c-primary) 40%, transparent)'
                  : '0 0 8px rgba(255, 51, 51, 0.4)',
              }}
            >
              {deltaSign}{effectiveDelta}
            </span>

            <span className="text-[var(--c-muted)]">→</span>

            {/* New points — animates with counter */}
            <span
              className="text-base font-bold tabular-nums"
              style={{
                color: isWin ? 'var(--c-primary)' : '#ff3333',
                textShadow: isWin
                  ? '0 0 6px color-mix(in srgb, var(--c-primary) 50%, transparent)'
                  : '0 0 6px rgba(255, 51, 51, 0.5)',
              }}
            >
              {displayPoints ?? Math.max(0, oldPoints)}
            </span>
          </div>

          {/* Rank-up fanfare */}
          {rankedUp && (
            <p
              className="mt-3 text-center text-base font-bold font-mono anim-level-up"
              style={{ color: rankInk(newRank.color), textShadow: `0 0 12px ${newRank.color}, 0 0 30px ${newRank.color}40` }}
            >
              RANK UP! {newRank.label.toUpperCase()}
            </p>
          )}
        </div>
      ) : null}

      {/* XP Bar + breakdown */}
      {profile && matchData && (() => {
        const correct = matchData.myCards;
        const baseXp = correct * XP_PER_CORRECT;
        const winBonus = isWin ? 20 : 0;
        const completionBonus = correct >= H2H_CARDS_PER_MATCH ? 50 : (correct >= H2H_CARDS_PER_MATCH - 1 ? 25 : 0);
        const total = baseXp + winBonus + completionBonus;
        return (
          <div className="w-full term-border p-3 anim-fade-in-up space-y-2" style={{ animationDelay: '500ms', animationFillMode: 'both' }}>
            {total > 0 && (
              <div className="text-center text-xs font-mono space-y-0.5">
                <div className="text-[var(--c-accent)] tracking-widest text-sm font-bold">+{total} XP</div>
                <div className="text-[var(--c-muted)]">
                  {correct} correct{winBonus > 0 ? ' · win bonus' : ''}{completionBonus > 0 ? (correct >= H2H_CARDS_PER_MATCH ? ' · perfect' : ' · complete') : ''}
                </div>
              </div>
            )}
            {total === 0 && (
              <div className="text-[var(--c-muted)] text-xs font-mono text-center">
                No XP earned
              </div>
            )}
            <LevelMeter
              xp={profile.xp}
              level={profile.level}
              xpEarned={total > 0 ? total : undefined}
            />
          </div>
        );
      })()}

      {retry && <Runback key={retry.index} card={retry} />}
      {!isBot && swing && Math.abs(swing.delta) >= 10 && (
        <p className="w-full text-xs text-[var(--c-secondary)]">
          Largest gap on shared correct answers · Card {swing.index + 1}<br />
          You were {(Math.abs(swing.delta) / 1000).toFixed(2)}s {swing.delta > 0 ? 'slower' : 'faster'}.
        </p>
      )}
      {!isBot && (myAnswers.length > 0 || theirAnswers.length > 0) && (
        <details className="w-full term-border p-3 text-xs font-mono">
          <summary className="cursor-pointer tracking-widest text-[var(--c-secondary)]">MATCH REPLAY</summary>
          <table className="w-full table-fixed text-center mt-3">
            <thead><tr><th className="w-12">Card</th><th>You</th><th className="truncate">{matchData?.oppName || 'Rival'}</th></tr></thead>
            <tbody>{Array.from({ length: H2H_CARDS_PER_MATCH }, (_, i) => {
              const mine = myAnswers.find(a => a.cardIndex === i);
              const theirs = theirAnswers.find(a => a.cardIndex === i);
              if (!mine && !theirs) return null;
              return <tr key={i} className="border-t border-current/20">
                <th scope="row" className="py-2">{i + 1}</th>
                <td><Decision answer={mine} /></td><td><Decision answer={theirs} /></td>
              </tr>;
            })}</tbody>
          </table>
          <p className="text-[var(--c-muted)] mt-2">Time from card display. A dash means no recorded answer.</p>
        </details>
      )}
      {/* Review cards */}
      {reviewCards.length > 0 && (
        <div className="w-full">
          <button
            onClick={() => setShowReview(!showReview)}
            className="w-full py-2 text-sm font-mono tracking-widest text-[var(--c-secondary)] hover:text-[var(--c-primary)] active:scale-[0.98] transition-all"
          >
            {showReview ? '[ HIDE REVIEW ]' : '[ REVIEW EMAILS ]'}
          </button>
          {showReview && (
            <div className="space-y-3 mt-2">
              {reviewCards.filter((card) =>
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                myAnswers.some((a: any) => a.cardIndex === card.index)
              ).map((card) => {
                const answer = myAnswers.find(
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  (a: any) => a.cardIndex === card.index
                );
                const correct = answer?.correct ?? false;

                return (
                  <div
                    key={card.index}
                    className={`term-border bg-[var(--c-bg)] ${
                      correct ? 'border-[color-mix(in_srgb,var(--c-primary)_40%,transparent)]' :
                      'border-[rgba(255,51,51,0.4)]'
                    }`}
                  >
                    <div className="border-b border-[color-mix(in_srgb,var(--c-primary)_15%,transparent)] px-3 py-1.5 flex items-center justify-between">
                      <span className="text-[var(--c-muted)] text-xs tracking-widest">
                        CARD {card.index + 1}/{reviewCards.length}
                      </span>
                      <div className="flex items-center gap-2 text-xs font-mono">
                        <span className={correct ? 'text-[var(--c-primary)]' : 'text-[#ff3333]'}>
                          {correct ? 'CORRECT' : 'WRONG'}
                        </span>
                        <span className={card.isPhishing ? 'text-[#ff3333]' : 'text-[var(--c-primary)]'}>
                          {card.isPhishing ? 'PHISHING' : 'LEGIT'}
                        </span>
                      </div>
                    </div>
                    <div className="px-3 py-2 space-y-1 text-sm font-mono">
                      <div className="flex gap-2">
                        <span className="text-[var(--c-muted)] w-10 shrink-0">FROM:</span>
                        <span className="text-[var(--c-secondary)] break-all">{card.from}</span>
                      </div>
                      {card.subject && (
                        <div className="flex gap-2">
                          <span className="text-[var(--c-muted)] w-10 shrink-0">SUBJ:</span>
                          <span className="text-[var(--c-secondary)]">{card.subject}</span>
                        </div>
                      )}
                    </div>
                    <p className="text-xs whitespace-pre-wrap break-words max-h-40 overflow-auto">{card.body}</p>
                    {card.explanation && (
                      <div className="border-t border-[color-mix(in_srgb,var(--c-primary)_10%,transparent)] px-3 py-2">
                        <p className="text-[var(--c-muted)] text-xs font-mono leading-relaxed">{card.explanation}</p>
                      </div>
                    )}
                    {card.isPhishing && card.technique && (
                      <div className="border-t border-[color-mix(in_srgb,var(--c-primary)_10%,transparent)] px-3 py-1.5">
                        <span className="text-[#ff3333] text-xs font-mono tracking-widest">
                          TECHNIQUE: {card.technique.toUpperCase().replace(/-/g, ' ')}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Win streak */}
      {isWin && stats && stats.winStreak >= 2 && (
        <div className="text-center anim-fade-in-up" style={{ animationDelay: '600ms', animationFillMode: 'both' }}>
          <span
            className="text-[var(--c-primary)] text-sm font-mono font-bold streak-glow"
            style={{ '--streak': stats.winStreak } as React.CSSProperties}
          >
            {stats.winStreak}-WIN STREAK
          </span>
        </div>
      )}

      {/* Buttons */}
      <div className="flex gap-3 mt-2">
        <button
          onClick={onRematch}
          className="flex-1 py-3 term-border text-sm font-mono tracking-widest text-[var(--c-primary)] hover:bg-[color-mix(in_srgb,var(--c-primary)_8%,transparent)] active:scale-95 transition-all"
        >
          [ QUEUE AGAIN ]
        </button>
        <button
          onClick={onBack}
          className="flex-1 py-3 term-border text-sm font-mono tracking-widest text-[var(--c-secondary)] hover:bg-[color-mix(in_srgb,var(--c-primary)_5%,transparent)] active:scale-95 transition-all"
        >
          [ BACK ]
        </button>
      </div>
    </div>
  );
}
