export const healthTemplate = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#faf9f7" />
    <meta name="description" content="Erratum API health status" />
    <title>System Health | Erratum</title>
    <style>
      :root {
        color-scheme: light;
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #1e293b;
        background: #f8fafc;
        font-synthesis: none;
        text-rendering: optimizeLegibility;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
      }

      * { box-sizing: border-box; }

      body {
        min-width: 320px;
        min-height: 100vh;
        margin: 0;
        display: grid;
        place-items: center;
        padding: 32px 20px;
        background:
          radial-gradient(ellipse at 50% 0%, rgba(30, 58, 138, 0.08), transparent 48%),
          #f8fafc;
      }

      main { width: min(100%, 620px); }

      .brand {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        margin-bottom: 28px;
        color: #475569;
        font-size: 14px;
        font-weight: 650;
        letter-spacing: -0.02em;
      }

      .brand-mark {
        display: grid;
        width: 30px;
        height: 30px;
        place-items: center;
        border-radius: 9px;
        color: #fff;
        background: #1e3a8a;
        box-shadow: 0 3px 8px rgba(30, 58, 138, 0.2);
      }

      .brand-mark svg { width: 17px; height: 17px; }

      .card {
        overflow: hidden;
        border: 1px solid #e2e8f0;
        border-radius: 20px;
        background: rgba(255, 255, 255, 0.94);
        box-shadow: 0 18px 55px rgba(15, 23, 42, 0.07), 0 2px 8px rgba(15, 23, 42, 0.03);
      }

      .hero {
        padding: 40px 40px 34px;
        text-align: center;
      }

      .status-icon {
        display: grid;
        width: 64px;
        height: 64px;
        margin: 0 auto 22px;
        place-items: center;
        border: 1px solid #bfdbfe;
        border-radius: 20px;
        color: #1e3a8a;
        background: #eff6ff;
      }

      .status-icon svg { width: 31px; height: 31px; }

      .eyebrow {
        margin: 0 0 9px;
        color: #1e3a8a;
        font-size: 11px;
        font-weight: 750;
        letter-spacing: 0.13em;
        text-transform: uppercase;
      }

      h1 {
        margin: 0;
        color: #0f172a;
        font-size: clamp(26px, 6vw, 34px);
        font-weight: 720;
        letter-spacing: -0.045em;
        line-height: 1.15;
      }

      .intro {
        max-width: 390px;
        margin: 13px auto 0;
        color: #64748b;
        font-size: 14px;
        line-height: 1.65;
      }

      .status-pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        margin-top: 24px;
        padding: 8px 12px;
        border: 1px solid #bbf7d0;
        border-radius: 999px;
        color: #166534;
        background: #f0fdf4;
        font-size: 12px;
        font-weight: 650;
      }

      .status-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #22c55e;
        box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.12);
      }

      .details {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        border-top: 1px solid #f1f5f9;
        background: #f8fafc;
      }

      .detail {
        min-width: 0;
        padding: 19px 24px;
      }

      .detail + .detail { border-left: 1px solid #f1f5f9; }

      .label {
        display: block;
        margin-bottom: 7px;
        color: #94a3b8;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.1em;
        text-transform: uppercase;
      }

      .value {
        overflow: hidden;
        color: #334155;
        font-size: 13px;
        font-weight: 600;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      footer {
        margin-top: 22px;
        color: #94a3b8;
        font-size: 12px;
        text-align: center;
      }

      @media (max-width: 480px) {
        .hero { padding: 34px 22px 30px; }
        .detail { padding: 17px 15px; }
      }
    </style>
  </head>
  <body>
    <main>
      <div class="brand">
        <span class="brand-mark" aria-hidden="true">
          <span class="brand-mark" aria-hidden="true" style="font-weight: 800; font-size: 15px;">
            E
          </span>
        </span>
        <span>Erratum</span>
      </div>

      <section class="card" aria-labelledby="page-title">
        <div class="hero">
          <div class="status-icon" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M5 16h5l3-8 6 16 3-8h5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>
          <p class="eyebrow">Service status</p>
          <h1 id="page-title">Everything is running smoothly</h1>
          <p class="intro">The Erratum API is up and ready to handle your requests.</p>
          <div class="status-pill" role="status">
            <span class="status-dot" aria-hidden="true"></span>
            All systems operational
          </div>
        </div>

        <div class="details" aria-label="Health check details">
          <div class="detail">
            <span class="label">Service</span>
            <span class="value">Erratum API</span>
          </div>
          <div class="detail">
            <span class="label">Health check</span>
            <span class="value">/api/v1/health</span>
          </div>
        </div>
      </section>

      <footer>Made for teams that put people first.</footer>
    </main>
  </body>
</html>`;
