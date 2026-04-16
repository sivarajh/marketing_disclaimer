const CONFIG = {
  standard:              { label: 'Standard',             color: 'var(--color-standard)' },
  elevated:              { label: 'Elevated',             color: 'var(--color-elevated)' },
  requires_legal_review: { label: 'Legal Review Required', color: 'var(--color-legal)' },
};

export default function SensitivityBadge({ sensitivity }) {
  const { label, color } = CONFIG[sensitivity] || CONFIG.standard;
  return (
    <span
      className="sensitivity-badge"
      style={{ '--badge-color': color }}
      title={sensitivity === 'requires_legal_review' ? 'Legal sign-off mandatory before client delivery' : undefined}
    >
      {sensitivity === 'requires_legal_review' && <span className="badge-icon">⚠</span>}
      {label}
    </span>
  );
}
