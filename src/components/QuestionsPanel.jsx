import { useMemo, useState } from 'react';
import {
  DEFAULT_VISIBLE_QUESTIONS,
  formatQuestionsText,
  generateQuestions,
} from '../engine/questions.js';
import { FIELD_LABELS } from '../engine/lexicon.js';
import { ClientAnswerForm } from './ClientAnswerForm.jsx';
import { CopyControl } from './CopyControl.jsx';

export function QuestionsPanel({
  items,
  questionOverrides,
  removedQuestionIds,
  onEditQuestion,
  onRemoveQuestion,
  onAddClientAnswer,
}) {
  const [showAll, setShowAll] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [draftText, setDraftText] = useState('');
  const [answeringId, setAnsweringId] = useState(null);

  const activeQuestions = useMemo(() => {
    const generated = generateQuestions(items).all;
    return generated
      .filter((q) => !removedQuestionIds.has(q.id))
      .map((q) =>
        questionOverrides[q.id]
          ? { ...q, text: questionOverrides[q.id], edited: true }
          : q
      );
  }, [items, questionOverrides, removedQuestionIds]);

  const visibleQuestions = showAll
    ? activeQuestions
    : activeQuestions.slice(0, DEFAULT_VISIBLE_QUESTIONS);
  const hasMore = activeQuestions.length > DEFAULT_VISIBLE_QUESTIONS;

  const startEdit = (q) => {
    setAnsweringId(null);
    setEditingId(q.id);
    setDraftText(q.text);
  };

  const saveEdit = (e, id) => {
    e.preventDefault();
    const trimmed = draftText.trim();
    if (!trimmed) return;
    onEditQuestion(id, trimmed);
    setEditingId(null);
    setDraftText('');
  };

  return (
    <div className="panel-body">
      <div className="panel-toolbar">
        <span className="sheet-meta">
          {activeQuestions.length === 0
            ? 'No open questions'
            : `Showing ${visibleQuestions.length} of ${activeQuestions.length}`}
        </span>
        <CopyControl
          label="Copy questions"
          getText={() => formatQuestionsText(activeQuestions)}
          successText="Questions copied."
        />
      </div>

      {activeQuestions.length === 0 ? (
        <p className="empty-section">All questions have been answered or removed.</p>
      ) : (
        <ol className="question-list">
          {visibleQuestions.map((q, idx) => {
            const isEditing = editingId === q.id;
            const isAnswering = answeringId === q.id;

            return (
              <li key={q.id} className="question-item">
                <div className="question-top">
                  <span className="question-meta">
                    {idx + 1}. {FIELD_LABELS[q.field] || q.field}
                  </span>
                  {q.edited && (
                    <span className="source-tag source-tag--edit">Edited by you</span>
                  )}
                </div>

                {isEditing ? (
                  <form className="inline-form" onSubmit={(e) => saveEdit(e, q.id)}>
                    <label className="visually-hidden" htmlFor={`edit-q-${q.id}`}>
                      Edit question
                    </label>
                    <textarea
                      id={`edit-q-${q.id}`}
                      className="inline-textarea"
                      rows={2}
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      autoFocus
                    />
                    <div className="inline-form-actions">
                      <button type="submit" className="btn btn-primary btn-sm">
                        Save
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <p className="question-text">{q.text}</p>
                    <div className="question-actions">
                      <button
                        type="button"
                        className="btn-link"
                        onClick={() => {
                          setEditingId(null);
                          setAnsweringId(isAnswering ? null : q.id);
                        }}
                      >
                        Add client answer
                      </button>
                      <button
                        type="button"
                        className="btn-link"
                        onClick={() => startEdit(q)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn-link btn-link--danger"
                        onClick={() => onRemoveQuestion(q.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </>
                )}

                {isAnswering && (
                  <ClientAnswerForm
                    label={`Client answer for ${FIELD_LABELS[q.field] || q.field}`}
                    onSave={(answer, scope) => {
                      onAddClientAnswer(q.field, answer, {
                        scope,
                        targetItemIds: q.itemIds,
                      });
                      setAnsweringId(null);
                    }}
                    onCancel={() => setAnsweringId(null)}
                  />
                )}
              </li>
            );
          })}
        </ol>
      )}

      {hasMore && (
        <div className="show-more-bar">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setShowAll((prev) => !prev)}
          >
            {showAll
              ? `Show top ${DEFAULT_VISIBLE_QUESTIONS}`
              : `Show all (${activeQuestions.length})`}
          </button>
        </div>
      )}
    </div>
  );
}
