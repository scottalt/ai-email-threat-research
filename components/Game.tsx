'use client';

import { OfficeFeed } from "./Office";
import { useContext, useState, useRef, useEffect, useLayoutEffect, Component, type ReactNode } from 'react';

class SummaryErrorBoundary extends Component<
  { onReset: () => void; children: ReactNode },
  { error: Error | null }
> {
  constructor(props: { onReset: () => void; children: ReactNode }) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error, info: { componentStack: string }) {
    console.error('[RoundSummary crash]', error, info.componentStack);
  }
  render() {
    if (this.state.error) {
      return (
        <div className="anim-fade-in-up w-full max-w-sm lg:max-w-lg px-4 flex flex-col gap-4">
          <div className="term-border bg-[var(--c-bg)] border-[rgba(255,51,51,0.3)] px-3 py-6 text-center space-y-2">
            <div className="text-[#ff3333] text-sm font-mono tracking-widest">SUMMARY_ERROR</div>
            <div className="text-[var(--c-dark)] text-sm font-mono">{this.state.error.message}</div>
          </div>
          <button
            onClick={() => { this.setState({ error: null }); this.props.onReset(); }}
            className="w-full py-4 term-border text-[var(--c-secondary)] font-mono font-bold tracking-widest text-sm hover:bg-[color-mix(in_srgb,var(--c-primary)_5%,transparent)] active:scale-95 transition-all"
          >
            [ BACK TO TERMINAL ]
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
import { GameCard } from './GameCard';
import { FeedbackCard } from './FeedbackCard';
import { RoundSummary } from './RoundSummary';
import { StartScreen } from './StartScreen';
import { ResearchIntro } from './ResearchIntro';
import { TutorialCard } from './TutorialCard';
import { Handler } from './Handler';
import { HANDLER_DIALOGUES, hasSeenMoment, markMomentSeen } from '@/lib/handler-dialogues';
import { H2HLobby } from './H2HLobby';
import { H2HQueue } from './H2HQueue';
import { H2HCountdown } from './H2HCountdown';
import { H2HMatch } from './H2HMatch';
import { H2HResult } from './H2HResult';
import { RoguelikeRun } from './RoguelikeRun';
import type { Card, DealCard, Answer, Confidence, RoundResult, GameMode, AnswerEvent, SessionPayload } from '@/lib/types';
import type { SafeDealCard } from '@/lib/card-utils';
import { roomRequested } from '@/lib/room-preview';
import { useSoundEnabled, useMusicEnabled } from '@/lib/useSoundEnabled';
import { usePlayer } from '@/lib/usePlayer';
import { useNavVisibility } from '@/lib/NavVisibilityContext';
import { useSigint } from '@/lib/SigintContext';
import { playCorrect, playWrong, playStreak } from '@/lib/sounds';
import { getRankFromLevel } from '@/lib/rank';

const ROUND_SIZE = 10;
const BASE_POINTS = 100;
const CONFIDENCE_MULTIPLIER: Record<Confidence, number> = {
  guessing: 1,
  likely: 2,
  certain: 3,
};
const STREAK_BONUS = 50;
const CONFIDENCE_PENALTY: Record<Confidence, number> = {
  guessing: 0,
  likely: -100,
  certain: -200,
};

type GamePhase = 'start' | 'playing' | 'checking' | 'feedback'
  | 'summary' | 'daily_complete' | 'loading'
  | 'research_intro' | 'research_unavailable' | 'tutorial'
  | 'handler_research_brief' | 'handler_tutorial_intro' | 'handler_tutorial_complete' | 'handler_first_research'
  | 'h2h_lobby' | 'h2h_queue' | 'h2h_countdown' | 'h2h_match' | 'h2h_result';

export function Game({ previewMode = false, onRoomView }: {
  previewMode?: boolean;
  onRoomView?: (view: import('./RoomPilot').RoomView) => void;
}) {
  const [phase, setPhase] = useState<GamePhase>('start');
  const [deck, setDeck] = useState<(DealCard | SafeDealCard)[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [lastResult, setLastResult] = useState<RoundResult | null>(null);
  const [streak, setStreak] = useState(0);
  const [totalScore, setTotalScore] = useState(0);
  const [mode, setMode] = useState<GameMode>('freeplay');
  const [dealError, setDealError] = useState('');
  const [dailyResult, setDailyResult] = useState<{ score: number; totalScore: number } | null>(null);
  const { soundEnabled, toggleSound } = useSoundEnabled();
  const { musicEnabled, toggleMusic } = useMusicEnabled();
  const { profile, refreshProfile } = usePlayer();
  const sessionId = useRef<string>('');
  const sessionStartedAt = useRef<string>('');
  const [correctCount, setCorrectCount] = useState(0);
  const [h2hMatchId, setH2HMatchId] = useState<string | null>(null);
  const [h2hIsBot, setH2HIsBot] = useState(false);
  const [h2hOpponentName, setH2HOpponentName] = useState('OPPONENT');
  const [h2hOpponentBadge, setH2HOpponentBadge] = useState<string | null>(null);
  const [h2hOpponentThemeColor, setH2HOpponentThemeColor] = useState('#00ff41');
  const [h2hResult, setH2HResult] = useState<{ winnerId: string | null; myPointsDelta: number; opponentPointsDelta: number; reason: string } | null>(null);
  const [roguelikeActive, setRoguelikeActive] = useState(false);
  const publish = useContext(OfficeFeed);
  useLayoutEffect(() => {
    if (!publish) return;
    const surface = roguelikeActive ? 'roguelike' : phase === 'start' ? 'menu' : mode;
    const texture = surface === 'freeplay' || surface === 'daily';
    const current = deck[currentIndex];
    publish({
      owner: profile?.authId,
      phase: roguelikeActive ? 'operation' : phase, mode: surface,
      progress: Math.max(profile?.researchGraduated ? 10 : 0, profile?.researchAnswersSubmitted ?? 0),
      sound: soundEnabled, name: profile?.displayName || 'Operator', level: profile?.level ?? 1,
      index: currentIndex, total: ROUND_SIZE, streak, dealError,
      points: phase === 'daily_complete' ? dailyResult?.totalScore ?? 0 : totalScore,
      dailyCorrect: phase === 'daily_complete' ? dailyResult?.score : undefined,
      mail: texture && phase === 'playing' && current ? {
        type: current.type, from: current.from, subject: current.subject, body: current.body,
        replyTo: current.replyTo, attachmentName: current.attachmentName, sentAt: current.sentAt
      } : undefined,
      result: texture && phase === 'feedback' ? lastResult : null,
      results: texture && phase === 'summary' ? results : undefined,
    });
  }, [publish, roguelikeActive, mode, phase, profile, soundEnabled, currentIndex, totalScore, streak, deck, lastResult, results, dailyResult, dealError]);
  useLayoutEffect(() => {
    if (!onRoomView) return;
    if (publish) return onRoomView(phase === 'start' && !roguelikeActive ? 'menu' : 'session');
    if (roguelikeActive) return onRoomView('classic');
    if (phase === 'start') return onRoomView('menu');
    const supported = mode === 'freeplay' && (['loading', 'playing', 'checking', 'feedback'].includes(phase));
    onRoomView(supported ? 'freeplay' : 'classic');
  }, [onRoomView, phase, mode, roguelikeActive, publish]);

  const hasAutoStarted = useRef(false);
  const tutorialCorrectRef = useRef(false);
  const [flashClass, setFlashClass] = useState<string | null>(null);
  const answerWrites = useRef<Promise<void>[]>([]);
  const sessionFinalized = useRef<Promise<void>>(Promise.resolve());
  const { setNavHidden } = useNavVisibility();
  const { triggerSigint } = useSigint();

  // Refresh profile when returning to start screen (updates clearance path, XP, etc.)
  const prevPhase = useRef<GamePhase>('start');
  useEffect(() => {
    if (phase === 'start' && prevPhase.current !== 'start') {
      refreshProfile();
    }
    prevPhase.current = phase;
  }, [phase, refreshProfile]);

  useEffect(() => {
    setNavHidden(phase !== 'start');
    return () => setNavHidden(false);
  }, [phase, setNavHidden]);

  // Auto-start in preview mode — skip the start screen entirely
  useEffect(() => {
    if (previewMode && !hasAutoStarted.current) {
      hasAutoStarted.current = true;
      startRound('preview');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function generateSessionId(): string {
    return crypto.randomUUID();
  }

  function getDeviceType(): 'mobile' | 'tablet' | 'desktop' {
    const w = window.innerWidth;
    if (w < 768) return 'mobile';
    if (w < 1024) return 'tablet';
    return 'desktop';
  }

  async function readDeal(response: Response): Promise<Card[]> {
    if (!response.ok) throw new Error('Deal unavailable');
    const cards = await response.json();
    if (!Array.isArray(cards) || cards.length < ROUND_SIZE) throw new Error('Incomplete deal');
    return cards;
  }

  function dealFailed() {
    setDealError('Could not load a full round. Please try again.');
    setPhase('start');
  }

  function fetchFreeplayDeck() {
    fetch(`/api/cards/freeplay?sessionId=${encodeURIComponent(sessionId.current)}`)
      .then(readDeal)
      .then((cards) => {
        setDeck(cards);
        setPhase('playing');
      })
      .catch(dealFailed);
  }

  function startRound(newMode: GameMode = 'freeplay') {
    setDealError('');
    answerWrites.current = [];
    sessionId.current = generateSessionId();
    sessionStartedAt.current = new Date().toISOString();

    if (newMode === 'daily') {
      // Server-side daily completion check (profile.dailyResult is set by /api/player)
      if (profile?.dailyResult) {
        setDailyResult(profile.dailyResult);
        setMode('daily');
        setPhase('daily_complete');
        return;
      }
    }

    if (newMode === 'h2h') {
      setMode('h2h');
      setPhase('h2h_lobby');
      return;
    }

    if (newMode === 'roguelike') {
      setRoguelikeActive(true);
      return;
    }

    setMode(newMode);
    setCurrentIndex(0);
    setResults([]);
    setLastResult(null);
    setStreak(0);
    setTotalScore(0);
    setCorrectCount(0);

    if (newMode === 'research' || newMode === 'preview') {
      setPhase('loading' as GamePhase);
      // Preview mode: don't pass sessionId so the server doesn't create a session row or store dealt cards
      const qs = newMode === 'preview' ? '' : `?sessionId=${encodeURIComponent(sessionId.current)}`;
      fetch(`/api/cards/research${qs}`)
        .then((r) => r.json())
        .then((cards: Card[]) => {
          if (!cards.length) {
            // Research deck not ready — fall back to freeplay silently
            setMode('freeplay');
            return fetchFreeplayDeck();
          }
          const arr = [...cards];
          for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
          }
          const shuffled = arr.slice(0, ROUND_SIZE);
          setDeck(shuffled);
          // Preview mode skips intro; return players (localStorage) skip intro
          if (newMode === 'preview') {
            setPhase('playing');
          } else {
            // Player-scoped check via DB (not localStorage which leaks across accounts)
            const hasSeenIntro = hasSeenMoment('research_brief');
            setPhase(hasSeenIntro ? 'playing' : 'research_intro');
          }
        })
        .catch(() => setPhase('start'));
      return;
    }

    // Expert mode merged into freeplay — redirect silently
    if (newMode === 'expert') {
      newMode = 'freeplay';
      setMode('freeplay');
    }

    // Freeplay and daily modes — fetch cards from server
    setPhase('loading' as GamePhase);
    const endpoint = newMode === 'daily' ? '/api/cards/daily' : '/api/cards/freeplay';
    fetch(`${endpoint}?sessionId=${encodeURIComponent(sessionId.current)}`)
      .then(readDeal)
      .then((cards) => {
        setDeck(cards);
        // SIGINT: explain the mode on first play (before cards appear)
        if (newMode === 'daily') triggerSigint('first_daily');
        else if (newMode === 'freeplay') triggerSigint('first_freeplay');
        setPhase('playing');
      })
      .catch(dealFailed);
  }

  function handleAnswer(answer: Answer, confidence: Confidence, timing?: {
    timeFromRenderMs: number;
    timeFromConfidenceMs: number | null;
    confidenceSelectionTimeMs: number | null;
    scrollDepthPct: number;
    answerMethod: 'button';
    headersOpened: boolean;
    urlInspected: boolean;
  }) {
    const card = deck[currentIndex];
    const isServerChecked = true;

    if (isServerChecked) {
      // Server-side answer verification for freeplay/daily/expert
      setPhase('checking');
      fetch('/api/cards/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: sessionId.current,
          cardIndex: '_idx' in card ? (card as SafeDealCard)._idx : currentIndex,
          userAnswer: answer,
          confidence,
          streak,
        }),
      })
        .then(r => r.json())
        .then((data: {
          correct: boolean; isPhishing: boolean; pointsEarned: number; streak: number;
          cardId: string; difficulty: string;
          clues: string[]; explanation: string; highlights: string[]; technique: string | null;
          authStatus?: string;
          cardSource?: string; secondaryTechnique?: string | null;
          isGenaiSuspected?: boolean | null; genaiConfidence?: string | null;
          grammarQuality?: number | null; proseFluency?: number | null;
          personalizationLevel?: number | null; contextualCoherence?: number | null;
          datasetVersion?: string | null;
          verifiedTimeMs?: number | null;
        }) => {
          // Hydrate the card with server-provided answer data (post-answer, no leak)
          const fullCard: Card = {
            id: data.cardId,
            type: card.type,
            from: card.from,
            subject: 'subject' in card ? (card as DealCard).subject : undefined,
            body: card.body,
            authStatus: (data.authStatus ?? 'unverified') as Card['authStatus'],
            replyTo: 'replyTo' in card ? (card as DealCard).replyTo : undefined,
            attachmentName: 'attachmentName' in card ? (card as DealCard).attachmentName : undefined,
            sentAt: 'sentAt' in card ? (card as DealCard).sentAt : undefined,
            difficulty: data.difficulty as Card['difficulty'],
            isPhishing: data.isPhishing,
            clues: data.clues,
            explanation: data.explanation,
            highlights: data.highlights,
            technique: data.technique,
            ...(data.cardSource ? {
              cardSource: data.cardSource,
              secondaryTechnique: data.secondaryTechnique,
              isGenaiSuspected: data.isGenaiSuspected,
              genaiConfidence: data.genaiConfidence,
              grammarQuality: data.grammarQuality,
              proseFluency: data.proseFluency,
              personalizationLevel: data.personalizationLevel,
              contextualCoherence: data.contextualCoherence,
              datasetVersion: data.datasetVersion,
            } : {}),
          } as Card;

          const fc = data.correct ? 'anim-clear-flash' : 'anim-breach-flash';
          setFlashClass(fc);
          setTimeout(() => setFlashClass(null), 500);

          const result: RoundResult = { card: fullCard, userAnswer: answer, correct: data.correct, confidence, pointsEarned: data.pointsEarned };
          setLastResult(result);
          setResults((prev) => [...prev, result]);
          setStreak(data.streak);
          const newCorrectCount = data.correct ? correctCount + 1 : correctCount;
          setCorrectCount(newCorrectCount);
          setTotalScore((prev) => Math.max(0, prev + data.pointsEarned));

          // Update the deck with the hydrated card so RoundSummary has full data
          setDeck(prev => prev.map((c, i) => i === currentIndex ? fullCard : c));

          if (soundEnabled) {
            if (data.pointsEarned > BASE_POINTS * CONFIDENCE_MULTIPLIER[confidence]) playStreak();
            else if (data.correct) playCorrect();
            else playWrong();
          }

          // Log answer event (fire and forget — skip in preview mode)
          if (typeof window !== 'undefined' && mode !== 'preview') {
            logAnswerEvent(fullCard, answer, data.correct, confidence, data.streak, newCorrectCount, timing, data.verifiedTimeMs ?? null);
          }

          setPhase('feedback');
        })
        .catch((err) => {
          // If check fails, fall back to start — don't reveal answers
          console.error('[cards/check] failed:', err);
          setPhase('start');
        });
      return;
    }

    // Preview mode only — client-side check (preview cards have full data, never recorded)
    const fullCard = card as Card;
    const correct = (answer === 'phishing') === fullCard.isPhishing;

    const fc = correct ? 'anim-clear-flash' : 'anim-breach-flash';
    setFlashClass(fc);
    setTimeout(() => setFlashClass(null), 500);

    const newStreak = correct ? streak + 1 : 0;
    const streakBonus = correct && newStreak > 0 && newStreak % 3 === 0 ? STREAK_BONUS : 0;
    const pointsEarned = correct
      ? BASE_POINTS * CONFIDENCE_MULTIPLIER[confidence] + streakBonus
      : CONFIDENCE_PENALTY[confidence];

    const result: RoundResult = { card: fullCard, userAnswer: answer, correct, confidence, pointsEarned };
    setLastResult(result);
    setResults((prev) => [...prev, result]);
    setStreak(newStreak);
    const newCorrectCount = correct ? correctCount + 1 : correctCount;
    setCorrectCount(newCorrectCount);
    setTotalScore((prev) => Math.max(0, prev + pointsEarned));

    if (soundEnabled) {
      if (streakBonus > 0) playStreak();
      else if (correct) playCorrect();
      else playWrong();
    }

    // Log answer event (fire and forget — skip in preview mode)
    if (typeof window !== 'undefined' && mode !== 'preview') {
      logAnswerEvent(fullCard, answer, correct, confidence, newStreak, newCorrectCount, timing);
    }

    setPhase('feedback');
  }

  function logAnswerEvent(card: Card, answer: Answer, correct: boolean, confidence: Confidence, newStreak: number, newCorrectCount: number, timing?: {
    timeFromRenderMs: number;
    timeFromConfidenceMs: number | null;
    confidenceSelectionTimeMs: number | null;
    scrollDepthPct: number;
    answerMethod: 'button';
    headersOpened: boolean;
    urlInspected: boolean;
  }, serverVerifiedTimeMs?: number | null) {
    const researchCard = card as Card & Record<string, unknown>;
    const answerEvent: AnswerEvent = {
      sessionId: sessionId.current,
      cardId: card.id,
      cardSource: (researchCard.cardSource as 'generated' | 'real') ?? 'generated',
      isPhishing: card.isPhishing,
      technique: (researchCard.technique as string | null) ?? null,
      secondaryTechnique: (researchCard.secondaryTechnique as string | null) ?? null,
      isGenaiSuspected: (researchCard.isGenaiSuspected as boolean | null) ?? null,
      genaiConfidence: (researchCard.genaiConfidence as string | null) ?? null,
      grammarQuality: (researchCard.grammarQuality as number | null) ?? null,
      proseFluency: (researchCard.proseFluency as number | null) ?? null,
      personalizationLevel: (researchCard.personalizationLevel as number | null) ?? null,
      contextualCoherence: (researchCard.contextualCoherence as number | null) ?? null,
      difficulty: card.difficulty,
      type: card.type,
      userAnswer: answer,
      correct,
      confidence,
      timeFromRenderMs: timing?.timeFromRenderMs ?? null,
      verifiedTimeMs: serverVerifiedTimeMs ?? null,
      timeFromConfidenceMs: timing?.timeFromConfidenceMs ?? null,
      confidenceSelectionTimeMs: timing?.confidenceSelectionTimeMs ?? null,
      scrollDepthPct: timing?.scrollDepthPct ?? 0,
      answerMethod: timing?.answerMethod ?? 'button',
      answerOrdinal: currentIndex + 1,
      streakAtAnswerTime: newStreak,
      correctCountAtTime: newCorrectCount,
      gameMode: mode,
      isDailyChallenge: mode === 'daily',
      datasetVersion: (researchCard.datasetVersion as string | null) ?? null,
      headersOpened: timing?.headersOpened ?? false,
      urlInspected: timing?.urlInspected ?? false,
      authStatusSignal: card.authStatus,
      hasReplyTo: !!card.replyTo,
      hasUrl: /https?:\/\//.test(card.body),
      hasAttachment: !!card.attachmentName,
      hasSentAt: !!card.sentAt,
    };

    const sessionPayload: SessionPayload = {
      sessionId: sessionId.current,
      gameMode: mode,
      isDailyChallenge: mode === 'daily',
      startedAt: sessionStartedAt.current,
      completedAt: null,
      cardsAnswered: currentIndex + 1,
      finalScore: null,
      finalRank: null,
      deviceType: getDeviceType(),
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      referrer: document.referrer,
    };

    const write = fetch('/api/answers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answer: answerEvent, session: sessionPayload }),
    }).then(response => {
      if (!response.ok) console.error('[answers] submit failed:', response.status);
    }).catch((err) => { console.error('[answers] submit failed:', err); });
    answerWrites.current.push(write);
  }

  function handleNext() {
    const nextIndex = currentIndex + 1;
    if (nextIndex >= deck.length || nextIndex >= ROUND_SIZE) {
      if (mode === 'daily') {
        // Daily result is now stored server-side via sessions/answers tables.
        // Refresh profile so the daily_complete gate picks it up on return.
        refreshProfile();
      }
      // Record session completion — must complete before leaderboard submission
      if (typeof window !== 'undefined' && mode !== 'preview') {
        // Snapshot before a new round can replace the current session.
        // The summary can open immediately, but XP and finalization must
        // follow the answer writes that create the session and its owner.
        const body = JSON.stringify({
          sessionId: sessionId.current,
          finalScore: totalScore,
          finalRank: getRankFromLevel(1).label,
          completedAt: new Date().toISOString(),
          cardsAnswered: Math.min(deck.length, ROUND_SIZE),
        });
        sessionFinalized.current = Promise.all(answerWrites.current)
          .then(() => fetch('/api/sessions', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body,
          }))
          .then(r => { if (!r.ok) console.error('[sessions] finalize failed:', r.status); })
          .catch(err => { console.error('[sessions] finalize failed:', err); });
      }
      setPhase('summary');

      // SIGINT: round completion moments — delayed so player sees summary first
      setTimeout(() => {
        if (correctCount > 0) triggerSigint('first_correct');
        triggerSigint('first_session_complete');
      }, 2000);
    } else {
      setCurrentIndex(nextIndex);
      setPhase('playing');
    }
  }

  if (roguelikeActive) {
    return (
      <RoguelikeRun
        onBack={() => setRoguelikeActive(false)}
        onPlayAgain={() => {
          setRoguelikeActive(false);
          setTimeout(() => setRoguelikeActive(true), 100);
        }}
      />
    );
  }

  if (phase === 'h2h_lobby' && profile) {
    return (
      <div className="min-h-screen bg-[var(--c-bg)] flex flex-col items-center justify-center p-4 pb-safe">
        <H2HLobby
          profile={profile}
          onSearch={() => setPhase('h2h_queue')}
          onBack={() => setPhase('start')}
        />
      </div>
    );
  }

  if (phase === 'h2h_queue' && profile) {
    return (
      <div className="min-h-screen bg-[var(--c-bg)] flex flex-col items-center justify-center p-4 pb-safe">
        <H2HQueue
          profile={{ id: profile.id, displayName: profile.displayName }}
          onMatchFound={(matchId, isBot) => {
            setH2HMatchId(matchId);
            setH2HIsBot(isBot);
            // Both bot and real matches go to match lobby (accept → countdown → play)
            setPhase('h2h_match');
          }}
          onCancel={() => setPhase('start')}
        />
      </div>
    );
  }

  if (phase === 'h2h_countdown' && h2hMatchId && profile) {
    return (
      <div className="min-h-screen bg-[var(--c-bg)] flex flex-col items-center justify-center p-4 pb-safe">
        <H2HCountdown
          opponentName={h2hOpponentName}
          opponentBadge={h2hOpponentBadge}
          opponentThemeColor={h2hOpponentThemeColor}
          onComplete={() => setPhase('h2h_match')}
        />
      </div>
    );
  }

  if (phase === 'h2h_match' && h2hMatchId && profile) {
    return (
      <div className="min-h-screen bg-[var(--c-bg)] flex flex-col items-center justify-center p-4 pb-safe">
        <H2HMatch
          matchId={h2hMatchId}
          playerId={profile.id}
          isBot={h2hIsBot}
          onMatchEnd={(result) => {
            setH2HResult(result);
            setPhase('h2h_result');
          }}
        />
      </div>
    );
  }

  if (phase === 'h2h_result' && h2hMatchId && profile) {
    return (
      <div className="min-h-screen bg-[var(--c-bg)] flex flex-col items-center justify-center p-4 pb-safe">
        <H2HResult
          matchId={h2hMatchId}
          playerId={profile.id}
          winnerId={h2hResult?.winnerId ?? null}
          myPointsDelta={h2hResult?.myPointsDelta ?? 0}
          isBot={h2hIsBot}
          reason={h2hResult?.reason ?? 'completed'}
          onRematch={() => {
            setH2HMatchId(null);
            setH2HResult(null);
            setPhase('h2h_lobby');
          }}
          onBack={() => {
            setH2HMatchId(null);
            setH2HResult(null);
            setH2HIsBot(false);
            setPhase('start');
          }}
        />
      </div>
    );
  }

  if (phase === 'start') {
    return <>
      {!publish && dealError && <p role="alert">{dealError}</p>}
      <StartScreen onStart={startRound} musicEnabled={musicEnabled} onToggleMusic={toggleMusic} />
    </>;
  }

  if (phase === ('loading' as GamePhase)) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <span className="text-[var(--c-secondary)] font-mono text-sm tracking-widest">
          LOADING...
        </span>
      </div>
    );
  }

  if (phase === 'research_intro') {
    return (
      <ResearchIntro
        onBegin={() => {
          const isFirstTime = !profile || (profile.researchAnswersSubmitted ?? 0) === 0;
          if (isFirstTime && !hasSeenMoment('research_brief')) {
            setPhase('handler_research_brief');
          } else if (isFirstTime) {
            // Always show tutorial for players with 0 answers, even if they saw it before
            // If they've seen the tutorial intro before, SIGINT acknowledges their return
            if (hasSeenMoment('tutorial_intro')) {
              triggerSigint('tutorial_return');
            }
            setPhase('tutorial');
          } else {
            setPhase('playing');
          }
        }}
      />
    );
  }

  // Handler: research brief → tutorial intro → tutorial → tutorial complete → first research → playing
  if (phase === 'handler_research_brief') {
    const d = HANDLER_DIALOGUES.research_brief ?? { lines: ['Research mode. Let\'s go.'], buttonText: 'GO' };
    return (
      <div className="min-h-screen bg-[var(--c-bg)] flex flex-col items-center justify-center p-4 pb-safe">
        <Handler lines={d.lines} buttonText={d.buttonText} onDismiss={() => {
          try { markMomentSeen('research_brief'); } catch {}
          try { triggerSigint('tutorial_intro'); } catch {}
          setPhase('tutorial');
        }} />
      </div>
    );
  }

  if (phase === 'handler_tutorial_intro') {
    const d = HANDLER_DIALOGUES.tutorial_intro ?? { lines: ['Training sim loaded.'], buttonText: 'GOT IT' };
    return (
      <div className="min-h-screen bg-[var(--c-bg)] flex flex-col items-center justify-center p-4 pb-safe">
        <Handler lines={d.lines} buttonText={d.buttonText} onDismiss={() => {
          markMomentSeen('tutorial_intro');
          setPhase('tutorial');
        }} />
      </div>
    );
  }

  if (phase === 'tutorial') {
    return <TutorialCard onComplete={(correct) => {
      if (!hasSeenMoment('tutorial_complete')) {
        tutorialCorrectRef.current = correct;
        setPhase('handler_tutorial_complete');
      } else {
        setPhase('playing');
      }
    }} />;
  }

  if (phase === 'handler_tutorial_complete') {
    const d = tutorialCorrectRef.current
      ? HANDLER_DIALOGUES.tutorial_complete_correct
      : HANDLER_DIALOGUES.tutorial_complete_wrong;
    // Fall back to generic if variant doesn't exist
    const dialogue = d ?? HANDLER_DIALOGUES.tutorial_complete ?? { lines: ['Good work. You\'re ready.'], buttonText: 'GO' };
    return (
      <div className="min-h-screen bg-[var(--c-bg)] flex flex-col items-center justify-center p-4 pb-safe">
        <Handler lines={dialogue.lines} buttonText={dialogue.buttonText} onDismiss={() => {
          markMomentSeen('tutorial_complete');
          setPhase('handler_first_research');
        }} />
      </div>
    );
  }

  if (phase === 'handler_first_research') {
    const d = HANDLER_DIALOGUES.first_research_start ?? { lines: ['Good luck.'], buttonText: 'BEGIN' };
    return (
      <div className="min-h-screen bg-[var(--c-bg)] flex flex-col items-center justify-center p-4 pb-safe">
        <Handler lines={d.lines} buttonText={d.buttonText} onDismiss={() => {
          markMomentSeen('first_research_start');
          setPhase('playing');
        }} />
      </div>
    );
  }

  if (phase === 'research_unavailable') {
    return (
      <div className="anim-fade-in-up w-full max-w-sm lg:max-w-lg px-4 flex flex-col gap-4">
        <div className="term-border bg-[var(--c-bg)] border-[color-mix(in_srgb,var(--c-accent)_30%,transparent)]">
          <div className="border-b border-[color-mix(in_srgb,var(--c-accent)_30%,transparent)] px-3 py-1.5">
            <span className="text-[var(--c-accent)] text-sm tracking-widest">RESEARCH_MODE</span>
          </div>
          <div className="px-3 py-6 text-center space-y-2">
            <div className="text-[var(--c-accent)] text-sm font-mono font-black tracking-wide">DATASET UNAVAILABLE</div>
            <p className="text-[var(--c-secondary)] text-sm font-mono leading-relaxed">
              The research dataset is still being assembled. No cards are available yet.
            </p>
            <p className="text-[var(--c-dark)] text-sm font-mono">Check back soon.</p>
          </div>
        </div>
        <button
          onClick={() => setPhase('start')}
          className="w-full py-4 term-border text-[var(--c-secondary)] font-mono font-bold tracking-widest text-sm hover:bg-[color-mix(in_srgb,var(--c-primary)_5%,transparent)] active:scale-95 transition-all"
        >
          [ BACK TO TERMINAL ]
        </button>
      </div>
    );
  }

  if (phase === 'summary') {
    return (
      <SummaryErrorBoundary onReset={() => setPhase('start')}>
        <RoundSummary
          score={results.filter((r) => r.correct).length}
          total={ROUND_SIZE}
          totalScore={totalScore}
          results={results}
          mode={mode}
          sessionId={sessionId.current}
          onPlayAgain={() => setPhase('start')}
          sessionReady={sessionFinalized.current}
        />
      </SummaryErrorBoundary>
    );
  }

  if (phase === 'daily_complete') {
    return (
      <div className="anim-fade-in-up w-full max-w-sm lg:max-w-lg px-4 flex flex-col gap-4">
        <div className="term-border bg-[var(--c-bg)]">
          <div className="border-b border-[color-mix(in_srgb,var(--c-primary)_35%,transparent)] px-3 py-1.5 flex items-center justify-between">
            <span className="text-[var(--c-secondary)] text-sm tracking-widest">DAILY_CHALLENGE</span>
            <span className="text-[var(--c-dark)] text-sm font-mono">{new Date().toISOString().slice(0, 10)}</span>
          </div>
          <div className="px-3 py-6 text-center space-y-2">
            <div className="text-sm font-mono text-[var(--c-secondary)] tracking-widest">ALREADY_DEPLOYED</div>
            <div className="text-4xl font-black font-mono text-[var(--c-primary)]">
              {dailyResult?.totalScore ?? 0}
            </div>
            <div className="text-sm font-mono text-[var(--c-secondary)]">Come back tomorrow.</div>
          </div>
        </div>
        <button data-return-to-desk=""
          onClick={() => setPhase('start')}
          className="w-full py-4 term-border text-[var(--c-secondary)] font-mono font-bold tracking-widest text-sm hover:bg-[color-mix(in_srgb,var(--c-primary)_5%,transparent)] active:scale-95 transition-all"
        >
          [ BACK TO TERMINAL ]
        </button>
      </div>
    );
  }

  if (phase === 'checking') {
    return (
      <div className="anim-fade-in-up w-full max-w-sm lg:max-w-lg px-4 flex flex-col items-center gap-4">
        <div className="term-border bg-[var(--c-bg)] px-6 py-8 text-center">
          <div className="text-[var(--c-secondary)] text-sm font-mono tracking-widest animate-pulse">VERIFYING_ANSWER...</div>
        </div>
      </div>
    );
  }

  if (phase === 'feedback' && lastResult) {
    return (
      <FeedbackCard
        result={lastResult}
        streak={streak}
        totalScore={totalScore}
        onNext={handleNext}
        questionNumber={currentIndex + 1}
        total={ROUND_SIZE}
        sessionId={sessionId.current}
        mode={mode}
      />
    );
  }

  const currentCard = deck[currentIndex];
  if (phase === 'playing' && currentCard) {
    return (
      <>
        {flashClass && (
          <div
            key={flashClass + Date.now()}
            className={`fixed inset-0 pointer-events-none z-50 ${flashClass}`}
            style={{ background: flashClass.includes('clear') ? 'color-mix(in srgb, var(--c-primary) 12%, transparent)' : 'rgba(255,51,51,0.12)' }}
          />
        )}
        <GameCard
          key={currentIndex}
          card={currentCard}
          onAnswer={handleAnswer}
          questionNumber={currentIndex + 1}
          total={ROUND_SIZE}
          streak={streak}
          totalScore={totalScore}
          audioLabel={roomRequested() ? 'Sound' : 'Music'}
          audioEnabled={roomRequested() ? soundEnabled : musicEnabled}
          onToggleAudio={roomRequested() ? toggleSound : toggleMusic}
          onQuit={() => setPhase('start')}
          mode={mode}
        />
      </>
    );
  }

  return null;
}
