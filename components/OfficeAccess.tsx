import { useState, type ComponentProps, type ReactNode } from 'react';
import { AuthFlow } from './AuthFlow';
import styles from './OfficeAccess.module.css';

type Props = Pick<ComponentProps<typeof AuthFlow>, 'onSignIn' | 'onVerifyCode'> & { setup: ReactNode };

export function OfficeAccess({ setup, ...auth }: Props) {
  const [login, setLogin] = useState(() => {
    try { return localStorage.getItem('tt.office.welcome') === '1'; }
    catch { return false; }
  });
  function enter() {
    try { localStorage.setItem('tt.office.welcome', '1'); } catch {}
    setLogin(true);
  }
  return (
    <section className={styles.desk} aria-label="Threat Terminal"
      onInputCapture={() => window.dispatchEvent(new Event('office-input'))}>
      <div className={styles.screen}>
        <div className={styles.content}>
          <header><span>TT-86 / NIGHT DESK</span><i /> {setup ? 'PROFILE' : login ? 'SIGN IN' : 'SIGINT'}</header>
          {setup || (login ? <>
            <h1>Operator access</h1>
            <AuthFlow headless office {...auth} onCancel={() => setLogin(false)} />
            <button type="button" className={styles.back} onClick={() => setLogin(false)}>Return to briefing</button>
          </> : <>
            <h1>THREAT<br />TERMINAL<span aria-hidden="true">_</span></h1>
            <p>You&apos;re on the night shift. Read the inbox and decide which messages are phishing.</p>
            <p>Play at the desk, or explore the office to find out why the last operator disappeared.</p>
            <button className={styles.start} onClick={enter}>Sign in or create account <span aria-hidden="true">&gt;</span></button>
          </>)}
        </div>
      </div>
    </section>
  );
}
