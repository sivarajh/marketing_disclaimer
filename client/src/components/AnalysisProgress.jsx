const PHASES = {
  UPLOADING: {
    steps: ['Uploading file…', 'Extracting slide text…'],
    active: 0,
  },
  ANALYZING: {
    steps: ['Extracting slide text…', 'Identifying products & jurisdictions…', 'Drafting regulatory disclaimers…'],
    active: 1,
  },
  EXPORTING: {
    steps: ['Formatting disclaimer slides…', 'Appending to presentation…', 'Preparing download…'],
    active: 0,
  },
};

export default function AnalysisProgress({ phase }) {
  const config = PHASES[phase] || PHASES.ANALYZING;
  return (
    <div className="analysis-progress">
      <div className="progress-spinner" aria-hidden="true" />
      <div className="progress-steps">
        {config.steps.map((step, i) => (
          <div
            key={step}
            className={[
              'progress-step',
              i < config.active && 'progress-step--done',
              i === config.active && 'progress-step--active',
            ].filter(Boolean).join(' ')}
          >
            <span className="step-indicator">
              {i < config.active ? '✓' : i === config.active ? '›' : '○'}
            </span>
            {step}
          </div>
        ))}
      </div>
      <p className="progress-note">This may take up to 30 seconds while Claude reviews your deck…</p>
    </div>
  );
}
