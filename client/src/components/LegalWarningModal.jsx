export default function LegalWarningModal({ onConfirm, onCancel }) {
  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal">
        <div className="modal-header">
          <span className="modal-icon">⚠</span>
          <h2 id="modal-title">Legal Review Required</h2>
        </div>
        <div className="modal-body">
          <p>
            This disclaimer covers a product or jurisdiction flagged as requiring
            <strong> mandatory legal sign-off</strong> before client delivery.
          </p>
          <p>
            By accepting, you confirm that your legal or compliance team has reviewed
            this content and approved it for use with this client.
          </p>
          <p className="modal-note">
            The output file will be marked <em>"PENDING LEGAL REVIEW"</em> on the disclaimer slide.
          </p>
        </div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button className="btn btn-danger" onClick={onConfirm}>I Confirm — Accept Anyway</button>
        </div>
      </div>
    </div>
  );
}
