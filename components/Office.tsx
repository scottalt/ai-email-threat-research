'use client';

import { createContext, useEffect, useRef, useState } from 'react';
import styles from './OfficeBoot.module.css';
import type { SafeDealCard } from '@/lib/card-utils';
import type { RoundResult } from '@/lib/types';

export type DisplayFrame = {
  owner?: string;
  phase: string;
  mode: string;
  progress: number;
  name: string;
  level: number;
  index: number;
  total: number;
  sound: boolean;
  points: number;
  dailyCorrect?: number;
  dealError?: string;
  streak: number;
  mail?: Omit<SafeDealCard, '_idx'>;
  result?: RoundResult | null;
  results?: RoundResult[];
};

export const OfficeFeed = createContext<((frame: DisplayFrame) => void) | null>(null);

type OfficeWindow = Window & {
  terminal?: { draw: (frame: DisplayFrame, confidence: number) => void };
  command?: (action: string, value?: number) => void;
};

export function OfficeBoot({ text = 'Connecting to the workstation', amount = 4, skip }: {
  text?: string;
  amount?: number;
  skip?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog ref={dialog} className={styles.boot} aria-label="Starting Threat Terminal"
    onCancel={event => { event.preventDefault(); skip?.(); }}>
    <div>
      <small tabIndex={-1}>TT-86 &nbsp; / &nbsp; NIGHT DESK ? 3D BETA</small>
      <strong>THREAT <span>TERMINAL</span></strong>
      <div className={styles.track}><i style={{ transform: `scaleX(${amount / 100})` }} /></div>
      <p role="status">{text}</p>
      {skip && <div className={styles.classic}>
        <button type="button" onClick={skip} aria-describedby="classic-description">Use Classic view</button>
        <div id="classic-description">
          Skip the 3D office and play the phishing game in 2D.
          Open /play?room=0 if the office stops responding.
        </div>
      </div>}
    </div>
  </dialog>;
}

// The original office owns the camera and computer. The mounted Game is the
// only owner of a deal, confidence timing, answers, checks and finalization.
export function Office({ frame, confidence, turn, reader, classic, resume, access }: {
  access: boolean;
  resume: 'desk' | 'story' | null;
  frame: DisplayFrame | null;
  confidence: number;
  turn: (value: number) => void;
  reader: () => void;
  classic: () => void;
}) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [boot, setBoot] = useState({ text: 'Loading the workstation', amount: 8 });
  useEffect(() => {
    const host = ref.current!;
    const update = () => {
      const data = host.contentDocument?.body?.dataset;
      if (data?.bootText) setBoot({ text: data.bootText, amount: Number(data.bootAmount) });
    };
    window.addEventListener('office-progress', update);
    update();
    return () => window.removeEventListener('office-progress', update);
  }, []);
  // Keep the iframe URL stable through authentication. Only the gameplay
  // frame leaves React. The email, OTP and account controls stay in this page.
  const [source] = useState(() => '/office/index.html?host=1' +
    (access ? '&access=1' : resume ? '&resume=' + resume : ''));
  useEffect(() => {
    if (!access) return;
    const host = ref.current!;
    const shell = host.parentElement!;
    function align() {
      const glass = host.contentDocument?.getElementById('screen');
      if (!glass?.hasAttribute('data-access-ready')) {
        shell.removeAttribute('data-glass');
        return;
      }
      for (const prop of ['left', 'top', 'width', 'height'] as const) {
        shell.style.setProperty('--glass-' + prop, glass.style[prop]);
      }
      shell.setAttribute('data-glass', '');
    }
    window.addEventListener('office-glass', align);
    align();
    return () => {
      window.removeEventListener('office-glass', align);
      shell.removeAttribute('data-glass');
    };
  }, [access]);
  // Keep interactive multi-step modes mounted in the same game tree and
  // project their controls onto the moving cabinet without copying state.
  useEffect(() => {
    const host = ref.current!;
    const shell = host.parentElement!;
    if (frame?.mode !== 'roguelike' && frame?.mode !== 'h2h') return;
    const glass = host.contentDocument?.getElementById('screen');
    const power = host.contentDocument?.getElementById('crt-power');
    const camera = host.contentDocument?.getElementById('explore');
    if (!glass || !power) return;
    const align = () => {
      const box = glass.getBoundingClientRect();
      const viewport = host.getBoundingClientRect();
      for (const [name,n] of Object.entries({x:viewport.left+box.left,y:viewport.top+box.top,w:box.width,h:box.height})) {
        shell.style.setProperty('--tube-'+name, n+'px');
      }
      shell.toggleAttribute('data-dark', power.getAttribute('aria-pressed') !== 'true' || camera?.getAttribute('aria-expanded') === 'true');
    };
    const watch = new MutationObserver(align);
    for (const node of [glass,power,camera]) if (node) watch.observe(node,{attributes:true});
    const resize = new ResizeObserver(align);
    resize.observe(glass);
    resize.observe(host);
    align();
    return () => { watch.disconnect(); resize.disconnect(); shell.removeAttribute('data-dark'); };
  }, [frame?.mode, frame?.phase]);
  useEffect(() => {
    const host = ref.current!;
    const fail = () => {
      if (!(host.contentWindow as OfficeWindow)?.terminal ||
          host.contentDocument?.body?.dataset.bootAmount !== '100') reader();
    };
    // Browsers fire load even for a missing iframe document.
    const loaded = () => {
      if (!host.contentDocument?.getElementById('screen')) reader();
    };
    host.addEventListener('load', loaded);
    const timeout = window.setTimeout(fail, 45000);
    host.addEventListener('error', fail);
    window.addEventListener('room-reader', reader);
    return () => {
      clearTimeout(timeout);
      host.removeEventListener('error', fail);
      host.removeEventListener('load', loaded);
      window.removeEventListener('room-reader', reader);
    };
  }, [reader]);
  useEffect(() => {
    const host = ref.current!;
    const screen = host.contentWindow as OfficeWindow;
    const game = host.parentElement!;
    const send = () => {
      if (frame) screen.terminal?.draw(frame, confidence);
    };
    const click = (selector: string) => {
      const key = game.querySelector<HTMLButtonElement>(selector);
      if (!key || key.disabled) return reader();
      key.click();
    };
    screen.command = (action, value) => {
      if (action === 'reader') return reader();
      if (action === 'classic' && frame?.phase === 'start') {
        try { localStorage.setItem('tt.office.classic', '1'); } catch {}
        return classic();
      }
      if (action === 'audio' && frame) {
        try { localStorage.setItem('sfx_enabled', String(!frame.sound)); } catch {}
        window.dispatchEvent(new CustomEvent('sfx-change', { detail: !frame.sound }));
      }
      if (frame?.phase === 'start') {
        const choices: Record<string,string> = {start:'free', daily:'daily', duel:'duel', survival:'survival', study:'study'};
        if (Object.hasOwn(choices, action)) click('[data-mode=' + choices[action] + ']');
      }
      if (frame?.phase === 'playing') {
        if (action === 'quit') click('[aria-label="Quit game"]');
        if (action === 'dial' && value && [1,2,3].includes(value)) turn(value);
        if (confidence && (action === 'phishing' || action === 'legit')) click('[data-answer="' + action + '"]');
      }
      if (action === 'next' && frame?.phase === 'feedback') click('[data-room-feedback] [data-room-key]');
      if (action === 'home' && (frame?.phase === 'summary' || frame?.phase === 'daily_complete')) click('[data-return-to-desk]');
    };
    // Navigation replaces the initial about:blank global.
    const bind = screen.command;
    const loaded = () => {
      screen.command = bind;
      send();
    };
    host.addEventListener('load', loaded);
    send();
    return () => {
      host.removeEventListener('load', loaded);
      delete screen.command;
    };
  }, [frame, confidence, reader, turn, classic]);
  return <>
    {boot.amount < 100 && <OfficeBoot {...boot} skip={classic} />}
    <iframe data-office-room="" ref={ref} src={source} inert={access} aria-hidden={access || undefined} title="Threat Terminal office"
    style={{position:'fixed', inset:0, width:'100%', height:'100dvh', background:'#06100f', border:0, zIndex:120}} />
  </>;
}
