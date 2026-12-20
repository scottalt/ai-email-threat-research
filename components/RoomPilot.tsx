'use client';

import { createContext, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Office, OfficeFeed, type DisplayFrame } from './Office';
import Link from 'next/link';
import { NAV_LINKS } from './NavBar';
import { getCtx, isSfxEnabled } from '@/lib/sounds';
import { ambience, switchSound } from '@/lib/room-ambience';
import { officeRequested } from '@/lib/room-preview';
import styles from './RoomPilot.module.css';

type Receiver = { power: (on: boolean, level?: number) => void; wide: () => void; setRoom: (lit: boolean, voice: boolean) => void; focus: () => void; pulse: (beat: number) => void };
export const RoomRadio = createContext<Receiver['pulse'] | null>(null);
export const RoomDial = createContext<((level: number, turn?: (level: number) => void) => void) | null>(null);
export const CrtDisplay = createContext(false);

export type RoomView = 'menu' | 'freeplay' | 'session' | 'classic';
type RoomModule = {
  attachRoom: (stage: HTMLElement, options: {
    signal: AbortSignal;
    opening: boolean;
    powered: boolean;
    reduced: boolean;
    onFallback: () => void;
  }) => Promise<Receiver | null>;
};

// Keep the renderer and its imperative DOM completely separate from React's game.
const entry = '/room/c922a97d8bcd/room.js';

export function RoomPilot({ children, access }: {
  access: boolean;
  children: (report: (view: RoomView) => void) => ReactNode;
}) {
  const receiver = useRef<Receiver | null>(null);
  const pulse = useCallback((beat: number) => receiver.current?.pulse(beat), []);
  const stage = useRef<HTMLDivElement>(null);
  const game = useRef<HTMLDivElement>(null);
  // The dynamic Game mounts at the menu, sometimes after a reduced-motion entry.
  const view = useRef<RoomView>('menu');
  const cancelled = useRef(false);
  const active = useRef(false);
  const session = useRef<AbortController | null>(null);
  const [status, setStatus] = useState<'off' | 'ready' | 'boot' | 'opening' | 'desk' | 'starting' | 'zoom' | 'phone'>('off');
  const [native, setNative] = useState(false);
  const [frame, publish] = useState<DisplayFrame | null>(null);
  const study = native && frame?.mode === 'research';
  const panel = native && (frame?.mode === 'h2h' || frame?.mode === 'roguelike');
  const [large, setLarge] = useState(false);
  const [setting, setSetting] = useState(0);
  const [inClassic, setInClassic] = useState(false);
  const [resume, setResume] = useState<'desk' | 'story' | null>(null);
  const previousShift = useRef<'desk' | 'story'>('desk');
  const reader = useCallback(() => {
    const host = game.current?.parentElement?.querySelector('iframe');
    previousShift.current = host?.contentDocument?.body?.dataset.route === 'story' ? 'story' : 'desk';
    setNative(false);
  }, []);
  const backToOffice = () => {
    try { localStorage.removeItem('tt.office.classic'); } catch {}
    setInClassic(false);
    cancelled.current = false;
    active.current = true;
    setSleeping(false);
    setLarge(false);
    setResume(atMenu ? null : previousShift.current);
    setNative(true);
    setStatus('phone');
  };
  const turn = useCallback((value: number) => dial.current.turn?.(value), []);
  const [atMenu, setAtMenu] = useState(true);
  const [fallback, setFallback] = useState('');
  const [attempt, retry] = useState(0);
  const [lit, setLit] = useState(true);
  const [voice, setVoice] = useState(true);
  const [wide, setWide] = useState(false);
  const dial = useRef<{ level: number; turn?: (level: number) => void }>({level: 1});
  const registerDial = useCallback((level: number, turn?: (value: number) => void) => {
    setSetting(turn ? level : 0);
    dial.current = {level, turn};
    if (turn) receiver.current?.power(true, level || 1);
  }, []);
  const [office, setOffice] = useState(false);
  const [sleeping, setSleeping] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const full = status === 'phone' || (status === 'ready' && expanded);
  const opening = ['boot', 'opening', 'desk', 'starting', 'zoom'].includes(status);

  // Keep the rain alive across the camera transition, independent of WebGL.
  const audible = status !== 'off' && !native;
  useEffect(() => {
    if (!audible || typeof AudioContext === 'undefined') return;
    let rain: ReturnType<typeof ambience> | undefined;
    const panel = stage.current;
    const blinds = (event: Event) => rain?.blinds((event as CustomEvent<number>).detail);
    panel?.addEventListener('blinds-position', blinds);
    const sync = () => rain?.(isSfxEnabled() && !document.hidden);
    function preference(event: Event) {
      if (!rain && isSfxEnabled()) gesture(event);
      else sync();
    }
    function gesture(event: Event) {
      if (!isSfxEnabled() || document.hidden) return;
      try {
        const ctx = getCtx();
        if (ctx.state !== 'running') void ctx.resume().catch(() => {});
        if (!rain) {
          rain = ambience(ctx);
          sync();
        }
        if (event.target instanceof Element && event.target.closest('button,a,[role="button"]')) {
          switchSound(ctx, event.target.closest('#crt-power') ? 'power' : event.target.closest('[data-room-key]') ? 'dial' : 'button');
        }
      } catch { /* Audio availability never gates input. */ }
    }
    document.addEventListener('click', gesture, true);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('sfx-change', preference);
    return () => {
      document.removeEventListener('click', gesture, true);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('sfx-change', preference);
      panel?.removeEventListener('blinds-position', blinds);
      rain?.dispose();
    };
  }, [audible]);

  const enter = useCallback(() => {
    if (cancelled.current || view.current === 'classic') return;
    active.current = true;
    session.current?.abort();
    setWide(false);
    setExpanded(false);
    setSleeping(false);
    setStatus('phone');
  }, []);

  useEffect(() => {
    if (status === 'starting') {
      const timer = window.setTimeout(() => {
        active.current = true;
        setStatus('ready');
      }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1450);
      return () => clearTimeout(timer);
    }
    if (status !== 'zoom') return;
    const timer = window.setTimeout(enter, 690);
    return () => clearTimeout(timer);
  }, [status, enter]);

  const classic = useCallback(() => {
    setInClassic(true);
    cancelled.current = true;
    active.current = false;
    session.current?.abort();
    setSleeping(false);
    setNative(false);
    setStatus('off');
  }, []);

  const report = useCallback((next: RoomView) => {
    if (active.current && game.current) {
      game.current.scrollTop = 0;
      if (game.current.closest('[data-pilot="phone"]')) window.scrollTo(0, 0);
    }
    if (next === 'menu') setLarge(false);
    view.current = next;
    setAtMenu(next === 'menu');
    if (next === 'classic') classic();
    // Starting a round during preparation pins the full CRT for the round.
    else if (next !== 'menu' && !active.current && session.current) enter();
  }, [classic, enter]);

  useEffect(() => {
    if (new URLSearchParams(location.search).get('room') !== '1') return;
    if (!attempt && process.env.NEXT_PUBLIC_ROOM_PREVIEW === '1'
        && new URLSearchParams(location.search).get('office') === '1') {
      queueMicrotask(() => {
        if (cancelled.current) return;
        try { sessionStorage.setItem('tt.office.visited', '1'); } catch {}
        try {
          if (localStorage.getItem('tt.office.classic') === '1') return classic();
        } catch {}
        setNative(true);
        enter();
      });
      return;
    }
    const desktop = matchMedia('(min-width: 760px) and (min-height: 420px) and (min-aspect-ratio: 11/10)');
    const phone = !desktop.matches && (attempt > 0 || new URLSearchParams(location.search).get('phone') === '1');
    const params = new URLSearchParams(location.search);
    if (cancelled.current) return;
    if (!attempt && (params.get('view') === 'crt' || (!desktop.matches && !phone))) {
      queueMicrotask(enter);
      return;
    }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const intro = !reduced && (attempt > 0 || params.get('intro') !== '0');
    const host = stage.current!;
    const content = game.current!;
    const controller = new AbortController();
    const { signal } = controller;
    session.current = controller;
    const fail = (reason?: unknown) => {
      if (signal.aborted) return;
      setFallback(typeof reason === 'string' ? reason : '3D room unavailable');
      enter();
    };
    const timer = window.setTimeout(() => fail('Office loading timed out'), 60000);
    if (intro) {
      host.addEventListener('studio-ready', () => {
        clearTimeout(timer);
        setStatus('desk');
      }, { signal });
    }
    desktop.addEventListener('change', () => fail('Window size changed'), { signal });
    const observer = new ResizeObserver(() => {
      if (!phone && receiver.current && host.querySelector<HTMLElement>('[data-display]')?.style.width) fit();
    });
    function fit() {
      const screen = host.querySelector<HTMLElement>('[data-display]')!;
      const { left, top, width, height } = screen.style;
      if (host.classList.contains('flat') || !width || !height) {
        fail('Office needs a wider window');
        return;
      }
      Object.assign(content.style, { left, top, width, height });
    }
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      receiver.current = null;
      observer.disconnect();
      content.removeAttribute('style');
    }, { once: true });

    async function start() {
      const renderer: RoomModule = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ entry);
      if (signal.aborted) return;
      if (intro && phone) setStatus('opening');
      const result = await renderer.attachRoom(host, {
        signal, opening: intro, powered: phone, reduced, onFallback: fail,
      });
      if (signal.aborted) return;
      if (!result || view.current !== 'menu') return fail();
      receiver.current = result;
      if (phone) return;
      if (intro) setStatus('opening');
      observer.observe(host.querySelector('[data-display]')!);
      if (!intro) {
        clearTimeout(timer);
        fit();
        if (!signal.aborted) setStatus('desk');
      }
    }
    // Defer past Strict Mode's probe mount. Load the renderer only for an opted-in session.
    queueMicrotask(() => {
      if (signal.aborted) return;
      if (phone && !intro) return enter();
      if (!phone) host.setAttribute('data-devices', '');
      setFallback('');
      setOffice(!phone);
      setStatus('boot');
      start().catch(fail);
    });
    return () => {
      active.current = false;
      controller.abort();
    };
  }, [classic, enter, attempt]);

  useEffect(() => {
    if (status === 'ready' || status === 'desk') receiver.current?.setRoom(lit, voice);
    if (!voice || sleeping) window.dispatchEvent(new Event('room-silence'));
  }, [status, lit, voice, sleeping]);

  const changeView = () => {
    if (wide) receiver.current?.focus();
    else receiver.current?.wide();
    setWide(!wide);
  };

  const skip = () => {
    if (!office || !receiver.current) return enter();
    receiver.current.focus();
    stage.current?.dispatchEvent(new Event('studio-ready'));
  };

  const power = () => {
    const device = receiver.current;
    if (!device) return;
    if (status === 'desk') {
      device.power(true);
      device.focus();
      setStatus('starting');
    } else if (status === 'ready') {
      device.power(sleeping, dial.current.level || 1);
      setSleeping(!sleeping);
    }
  };

  return (
    <div className={styles.pilot} data-native={native && !access || undefined} data-access={access || undefined} data-study={study || undefined} data-panel={panel ? frame?.mode : undefined} data-phase={panel ? frame?.phase : undefined} data-large={large || undefined} data-voice={voice && !sleeping ? "on" : "off"} data-sleep={sleeping || undefined} data-office={office || undefined} data-pilot={access || study ? 'off' : full ? 'phone' : status} data-state={status} data-room-audio={audible || undefined} data-opening={opening || undefined}>
      <div ref={stage} className={styles.stage} data-devices={office ? '' : undefined}
        data-live={office && !full && (status === 'desk' || status === 'ready') || undefined}>
        <button id="lamp" className="device" aria-label="Desk lamp" aria-pressed={lit}
          title={lit ? 'Turn lamp off' : 'Turn lamp on'} onClick={() => setLit(v => !v)} />
        <button id="lamp-chain" className="device" aria-label="Pull lamp chain" title="Pull lamp chain" />
        <button id="blinds" className="device" aria-label="Window blinds" />
        <button id="rx-voice" className="device" aria-label="SIGINT voice" aria-pressed={voice}
          title={voice ? 'Mute SIGINT' : 'Enable SIGINT'} onClick={() => setVoice(v => !v)} />
        <button id="rx-play" className="device" aria-label="Play radio message" title="Replay SIGINT"
          disabled={sleeping || status !== 'ready'}
          onClick={() => {
            setVoice(true);
            requestAnimationFrame(() => game.current?.querySelector<HTMLButtonElement>('[data-replay]')?.click());
          }} />
        <button id="crt-dial" className="device" aria-label="Confidence dial" title="Turn to change confidence"
          disabled={sleeping || status !== 'ready' || atMenu}
          onKeyDown={event => {
            const step = ['ArrowRight', 'ArrowUp'].includes(event.key) ? 1 : ['ArrowLeft', 'ArrowDown'].includes(event.key) ? -1 : 0;
            if (step) { event.preventDefault(); dial.current.turn?.(Math.max(1, Math.min(3, dial.current.level + step))); }
          }}
          onClick={() => dial.current.turn?.(dial.current.level % 3 + 1)}
          onWheel={event => {
            const {level, turn} = dial.current;
            if (!sleeping && turn) turn(Math.max(1, Math.min(3, level + (event.deltaY < 0 ? 1 : -1))));
          }} />
        <button id="crt-power" type="button" className={styles.power}
          hidden={!office || full || (status !== 'desk' && status !== 'ready')}
          aria-label={status === 'desk' || sleeping ? 'Power on monitor' : 'Power off monitor'}
          onClick={power}>
          {(sleeping || status === 'desk') && <span>Power on</span>}
        </button>
        <div data-display=""><div className="raster" />
          {status === 'starting' && <div className={styles.startup}><small>TT-86 / SYSTEM ONLINE</small><strong>THREAT TERMINAL</strong><i /></div>}
          {!office && (status === 'desk' || status === 'zoom') && <strong className={styles.title}>THREAT<br />TERMINAL</strong>}</div>
      </div>
      {opening && !(office && (status === 'desk' || status === 'starting')) && (
        <button type="button" className={styles.enter} onClick={() => status === 'desk' ? setStatus('zoom') : skip()}>
          {status === 'desk' ? 'Enter terminal' : office && status === 'boot' ? 'Open without 3D' : 'Skip opening'}
        </button>
      )}
      {full && !access && <div className={styles.tube} aria-hidden="true">
        <div className={styles.glass} />
        <div className={styles.badge}><i /> TT-86 <span /> <b /></div>
      </div>}
      {!access && !native && status === 'off' && inClassic && (atMenu || officeRequested()) &&
        <button type="button" className={styles.returnKey} onClick={() => {
          if (officeRequested()) backToOffice();
          else { setInClassic(false); cancelled.current = false; retry(n => n + 1); }
        }}>Back to office</button>}
      {native && <Office access={access} resume={resume} frame={access ? null : frame} confidence={setting} turn={turn} reader={reader} classic={classic} />}
      <div ref={game} aria-hidden={(!access && native && !study && !panel) || undefined} className={styles.game} inert={opening || sleeping}>
        {panel && <div className={styles.panelBar}>
          <b>{frame?.mode === 'h2h' ? 'PvP / Ranked' : 'Deadlock / Survival'}</b>
          <button type="button" aria-pressed={large} onClick={() => setLarge(!large)}>{large ? 'Fit monitor' : 'Expand'}</button>
        </div>}
        {!access && !native && (full || status === 'ready') && <header className={styles.consoleBar}>
          {officeRequested() ? <button onClick={backToOffice}>Back to office</button> : status === 'phone' && atMenu && !matchMedia('(prefers-reduced-motion: reduce)').matches
            ? <button title={fallback || 'Reopen the office'} onClick={() => retry(n => n + 1)}>{fallback ? fallback + ' / Retry' : 'Open office'}</button>
            : <span>TT-86 <b>/</b> TERMINAL</span>}
          {status === 'ready' && !expanded && <button onClick={changeView}>{wide ? 'Zoom in' : 'Desk view'}</button>}
          {status === 'ready' && <button onClick={() => setExpanded(!expanded)}>{expanded ? 'Back to office' : 'Enlarge screen'}</button>}
          <button onClick={classic}>Classic view</button>
          <details>
            <summary>Menu</summary>
            <div>
              {NAV_LINKS.slice(1).map(link => <Link key={link.path} href={link.path} prefetch={false}>{link.label}</Link>)}
              <Link href="/changelog" prefetch={false}>WHAT&apos;S NEW</Link>
              <Link href="/intel/player" prefetch={false}>INTEL</Link>
              <Link href="/privacy" prefetch={false}>PRIVACY</Link>
              <Link href="/terms" prefetch={false}>TERMS</Link>
              <Link href="/methodology" prefetch={false}>METHODOLOGY</Link>
            </div>
          </details>
        </header>}
        <OfficeFeed.Provider value={native && !access ? publish : null}>
        <RoomRadio.Provider value={!access && !native && (full || status === 'ready') ? pulse : null}>
          <RoomDial.Provider value={(!study && !panel && native) || status === 'ready' ? registerDial : null}>
          <CrtDisplay.Provider value={!access && !study && (full || status === 'ready')}>{children(report)}</CrtDisplay.Provider>
          </RoomDial.Provider>
        </RoomRadio.Provider>
        </OfficeFeed.Provider>
      </div>
    </div>
  );
}
