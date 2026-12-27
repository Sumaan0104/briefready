export const SAMPLE_REQUEST =
  "Need a modern 5-page site for my bakery ASAP. Include a contact form and gallery. I'll send photos. No online payment. Maybe a blog later.";

export function RequestInput({ value, onChange, onAnalyse, onTrySample }) {
  const canAnalyse = value.trim().length > 0;

  return (
    <section className="input-sheet" aria-label="Paste client request">
      <h2 className="sheet-heading">Client request</h2>
      <p className="sheet-lead">
        Paste one client message below to see what is confirmed, unclear, missing, or out of scope.
      </p>
      <label htmlFor="client-request-input" className="visually-hidden">
        Client request text
      </label>
      <textarea
        id="client-request-input"
        className="request-textarea"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Paste the client's email, message, or notes here..."
        spellCheck="true"
      />
      <div className="input-footer">
        <div className="input-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={onAnalyse}
            disabled={!canAnalyse}
          >
            Analyse
          </button>
          <button type="button" className="btn" onClick={onTrySample}>
            Try a sample
          </button>
        </div>
        <span className="char-count">
          {value.length.toLocaleString()} characters
        </span>
      </div>
    </section>
  );
}
