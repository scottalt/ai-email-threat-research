'use client';

import Link from 'next/link';
import { Hardware, Icon, Workstation } from './Workstation';

export function ResearchIntro({ onBegin }: { onBegin: () => void }) {
  return (
    <Workstation screen="research" title="Research brief" prompt="Ready to begin" info="10 emails">
      <div className="screen">
        <div className="intro">
          <Hardware part="scope" />
          <h1>State of phishing in the GenAI era</h1>
          <p>
            You are participating in an anonymous research study measuring which phishing techniques humans
            most likely miss when linguistic quality is no longer a reliable signal.
          </p>
          <p>
            All emails in this deck are AI-generated. Grammar and spelling will be perfect. Your job is to
            find the forensic signals.
          </p>
        </div>
        <div className="twins">
          <section>
            <h2>What to check</h2>
            <article>
              <Icon name="user" />
              <div>
                <h3>Sender domain</h3>Select Show address next to the sender name to reveal the actual email
                address.
              </div>
            </article>
            <article>
              <Icon name="file" />
              <div>
                <h3>Attachment name</h3>Check for suspicious filenames.
              </div>
            </article>
            <article>
              <Icon name="lens" />
              <div>
                <h3>URL destinations</h3>Select any link to inspect the full URL without visiting it.
              </div>
            </article>
          </section>
          <section>
            <h2>What we record</h2>
            <p>Sign-in required. You receive a 6-digit code by email. No password is needed.</p>
            <p>
              We record your answer, confidence, response time, scroll depth, URL inspection, session position
              and self-reported background.
            </p>
            <p>
              Your email is used for sign-in only and is never stored in the research dataset. No IP,
              location, or identifying information is recorded.
            </p>
            <Link href="/methodology" className="link">
              Research methodology
            </Link>
          </section>
        </div>
        <div className="end">
          <button onClick={onBegin} className="primary">
            Begin research
          </button>
          <small>
            10 answers unlock PvP. 20 unlock Daily Challenge. 30 unlock Freeplay.{' '}
            <Link href="/intel/player">Preview</Link>.<br />
            For educational and research purposes only. All emails are fictional and AI-generated. Brand names
            are used for realism and do not imply endorsement. <Link href="/privacy">Privacy</Link> ·{' '}
            <Link href="/terms">Terms</Link>
          </small>
        </div>
      </div>
    </Workstation>
  );
}
