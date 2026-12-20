'use client';

import { useState } from 'react';
import { usePlayer } from '@/lib/usePlayer';
import { officeRequested, roomRequested } from '@/lib/room-preview';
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
  const ready = !!profile?.displayName;
  const [session, setSession] = useState({ ready, key: 0 });
  if (!loading && session.ready !== ready) {
    setSession({ ready, key: session.key + (ready ? 0 : 1) });
  }
  if (!roomRequested()) return <Game />;
  if (loading) return officeRequested() ? <OfficeBoot /> : null;
  if (!profile?.displayName && !officeRequested()) return <Game />;
  return <RoomPilot key={session.key} access={!ready}>{report => <Game onRoomView={report} />}</RoomPilot>;
}

// The URL opt-in is evaluated only after the browser has mounted.
export const ClientGame = dynamic(async () => GameEntry, { ssr: false });
