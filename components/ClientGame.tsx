'use client';

import { usePlayer } from '@/lib/usePlayer';
import { roomRequested } from '@/lib/room-preview';
import { RoomPilot } from './RoomPilot';
import dynamic from 'next/dynamic';

const Game = dynamic(() => import('./Game').then((m) => m.Game), {
  ssr: false,
  loading: () => null,
});

function GameEntry() {
  const { loading, profile } = usePlayer();
  if (!roomRequested()) return <Game />;
  if (loading) return null;
  if (!profile?.displayName) return <Game />;
  return <RoomPilot>{report => <Game onRoomView={report} />}</RoomPilot>;
}

// The URL opt-in is evaluated only after the browser has mounted.
export const ClientGame = dynamic(async () => GameEntry, { ssr: false });
