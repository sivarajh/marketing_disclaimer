import { useEffect } from 'react';
import { useDisclaimerSession } from './hooks/useDisclaimerSession.js';
import UploadZone from './components/UploadZone.jsx';
import AnalysisProgress from './components/AnalysisProgress.jsx';
import DisclaimerReviewBoard from './components/DisclaimerReviewBoard.jsx';
import './styles/index.css';

const STEPS = ['Upload', 'Review', 'Download'];
const STEP_MAP = { IDLE: 0, UPLOADING: 0, ANALYZING: 0, REVIEWING: 1, EXPORTING: 2, DONE: 2 };

export default function App() {
  const {
    state,
    handleUpload,
    updateDisclaimer,
    acceptDisclaimer,
    skipDisclaimer,
    restoreDisclaimer,
    handleExport,
    reset,
  } = useDisclaimerSession();

  const { phase, filename, disclaimers, error } = state;
  const currentStep = STEP_MAP[phase] ?? 0;

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="header-inner">
          <div className="header-brand">
            <span className="brand-mark">■</span>
            <span className="brand-name">Payments Disclaimer Automation</span>
          </div>
          <nav className="header-steps" aria-label="Progress">
            {STEPS.map((step, i) => (
              <div
                key={step}
                className={[
                  'header-step',
                  i === currentStep && 'header-step--active',
                  i < currentStep && 'header-step--done',
                ].filter(Boolean).join(' ')}
              >
                <span className="step-num">{i < currentStep ? '✓' : i + 1}</span>
                {step}
              </div>
            ))}
          </nav>
          {phase !== 'IDLE' && (
            <button className="btn-link header-reset" onClick={reset}>Start over</button>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="app-main">
        {(phase === 'IDLE') && (
          <div className="landing">
            <div className="landing-intro">
              <h1>Regulatory Disclaimer Generator</h1>
              <p>
                Upload your payments pitch deck. Claude will identify the products and
                jurisdictions, draft the appropriate marketing disclaimers, and let you
                review before appending them to your PPTX.
              </p>
            </div>
            <UploadZone onUpload={handleUpload} error={error} />
            <div className="landing-features">
              {[
                { icon: '🌍', label: 'Multi-jurisdiction', desc: 'US · EU · APAC · LatAm · MEA' },
                { icon: '⚖️', label: 'Sensitivity tiers', desc: 'Standard · Elevated · Legal Review' },
                { icon: '✏️', label: 'Human review', desc: 'Edit before appending' },
              ].map(f => (
                <div key={f.label} className="feature-chip">
                  <span>{f.icon}</span>
                  <div>
                    <strong>{f.label}</strong>
                    <span>{f.desc}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(phase === 'UPLOADING' || phase === 'ANALYZING') && (
          <AnalysisProgress phase={phase} />
        )}

        {(phase === 'REVIEWING' || phase === 'EXPORTING') && (
          <DisclaimerReviewBoard
            filename={filename}
            disclaimers={disclaimers}
            onAccept={acceptDisclaimer}
            onSkip={skipDisclaimer}
            onRestore={restoreDisclaimer}
            onChange={updateDisclaimer}
            onExport={handleExport}
            isExporting={phase === 'EXPORTING'}
          />
        )}

        {phase === 'DONE' && (
          <div className="done-panel">
            <div className="done-icon">✓</div>
            <h2>Your presentation is ready</h2>
            <p>The disclaimer slides have been appended. If your download didn't start automatically:</p>
            <a href={state.downloadUrl} download className="btn btn-primary">
              ⬇ Download PPTX
            </a>
            <button className="btn btn-ghost" onClick={reset}>Process another deck</button>
          </div>
        )}
      </main>

      <footer className="app-footer">
        Disclaimer text is AI-generated. Always verify with Legal & Compliance before client delivery.
      </footer>
    </div>
  );
}
