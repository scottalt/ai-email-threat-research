'use client';

import { useContext, useEffect, useRef, useState } from 'react';
import { getCtx, isSfxEnabled } from '@/lib/sounds';
import { syllable } from '@/lib/room-voice';
import { RoomRadio } from './RoomPilot';
import styles from './RoomPilot.module.css';

type Props = { text: string; tone?: number; onFinish?: () => void };

// Studio's radio, typewriter and mouth use a single clock. No gameplay waits on audio.
export function RadioLine({ text, tone = 1, onFinish }: Props) {
  const pulse = useContext(RoomRadio);
  const label = useRef<HTMLSpanElement>(null);
  const [take, replay] = useState(0);
  const finish = useRef(onFinish);
  useEffect(() => {
    finish.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    const node = label.current;
    if (!pulse || !node) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sources: OscillatorNode[] = [];
    let frame = 0;
    let stopped = false;
    const stop = () => {
      stopped = true;
      cancelAnimationFrame(frame);
      for (const source of sources) source.stop();
      pulse(0);
      node.textContent = text;
      delete node.dataset.beat;
    };
    function complete() {
      if (stopped) return;
      stop();
      finish.current?.();
    }
    function visibility() {
      if (document.hidden) complete();
    }
    function mute() {
      if (!isSfxEnabled()) complete();
    }

    const start = () => {
      if (stopped) return;
      if (document.hidden || (still && !take)) return complete();
      let ctx: AudioContext | undefined;
      if (!node.closest('[data-voice="off"]') && typeof AudioContext !== 'undefined' && isSfxEnabled()) {
        try {
          const audio = getCtx();
          if (audio.state === 'running') ctx = audio;
        } catch {
          /* The caption also runs without Web Audio. */
        }
      }
      const startTime = (ctx?.currentTime ?? 0) + 0.055;
      const wall = performance.now() + 55;
      const events: { at: number; end: number; beat: number }[] = [];
      let seconds = 0,
        index = 0,
        beat = 0,
        cursor = 0;
      const tempo = tone > 1 ? 0.91 : tone < 1 ? 1.14 : 1;
      for (const part of text.match(/[a-z0-9']{1,3}|[\s\S]/gi) ?? []) {
        const voiced = /[a-z0-9]/i.test(part);
        const duration = voiced
          ? tempo * [0.119, 0.099, 0.133, 0.108][beat % 4]
          : /[.!?]/.test(part)
            ? 0.215
            : part === ','
              ? 0.15
              : 0.047;
        if (voiced) {
          beat++;
          const vowel = part.toLowerCase().match(/[aeiou]/)?.[0] ?? part[0];
          if (ctx) {
            try {
              sources.push(
                syllable(
                  ctx,
                  vowel,
                  beat,
                  startTime + seconds,
                  tone,
                  part,
                  text[index + part.length] === '?',
                ),
              );
            } catch {
              ctx = undefined;
            }
          }
        }
        for (let j = 0; j < part.length; j++) {
          events.push({
            at: seconds + (j * duration) / part.length,
            end: ++index,
            beat: voiced ? beat : 0,
          });
        }
        seconds += duration;
      }
      node.textContent = still ? text : '';
      const update = () => {
        if (stopped) return;
        const elapsed =
          ctx?.state === 'running'
            ? (ctx.getOutputTimestamp?.().contextTime || ctx.currentTime) - startTime
            : (performance.now() - wall) / 1000;
        let current;
        while (cursor < events.length && events[cursor].at <= elapsed) current = events[cursor++];
        if (current && !still) {
          node.textContent = text.slice(0, current.end);
          node.dataset.beat = String(current.beat % 3);
          pulse(current.beat);
        }
        if (elapsed >= seconds) complete();
        else frame = requestAnimationFrame(update);
      };
      update();
    };
    const timer = window.setTimeout(start, take ? 35 : 220);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('sfx-change', mute);
    window.addEventListener('room-silence', complete);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('sfx-change', mute);
      window.removeEventListener('room-silence', complete);
      stop();
    };
  }, [pulse, text, tone, take]);

  if (!pulse) return null;
  return (
    <div className={styles.radio}>
      <button type="button" data-replay="" aria-label="Replay SIGINT" onClick={() => replay((n) => n + 1)}>
        SIGINT &#9656;
      </button>
      <span aria-label={text} ref={label} />
    </div>
  );
}
