import DisclaimerCard from './DisclaimerCard.jsx';
import ExportPanel from './ExportPanel.jsx';

export default function DisclaimerReviewBoard({
  filename,
  disclaimers,
  onAccept,
  onSkip,
  onRestore,
  onChange,
  onExport,
  isExporting,
}) {
  const accepted = disclaimers.filter(d => d.status === 'accepted' || d.status === 'edited');
  const skipped = disclaimers.filter(d => d.status === 'skipped');
  const pending = disclaimers.filter(d => d.status === 'pending');

  const hasLegalFlags = accepted.some(d => d.sensitivity === 'requires_legal_review');

  return (
    <div className="review-board">
      {/* Sticky summary bar */}
      <div className="review-summary-bar">
        <div className="summary-stats">
          <span className="stat stat--accepted">{accepted.length} accepted</span>
          <span className="stat-sep">·</span>
          <span className="stat stat--pending">{pending.length} pending</span>
          <span className="stat-sep">·</span>
          <span className="stat stat--skipped">{skipped.length} skipped</span>
        </div>
        <div className="summary-file">
          <span className="file-icon">📄</span>
          {filename}
        </div>
      </div>

      {hasLegalFlags && (
        <div className="board-legal-notice">
          ⚠ One or more accepted disclaimers require legal review before client delivery.
          The output file will include a "PENDING LEGAL REVIEW" watermark on flagged slides.
        </div>
      )}

      {disclaimers.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">✓</div>
          <h3>No disclaimers required</h3>
          <p>No payment products or jurisdictions were identified in this deck that require regulatory disclaimers.</p>
        </div>
      ) : (
        <div className="cards-grid">
          {disclaimers.map(d => (
            <DisclaimerCard
              key={d.id}
              disclaimer={d}
              onAccept={onAccept}
              onSkip={onSkip}
              onRestore={onRestore}
              onChange={onChange}
            />
          ))}
        </div>
      )}

      <ExportPanel
        acceptedCount={accepted.length}
        onExport={() => onExport(disclaimers, filename)}
        isExporting={isExporting}
      />
    </div>
  );
}
