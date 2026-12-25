import styles from './Deadlock.module.css';
import { EVIDENCE_BONUS } from '@/lib/roguelike';

export function Tower({ floor, breach }: { floor: number; breach: boolean }) {
  return <svg className={styles.tower} viewBox="0 0 300 80" aria-hidden="true">
    {Array.from({length: 5}, (_, i) => {
      const x = 35 + i * 57;
      return <g key={i} transform={`translate(${x} ${53-i*8})`} stroke={i === floor && breach ? '#ff9966' : 'currentColor'} opacity={i > floor ? .36 : 1}>
        {i < 4 && <path d="M18 0H26L34 -8H40" fill="none" strokeDasharray={i >= floor ? '2 3' : undefined}/>}
        <path d="M-19 0L0 -10L19 0V9L0 19L-19 9Z M-19 0L0 10L19 0 M0 10V19" fill="#071c1c"/>
        <path d="M-12 0L0 -6L12 0L0 6Z" fill={i <= floor ? (i === floor && breach ? '#ff9966' : 'currentColor') : 'none'}/>
        {i === floor && <path className={styles.pointer} d="M-5 -21L0 -16L5 -21" fill="none" strokeWidth="3"/>}
      </g>;
    })}
  </svg>;
}

export function Incident({ title, body, breach, bonus, check, pick, choose }: {
  title?: string; body: string; breach: boolean; bonus: number;
  check: { prompt: string; options: string[] }; pick: string | null; choose: (value: string | null) => void;
}) {
  const [log, request] = body.split('\n\nLATEST REQUEST\n');
  const answered = pick !== null;
  return <section className={styles.case} data-risk={breach}>
    <header>
      <svg viewBox="0 0 64 64" aria-hidden="true" stroke="currentColor" fill="none">
        <circle cx="32" cy="32" r="29" strokeDasharray="3 3"/><circle cx="32" cy="32" r="23"/>
        <path d="M32 12L48 19V34L42 44L32 51L22 44L16 34V19Z M23 27L32 32L41 27 M32 32V43" strokeWidth="2"/>
        <path className={styles.scan} d="M6 32H58" strokeWidth="2"/>
      </svg>
      <div><b>{breach ? 'BREACH' : 'PATROL'} / BOSS</b><h2>{title}</h2></div>
      <div>+{bonus} INTEL<br/>{breach ? '2 LIVES' : '1 LIFE'} AT RISK</div>
    </header>
    <div className={styles.records}>
      <div><b>VERIFIED LOG</b>{log.split('\n').map(line => <p key={line}>{line}</p>)}</div>
      <div><b>LATEST REQUEST</b><p>{request}</p></div>
    </div>
    <fieldset>
      <legend>1 / VERIFY THE LOG / +{EVIDENCE_BONUS} INTEL WITH CORRECT VERDICT</legend>
      <p>{check.prompt}</p>
      <div>{check.options.map(option => <button key={option} type="button" aria-pressed={pick === option}
        onClick={() => choose(option)}>{option}</button>)}</div>
      <button type="button" aria-pressed={pick === ''} onClick={() => choose('')}>Skip bonus question</button>
    </fieldset>
        <p className={styles.hint} role="status">{answered
      ? '2 / Is the latest request phishing or legitimate?'
      : 'Choose an answer above, or skip the bonus to classify the request.'}</p>
  </section>;
}
