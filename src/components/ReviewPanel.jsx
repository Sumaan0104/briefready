import { useEffect, useRef } from 'react';
import { FIELD_LABELS } from '../engine/lexicon.js';
import { StatusBadge } from './StatusMark.jsx';

function ItemRow({ item, isSelected, onSelect, registerRef }) {
  const showSeparateNegation =
    item.excluded &&
    item.negationSpan &&
    item.start > item.negationSpan.end;

  return (
    <li className="item-row">
      <button
        type="button"
        ref={(el) => registerRef(item.id, el)}
        className={`item-button${isSelected ? ' item-button--active' : ''}`}
        aria-pressed={isSelected}
        onClick={() => onSelect(item.id)}
      >
        <div className="item-top">
          <span className="item-field">{FIELD_LABELS[item.field] || item.field}</span>
        </div>
        <div className="item-value">{item.value}</div>
        {showSeparateNegation && (
          <div className="item-quote-note">
            Negated by &ldquo;{item.negationSpan.text}&rdquo;
          </div>
        )}
        {item.reason && (
          <div className="item-reason">{item.reason}</div>
        )}
      </button>
    </li>
  );
}

function ReviewGroup({ title, variant, items, selectedId, onSelect, registerRef, emptyText }) {
  return (
    <div className="review-section">
      <div className="section-header">
        <div className="section-title-group">
          <StatusBadge variant={variant} label={title} />
        </div>
        <span className="section-count">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <p className="empty-section">{emptyText}</p>
      ) : (
        <ul className="item-list">
          {items.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              isSelected={item.id === selectedId}
              onSelect={onSelect}
              registerRef={registerRef}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function MissingGroup({ items }) {
  return (
    <div className="review-section">
      <div className="section-header">
        <div className="section-title-group">
          <StatusBadge variant="missing" label="Missing" />
        </div>
        <span className="section-count">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <p className="empty-section">No missing fields.</p>
      ) : (
        <div className="missing-compact">
          <p className="missing-note">Not mentioned in the request</p>
          <ul className="missing-fields" aria-label="Missing fields">
            {items.map((item) => (
              <li key={item.id} className="missing-field-name">
                {FIELD_LABELS[item.field] || item.field}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function UnsortedSection({ unsorted }) {
  return (
    <div className="review-section">
      <div className="section-header">
        <h3 className="section-title">Unsorted sentences</h3>
        <span className="section-count">{unsorted.length}</span>
      </div>
      {unsorted.length === 0 ? (
        <p className="empty-section">All clauses were matched.</p>
      ) : (
        <ul className="unsorted-list">
          {unsorted.map((entry) => (
            <li key={`${entry.start}-${entry.end}`} className="unsorted-item">
              {entry.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ReviewPanel({ items, unsorted, selectedId, onSelect }) {
  const rowRefs = useRef(new Map());

  const registerRef = (id, node) => {
    if (node) rowRefs.current.set(id, node);
    else rowRefs.current.delete(id);
  };

  useEffect(() => {
    if (!selectedId) return;
    const node = rowRefs.current.get(selectedId);
    if (node) {
      node.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedId]);

  const confirmed = items.filter(
    (i) => i.status === 'confirmed' && !(i.field === 'constraints' && i.excluded)
  );
  const unclear = items.filter((i) => i.status === 'unclear');
  const missing = items.filter((i) => i.status === 'missing');
  const outOfScope = items.filter(
    (i) => i.field === 'constraints' && i.status === 'confirmed' && i.excluded
  );

  const hasAnyDetails =
    confirmed.length > 0 || unclear.length > 0 || outOfScope.length > 0;

  return (
    <section className="paper-sheet" aria-label="Review results">
      <div className="sheet-header">
        <h2 className="sheet-title">Review</h2>
        <span className="sheet-meta">
          {confirmed.length} confirmed, {unclear.length} unclear, {missing.length} missing, {outOfScope.length} out of scope
        </span>
      </div>

      {!hasAnyDetails && (
        <>
          <div className="no-details-notice" role="status">
            No project details found. Check that you pasted a project request.
          </div>
          <UnsortedSection unsorted={unsorted} />
        </>
      )}

      <ReviewGroup
        title="Confirmed"
        variant="confirmed"
        items={confirmed}
        selectedId={selectedId}
        onSelect={onSelect}
        registerRef={registerRef}
        emptyText="Nothing confirmed in this request."
      />

      <ReviewGroup
        title="Unclear"
        variant="unclear"
        items={unclear}
        selectedId={selectedId}
        onSelect={onSelect}
        registerRef={registerRef}
        emptyText="No unclear items found."
      />

      <MissingGroup items={missing} />

      <ReviewGroup
        title="Out of scope"
        variant="excluded"
        items={outOfScope}
        selectedId={selectedId}
        onSelect={onSelect}
        registerRef={registerRef}
        emptyText="No exclusions mentioned."
      />

      {hasAnyDetails && <UnsortedSection unsorted={unsorted} />}
    </section>
  );
}
