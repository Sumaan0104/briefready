import { MAX_REQUEST_LENGTH, isMostlyNonEnglish } from '../engine/analyze.js';

export const SAMPLE_REQUEST =
  "Need a modern 5-page site for my bakery ASAP. Include a contact form and gallery. I'll send photos. No online payment. Maybe a blog later.";

export function RequestInput({ value, onChange, onAnalyse, onTrySample }) {
  const isEmpty = value.trim().length === 0;
  const isOverLimit = value.length > MAX_REQUEST_LENGTH;
  const isNonEnglish = !isEmpty && !isOverLimit && isMostlyNonEnglish(value);
  const canAnalyse = !isEmpty && !isOverLimit && !isNonEnglish;

  const statusId = isOverLimit
    ? 'request-error-limit'
    : isNonEnglish
      ? 'request-error-lang'
      : 'request-helper';

  return (
    <section className="input-sheet" aria-label="Paste client request">
      <h2 className="sheet-heading">Client request</h2>
      <p className="sheet-lead" id="request-helper">
        Paste one client message below to see what is confirmed, unclear, missing, or out of scope.
      </p>
      <label htmlFor="client-request-input" className="visually-hidden">
        Client request text
      </label>
      <textarea
        id="client-request-input"
        className={`request-textarea${isOverLimit || isNonEnglish ? ' request-textarea--error' : ''}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Paste the client's email, message, or notes here..."
        spellCheck="true"
        aria-invalid={isOverLimit || isNonEnglish}
        aria-describedby={statusId}
      />

      {isOverLimit && (
        <p id="request-error-limit" className="input-alert" role="alert">
          This request is over {MAX_REQUEST_LENGTH.toLocaleString()} characters ({value.length.toLocaleString()} entered). Please shorten it before analysing.
        </p>
      )}

      {isNonEnglish && (
        <p id="request-error-lang" className="input-alert" role="alert">
          BriefReady only supports English requests right now. Please paste an English request.
        </p>
      )}

      {isEmpty && (
        <p className="input-hint">
          Paste a message above, or use &ldquo;Try a sample&rdquo; to see how BriefReady marks up a request.
        </p>
      )}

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
          {value.length > 0 && (
            <button
              type="button"
              className="btn-link"
              onClick={() => onChange('')}
            >
              Clear
            </button>
          )}
        </div>
        <span
          className={`char-count${isOverLimit ? ' char-count--error' : ''}`}
          aria-live="polite"
        >
          {value.length.toLocaleString()} / {MAX_REQUEST_LENGTH.toLocaleString()} characters
        </span>
      </div>
    </section>
  );
}
