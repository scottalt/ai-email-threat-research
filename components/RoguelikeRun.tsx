'use client';

import { OfficeFeed } from './Office';
import { useContext, useCallback, useEffect, useRef, useState } from 'react';
import { RoguelikeHUD } from './RoguelikeHUD';
import { RoguelikePerkShop } from './RoguelikePerkShop';
import { RoguelikeResult } from './RoguelikeResult';
import { RoguelikeUpgrades } from './RoguelikeUpgrades';
import { RoguelikeFeedback } from './RoguelikeFeedback';
import { RoguelikeWager } from './RoguelikeWager';
import { RoguelikeFloorIntro } from './RoguelikeFloorIntro';
import { Incident } from './Deadlock';
import { RoguelikeCardDisplay } from './RoguelikeCardDisplay';
import type { UpgradeId } from '@/lib/roguelike-upgrades';
import { useSigint } from '@/lib/SigintContext';
import { useSoundEnabled } from '@/lib/useSoundEnabled';
import { playCorrect, playWrong, playFloorClear, playLifeLost } from '@/lib/sounds';
import { getTimerDuration } from '@/lib/roguelike-gimmicks';
import { BOSS_BONUS, BREACH_BONUS, SWEEP_REWARD, GIMMICK_DEFS, canWager, ROGUELIKE_FLOORS } from '@/lib/roguelike';
import type { GimmickId, PerkId, CardModifier } from '@/lib/roguelike';

// ── Types ─────────────────────────────────────────────────────────────────────

interface SafeCard {
  evidence?: { prompt: string; options: string[] };
  _idx: number;
  type: string;
  from: string;
  subject?: string;
  body: string;
  authStatus?: string;
}

interface RoguelikeCardAssignment {
  cardId: string;
  modifiers: CardModifier[];
}

interface FeedbackData {
  sweepResult?: 'won' | 'missed' | null;
  wagerDelta: number;
  correct: boolean;
  isPhishing: boolean;
  explanation: string;
  technique: string;
  cardScore: number;
  lives: number;
  intel: number;
  score: number;
  streak: number;
  status: 'active' | 'dead' | 'completed';
  floorCleared: boolean;
  floorsCleared: number;
  modifiers: CardModifier[];
}

interface ResultData {
  finalScore: number;
  clearanceEarned: number;
  floorsCleared: number;
  deaths: number;
  bestStreak: number;
  cardsAnswered: number;
  cardsCorrect: number;
  operationName: string;
  newAchievements?: string[];
  xpEarned?: number;
  techniqueBreakdown?: { technique: string; seen: number; caught: number; missed: number }[];
}

type Phase = 'lobby' | 'loading' | 'floor' | 'feedback' | 'shop' | 'result' | 'floor-intro' | 'wager' | 'upgrades' | 'paused-prompt' | 'floor-clear';

interface Props {
  onBack: () => void;
  onPlayAgain: () => void;
}

// ── Timer constants ──
const TIMED_MODIFIER_DURATION = 12000;
const SLOW_TIME_BONUS = 5000;

// ── Component ─────────────────────────────────────────────────────────────────

export function RoguelikeRun({ onBack, onPlayAgain }: Props) {
  const office = useContext(OfficeFeed);
  const { triggerSigint, triggerCustom } = useSigint();
  const { soundEnabled } = useSoundEnabled();

  // ── Phase & run identity ──
  const [phase, setPhase] = useState<Phase>('lobby');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [runId, setRunId] = useState<string | null>(null);
  const [operationName, setOperationName] = useState('');

  // ── Run state ──
  const [floor, setFloor] = useState(0);
  const [totalFloors, setTotalFloors] = useState(ROGUELIKE_FLOORS);
  const [gimmick, setGimmick] = useState<GimmickId | null>(null);
  const [secondaryGimmick, setSecondaryGimmick] = useState<GimmickId | null>(null);
  const [gimmicks, setGimmicks] = useState<(GimmickId | null)[]>([]);
  const [lives, setLives] = useState(3);
  const [livesMax, setLivesMax] = useState(3);
  const [intel, setIntel] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [deaths, setDeaths] = useState(0);
  const [perks, setPerks] = useState<PerkId[]>([]);

  // ── Upgrade state ──
  const [ownedUpgrades, setOwnedUpgrades] = useState<UpgradeId[]>([]);
  const [upgradeClearance, setUpgradeClearance] = useState(0);
  const [upgradeReturnPhase, setUpgradeReturnPhase] = useState<Phase>('loading');

  // ── Floor card state ──
  const [cards, setCards] = useState<SafeCard[]>([]);
  const [assignments, setAssignments] = useState<RoguelikeCardAssignment[]>([]);
  const [cardIndex, setCardIndex] = useState(0);

  // ── Shop state ──
  const [evidence, setEvidence] = useState<string | null>(null);
  const [breach, setBreach] = useState(false);
  const [sweepResult, setSweepResult] = useState<'won' | 'missed' | null>(null);
  const [shopPerks, setShopPerks] = useState<PerkId[]>([]);
  const [shopSynergies, setShopSynergies] = useState<Record<string, { name: string; description: string }>>({});
  const [nextGimmick, setNextGimmick] = useState<GimmickId | null>(null);

  // ── Result / feedback ──
  const [resultData, setResultData] = useState<ResultData | null>(null);
  const [feedbackData, setFeedbackData] = useState<FeedbackData | null>(null);

  // ── Gimmick-specific state ──
  const [wrongShake, setWrongShake] = useState(false);
  const [pendingAnswer, setPendingAnswer] = useState<'legit' | 'phishing' | null>(null);
  const [wagerResult, setWagerResult] = useState<{ won: boolean; amount: number } | null>(null);
  const [inspectedFields, setInspectedFields] = useState<Set<string>>(new Set());
  const [freeInspections, setFreeInspections] = useState(0);
  const [floorIntroGimmick, setFloorIntroGimmick] = useState<GimmickId | null>(null);

  // ── Resume state ──
  const [isResumed, setIsResumed] = useState(false);

  // ── Paused run prompt state ──
  const [pausedRunInfo, setPausedRunInfo] = useState<{
    runId: string; operationName: string; score: number;
    floorReached: number; floorsCleared: number; livesRemaining: number;
  } | null>(null);
  const [pauseLoading, setPauseLoading] = useState(false);

  // ── Timer state ──
  const [timerActive, setTimerActive] = useState(false);
  const [timerDurationMs, setTimerDurationMs] = useState(0);
  const [timerProgress, setTimerProgress] = useState(1); // 1 = full, 0 = expired
  const timerStartRef = useRef(0);
  const timerRafRef = useRef<number>(0);

  // ── Toast state ──
  const [toast, setToast] = useState<string | null>(null);
  const [toastKey, setToastKey] = useState(0);
  const toastTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Reactive handler dialogue state ──
  const [missedPhishingStreak, setMissedPhishingStreak] = useState(0);
  const [falsePositiveStreak, setFalsePositiveStreak] = useState(0);
  const [fastAnswerStreak, setFastAnswerStreak] = useState(0);
  const lastReactiveCard = useRef(-1);

  function showToast(msg: string) {
    if (toastTimeout.current) clearTimeout(toastTimeout.current);
    setToast(msg);
    setToastKey((k) => k + 1);
    toastTimeout.current = setTimeout(() => setToast(null), 2000);
  }

  // ── Shop SIGINT line state ──
  const [shopSigintLine, setShopSigintLine] = useState<string>('');

  // ── Timeout refs for cleanup ──
  const feedbackTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const floorIntroTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [retryStep, setRetryStep] = useState<'shop' | 'finish' | null>(null);
  const floorClearAdvancingRef = useRef(false);

  // ── Refs ──
  const renderTimestamp = useRef(Date.now());
  const sigintFired = useRef(false);
  const answering = useRef(false);

  // ── SIGINT on mount ──
  useEffect(() => {
    if (sigintFired.current) return;
    sigintFired.current = true;
    triggerSigint('first_roguelike');
  }, [triggerSigint]);

  // ── Fetch upgrades on mount so lobby button shows clearance ──
  useEffect(() => {
    fetch('/api/roguelike/upgrades')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data) {
          setOwnedUpgrades(data.upgrades ?? []);
          setUpgradeClearance(data.clearance ?? 0);
        }
      })
      .catch(() => {});
  }, []);

  // ── Cleanup timeouts on unmount ──
  useEffect(() => {
    return () => {
      if (feedbackTimeoutRef.current) clearTimeout(feedbackTimeoutRef.current);
      if (shakeTimeoutRef.current) clearTimeout(shakeTimeoutRef.current);
      if (toastTimeout.current) clearTimeout(toastTimeout.current);
      if (floorIntroTimeoutRef.current) clearTimeout(floorIntroTimeoutRef.current);
    };
  }, []);

  // Auto-dismiss floor clear after 1.5s
  useEffect(() => {
    if (phase !== 'floor-clear' || !runId) return;
    const timer = setTimeout(() => {
      if (floorClearAdvancingRef.current) return;
      floorClearAdvancingRef.current = true;
      // Final floor — finalize instead of going to shop
      if (floor + 1 >= totalFloors) {
        advanceToNextFloor(runId);
      } else {
        loadShop(runId);
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [phase, runId, floor, totalFloors]);

  // ── Compute effective timer duration for current card ──
  const getEffectiveTimerMs = useCallback((): number | null => {
    const currentAssignment = assignments[cardIndex] ?? null;
    if (currentAssignment?.cardId === `incident-${floor}`) return null;
    const currentModifiers: CardModifier[] = currentAssignment?.modifiers ?? [];

    // UNDER_PRESSURE gimmick timer (primary or secondary)
    const primaryTimer = getTimerDuration(gimmick, floor);
    const secondaryTimer = getTimerDuration(secondaryGimmick, floor);
    // TIMED modifier timer
    const hasTimedModifier = currentModifiers.includes('TIMED');

    // Pick the timer source (primary gimmick takes precedence, then secondary, then modifier)
    let baseMs: number | null = null;
    if (primaryTimer !== null) {
      baseMs = primaryTimer;
    } else if (secondaryTimer !== null) {
      baseMs = secondaryTimer;
    } else if (hasTimedModifier) {
      baseMs = TIMED_MODIFIER_DURATION;
    }

    if (baseMs === null) return null;

    // SLOW_TIME perk adds +5000ms
    if (perks.includes('SLOW_TIME')) {
      baseMs += SLOW_TIME_BONUS;
    }

    return baseMs;
  }, [assignments, cardIndex, gimmick, secondaryGimmick, floor, perks]);

  // ── Start the run (only when player clicks START from lobby) ──
  useEffect(() => {
    if (phase !== 'loading') return;
    let cancelled = false;

    async function startRun() {
      try {
        const res = await fetch('/api/roguelike/start', { method: 'POST' });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? `HTTP ${res.status}`);
        }
        const data = await res.json();
        if (cancelled) return;

        // Server found a paused run — prompt user to resume or abandon
        if (data.pausedRun) {
          setPausedRunInfo(data.pausedRun);
          setPhase('paused-prompt');
          return;
        }

        setRunId(data.runId);
        setOperationName(data.operationName);
        setBreach(false);
        setFloor(data.currentFloor);
        setTotalFloors(data.totalFloors);
        setLives(data.lives);
        setLivesMax(data.maxLives);
        setIntel(data.intel);
        setScore(data.score);
        setGimmick(data.gimmick ?? null);
        setSecondaryGimmick(data.secondaryGimmick ?? null);
        setGimmicks([data.gimmick ?? null]);
        setEvidence(null);
        setCards(data.cards ?? []);
        setAssignments(data.assignments ?? []);
        setCardIndex(0);
        if (data.freeInspections) setFreeInspections(data.freeInspections);
        renderTimestamp.current = Date.now();

        // Show floor intro
        setFloorIntroGimmick(data.gimmick ?? null);
        setPhase('floor-intro');
      } catch (err) {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : 'Failed to start run');
      }
    }

    startRun();
    return () => { cancelled = true; };
  }, [phase]);

  // Floor intro requires tap to proceed (no auto-dismiss)

  // ── Reset renderTimestamp each time cardIndex changes ──
  useEffect(() => {
    renderTimestamp.current = Date.now();
  }, [cardIndex]);

  // ── Timer management — start/stop on card change or phase change ──
  useEffect(() => {
    // Clean up any existing timer
    if (timerRafRef.current) {
      cancelAnimationFrame(timerRafRef.current);
      timerRafRef.current = 0;
    }

    if (phase !== 'floor') {
      setTimerActive(false);
      return;
    }

    const effectiveMs = getEffectiveTimerMs();
    if (effectiveMs === null) {
      setTimerActive(false);
      return;
    }

    setTimerDurationMs(effectiveMs);
    setTimerActive(true);
    setTimerProgress(1);
    timerStartRef.current = Date.now();

    function tick() {
      const elapsed = Date.now() - timerStartRef.current;
      const remaining = 1 - elapsed / effectiveMs!;
      if (remaining <= 0) {
        setTimerProgress(0);
        setTimerActive(false);
        return;
      }
      setTimerProgress(remaining);
      timerRafRef.current = requestAnimationFrame(tick);
    }

    timerRafRef.current = requestAnimationFrame(tick);

    return () => {
      if (timerRafRef.current) {
        cancelAnimationFrame(timerRafRef.current);
        timerRafRef.current = 0;
      }
    };
  }, [phase, cardIndex, getEffectiveTimerMs]);

  // ── Timer expiry — auto-submit wrong answer ──
  useEffect(() => {
    if (getEffectiveTimerMs() !== null && !timerActive && timerProgress <= 0 && phase === 'floor' && timerDurationMs > 0) {
      // Timer expired — force wrong answer
      handleAnswer('legit', true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timerActive, timerProgress, phase]);

  // ── Derived: current card & modifiers ──
  const currentCard = cards[cardIndex] ?? null;
  const currentAssignment = assignments[cardIndex] ?? null;
  const currentModifiers: CardModifier[] = currentAssignment?.modifiers ?? [];

  // ── BLACKOUT gimmick — determine what to redact per card ──
  const isBlackout = gimmick === 'BLACKOUT';
  const blackoutRedactSender = isBlackout && cardIndex % 2 === 0;
  const blackoutRedactSubject = isBlackout && cardIndex % 2 !== 0;

  // ── CONFIDENCE gimmick / HIGH_ROLLER upgrade (wager from floor 2+) ──
  const isConfidence = canWager(gimmick, floor, ownedUpgrades);

  // ── Finalize run (PATCH) ──
  async function finalizeRun(id: string): Promise<ResultData | null> {
    try {
      const res = await fetch(`/api/roguelike/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        console.error(`[RoguelikeRun] Finalize failed: HTTP ${res.status}`, body);
        return null;
      }
      return await res.json();
    } catch (err) {
      console.error('[RoguelikeRun] Finalize failed:', err);
      return null;
    }
  }

  // ── Handle answer ──
  async function handleAnswer(userAnswer: 'legit' | 'phishing', timerExpired = false, wager = 0) {
    if (!runId || !currentCard || answering.current) return;
    answering.current = true;

    // Stop timer
    if (timerRafRef.current) {
      cancelAnimationFrame(timerRafRef.current);
      timerRafRef.current = 0;
    }
    setTimerActive(false);

    const timeFromRenderMs = Date.now() - renderTimestamp.current;

    // If CONFIDENCE gimmick and not a timer expiry, show wager UI first
    if (isConfidence && !timerExpired && phase !== 'wager') {
      setPendingAnswer(userAnswer);
      setWagerResult(null);
      setPhase('wager');
      answering.current = false;
      return;
    }

    // Build the request body
    const bodyPayload: Record<string, unknown> = {
      cardIndex,
      userAnswer: timerExpired ? 'legit' : userAnswer, // timer expired = forced wrong-ish
      timeFromRenderMs,
    };

    if (currentCard.evidence && evidence) bodyPayload.evidence = evidence;

    // Include wager if in confidence mode
    if (isConfidence && wager > 0) {
      bodyPayload.wager = wager;
    }

    try {
      const res = await fetch(`/api/roguelike/${runId}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        console.error(`[RoguelikeRun] Answer failed: HTTP ${res.status}`, body);
        // Detect expired run and show a clear message instead of generic retry
        if (res.status === 404 && typeof body.error === 'string' && body.error.includes('expired')) {
          setLoadError('Run expired. Sessions last 1 hour. Start a new run.');
          setPhase('loading');
        } else {
          showToast(body.error ?? 'Answer failed. Try again.');
        }
        answering.current = false;
        return;
      }

      const data: FeedbackData = await res.json();

      // Update tracked state
      setLives(data.lives);
      setIntel(data.intel);
      setScore(data.score);
      setStreak(data.streak);

      // Track deaths + shake effect
      if (!data.correct) {
        const liveLost = data.lives < lives;
        if (liveLost) setDeaths((d) => d + 1);
        setWrongShake(true);
        shakeTimeoutRef.current = setTimeout(() => setWrongShake(false), 700);
      }

      setWagerResult(data.wagerDelta
        ? { won: data.wagerDelta > 0, amount: Math.abs(data.wagerDelta) }
        : null);

      // Sounds
      if (soundEnabled) {
        if (data.correct) {
          playCorrect();
          if (data.floorCleared) playFloorClear();
        } else {
          playWrong();
          if (data.lives < lives) playLifeLost();
        }
      }

      // ── Reactive handler dialogue ──
      const REACTIVE_LINES = {
        clutch: [
          "Nerves of steel. Barely.",
          "One life and still standing. Impressive.",
          "That was too close. But you made it.",
        ],
        floorPerfect: [
          "Clean sweep. That's how it's done.",
          "Flawless floor. Don't let it go to your head.",
          "Perfect reads. Every single one.",
        ],
        hotStreak: [
          "Sharp. Keep that up.",
          "You're locked in. I can tell.",
          "Razor sharp. Don't get cocky.",
        ],
        overconfidence: [
          "Confidence without accuracy is a liability.",
          "That was a CERTAIN? Recalibrate.",
          "Overconfidence kills operations. Literally.",
        ],
        missingPhishing: [
          "You're letting threats through. Slow down.",
          "Three slipped past. Tighten the filter.",
          "Threats are getting through. Reassess.",
        ],
        falsePositives: [
          "Not everything's a threat. You're jumping at shadows.",
          "Ease up. Real analysts don't flag everything.",
          "Too many false alarms. Trust the signals.",
        ],
        speedDemon: [
          "Fast hands. Hope the brain's keeping up.",
          "Speed's good. Accuracy's better.",
          "Slow down. This isn't a race.",
        ],
        floorClear: [
          "Floor cleared. Requisition incoming.",
          "Sector clear. Moving up.",
          "Good work. Resupply ahead.",
        ],
        lastLife: [
          "One more slip and we're dark.",
          "Final life. Every call matters now.",
          "Critical status. Focus.",
        ],
        lifeLost: [
          "Shake it off. Stay focused.",
          "That one was tricky. Regroup.",
          "Damage taken. Keep moving.",
        ],
      } as const;

      const pickLine = (pool: readonly string[]) =>
        pool[Math.floor(Math.random() * pool.length)];

      // Update reactive tracking
      if (!data.correct && data.isPhishing) {
        setMissedPhishingStreak((s) => s + 1);
        setFalsePositiveStreak(0);
      } else if (!data.correct && !data.isPhishing) {
        setFalsePositiveStreak((s) => s + 1);
        setMissedPhishingStreak(0);
      } else {
        setMissedPhishingStreak(0);
        setFalsePositiveStreak(0);
      }
      if (timeFromRenderMs < 3000) {
        setFastAnswerStreak((s) => s + 1);
      } else {
        setFastAnswerStreak(0);
      }

      // Fire reactive handler lines (priority order, cooldown of 3 cards)
      const canFire = cardIndex - lastReactiveCard.current >= 3 || lastReactiveCard.current === -1;
      let firedReactive = false;

      if (canFire) {
        // Priority 1: Clutch (correct at 1 life)
        if (!firedReactive && data.correct && data.lives === 1) {
          triggerCustom([pickLine(REACTIVE_LINES.clutch)], 'COPY');
          lastReactiveCard.current = cardIndex;
          firedReactive = true;
        }

        // Priority 2: Floor perfect
        if (!firedReactive && data.floorCleared && data.correct && data.streak >= 5) {
          triggerCustom([pickLine(REACTIVE_LINES.floorPerfect)], 'COPY');
          lastReactiveCard.current = cardIndex;
          firedReactive = true;
        }

        // Priority 3: Hot streak (5+)
        if (!firedReactive && data.correct && data.streak >= 5) {
          triggerCustom([pickLine(REACTIVE_LINES.hotStreak)], 'COPY');
          lastReactiveCard.current = cardIndex;
          firedReactive = true;
        }

        // Priority 4: Overconfidence (high wager on wrong answer)
        if (!firedReactive && !data.correct && data.wagerDelta <= -15) {
          triggerCustom([pickLine(REACTIVE_LINES.overconfidence)], 'COPY');
          lastReactiveCard.current = cardIndex;
          firedReactive = true;
        }

        // Priority 5: Missing phishing (3+ in a row)
        if (!firedReactive && missedPhishingStreak >= 2 && !data.correct && data.isPhishing) {
          triggerCustom([pickLine(REACTIVE_LINES.missingPhishing)], 'COPY');
          lastReactiveCard.current = cardIndex;
          firedReactive = true;
        }

        // Priority 6: False positives (3+ in a row)
        if (!firedReactive && falsePositiveStreak >= 2 && !data.correct && !data.isPhishing) {
          triggerCustom([pickLine(REACTIVE_LINES.falsePositives)], 'COPY');
          lastReactiveCard.current = cardIndex;
          firedReactive = true;
        }

        // Priority 7: Speed demon (3+ fast answers)
        if (!firedReactive && fastAnswerStreak >= 3) {
          triggerCustom([pickLine(REACTIVE_LINES.speedDemon)], 'COPY');
          lastReactiveCard.current = cardIndex;
          firedReactive = true;
        }
      }

      // Fallback toasts (always eligible, not subject to cooldown)
      if (!firedReactive) {
        if (data.floorCleared) {
          triggerCustom([pickLine(REACTIVE_LINES.floorClear)], 'COPY');
        } else if (!data.correct) {
          const liveLost = data.lives < lives;
          if (liveLost) {
            if (data.lives === 1) {
              triggerCustom([pickLine(REACTIVE_LINES.lastLife)], 'COPY');
            } else {
              triggerCustom([pickLine(REACTIVE_LINES.lifeLost)], 'COPY');
            }
          }
        }
      }

      setSweepResult(data.sweepResult ?? null);
      setEvidence(null);
      setFeedbackData(data);
      setPendingAnswer(null);
      setPhase('feedback');
      // Player must tap CONTINUE to advance (matches main game pattern)

    } catch (err) {
      console.error('[RoguelikeRun] Answer failed:', err);
      showToast('Answer could not be confirmed. Please try again.');
      answering.current = false;
    }
  }

  // ── Continue after feedback (manual tap, matches main game) ──
  async function handleContinue() {
    if (!runId || !feedbackData) return;

    const data = feedbackData;
    setFeedbackData(null);
    setWagerResult(null);
    answering.current = false;

    if (data.status === 'dead') {
      const result = await finalizeRun(runId);
      setResultData(result);
      setPhase('result');
      return;
    }

    if (data.floorCleared) {
      floorClearAdvancingRef.current = false;
      setPhase('floor-clear');
      return;
    }

    // Next card — reset inspection state
    setInspectedFields(new Set());
    setCardIndex((i) => i + 1);
    setPhase('floor');
  }

  // ── Submit wager ──
  function handleWagerConfirm(amount: number) {
    if (!pendingAnswer) return;
    handleAnswer(pendingAnswer, false, amount);
  }

  function handleWagerSkip() {
    if (!pendingAnswer) return;
    handleAnswer(pendingAnswer, false, 0);
  }

  // ── Handle inspect (INVESTIGATION gimmick) — server-side deduction ──
  async function handleInspect(field: string) {
    if (!runId) return;
    try {
      const res = await fetch(`/api/roguelike/${runId}/inspect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ field }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        showToast(body.error ?? 'Inspect failed');
        return;
      }
      const data = await res.json();
      setIntel(data.intel);
      setFreeInspections(data.freeInspections ?? 0);
      setInspectedFields((prev) => new Set(prev).add(field));
      // Store authStatus on the current card in local state
      setCards((prev) =>
        prev.map((c, i) =>
          i === cardIndex ? { ...c, authStatus: data.authStatus } : c,
        ),
      );
    } catch {
      showToast('Inspect failed');
    }
  }

  // ── Upgrade panel ──
  async function fetchUpgrades() {
    try {
      const res = await fetch('/api/roguelike/upgrades');
      if (!res.ok) return;
      const data = await res.json();
      setOwnedUpgrades(data.upgrades ?? []);
      setUpgradeClearance(data.clearance ?? 0);
    } catch {
      // Silently fail — upgrades are optional
    }
  }

  function openUpgrades(returnPhase: Phase) {
    setUpgradeReturnPhase(returnPhase);
    fetchUpgrades();
    setPhase('upgrades');
  }

  async function handleUpgradePurchase(id: UpgradeId) {
    const res = await fetch('/api/roguelike/upgrades', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ upgradeId: id }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error ?? 'Purchase failed');
    }
    const data = await res.json();
    setOwnedUpgrades(data.upgrades ?? []);
    setUpgradeClearance(data.clearance ?? 0);
  }

  // ── Shop SIGINT quips ──
  const SHOP_QUIPS = [
    "Choose wisely. Intel doesn't grow on trees.",
    "Every edge counts in there.",
    "I'd take the defensive option, but that's just me.",
    "Your call, operative.",
    "Spend smart. The next floor won't be easy.",
  ] as const;

  // ── Load shop ──
  async function loadShop(id: string) {
    try {
      const res = await fetch(`/api/roguelike/${id}/shop`);
      if (!res.ok) throw new Error('Shop unavailable');
      const data = await res.json();
      // API returns full perk def objects; extract IDs for the shop component
      const offeringIds = (data.offerings ?? []).map((p: { id: string } | string) =>
        typeof p === 'string' ? p : p.id
      ) as PerkId[];
      setShopPerks(offeringIds);

      // Extract synergy data keyed by perk ID
      const synergies: Record<string, { name: string; description: string }> = {};
      for (const p of data.offerings ?? []) {
        if (typeof p === 'object' && p.synergy) {
          synergies[p.id] = p.synergy;
        }
      }
      setShopSynergies(synergies);
      setIntel(data.intel);
      setLives(data.lives);

      // Use server-provided nextGimmick (only set if player has SIGNAL_INTERCEPT)
      const nextGimmickId: GimmickId | null = data.nextGimmick ?? null;
      setNextGimmick(nextGimmickId);

      if (nextGimmickId) {
        const gimmickDef = GIMMICK_DEFS[nextGimmickId];
        const INTEL_LINES = [
          `Intel suggests the next floor is ${gimmickDef.label}. Prepare accordingly.`,
          `Heads up — ${gimmickDef.label} protocols detected ahead.`,
          `Next batch: ${gimmickDef.label}. Adjust your strategy.`,
        ];
        setShopSigintLine(INTEL_LINES[Math.floor(Math.random() * INTEL_LINES.length)]);
      } else {
        setShopSigintLine(SHOP_QUIPS[Math.floor(Math.random() * SHOP_QUIPS.length)]);
      }

      setPhase('shop');
    } catch (err) {
      console.error('[RoguelikeRun] Shop load failed:', err);
      setRetryStep('shop');
    }
  }

  // ── Buy perk ──
  async function handleBuyPerk(perkId: PerkId) {
    if (!runId) return;
    const res = await fetch(`/api/roguelike/${runId}/shop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ perkId }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      console.error(`[RoguelikeRun] Buy perk failed: HTTP ${res.status}`, body);
      throw new Error(body.error ?? 'Purchase failed');
    }
    const data = await res.json();
    setIntel(data.intel);
    setLives(data.lives);
    setPerks(data.perks ?? []);
  }

  // ── Skip shop / advance to next floor ──
  async function handleSkipShop(sweep: boolean, risk: boolean) {
    if (!runId) return;
    await advanceToNextFloor(runId, sweep, risk);
  }

  // ── Pause mission ──
  async function handlePause() {
    if (!runId) return;
    setPauseLoading(true);
    try {
      const res = await fetch(`/api/roguelike/${runId}/pause`, { method: 'POST' });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        showToast(body.error ?? 'Failed to pause');
        return;
      }
      onBack();
    } catch {
      showToast('Failed to pause');
    } finally {
      setPauseLoading(false);
    }
  }

  // ── Resume a paused run ──
  async function handleResume() {
    if (!pausedRunInfo) return;
    setPauseLoading(true);
    try {
      const res = await fetch(`/api/roguelike/${pausedRunInfo.runId}/resume`, { method: 'POST' });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Failed to resume');
      }
      const data = await res.json();

      // Restore run state
      setRunId(data.runId);
      setOperationName(data.operationName);
      setFloor(data.currentFloor);
      setTotalFloors(data.totalFloors);
      setLives(data.lives);
      setLivesMax(data.maxLives);
      setIntel(data.intel);
      setScore(data.score);
      setStreak(data.streak ?? 0);
      setDeaths(data.deaths ?? 0);
      setPerks(data.perks ?? []);
      if (data.freeInspections) setFreeInspections(data.freeInspections);
      if (data.activeUpgrades) setOwnedUpgrades(data.activeUpgrades as UpgradeId[]);
      setPausedRunInfo(null);
      setSecondaryGimmick(null); // resumed runs go to shop, secondary set on next floor advance
      setIsResumed(true);

      // Player paused at the shop — take them back there
      await loadShop(data.runId);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to resume');
      setPhase('loading'); // show error with retry
    } finally {
      setPauseLoading(false);
    }
  }

  // ── Abandon a paused run and start fresh ──
  async function handleAbandonPaused() {
    if (!pausedRunInfo) return;
    setPauseLoading(true);
    try {
      await fetch(`/api/roguelike/${pausedRunInfo.runId}`, { method: 'DELETE' });
      setPausedRunInfo(null);
      setPhase('loading'); // triggers startRun again
    } catch {
      showToast('Failed to abandon run');
    } finally {
      setPauseLoading(false);
    }
  }

  // ── POST next-floor and either start next floor or finalize ──
  async function advanceToNextFloor(id: string, sweep = false, risk = false) {
    try {
      const res = await fetch(`/api/roguelike/${id}/next-floor?route=${risk ? 'breach' : 'patrol'}${sweep ? '&contract=sweep' : ''}`, { method: 'POST' });
      if (!res.ok) throw new Error('Floor unavailable');

      const data = await res.json();

      if (data.runComplete) {
        const result = await finalizeRun(id);
        setResultData(result);
        setPhase('result');
        return;
      }

      setBreach(!!data.breachRoute);
      // Load next floor data
      setFloor(data.currentFloor);
      setGimmick(data.gimmick ?? null);
      setSecondaryGimmick(data.secondaryGimmick ?? null);
      setGimmicks((prev) => {
        const updated = [...prev];
        if (data.currentFloor !== undefined && data.gimmick !== undefined) {
          updated[data.currentFloor] = data.gimmick ?? null;
        }
        return updated;
      });
      setCards(data.cards ?? []);
      setAssignments(data.assignments ?? []);
      setCardIndex(0);
      setInspectedFields(new Set());
      if (data.lives !== undefined) setLives(data.lives);
      if (data.intel !== undefined) setIntel(data.intel);
      if (data.score !== undefined) setScore(data.score);

      setNextGimmick(null);

      // Show floor intro
      setFloorIntroGimmick(data.gimmick ?? null);
      setPhase('floor-intro');
    } catch (err) {
      if (phase === 'shop') throw err;
      setRetryStep('finish');
    }
  }

  // ── Timer color based on progress ──
  function getTimerColor(progress: number): string {
    if (progress > 0.5) return '#00ff41';
    if (progress > 0.25) return '#ffaa00';
    return '#ff3333';
  }

  // ── Render: upgrades panel ──
  if (retryStep && runId) {
    return <div className="flex flex-col items-center gap-4 p-6 font-mono">
      <p role="alert">{retryStep === 'shop' ? 'Could not open the shop.' : 'Could not confirm the final floor.'} Check your connection and retry.</p>
      <button className="term-border p-3" onClick={() => {
        setRetryStep(null);
        if (retryStep === 'shop') void loadShop(runId);
        else void advanceToNextFloor(runId);
      }}>Retry connection</button>
      <button onClick={onBack}>Back to terminal</button>
    </div>;
  }
  if (phase === 'upgrades') {
    return (
      <RoguelikeUpgrades
        upgrades={ownedUpgrades}
        clearance={upgradeClearance}
        onPurchase={handleUpgradePurchase}
        onClose={() => setPhase(upgradeReturnPhase)}
      />
    );
  }

  // ── Render: mission lobby (player sees this first, clicks START to begin) ──
  if (phase === 'lobby') {
    return (
      <div data-survival="" className="flex flex-col items-center justify-center gap-6 p-8 font-mono min-h-[360px] anim-fade-in-up">
        {/* Operation header */}
        <div className="text-center space-y-1">
          <p className="text-xs text-[var(--c-muted)] tracking-widest">DEADLOCK</p>
          <p className="text-lg font-bold tracking-wider" style={{ color: '#ff3333', textShadow: '0 0 8px rgba(255,51,51,0.3)' }}>
            ROGUELIKE SURVIVAL
          </p>
          {office && <p>Identify suspicious mail to climb the tower. Spend intel on perks between floors and survive the boss.</p>}
        </div>

        {/* Tower visualization */}
        <div data-tower="" className="flex flex-col items-center gap-1 w-40">
          {Array.from({ length: ROGUELIKE_FLOORS }, (_, i) => ROGUELIKE_FLOORS - 1 - i).map((floorIdx) => (
            <div
              key={floorIdx}
              className="w-full term-border px-3 py-2 text-center"
              style={{
                opacity: 1 - floorIdx * 0.15,
                borderColor: floorIdx === ROGUELIKE_FLOORS - 1 ? 'rgba(255,51,51,0.4)' : 'color-mix(in srgb, var(--c-primary) 40%, transparent)',
              }}
            >
              <span className="text-xs tracking-widest" style={{ color: floorIdx === ROGUELIKE_FLOORS - 1 ? '#ff3333' : 'var(--c-secondary)' }}>
                {floorIdx === ROGUELIKE_FLOORS - 1 ? '⚠ FLOOR ' + (floorIdx + 1) + ' — BOSS' : 'FLOOR ' + (floorIdx + 1)}
              </span>
            </div>
          ))}
        </div>

        {/* Lives indicator */}
        {(() => {
          const lobbyLives = ownedUpgrades.includes('THICK_SKIN') ? 4 : 3;
          return (
            <div className="text-sm tracking-widest" style={{ color: '#ff3333' }}>
              {'♥'.repeat(lobbyLives)} {lobbyLives} LIVES
            </div>
          );
        })()}

        {/* START button */}
        <button
          data-launch="" onClick={() => setPhase('loading')}
          className="w-full max-w-xs py-4 term-border-bright font-bold tracking-widest text-sm active:scale-95 transition-all hover:bg-[color-mix(in_srgb,var(--c-primary)_8%,transparent)]"
          style={{ color: '#ff3333', borderColor: 'rgba(255,51,51,0.5)', textShadow: '0 0 6px rgba(255,51,51,0.3)' }}
        >
          [ START OPERATION ]
        </button>

        {/* Upgrades button */}
        <button
          onClick={() => openUpgrades('lobby')}
          className="py-2 px-4 term-border text-sm tracking-widest active:scale-95 transition-all"
          style={{ color: '#00d4ff', borderColor: 'rgba(0,212,255,0.35)' }}
        >
          [ UPGRADES ]
          {upgradeClearance > 0 && (
            <span className="text-[var(--c-muted)] text-xs ml-2">{upgradeClearance} CLR</span>
          )}
        </button>

        {/* Back button */}
        <button
          onClick={onBack}
          className="text-xs text-[var(--c-muted)] hover:text-[var(--c-secondary)] tracking-widest transition-colors"
        >
          [ BACK ]
        </button>
      </div>
    );
  }

  // ── Render: loading (after START clicked, API in flight) ──
  if (phase === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center gap-6 p-8 font-mono min-h-[360px] anim-fade-in-up">
        {loadError ? (
          <>
            <p className="text-sm text-[#ff3333] tracking-wide">{loadError}</p>
            <button
              onClick={() => { setLoadError(null); setPhase('lobby'); setTimeout(() => setPhase('loading'), 100); }}
              className="py-2 px-6 term-border text-sm tracking-widest text-[var(--c-primary)] active:scale-95 transition-all"
            >
              [ RETRY ]
            </button>
            <button
              onClick={onBack}
              className="text-xs text-[var(--c-muted)] hover:text-[var(--c-secondary)] tracking-widest"
            >
              [ BACK ]
            </button>
          </>
        ) : (
          <p className="text-sm text-[var(--c-muted)] tracking-widest animate-pulse">
            INITIALIZING OPERATION...
          </p>
        )}
      </div>
    );
  }

  // ── Render: paused run prompt ──
  if (phase === 'paused-prompt' && pausedRunInfo) {
    return (
      <div className="flex flex-col items-center justify-center gap-5 p-8 font-mono min-h-[360px] anim-fade-in-up">
        <h2 className="text-lg font-bold tracking-widest" style={{ color: '#ff3333' }}>
          PAUSED OPERATION
        </h2>
        <div className="term-border p-4 space-y-2 text-sm w-full max-w-xs">
          <div className="text-center font-bold text-[var(--c-primary)] tracking-wider">
            {pausedRunInfo.operationName}
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--c-muted)]">SCORE</span>
            <span className="text-[var(--c-secondary)] tabular-nums">{pausedRunInfo.score.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--c-muted)]">FLOOR</span>
            <span className="text-[var(--c-secondary)] tabular-nums">{pausedRunInfo.floorsCleared} cleared</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--c-muted)]">LIVES</span>
            <span className="tabular-nums" style={{ color: '#ff3333' }}>
              {Array.from({ length: pausedRunInfo.livesRemaining }, (_, i) => (
                <span key={i}>♥</span>
              ))}
            </span>
          </div>
        </div>
        <button
          onClick={handleResume}
          disabled={pauseLoading}
          className="w-full max-w-xs py-3 px-6 term-border-bright text-sm tracking-widest text-[var(--c-primary)] font-bold active:scale-95 transition-all hover:bg-[color-mix(in_srgb,var(--c-primary)_8%,transparent)]"
        >
          {pauseLoading ? 'RESUMING...' : '[ RESUME MISSION ]'}
        </button>
        <button
          onClick={handleAbandonPaused}
          disabled={pauseLoading}
          className="w-full max-w-xs py-3 px-6 term-border text-sm tracking-widest text-[var(--c-muted)] hover:text-[#ff3333] active:scale-95 transition-all"
        >
          [ ABANDON — START NEW ]
        </button>
        <button
          onClick={onBack}
          className="text-xs text-[var(--c-muted)] hover:text-[var(--c-secondary)] tracking-widest"
        >
          [ BACK ]
        </button>
      </div>
    );
  }

  // ── Render: floor clear animation ──
  if (phase === 'floor-clear') {
    const handleFloorClearTap = () => {
      if (!runId || floorClearAdvancingRef.current) return;
      floorClearAdvancingRef.current = true;
      if (floor + 1 >= totalFloors) advanceToNextFloor(runId);
      else loadShop(runId);
    };
    return (
      <div
        onClick={handleFloorClearTap}
        style={{ touchAction: 'manipulation' }}
        className="flex flex-col items-center justify-center gap-4 p-8 font-mono min-h-[300px] cursor-pointer select-none"
      >
        <div className="anim-floor-intro text-center space-y-3">
          <p
            className="text-3xl font-black tracking-widest"
            style={{
              color: '#00ff41',
              textShadow: '0 0 12px #00ff41, 0 0 30px rgba(0,255,65,0.3)',
            }}
          >
            FLOOR {floor + 1} CLEARED
          </p>
          {sweepResult && <p className="text-sm text-[var(--c-secondary)]">
            {sweepResult === 'won' ? `CLEAN SWEEP · +${SWEEP_REWARD} INTEL` : 'CLEAN SWEEP · STAKE LOST'}
          </p>}
          <p className="text-sm text-[var(--c-secondary)] tabular-nums">
            SCORE: {score.toLocaleString()}
          </p>
        </div>
        <p className="text-[var(--c-muted)] text-xs mt-4 animate-pulse">TAP TO CONTINUE</p>
      </div>
    );
  }

  // ── Render: floor intro ──
  if (phase === 'floor-intro') {
    return (
      <RoguelikeFloorIntro
        breach={breach}
        floor={floor}
        gimmick={floorIntroGimmick}
        secondaryGimmick={secondaryGimmick}
        resumeOperationName={isResumed ? operationName : null}
        onSkip={() => {
          if (floorIntroTimeoutRef.current) clearTimeout(floorIntroTimeoutRef.current);
          setIsResumed(false);
          setPhase('floor');
        }}
      />
    );
  }

  // ── Render: result (fallback when resultData failed to load) ──
  if (phase === 'result' && !resultData) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-8 font-mono">
        <p className="text-sm text-[#ff3333] tracking-wide">Failed to load run results.</p>
        <button onClick={onPlayAgain} className="py-2 px-6 term-border text-sm tracking-widest text-[var(--c-primary)] active:scale-95 transition-all">
          [ PLAY AGAIN ]
        </button>
        <button onClick={onBack} className="text-xs text-[var(--c-muted)] hover:text-[var(--c-secondary)] tracking-widest">
          [ BACK ]
        </button>
      </div>
    );
  }

  // ── Render: result ──
  if (phase === 'result' && resultData) {
    const won = (resultData.floorsCleared ?? 0) >= totalFloors;
    return (
      <RoguelikeResult
        operationName={resultData.operationName || operationName}
        finalScore={resultData.finalScore}
        clearanceEarned={resultData.clearanceEarned}
        floorsCleared={resultData.floorsCleared}
        deaths={resultData.deaths}
        bestStreak={resultData.bestStreak}
        cardsAnswered={resultData.cardsAnswered}
        cardsCorrect={resultData.cardsCorrect}
        gimmicks={gimmicks}
        won={won}
        newAchievements={resultData.newAchievements}
        xpEarned={resultData.xpEarned}
        techniqueBreakdown={resultData.techniqueBreakdown}
        onPlayAgain={onPlayAgain}
        onBack={onBack}
      />
    );
  }

  // ── Render: shop ──
  if (phase === 'shop') {
    return (
      <RoguelikePerkShop
        perks={shopPerks}
        intel={intel}
        lives={lives}
        floor={floor}
        nextGimmick={nextGimmick}
        sigintLine={shopSigintLine}
        synergies={shopSynergies}
        onBuy={handleBuyPerk}
        onSkip={handleSkipShop}
        onPause={handlePause}
      />
    );
  }

  // ── Render: wager selection (CONFIDENCE gimmick) ──
  if (phase === 'wager' && pendingAnswer) {
    return (
      <div className="flex flex-col gap-4 w-full max-w-md mx-auto p-4 font-mono anim-fade-in-up">
        <RoguelikeHUD
          floor={floor}
          gimmick={gimmick}
          lives={lives}
          livesMax={livesMax}
          intel={intel}
          streak={streak}
          cardIndex={cardIndex}
          totalCards={cards.length}
          modifiers={currentModifiers}
          omniscience={ownedUpgrades.includes('OMNISCIENCE')}
          perks={perks}
        />

        <RoguelikeWager
          intel={intel}
          pendingAnswer={pendingAnswer}
          onWager={handleWagerConfirm}
          onSkip={handleWagerSkip}
        />

        {toast && <p role="alert">{toast}</p>}
        {/* Abort during wager */}
        <button
          onClick={onBack}
          aria-label="Abort mission and return to menu"
          className="text-xs text-[var(--c-muted)] hover:text-[var(--c-secondary)] tracking-widest text-center pt-1 transition-colors"
        >
          [ ABORT MISSION ]
        </button>
      </div>
    );
  }

  // ── Render: floor / feedback ──
  if (!currentCard) {
    return (
      <div className="flex items-center justify-center p-8 font-mono">
        <p className="text-sm text-[var(--c-muted)] tracking-widest animate-pulse">LOADING FLOOR...</p>
      </div>
    );
  }

  // Death-level shake is more dramatic
  const isDead = feedbackData?.status === 'dead';
  const shakeClass = wrongShake
    ? (isDead ? 'anim-death-shake' : 'anim-shake')
    : '';
  const redFlashClass = wrongShake ? 'anim-red-flash' : '';

  return (
    <div className={`flex flex-col w-full ${currentCard.evidence ? 'max-w-2xl gap-2 p-2' : 'max-w-md gap-4 p-4'} mx-auto font-mono anim-fade-in-up ${phase === 'floor' ? shakeClass : ''}`}>
      {/* HUD */}
      <RoguelikeHUD
        floor={floor}
        gimmick={gimmick}
        lives={lives}
        livesMax={livesMax}
        intel={intel}
        streak={streak}
        cardIndex={cardIndex}
        totalCards={cards.length}
        modifiers={currentModifiers}
        omniscience={ownedUpgrades.includes('OMNISCIENCE')}
        perks={perks}
      />

      {/* Feedback overlay */}
      {phase === 'feedback' && feedbackData && (
        <RoguelikeFeedback
          feedbackData={feedbackData}
          wagerResult={wagerResult}
          isDead={!!isDead}
          onContinue={handleContinue}
        />
      )}

      {/* Card display */}
      {phase === 'floor' && (
        <>
          {currentCard.evidence ? (
            <Incident title={currentCard.subject} body={currentCard.body} breach={breach}
              bonus={breach ? BREACH_BONUS : BOSS_BONUS} check={currentCard.evidence}
              pick={evidence} choose={setEvidence} />
          ) : (
          <RoguelikeCardDisplay
            card={currentCard}
            cardIndex={cardIndex}
            cards={cards}
            gimmick={gimmick}
            modifiers={currentModifiers}
            blackoutRedactSender={blackoutRedactSender}
            blackoutRedactSubject={blackoutRedactSubject}
            inspectedFields={inspectedFields}
            onInspect={handleInspect}
            intel={intel}
            freeInspections={freeInspections}
            timerProgress={timerActive && timerDurationMs > 0 ? timerProgress : null}
            timerColor={getTimerColor(timerProgress)}
            cardClassName={redFlashClass}
          />)}

          {/* Answer buttons — phishing left, legit right (matches main game) */}
          {(!currentCard.evidence || evidence !== null) && <div data-verdict="" className="flex gap-3">
            <button
              onClick={() => handleAnswer('phishing')}
              aria-label="Mark as phishing"
              className="flex-1 py-3 term-border text-sm tracking-widest hover:bg-[color-mix(in_srgb,#ff3333_8%,transparent)] active:scale-95 transition-all"
              style={{ color: '#ff3333', borderColor: 'rgba(255,51,51,0.5)' }}
            >
              [ PHISHING ]
            </button>
            <button
              onClick={() => handleAnswer('legit')}
              aria-label="Mark as legitimate"
              className="flex-1 py-3 term-border text-sm tracking-widest text-[var(--c-primary)] hover:bg-[color-mix(in_srgb,var(--c-primary)_8%,transparent)] active:scale-95 transition-all"
            >
              [ LEGIT ]
            </button>
          </div>}

          <p className="text-center text-xs text-[var(--c-muted)]">Brand names are used for realism only. No affiliation or endorsement.</p>

          {/* Back link */}
          <button
            onClick={onBack}
            aria-label="Abort mission and return to menu"
            className="text-xs text-[var(--c-muted)] hover:text-[var(--c-secondary)] tracking-widest text-center pt-1 transition-colors"
          >
            [ ABORT MISSION ]
          </button>
        </>
      )}

      {/* SIGINT mid-floor toast */}
      {toast && (
        <div
          key={toastKey}
          className="fixed top-4 left-1/2 -translate-x-1/2 px-4 py-2 bg-[var(--c-bg)] border text-[var(--c-secondary)] text-xs font-mono tracking-wide anim-toast z-50 max-w-xs text-center"
          style={{ borderColor: 'color-mix(in srgb, var(--c-primary) 40%, transparent)' }}
        >
          <span className="text-[var(--c-primary)]">SIGINT:</span> {toast}
        </div>
      )}
    </div>
  );
}
