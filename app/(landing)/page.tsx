import { Hardware, Icon, Workstation } from '@/components/Workstation';
import Link from 'next/link';
import { getSupabaseAdminClient, fetchAllRows } from '@/lib/supabase';

export const revalidate = 300; // 5-minute ISR cache

async function getStats() {
  try {
    const supabase = getSupabaseAdminClient();

    // Use fetchAllRows (same as admin endpoint) to paginate past Supabase's 1000-row limit
    const answers = await fetchAllRows(({ from, to }) =>
      supabase.from('answers').select('correct, player_id').eq('game_mode', 'research').range(from, to),
    );

    const totalAnswers = answers.length;
    const correctAnswers = answers.filter(a => a.correct).length;
    const distinctParticipants = new Set(
      answers.filter(a => a.player_id).map(a => a.player_id)
    ).size;

    return {
      participants: distinctParticipants,
      totalAnswers,
      overallAccuracy: totalAnswers > 0 ? Math.round((correctAnswers / totalAnswers) * 100) : 0,
    };
  } catch {
    return { participants: 0, totalAnswers: 0, overallAccuracy: 0 };
  }
}

export default async function LandingPage() {
  const stats = await getStats();

  return (
    <main className="night-shift">
      <Workstation
        screen="landing"
        prompt="Awaiting sign-in"
        info="Mail system online"
        actions={
          <nav>
            <a href="#how">How it works</a>
            <a href="#research">Research</a>
            <Link href="/play" className="signin">
              Sign in
            </Link>
          </nav>
        }
      >
        <div className="screen">
          <section className="hero">
            <div>
              <h1>
                Can you spot
                <br />
                AI&#8209;generated
                <br />
                phishing?
              </h1>
              <p>
                Grammar is perfect. Spelling is flawless. The only way to catch modern phishing is forensic
                analysis. Test your skills and contribute to real research.
              </p>
              <div className="actions">
                <Link className="primary" href="/play">
                  <Icon name="start" />
                  Take the Challenge
                </Link>
                <a className="plain" href="#research">
                  Learn More
                </a>
              </div>
              <small>
                You must be 16 or older to participate.
                <br />
                Already have an account? <Link href="/play">Sign in</Link>
              </small>
            </div>
            <div className="art" role="img" aria-label="A mail terminal on the night shift" />
          </section>
          <section id="how" className="steps" aria-label="How it works">
            <div>
              <Hardware part="tray" />
              <h3>Read the email</h3>
              <p>
                You&apos;ll see AI-generated emails, some phishing, some legitimate. Grammar and spelling will
                be perfect in both.
              </p>
            </div>
            <div>
              <Hardware part="scope" />
              <h3>Set your confidence</h3>
              <p>
                Check the sender, attachment name and URLs. Choose Guessing, Likely or Certain before you
                answer.
              </p>
            </div>
            <div>
              <Hardware part="printer" />
              <h3>Make your call</h3>
              <p>Pick Phishing or Legit. Get instant feedback, earn XP and climb the ranks.</p>
            </div>
          </section>
        </div>
      </Workstation>
      <div className="study-details">
        <section>
          <h2>The numbers so far</h2>
          <p>Real data from real participants in the live research study</p>
          <dl>
            <div>
              <dt>Participants</dt>
              <dd>{stats.participants.toLocaleString()}</dd>
            </div>
            <div>
              <dt>Average accuracy</dt>
              <dd>{stats.overallAccuracy}%</dd>
            </div>
            <div>
              <dt>Answers submitted</dt>
              <dd>{stats.totalAnswers.toLocaleString()}</dd>
            </div>
          </dl>
        </section>
        <section className="demo-mail">
          <h2>Incoming email</h2>
          <p>
            From IT Security Team
            <br />
            Subject: Mandatory: Update your credentials before Friday
            <br />
            Auth: Unverified
          </p>
          <p>
            Your account credentials will expire on Friday. Please update them immediately at{' '}
            <u>https://portal-update.company-it.net/verify</u> to avoid service interruption.
          </p>
          <strong>PHISHING / LEGIT</strong> · Awaiting classification
        </section>
        {/* About the Research */}
        <section id="research">
          <div>
            <h2>About the research</h2>
            <p>
              Threat Terminal is a live research study on how people detect AI-generated phishing. When
              grammar and spelling are no longer reliable signals, what do humans actually look for?
            </p>
            <p>
              Every answer you submit contributes to real data. Compete in ranked 1v1 matches, complete daily
              challenges, and help us understand which phishing techniques humans miss most when AI writes the
              emails.
            </p>
            <div>
              A research project by{' '}
              <a href="https://scottaltiparmak.com/research" target="_blank" rel="noopener noreferrer">
                Scott Altiparmak
              </a>
              {' · '}
              <a href="https://scottaltiparmak.com/research" target="_blank" rel="noopener noreferrer">
                Read more
              </a>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section>
          <h2>Think you&apos;d do better?</h2>
          <p>Most people score under 65%. Five minutes. Thirty emails.</p>
          <Link className="primary" href="/play">
            Take the Challenge &rarr;
          </Link>
        </section>

        {/* Footer */}
        <footer>
          <p>
            Threat Terminal is for educational and research purposes only. It is not a substitute for
            professional cybersecurity training. All emails shown are fictional and AI-generated. Brand names
            are used for realism and do not imply endorsement or affiliation.
          </p>
          <div>
            <Link href="/privacy">Privacy Policy</Link>
            <span>|</span>
            <Link href="/terms">Terms of Use</Link>
            <span>|</span>
            <Link href="/methodology">Methodology</Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
