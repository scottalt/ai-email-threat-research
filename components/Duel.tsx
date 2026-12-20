import { useState } from 'react';
import { H2H_CARDS_PER_MATCH as total } from '@/lib/h2h';
import s from './Duel.module.css';

export function Signal({ locked = false }: { locked?: boolean }) {
  return <svg viewBox="0 0 320 58" className={s.scope} aria-hidden="true">
    {[1,-1].map(side => <g key={side} transform={`translate(160 29) scale(${side} 1)`} stroke={side === 1 ? '#ff7696' : 'currentColor'} fill="none">
      <path opacity=".4" d="M34 -17H90L106 -3H159 M34 17H90L106 3H159 M38 0H82"/>
      {Array.from({length:13},(_,i)=><path key={i} d={`M${41+i*9} -24v4m0 40v4`} opacity=".5"/>)}
      <path className={locked ? '' : s.ping} strokeWidth="2" d="M120 0H88L80 -9L74 11L68 -4L62 0H28"/>
      <path d="M0 -25L22 -13V13L0 25" strokeWidth="2"/>
    </g>)}
    <text x="160" y="34" fill="currentColor" fontSize="15" fontWeight="900" textAnchor="middle">VS</text>
  </svg>;
}

export function Race({ mine, rival, name, out }: { mine:number; rival:number; name:string; out:boolean }) {
  const [focus, setFocus] = useState(false);
  const gap = mine - rival;
  return <section className={s.race} aria-label="Match progress">
    <div className={s.meta}>
      <strong aria-live="polite">{focus ? 'FOCUS' : out ? 'RIVAL OUT' : gap === 0 ? 'LEVEL' : gap > 0 ? `AHEAD BY ${gap}` : `BEHIND BY ${-gap}`}</strong>
      <span>{mine === total - 1 ? 'FINAL CARD' : `CARD 0${mine+1}`}</span>
      <button aria-pressed={focus} onClick={()=>setFocus(!focus)}>{focus ? 'Show rival' : 'Hide rival'}</button>
    </div>
    {[mine, rival].map((count, row) => <div key={row} className={s.track} data-away={!!row}>
      <b>{row ? focus ? 'HIDDEN' : name : 'YOU'}</b>
      <div>{Array.from({length:total},(_,i)=><i key={i} data-done={i<count && !(row && focus)} data-current={i===count && !(row && (focus || out))}/>)}</div>
      <span>{row && focus ? '—' : row && out ? 'OUT' : `${count}/${total}`}</span>
    </div>)}
  </section>;
}

type PracticeCard = { index:number; from:string; subject?:string; body:string; isPhishing:boolean; explanation?:string };

export function Runback({ card }: { card:PracticeCard }) {
  const [pick, setPick] = useState<boolean | null>(null);
  return <details className={s.practice}>
    <summary>RETRY CARD {card.index+1} · UNRANKED</summary>
    <p>Private practice. Your result stays the same.</p>
    <b>{card.from}</b>
    <p>{card.subject}</p>
    <div className={s.message}>{card.body}</div>
    {pick === null ? <div className={s.choices}>
      <button onClick={()=>setPick(true)}>Phishing</button>
      <button onClick={()=>setPick(false)}>Legit</button>
    </div> : <p role="status"><strong>{pick === card.isPhishing ? 'Correct' : 'Missed'} · {card.isPhishing ? 'Phishing' : 'Legitimate'}</strong><br/>{card.explanation}</p>}
  </details>;
}
