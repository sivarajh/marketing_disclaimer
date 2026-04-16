export default function ExportPanel({ acceptedCount, onExport, isExporting }) {
  return (
    <div className="export-panel">
      <div className="export-info">
        {acceptedCount === 0 ? (
          <span className="export-hint">Accept at least one disclaimer to enable export.</span>
        ) : (
          <span className="export-ready">
            <strong>{acceptedCount}</strong> disclaimer{acceptedCount !== 1 ? 's' : ''} ready to append to your deck.
          </span>
        )}
      </div>
      <button
        className="btn btn-primary btn-export"
        onClick={onExport}
        disabled={acceptedCount === 0 || isExporting}
      >
        {isExporting ? (
          <><span className="spinner" />  Building presentation…</>
        ) : (
          '⬇ Download PPTX with Disclaimers'
        )}
      </button>
    </div>
  );
}
