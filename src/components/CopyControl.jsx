import { useId, useState } from 'react';

export function CopyControl({ label, getText, successText = 'Copied to clipboard.' }) {
  const fallbackId = useId();
  const [status, setStatus] = useState(null); // { type: 'success' | 'error', text?: string }

  const handleCopy = async () => {
    const plainText = getText();
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(plainText);
        setStatus({ type: 'success' });
      } else {
        setStatus({ type: 'error', text: plainText });
      }
    } catch {
      setStatus({ type: 'error', text: plainText });
    }
  };

  return (
    <div className="copy-control">
      <div className="copy-control-bar">
        <button type="button" className="btn btn-primary btn-sm" onClick={handleCopy}>
          {label}
        </button>
        {status?.type === 'success' && (
          <span className="copy-feedback copy-feedback--ok" role="status">
            {successText}
          </span>
        )}
      </div>
      {status?.type === 'error' && (
        <div className="copy-fallback" role="alert">
          <div className="copy-fallback-header">
            <span>Could not copy automatically. Select and copy the text below:</span>
            <button
              type="button"
              className="btn-link"
              onClick={() => setStatus(null)}
            >
              Close
            </button>
          </div>
          <label htmlFor={fallbackId} className="visually-hidden">
            Plain text to copy manually
          </label>
          <textarea
            id={fallbackId}
            className="copy-fallback-textarea"
            readOnly
            value={status.text}
            rows={7}
            onFocus={(e) => e.target.select()}
          />
        </div>
      )}
    </div>
  );
}
