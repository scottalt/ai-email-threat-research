'use client';

import { useEffect, useState, type ReactNode } from 'react';
import type { GameMode } from '@/lib/types';
import { usePlayer } from '@/lib/usePlayer';
import { Icon, Workstation } from './Workstation';

function LocalTime() {
  const [time, setTime] = useState('');
  useEffect(() => {
    function refresh() {
      setTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));
    }
    refresh();
    const timer = setInterval(refresh, 15000);
    return () => clearInterval(timer);
  }, []);
  return (
    <time aria-label={`Local time ${time}`}>
      <Icon name="clock" />
      {time}
    </time>
  );
}

interface RoundProps {
  mode?: GameMode;
  questionNumber: number;
  total: number;
  streak: number;
  totalScore: number;
  actions?: ReactNode;
  controls?: ReactNode;
  prompt: string;
  children: ReactNode;
}

export function RoundDisplay({
  mode,
  questionNumber,
  total,
  streak,
  totalScore,
  actions,
  controls,
  prompt,
  children,
}: RoundProps) {
  const { profile } = usePlayer();
  const title =
    mode === 'research'
      ? 'Research'
      : mode === 'preview'
        ? 'Preview'
        : mode === 'daily'
          ? 'Daily'
          : mode === 'expert'
            ? 'Expert'
            : 'Freeplay';
  return (
    <Workstation
      screen={controls ? 'inbox' : 'feedback'}
      title={title}
      actions={actions}
      controls={controls}
      prompt={prompt}
      info="AI-generated for research. Brand names used for realism only. No affiliation."
    >
      <div className="status">
        <b>
          <Icon name="user" />
          <span>Operator </span>
          {profile?.displayName || 'Analyst'}
        </b>
        <LocalTime />
        <b>
          <Icon name="bolt" />
          Streak {streak}
        </b>
        <strong>{totalScore} pts</strong>
      </div>
      <div className="work">
        <aside className="queue">
          <h2>
            <Icon name="mail" />
            Inbox{' '}
            <span>
              {String(questionNumber).padStart(2, '0')} / {total}
            </span>
          </h2>
          <ol aria-hidden="true">
            {Array.from({ length: total }, (_, i) => {
              const read = i + 1 < questionNumber;
              const current = i + 1 === questionNumber;
              return (
                <li key={i} className={read ? 'read' : current ? 'current' : 'locked'}>
                  <b>{String(i + 1).padStart(2, '0')}</b>
                  <Icon name={read ? 'open' : current ? 'mail' : 'lock'} />
                  <span>{read ? 'Reviewed' : current ? 'Current message' : 'Locked'}</span>
                </li>
              );
            })}
          </ol>
        </aside>
        {children}
      </div>
    </Workstation>
  );
}

// Keep the inline span and suffix so keyboard support doesn't change line breaks.
export function InspectLink({
  display,
  open,
  onToggle,
}: {
  display: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <span
      role="button"
      tabIndex={0}
      aria-expanded={open}
      className="inspect-link underline cursor-pointer"
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          if (!event.repeat) onToggle();
        }
      }}
    >
      {display}
      <span className="text-sm ml-0.5">{open ? '[−]' : '[↗]'}</span>
    </span>
  );
}

export function Attachment({ name }: { name: string }) {
  return (
    <div className="attachment scan">
      <Icon name="file" />
      <span>Attachment</span>
      <b>{name}</b>
    </div>
  );
}

export function Destination({ url, close }: { url: string; close: () => void }) {
  return (
    <div className="target scan">
      <Icon name="lens" />
      <div role="status">
        Link destination<code>{url}</code>
      </div>
      <button onClick={close} aria-label="Close URL inspector">
        <Icon name="x" />
      </button>
    </div>
  );
}
