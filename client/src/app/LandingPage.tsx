import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleDot,
  Layers3,
  Terminal,
  Zap,
} from "lucide-react";
import { Link } from "react-router-dom";

const features = [
  {
    icon: Layers3,
    title: "One incident, one clear picture",
    description: "Group related events into incidents, then inspect their status, ownership, and context in one place.",
  },
  {
    icon: Terminal,
    title: "Logs that stay close to the issue",
    description: "Search project logs and open event payloads without losing the thread of what went wrong.",
  },
  {
    icon: Zap,
    title: "Straightforward event intake",
    description: "Create a project-scoped API key and send structured events to the Erratum ingestion endpoint.",
  },
];

export function LandingPage() {
  return (
    <main className="landing">
      <header className="landing-header">
        <Link className="landing-brand" to="/" aria-label="Erratum home">
          <span className="brand-mark"><Terminal size={16} /></span>
          <span>ERRATUM</span>
        </Link>
        <nav className="landing-nav" aria-label="Main navigation">
          <a href="#features">Features</a>
          <a href="#workflow">Workflow</a>
          <Link className="landing-signin" to="/login">Sign in</Link>
          <Link className="button button--primary landing-nav-cta" to="/register">
            Get started <ArrowUpRight size={14} />
          </Link>
        </nav>
      </header>

      <section className="landing-hero">
        <div className="landing-hero__copy">
          <div className="landing-kicker"><span className="status-dot status-dot--live" /> INCIDENT INTELLIGENCE FOR ENGINEERING TEAMS</div>
          <h1>When things go wrong, <span>get to the why.</span></h1>
          <p>Capture application errors, follow them into their logs, and give your team one calm place to understand what needs attention.</p>
          <div className="landing-hero__actions">
            <Link className="button button--primary landing-cta" to="/register">
              Create your workspace <ArrowRight size={15} />
            </Link>
            <a className="landing-text-link" href="#workflow">See how it works <ArrowRight size={14} /></a>
          </div>
          <div className="landing-proof"><Check size={14} /> Project-scoped event ingestion <span /> <Check size={14} /> Searchable logs and incidents</div>
        </div>

        <div className="landing-console" aria-label="Preview of the Erratum incident console">
          <div className="landing-console__bar">
            <span className="window-lights"><i /><i /><i /></span>
            <span>incidents / production</span>
            <span className="landing-console__live"><i /> LIVE</span>
          </div>
          <div className="landing-console__summary">
            <div><span className="eyebrow">OPEN INCIDENTS</span><strong>03</strong></div>
            <span className="landing-console__range">LAST 24 HOURS <Activity size={13} /></span>
          </div>
          <div className="landing-console__list">
            <div className="landing-incident landing-incident--critical">
              <span className="landing-incident__marker" />
              <div><strong>Payment request failed</strong><small>payments-api · charge.ts:42</small></div>
              <span className="landing-severity">ERROR</span>
              <time>2m ago</time>
            </div>
            <div className="landing-incident landing-incident--high">
              <span className="landing-incident__marker" />
              <div><strong>Database connection timeout</strong><small>accounts-api · pool.ts:118</small></div>
              <span className="landing-severity">WARN</span>
              <time>14m ago</time>
            </div>
            <div className="landing-incident landing-incident--info">
              <span className="landing-incident__marker" />
              <div><strong>Request returned 500</strong><small>web-client · checkout.ts:76</small></div>
              <span className="landing-severity">ERROR</span>
              <time>38m ago</time>
            </div>
          </div>
          <div className="landing-console__foot"><span><CircleDot size={12} /> INGESTION API READY</span><span>events grouped by fingerprint</span></div>
        </div>
      </section>

      <section className="landing-strip" aria-label="Product capabilities">
        <span>BUILT FOR THE DEBUGGING LOOP</span>
        <div><Activity size={15} /> Incident grouping</div>
        <div><Terminal size={15} /> Event and log context</div>
        <div><Layers3 size={15} /> Project-level visibility</div>
      </section>

      <section className="landing-features" id="features">
        <div className="landing-section-heading">
          <span className="eyebrow">LESS NOISE. MORE CONTEXT.</span>
          <h2>Everything you need to trace the signal.</h2>
          <p>A focused toolkit for the moments between an alert and a fix.</p>
        </div>
        <div className="landing-feature-grid">
          {features.map(({ icon: Icon, title, description }, index) => (
            <article className="landing-feature" key={title}>
              <span className="landing-feature__icon"><Icon size={17} /></span>
              <span className="eyebrow">0{index + 1} / MONITOR</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-workflow" id="workflow">
        <div>
          <span className="eyebrow">FROM EVENT TO ANSWER</span>
          <h2>Bring your errors into focus.</h2>
          <p>Start with a project, send structured events using its API key, and use the incident and log views to investigate what happened.</p>
          <Link className="landing-text-link" to="/register">Start your workspace <ArrowRight size={14} /></Link>
        </div>
        <div className="landing-code">
          <div className="landing-code__bar"><span><i className="status-dot status-dot--live" /> EVENT INTAKE</span><span>POST /api/v1/ingest/events</span></div>
          <pre><code><span className="landing-code__muted">curl</span> http://localhost:3000/api/v1/ingest/events \<br />
  -H <span className="landing-code__cyan">'Authorization: Bearer erm_live_…'</span> \<br />
  -H <span className="landing-code__cyan">'Content-Type: application/json'</span> \<br />
  -d <span className="landing-code__green">'{"{"}</span><br />
    <span className="landing-code__key">"level"</span>: <span className="landing-code__green">"error"</span>,<br />
    <span className="landing-code__key">"message"</span>: <span className="landing-code__green">"Payment request failed"</span><br />
  <span className="landing-code__green">{"}"}</span></code></pre>
        </div>
      </section>

      <section className="landing-bottom-cta">
        <div><span className="eyebrow">YOUR NEXT DEBUGGING SESSION, WITH MORE CONTEXT</span><h2>Make the next incident easier to understand.</h2></div>
        <Link className="button button--primary landing-cta" to="/register">Get started with Erratum <ArrowRight size={15} /></Link>
      </section>

      <footer className="landing-footer">
        <Link className="landing-brand" to="/" aria-label="Erratum home"><span className="brand-mark"><Terminal size={14} /></span><span>ERRATUM</span></Link>
        <span>INCIDENT INTELLIGENCE FOR ENGINEERING TEAMS</span>
        <span>© {new Date().getFullYear()} ERRATUM</span>
      </footer>
    </main>
  );
}
