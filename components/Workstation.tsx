import type { ReactNode } from 'react';

const icons = {
  moon: 'M7 1H4v1H3v1H2v2H1v6h1v2h1v1h2v1h6v-1h2v-1h1v-2h1V9h-2v1H9V9H7V7H6V3h1z M12 1h1v2h2v1h-2v2h-1V4h-2V3h2z',
  sound:
    'M0 5h3V4h1V3h1V2h2v12H5v-1H4v-1H3v-1H0zm9 0h2v1h1v1h1V6h1V5h2v2h-1v2h1v2h-2v-1h-1V9h-1v1h-1v1H9V9h1V7H9z',
  user: 'M5 1h6v1h1v5h-1v1H5V7H4V2h1zm-1 9h8v1h2v1h1v3H1v-3h1v-1h2z',
  clock:
    'M5 0h6v1h2v2h2v2h1v6h-1v2h-2v2h-2v1H5v-1H3v-2H1v-2H0V5h1V3h2V1h2zm0 2v1H3v2H2v6h1v2h2v1h6v-1h2v-2h1V5h-1V3h-2V2z M7 4h2v4h3v2H7z',
  bolt: 'M8 0h6l-5 6h5L4 16l2-7H2z',
  mail: 'M0 2h16v12H0zm2 2v1h1v1h2v1h2v1h2V7h2V6h2V5h1V4zm0 3v5h12V7h-1v1h-2v1H9v1H7V9H5V8H3V7z',
  open: 'M7 0h2v1h2v1h2v1h1v1h2v11H0V4h2V3h1V2h2V1h2zM2 6l6 4 6-4-6-4zm0 2v5h12V8l-6 4z',
  lock: 'M5 1h6v1h1v1h1v4h1v8H2V7h1V3h1V2h1zm1 2v1H5v3h6V4h-1V3zm1 6v3h2V9z',
  down: 'M1 5h3l4 4 4-4h3l-7 7z',
  file: 'M2 0h8v1h1v1h1v1h1v1h1v12H2zm2 2v12h8V6H8V2zm2 6h4v1H6zm0 3h4v1H6z',
  lens: 'M3 0h6v1h2v2h1v6h-1v1h1v1h1v1h1v1h1v1h1v2h-3v-1h-1v-1h-1v-1h-1v-1H9v-1H8v1H3v-1H1V9H0V3h1V1h2zm0 2v1H2v6h1v1h6V9h1V3H9V2zm1 2h3v1H5v2H4z',
  x: 'M2 1l6 6 6-6 1 2-5 5 5 5-1 2-6-6-6 6-1-2 5-5-5-5z',
  menu: 'M1 2h14v2H1zm0 5h14v2H1zm0 5h14v2H1z',
  right: 'M0 7h11L7 3h3l6 5-6 5H7l4-4H0z',
  flag: 'M1 1h8v2h6v8H8V9H3v6H1z',
  volume: 'M0 5h3V4h1V3h1V2h2v12H5v-1H4v-1H3v-1H0zM9 5h2v6H9zm4-2h2v10h-2z',
  start: 'M2 0v16l13-8zm2 4 7 4-7 4z',
};

export function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg aria-hidden="true" className={`pixel ${name}`} viewBox="0 0 16 16">
      <path fill="currentColor" fillRule="evenodd" d={icons[name]} />
    </svg>
  );
}

export function Hardware({ part }: { part: 'monitor' | 'printer' | 'tray' | 'scope' }) {
  return <span className={`sprite ${part}`} aria-hidden="true" />;
}

interface Props {
  screen: 'landing' | 'terminal' | 'research' | 'inbox' | 'feedback' | 'results' | 'intel' | 'methodology';
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
  prompt: string;
  info?: ReactNode;
  controls?: ReactNode;
}

export function Workstation({ screen, title, actions, children, prompt, info, controls }: Props) {
  const playing = screen === 'inbox' || screen === 'feedback';
  return (
    <div className={`model80 ${screen} ${playing ? 'play' : 'outside'}`}>
      <div className="case">
        <div className="plate" aria-hidden="true">
          <i />
          <strong>
            <b className="mark" />
            THREAT TERMINAL
          </strong>
          <em>MODEL 80</em>
          <div className="vents" />
          <span>POWER</span>
          <b className="led" />
          <i />
        </div>
        <div className="rim">
          <div className="glass">
            <div className="ribbon">
              <strong>
                <Icon name="moon" />
                NIGHT SHIFT
              </strong>
              <div className="lines" />
              {title && (
                <>
                  <em>{title}</em>
                  <div className="lines" />
                </>
              )}
              {actions}
            </div>
            {children}
            <div className="prompt">
              <strong>
                &gt; {prompt}
                {!playing && <i className="cursor" aria-hidden="true" />}
              </strong>
              {info && <span>{info}</span>}
            </div>
          </div>
        </div>
        {controls ?? (
          <div className="lip" aria-hidden="true">
            <i />
            <div className="grill" />
            <i />
          </div>
        )}
      </div>
    </div>
  );
}
