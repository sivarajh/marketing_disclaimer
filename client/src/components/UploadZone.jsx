import { useState, useRef } from 'react';

const ACCEPTED_TYPE = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';

export default function UploadZone({ onUpload, error }) {
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState(null);
  const inputRef = useRef(null);

  const validate = (file) => {
    if (!file) return 'No file selected.';
    if (file.type !== ACCEPTED_TYPE && !file.name.endsWith('.pptx')) {
      return 'Only .pptx files are supported.';
    }
    if (file.size > 50 * 1024 * 1024) return 'File must be under 50 MB.';
    return null;
  };

  const handleFile = (file) => {
    const err = validate(file);
    if (err) { setLocalError(err); return; }
    setLocalError(null);
    onUpload(file);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const displayError = localError || error;

  return (
    <div className="upload-zone-wrapper">
      <div
        className={`upload-zone ${isDragging ? 'upload-zone--dragging' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
        aria-label="Upload pitch deck"
      >
        <div className="upload-icon">📊</div>
        <h3 className="upload-title">Upload your pitch deck</h3>
        <p className="upload-subtitle">Drag & drop a <strong>.pptx</strong> file here, or click to browse</p>
        <p className="upload-hint">Max 50 MB · PowerPoint 2007+ format</p>
        <input
          ref={inputRef}
          type="file"
          accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
          style={{ display: 'none' }}
          onChange={(e) => handleFile(e.target.files[0])}
        />
      </div>
      {displayError && <div className="upload-error">{displayError}</div>}
    </div>
  );
}
