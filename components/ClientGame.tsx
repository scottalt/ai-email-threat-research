'use client';

import { useState } from 'react';
import { usePlayer } from '@/lib/usePlayer';
import { betaOnly, officeRequested, roomRequested } from '@/lib/room-preview';
import { OfficeBoot } from './Office';
import { RoomPilot } from './RoomPilot';
import dynamic from 'next/dynamic';

const Game = dynamic(() => import('./Game').then((m) => m.Game), {
  ssr: false,
  loading: () => null,
});

function GameEntry() {
  const { loading, profile } = usePlayer();
  // Keep the loaded room across login, but start a fresh game on sign-out.
  const [accepted, setAccepted] = useState(false);
  const ready = !!profile?.displayName;
  const [session, setSession] = useState({ ready, key: 0 });
  if (!loading && session.ready !== ready) {
    setSession({ ready, key: session.key + (ready ? 0 : 1) });
  }
  if (!roomRequested()) return <Game />;
  if (betaOnly && !accepted) {
    return <section aria-labelledby="office-beta-title" className="mx-4 max-w-md space-y-5 p-6 term-border bg-[var(--c-bg)] text-[var(--c-secondary)]">
      <h1 id="office-beta-title" className="text-xl font-bold text-[var(--c-primary)]">3D Office Beta</h1>
      <p>The office is still in testing. It may run slowly or freeze on some devices.</p>
      <p>Here for the research study? Choose Classic to use the original game. You can also return to Classic at /play at any time.</p>
      <a href="/play?room=0" className="block p-4 text-center font-bold term-border text-[var(--c-primary)]">Continue in Classic</a>
      <button type="button" className="w-full py-3 underline" onClick={() => setAccepted(true)}>Try the 3D Office Beta</button>
    </section>;
  }
  if (loading) return officeRequested() ? <OfficeBoot skip={() => window.location.assign('/play?room=0')} /> : null;
  if (!profile?.displayName && !officeRequested()) return <Game />;
  return <RoomPilot key={session.key} access={!ready}>{report => <Game onRoomView={report} />}</RoomPilot>;
}

// The URL opt-in is evaluated only after the browser has mounted.
export const ClientGame = dynamic(async () => GameEntry, { ssr: false });
