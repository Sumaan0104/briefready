import { useEffect, useRef, useState } from 'react';
import { FIELD_LABELS } from '../engine/lexicon.js';
import { getSourceLabel } from '../engine/brief.js';
import { StatusBadge } from './StatusMark.jsx';
import { ClientAnswerForm } from './ClientAnswerForm.jsx';

function ItemRow({
  item,
  isSelected,
  onSelect,
  registerRef,
  hideFieldLabel,
  allowClientAnswer,
  isAnswering,
  onToggleAnswer,
  onSaveAnswer,
  canUndo,
  onUndo,
}) {
  const showSeparateNegation =
    item.excluded &&
    item.negationSpan &&
    item.start !== null &&
    item.start > item.negationSpan.end;

  const isFromRequest = item.source === 'request' && item.start !== null;
  const sourceLabel = getSourceLabel(item.source);
  const showReason = item.status !== 'confirmed' && item.reason;

  return (
    <li className="item-row">
      <div className={`item-container${isSelected ? ' item-container--active' : ''}`}>
        {isFromRequest ? (
          <button
            type="button"
            ref={(el) => registerRef(item.id, el)}
            className="item-button"
            aria-pressed={isSelected}
            onClick={() => onSelect(item.id)}
          >
            {(!hideFieldLabel || sourceLabel) && (
              <div className="item-top">
                {!hideFieldLabel && (
                  <span className="item-field">
                    {FIELD_LABELS[item.field] || item.field}
                  </span>
                )}
                {sourceLabel && (
                  <span
                    className={`source-tag${
                      item.source === 'user-edit'
                        ? ' source-tag--edit'
                        : ' source-tag--reply'
                    }`}
                  >
                    {sourceLabel}
                  </span>
                )}
              </div>
            )}
            <div className="item-value">{item.value}</div>
            {showSeparateNegation && (
              <div className="item-quote-note">
                Negated by &ldquo;{item.negationSpan.text}&rdquo;
              </div>
            )}
            {showReason && <div className="item-reason">{item.reason}</div>}
          </button>
        ) : (
          <div className="item-button item-button--static">
            {(!hideFieldLabel || sourceLabel) && (
              <div className="item-top">
                {!hideFieldLabel && (
                  <span className="item-field">
                    {FIELD_LABELS[item.field] || item.field}
                  </span>
                )}
                {sourceLabel && (
                  <span
                    className={`source-tag${
                      item.source === 'user-edit'
                        ? ' source-tag--edit'
                        : ' source-tag--reply'
                    }`}
                  >
                    {sourceLabel}
                  </span>
                )}
              </div>
            )}
            <div className="item-value">{item.value}</div>
            {showReason && <div className="item-reason">{item.reason}</div>}
          </div>
        )}

        {(allowClientAnswer || canUndo) && (
          <div className="item-action-bar">
            {allowClientAnswer && (
              <button
                type="button"
                className="btn-link"
                onClick={onToggleAnswer}
              >
                Add client answer
              </button>
            )}
            {canUndo && (
              <button
                type="button"
                className="btn-link"
                onClick={onUndo}
              >
                Undo
              </button>
            )}
          </div>
        )}

        {isAnswering && (
          <div className="item-form-pad">
            <ClientAnswerForm
              label={`Client answer for ${FIELD_LABELS[item.field] || item.field}`}
              onSave={(answer, scope) => onSaveAnswer(answer, scope)}
              onCancel={onToggleAnswer}
            />
          </div>
        )}
      </div>
    </li>
  );
}

function ReviewGroup({
  title,
  variant,
  items,
  selectedId,
  onSelect,
  registerRef,
  emptyText,
  hideFieldLabel = false,
  allowClientAnswer = false,
  answeringKey,
  onSetAnsweringKey,
  onAddClientAnswer,
  undoableReplyIds,
  onUndoReply,
}) {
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
          {items.map((item) => {
            const key = `item:${item.id}`;
            return (
              <ItemRow
                key={item.id}
                item={item}
                isSelected={item.id === selectedId}
                onSelect={onSelect}
                registerRef={registerRef}
                hideFieldLabel={hideFieldLabel}
                allowClientAnswer={allowClientAnswer}
                isAnswering={answeringKey === key}
                onToggleAnswer={() =>
                  onSetAnsweringKey(answeringKey === key ? null : key)
                }
                onSaveAnswer={(answer, scope) => {
                  onAddClientAnswer(item.field, answer, {
                    scope,
                    targetItemId: item.id,
                  });
                  onSetAnsweringKey(null);
                }}
                canUndo={undoableReplyIds.has(item.id)}
                onUndo={() => onUndoReply(item.id)}
              />
            );
          })}
        </ul>
      )}
    </div>
  );
}

function MissingGroup({ items, answeringKey, onSetAnsweringKey, onAddClientAnswer }) {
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
            {items.map((item) => {
              const key = `missing:${item.field}`;
              const isAnswering = answeringKey === key;
              return (
                <li key={item.id} className="missing-field-row">
                  <div className="missing-field-top">
                    <span className="missing-field-name">
                      {FIELD_LABELS[item.field] || item.field}
                    </span>
                    <button
                      type="button"
                      className="btn-link"
                      onClick={() => onSetAnsweringKey(isAnswering ? null : key)}
                    >
                      Add client answer
                    </button>
                  </div>
                  {isAnswering && (
                    <ClientAnswerForm
                      label={`Client answer for ${FIELD_LABELS[item.field] || item.field}`}
                      onSave={(answer, scope) => {
                        onAddClientAnswer(item.field, answer, {
                          scope,
                          targetItemId: item.id,
                        });
                        onSetAnsweringKey(null);
                      }}
                      onCancel={() => onSetAnsweringKey(null)}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

function UnsortedSection({ unsorted }) {
  if (unsorted.length === 0) return null;
  return (
    <div className="review-section">
      <div className="section-header">
        <h3 className="section-title">Unsorted sentences</h3>
        <span className="section-count">{unsorted.length}</span>
      </div>
      <ul className="unsorted-list">
        {unsorted.map((entry) => (
          <li key={`${entry.start}-${entry.end}`} className="unsorted-item">
            {entry.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ReviewPanel({
  items,
  unsorted,
  selectedId,
  onSelect,
  onAddClientAnswer,
  undoableReplyIds,
  onUndoReply,
}) {
  const rowRefs = useRef(new Map());
  const [answeringKey, setAnsweringKey] = useState(null);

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
    <div className="panel-body">
      <div className="panel-toolbar">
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
        answeringKey={answeringKey}
        onSetAnsweringKey={setAnsweringKey}
        onAddClientAnswer={onAddClientAnswer}
        undoableReplyIds={undoableReplyIds}
        onUndoReply={onUndoReply}
      />

      <ReviewGroup
        title="Unclear"
        variant="unclear"
        items={unclear}
        selectedId={selectedId}
        onSelect={onSelect}
        registerRef={registerRef}
        emptyText="No unclear items found."
        allowClientAnswer
        answeringKey={answeringKey}
        onSetAnsweringKey={setAnsweringKey}
        onAddClientAnswer={onAddClientAnswer}
        undoableReplyIds={undoableReplyIds}
        onUndoReply={onUndoReply}
      />

      <MissingGroup
        items={missing}
        answeringKey={answeringKey}
        onSetAnsweringKey={setAnsweringKey}
        onAddClientAnswer={onAddClientAnswer}
      />

      <ReviewGroup
        title="Out of scope"
        variant="excluded"
        items={outOfScope}
        selectedId={selectedId}
        onSelect={onSelect}
        registerRef={registerRef}
        emptyText="No exclusions mentioned."
        hideFieldLabel
        answeringKey={answeringKey}
        onSetAnsweringKey={setAnsweringKey}
        onAddClientAnswer={onAddClientAnswer}
        undoableReplyIds={undoableReplyIds}
        onUndoReply={onUndoReply}
      />

      {hasAnyDetails && <UnsortedSection unsorted={unsorted} />}
    </div>
  );
}
