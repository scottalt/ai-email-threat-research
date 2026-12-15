'use client';

import { MenuSlot } from '@/components/NavBar';
import { Hardware, Workstation } from '@/components/Workstation';
import Link from 'next/link';
import { usePlayer } from '@/lib/PlayerContext';
import { RESEARCH_FULL_UNLOCK_ANSWERS } from '@/lib/xp';
import { useEffect, useState } from 'react';

interface IntelData {
  totalAnswers: number;
  uniqueParticipants?: number;
  overallBypassRate: number;
  byBackground?: { background: string; total: number; accuracyRate: number }[];
}

const BACKGROUND_LABELS: Record<string, string> = {
  infosec: 'INFOSEC',
  technical: 'TECHNICAL',
  other: 'NON-TECHNICAL',
  undisclosed: 'UNDISCLOSED',
};

function LockedState({ signedIn, answersSubmitted }: { signedIn: boolean; answersSubmitted: number }) {
  const pct = Math.round(Math.min(answersSubmitted / RESEARCH_FULL_UNLOCK_ANSWERS, 1) * 100);

  return (
    <section className="chart">
      <h2>Classified intel briefing</h2>
      <p>
        Submit {RESEARCH_FULL_UNLOCK_ANSWERS} research answers to unlock live aggregate findings from all
        participants.
      </p>
      {signedIn ? (
        <>
          <div className="bar">
            <div className="row">
              Your clearance progress{' '}
              <span>
                {answersSubmitted}/{RESEARCH_FULL_UNLOCK_ANSWERS}
              </span>
            </div>
            <div>
              <b style={{ width: `${pct}%` }} />
            </div>
          </div>
          <Link className="primary" href="/">
            Continue research
          </Link>
        </>
      ) : (
        <>
          <p>Sign in and play Research Mode to earn access.</p>
          <Link className="primary" href="/">
            Go to terminal
          </Link>
        </>
      )}
    </section>
  );
}

function IntelContent({ data, isAdmin }: { data: IntelData; isAdmin: boolean }) {
  return (
    <>
      <p>
        Live aggregate findings from all Research Mode participants.{' '}
        {isAdmin && (
          <Link href="/intel" className="link">
            Admin view
          </Link>
        )}
      </p>
      <div className="stats">
        <div>
          <b>{data.uniqueParticipants?.toLocaleString() ?? '—'}</b> Participants
        </div>
        <div>
          <b>{data.totalAnswers.toLocaleString()}</b> Answers
        </div>
        <div>
          <b className={data.overallBypassRate >= 40 ? 'alert' : ''}>{data.overallBypassRate}%</b> Phishing
          missed
        </div>
      </div>
      {data.byBackground && data.byBackground.length > 0 && (
        <section className="chart">
          <h2>Detection accuracy by background</h2>
          <p>Does security background correlate with phishing detection accuracy?</p>
          {data.byBackground.map(({ background, accuracyRate, total }) => (
            <div className="bar" key={background}>
              <div className="row">
                <span>
                  {BACKGROUND_LABELS[background] ?? background} <small>n = {total}</small>
                </span>
                <span>{accuracyRate}%</span>
              </div>
              <div>
                <b style={{ width: `${accuracyRate}%` }} />
              </div>
            </div>
          ))}
          <small>Group sizes show answers submitted. Background is self-reported.</small>
        </section>
      )}
      <div className="end">
        <Link href="/methodology" className="link">
          Research methodology
        </Link>
      </div>
    </>
  );
}

export default function PlayerIntelPage() {
  const { profile, loading, signedIn } = usePlayer();
  const [data, setData] = useState<IntelData | null>(null);
  const [fetching, setFetching] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const hasEnoughResearch = (profile?.researchAnswersSubmitted ?? 0) >= 20;

  // Check admin status
  useEffect(() => {
    if (!signedIn) return;
    fetch('/api/player/admin-check')
      .then((r) => { if (r.ok) setIsAdmin(true); })
      .catch(() => {});
  }, [signedIn]);

  const canViewIntel = hasEnoughResearch || isAdmin;

  useEffect(() => {
    if (!canViewIntel) return;
    setFetching(true);
    fetch('/api/intel')
      .then((r) => r.json())
      .then((d) => { if (d.totalAnswers) setData(d); })
      .catch(() => {})
      .finally(() => setFetching(false));
  }, [canViewIntel]);

  return (
    <Workstation
      screen="intel"
      title="Player intel"
      actions={<MenuSlot />}
      prompt={
        loading
          ? 'Loading'
          : !canViewIntel
            ? 'Briefing locked'
            : fetching || !data
              ? 'Decrypting intel'
              : 'Briefing open'
      }
    >
      <main className="screen">
        <div className="intro">
          <Hardware part="scope" />
          <h1>Intel briefing</h1>
          <p>State of phishing in the GenAI era</p>
        </div>
        {loading ? (
          <p>Loading...</p>
        ) : !canViewIntel ? (
          <LockedState signedIn={signedIn} answersSubmitted={profile?.researchAnswersSubmitted ?? 0} />
        ) : fetching || !data ? (
          <p>Decrypting intel...</p>
        ) : (
          <IntelContent data={data} isAdmin={isAdmin} />
        )}
      </main>
    </Workstation>
  );
}
