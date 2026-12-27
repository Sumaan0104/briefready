import { useMemo, useState } from 'react';
import {
  TBC_TEXT,
  buildBrief,
  buildChecklist,
  formatBriefText,
  getSourceLabel,
} from '../engine/brief.js';
import { CopyControl } from './CopyControl.jsx';

export function BriefPanel({
  items,
  undoableReplyIds,
  onEditField,
  onEditOutOfScope,
  onUndoReply,
  checkedIds,
  onToggleCheck,
}) {
  const [editingField, setEditingField] = useState(null);
  const [draftValue, setDraftValue] = useState('');

  const brief = useMemo(() => buildBrief(items), [items]);
  const checklist = useMemo(() => buildChecklist(items), [items]);

  const startFieldEdit = (section) => {
    setEditingField(section.field);
    setDraftValue(section.status === 'tbc' ? '' : section.text);
  };

  const startOutOfScopeEdit = () => {
    setEditingField('constraints');
    setDraftValue(brief.outOfScope.map((i) => i.value).join('\n'));
  };

  const cancelEdit = () => {
    setEditingField(null);
    setDraftValue('');
  };

  const saveFieldEdit = (e, field) => {
    e.preventDefault();
    if (field === 'constraints') {
      onEditOutOfScope(draftValue);
    } else {
      onEditField(field, draftValue);
    }
    cancelEdit();
  };

  const hasOutOfScopeUserEdit = brief.outOfScope.some(
    (i) => i.source === 'user-edit'
  );
  const hasOutOfScopeClientReply = brief.outOfScope.some(
    (i) => i.source === 'client-reply'
  );

  return (
    <div className="panel-body">
      <div className="panel-toolbar">
        <span className="sheet-meta">Built from confirmed items only</span>
        <CopyControl
          label="Copy brief"
          getText={() => formatBriefText(brief, checklist)}
          successText="Brief copied."
        />
      </div>

      <div className="brief-fields">
        {brief.fields.map((section) => {
          const isEditing = editingField === section.field;
          const undoIds = section.items
            .filter((i) => undoableReplyIds.has(i.id))
            .map((i) => i.id);

          return (
            <div key={section.field} className="brief-row">
              <div className="brief-row-top">
                <div className="brief-label-group">
                  <span className="brief-label">{section.label}</span>
                  {section.sourceLabel && (
                    <span
                      className={`source-tag${
                        section.sourceLabel === 'Edited by you'
                          ? ' source-tag--edit'
                          : ' source-tag--reply'
                      }`}
                    >
                      {section.sourceLabel}
                    </span>
                  )}
                </div>
                {!isEditing && (
                  <div className="brief-row-actions">
                    {undoIds.length > 0 && (
                      <button
                        type="button"
                        className="btn-link"
                        onClick={() => onUndoReply(undoIds[undoIds.length - 1])}
                      >
                        Undo
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-link"
                      onClick={() => startFieldEdit(section)}
                    >
                      Edit
                    </button>
                  </div>
                )}
              </div>

              {isEditing ? (
                <form
                  className="inline-form"
                  onSubmit={(e) => saveFieldEdit(e, section.field)}
                >
                  <label className="visually-hidden" htmlFor={`edit-${section.field}`}>
                    Edit {section.label}
                  </label>
                  <textarea
                    id={`edit-${section.field}`}
                    className="inline-textarea"
                    rows={2}
                    value={draftValue}
                    onChange={(e) => setDraftValue(e.target.value)}
                    placeholder={TBC_TEXT}
                    autoFocus
                  />
                  <div className="inline-form-actions">
                    <button type="submit" className="btn btn-primary btn-sm">
                      Save
                    </button>
                    <button type="button" className="btn btn-sm" onClick={cancelEdit}>
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <p
                  className={`brief-value${
                    section.status === 'tbc' ? ' brief-value--tbc' : ''
                  }`}
                >
                  {section.text}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="review-section">
        <div className="section-header">
          <div className="section-title-group">
            <h3 className="section-title">Out of scope</h3>
            {hasOutOfScopeUserEdit ? (
              <span className="source-tag source-tag--edit">Edited by you</span>
            ) : hasOutOfScopeClientReply ? (
              <span className="source-tag source-tag--reply">From client reply</span>
            ) : null}
          </div>
          {editingField !== 'constraints' && (
            <button
              type="button"
              className="btn-link"
              onClick={startOutOfScopeEdit}
            >
              Edit
            </button>
          )}
        </div>

        {editingField === 'constraints' ? (
          <div className="brief-edit-pad">
            <form
              className="inline-form"
              onSubmit={(e) => saveFieldEdit(e, 'constraints')}
            >
              <label className="inline-form-label" htmlFor="edit-constraints">
                <span>One exclusion per line</span>
                <textarea
                  id="edit-constraints"
                  className="inline-textarea"
                  rows={3}
                  value={draftValue}
                  onChange={(e) => setDraftValue(e.target.value)}
                  placeholder="Example: online payment"
                  autoFocus
                />
              </label>
              <div className="inline-form-actions">
                <button type="submit" className="btn btn-primary btn-sm">
                  Save
                </button>
                <button type="button" className="btn btn-sm" onClick={cancelEdit}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        ) : brief.outOfScope.length === 0 ? (
          <p className="empty-section">{TBC_TEXT}</p>
        ) : (
          <ul className="oos-list">
            {brief.outOfScope.map((item) => {
              const sourceLabel = getSourceLabel(item.source);
              return (
                <li key={item.id} className="oos-item">
                  <span className="oos-value">{item.value}</span>
                  <span className="oos-meta">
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
                    {undoableReplyIds.has(item.id) && (
                      <button
                        type="button"
                        className="btn-link"
                        onClick={() => onUndoReply(item.id)}
                      >
                        Undo
                      </button>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="review-section">
        <div className="section-header">
          <h3 className="section-title">Deliverables checklist</h3>
          <span className="section-count">{checklist.length}</span>
        </div>
        {checklist.length === 0 ? (
          <p className="empty-section">
            No confirmed deliverables yet. Add client answers or edit the brief.
          </p>
        ) : (
          <ul className="checklist">
            {checklist.map((entry) => {
              const isChecked = checkedIds.has(entry.id);
              return (
                <li key={entry.id} className="checklist-item">
                  <label className="checklist-label">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => onToggleCheck(entry.id)}
                    />
                    <span
                      className={`checklist-text${
                        isChecked ? ' checklist-text--done' : ''
                      }`}
                    >
                      <strong>{entry.label}:</strong> {entry.value}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
