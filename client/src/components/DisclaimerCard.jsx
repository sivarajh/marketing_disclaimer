import { useState } from 'react';
import SensitivityBadge from './SensitivityBadge.jsx';
import LegalWarningModal from './LegalWarningModal.jsx';

export default function DisclaimerCard({ disclaimer, onAccept, onSkip, onRestore, onChange }) {
  const { id, product, country, sensitivity, disclaimerText, regulatoryRefs, status } = disclaimer;
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const handleAcceptClick = () => {
    if (sensitivity === 'requires_legal_review') {
      setShowModal(true);
    } else {
      onAccept(id);
    }
  };

  const handleModalConfirm = () => {
    setShowModal(false);
    onAccept(id);
  };

  const handleTextChange = (e) => {
    onChange(id, { disclaimerText: e.target.value, status: 'edited' });
  };

  if (status === 'skipped') {
    return (
      <div className="disclaimer-card disclaimer-card--skipped">
        <div className="card-skipped-row">
          <span className="card-skipped-label">
            <strong>{product}</strong> — {country}
            <span className="skipped-tag">Skipped</span>
          </span>
          <button className="btn-link" onClick={() => onRestore(id)}>Restore</button>
        </div>
      </div>
    );
  }

  const isAccepted = status === 'accepted' || status === 'edited';

  return (
    <>
      {showModal && (
        <LegalWarningModal
          onConfirm={handleModalConfirm}
          onCancel={() => setShowModal(false)}
        />
      )}

      <div className={[
        'disclaimer-card',
        isAccepted && 'disclaimer-card--accepted',
        sensitivity === 'requires_legal_review' && !isAccepted && 'disclaimer-card--legal',
      ].filter(Boolean).join(' ')}>

        {/* Header row */}
        <div className="card-header">
          <div className="card-tags">
            <span className="tag tag--product">{product}</span>
            <span className="tag tag--country">{country}</span>
          </div>
          <SensitivityBadge sensitivity={sensitivity} />
        </div>

        {/* Legal warning banner */}
        {sensitivity === 'requires_legal_review' && !isAccepted && (
          <div className="card-legal-banner">
            Legal review required before accepting — ensure compliance sign-off is obtained.
          </div>
        )}

        {/* Accepted checkmark */}
        {isAccepted && (
          <div className="card-accepted-banner">
            <span>✓</span> {status === 'edited' ? 'Accepted with edits' : 'Accepted'}
          </div>
        )}

        {/* Disclaimer text */}
        <div className="card-body">
          <textarea
            className={`disclaimer-textarea ${isEditing ? 'disclaimer-textarea--active' : ''}`}
            value={disclaimerText}
            rows={4}
            onChange={handleTextChange}
            onFocus={() => setIsEditing(true)}
            onBlur={() => setIsEditing(false)}
            aria-label={`Disclaimer text for ${product} in ${country}`}
          />
        </div>

        {/* Regulatory refs */}
        {regulatoryRefs?.length > 0 && (
          <div className="card-refs">
            <span className="refs-label">Regulatory refs:</span>
            {regulatoryRefs.map((ref, i) => (
              <span key={i} className="ref-chip">{ref}</span>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="card-actions">
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => onSkip(id)}
            disabled={isAccepted}
          >
            Skip
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => { const ta = document.querySelector(`[data-card-id="${id}"] textarea`); ta?.focus(); }}
          >
            Edit
          </button>
          <button
            className={`btn btn-sm ${isAccepted ? 'btn-accepted' : 'btn-primary'}`}
            onClick={isAccepted ? undefined : handleAcceptClick}
            disabled={isAccepted}
            data-card-id={id}
          >
            {isAccepted ? '✓ Accepted' : 'Accept'}
          </button>
        </div>
      </div>
    </>
  );
}
