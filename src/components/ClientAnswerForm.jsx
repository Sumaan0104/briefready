import { useId, useState } from 'react';

export function ClientAnswerForm({
  label,
  defaultScope = 'in-scope',
  onSave,
  onCancel,
}) {
  const radioName = useId();
  const [text, setText] = useState('');
  const [scope, setScope] = useState(defaultScope);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onSave(trimmed, scope);
  };

  return (
    <form className="inline-form" onSubmit={handleSubmit}>
      <label className="inline-form-label">
        <span>{label}</span>
        <textarea
          className="inline-textarea"
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type the client's answer…"
          autoFocus
        />
      </label>

      <fieldset className="scope-fieldset">
        <legend className="visually-hidden">Scope choice</legend>
        <label className="scope-option">
          <input
            type="radio"
            name={radioName}
            value="in-scope"
            checked={scope === 'in-scope'}
            onChange={() => setScope('in-scope')}
          />
          <span>In scope</span>
        </label>
        <label className="scope-option">
          <input
            type="radio"
            name={radioName}
            value="out-of-scope"
            checked={scope === 'out-of-scope'}
            onChange={() => setScope('out-of-scope')}
          />
          <span>Out of scope</span>
        </label>
      </fieldset>

      <div className="inline-form-actions">
        <button
          type="submit"
          className="btn btn-primary btn-sm"
          disabled={!text.trim()}
        >
          Save answer
        </button>
        <button type="button" className="btn btn-sm" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
