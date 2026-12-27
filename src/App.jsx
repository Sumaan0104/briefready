import { useMemo, useRef, useState } from 'react';
import {
  MAX_REQUEST_LENGTH,
  analyzeRequest,
  isMostlyNonEnglish,
} from './engine/analyze.js';
import {
  applyClientReply,
  applyOutOfScopeEdit,
  applyUserEdit,
} from './engine/brief.js';
import { RequestInput, SAMPLE_REQUEST } from './components/RequestInput.jsx';
import { AnnotatedRequest } from './components/AnnotatedRequest.jsx';
import { ReviewPanel } from './components/ReviewPanel.jsx';
import { BriefPanel } from './components/BriefPanel.jsx';
import { QuestionsPanel } from './components/QuestionsPanel.jsx';

const DESKTOP_TABS = ['review', 'brief', 'questions'];
const MOBILE_TABS = ['request', 'review', 'brief', 'questions'];
const TAB_LABELS = {
  request: 'Request',
  review: 'Review',
  brief: 'Brief',
  questions: 'Questions',
};

function handleTabKeyDown(e, tabs, activeTab, onSelect) {
  const idx = tabs.indexOf(activeTab);
  if (idx === -1) return;
  let nextIdx = null;
  if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
  else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
  else if (e.key === 'Home') nextIdx = 0;
  else if (e.key === 'End') nextIdx = tabs.length - 1;
  if (nextIdx !== null) {
    e.preventDefault();
    const nextTab = tabs[nextIdx];
    onSelect(nextTab);
    const tablist = e.currentTarget.parentElement;
    if (tablist) {
      const buttons = tablist.querySelectorAll('[role="tab"]');
      buttons[nextIdx]?.focus();
    }
  }
}

export default function App() {
  const [draft, setDraft] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [rightTab, setRightTab] = useState('review');
  const [mobileTab, setMobileTab] = useState('review');
  const [undoMap, setUndoMap] = useState({});
  const [questionOverrides, setQuestionOverrides] = useState({});
  const [removedQuestionIds, setRemovedQuestionIds] = useState(() => new Set());
  const [checkedChecklistIds, setCheckedChecklistIds] = useState(() => new Set());
  const [hasEdits, setHasEdits] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const idCounter = useRef(1);

  const nextId = (prefix) => `${prefix}-${idCounter.current++}`;

  const undoableReplyIds = useMemo(() => new Set(Object.keys(undoMap)), [undoMap]);

  const resetAll = (clearDraft = false) => {
    if (clearDraft) setDraft('');
    setAnalysis(null);
    setItems([]);
    setSelectedId(null);
    setRightTab('review');
    setMobileTab('review');
    setUndoMap({});
    setQuestionOverrides({});
    setRemovedQuestionIds(new Set());
    setCheckedChecklistIds(new Set());
    setHasEdits(false);
    setConfirmDiscard(false);
  };

  const runAnalysis = (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (text.length > MAX_REQUEST_LENGTH) return;
    if (isMostlyNonEnglish(text)) return;

    const result = analyzeRequest(text);
    setAnalysis(result);
    setItems(result.items);
    setSelectedId(null);
    setRightTab('review');
    setMobileTab('review');
    setUndoMap({});
    setQuestionOverrides({});
    setRemovedQuestionIds(new Set());
    setCheckedChecklistIds(new Set());
    setHasEdits(false);
    setConfirmDiscard(false);
  };

  const handleTrySample = () => {
    setDraft(SAMPLE_REQUEST);
    runAnalysis(SAMPLE_REQUEST);
  };

  const handleRequestNew = () => {
    if (hasEdits) {
      setConfirmDiscard(true);
    } else {
      resetAll(true);
    }
  };

  const handleSelectFromHighlight = (id) => {
    setSelectedId(id);
    setRightTab('review');
    setMobileTab('review');
  };

  const handleSelectFromItem = (id) => {
    setSelectedId(id);
    setMobileTab('request');
  };

  const handleEditField = (field, value) => {
    const editId = nextId('edit');
    setItems((prev) => applyUserEdit(prev, field, value, editId));
    setHasEdits(true);
  };

  const handleEditOutOfScope = (rawText) => {
    const editPrefix = nextId('edit-oos');
    setItems((prev) => applyOutOfScopeEdit(prev, rawText, editPrefix));
    setHasEdits(true);
  };

  const handleAddClientAnswer = (field, answer, options = {}) => {
    const replyId = nextId('reply');
    const snapshot = items;
    setUndoMap((prevUndo) => ({ ...prevUndo, [replyId]: snapshot }));
    setItems((prev) =>
      applyClientReply(prev, field, answer, { ...options, nextId: replyId })
    );
    setHasEdits(true);
  };

  const handleUndoReply = (replyId) => {
    const snapshot = undoMap[replyId];
    if (!snapshot) return;
    setItems(snapshot);
    setUndoMap((prevUndo) => {
      const copy = { ...prevUndo };
      delete copy[replyId];
      return copy;
    });
  };

  const handleEditQuestion = (id, text) => {
    setQuestionOverrides((prev) => ({ ...prev, [id]: text }));
    setHasEdits(true);
  };

  const handleRemoveQuestion = (id) => {
    setRemovedQuestionIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    setHasEdits(true);
  };

  const handleToggleChecklist = (id) => {
    setCheckedChecklistIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Preserve original request highlights even after manual edits or out-of-scope client replies
  const highlightItems = useMemo(() => {
    if (!analysis) return [];
    const currentById = new Map(items.map((i) => [i.id, i]));
    return analysis.items
      .filter(
        (orig) =>
          orig.source === 'request' &&
          orig.status !== 'missing' &&
          typeof orig.start === 'number' &&
          typeof orig.end === 'number'
      )
      .map((orig) => {
        const current = currentById.get(orig.id);
        return current || orig;
      });
  }, [analysis, items]);

  const switchRightTab = (tab) => {
    setRightTab(tab);
    setMobileTab(tab);
  };

  const switchMobileTab = (tab) => {
    setMobileTab(tab);
    if (tab !== 'request') setRightTab(tab);
  };

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-group">
            <h1 className="brand-name">BriefReady</h1>
            <span className="brand-sub">Client request review</span>
          </div>
          {analysis && (
            <div className="topbar-actions">
              <button
                type="button"
                className="btn"
                onClick={handleRequestNew}
              >
                New request
              </button>
            </div>
          )}
        </div>
      </header>

      <main id="main-content" className="workspace">
        {confirmDiscard && (
          <div className="confirm-bar" role="alertdialog" aria-labelledby="discard-title">
            <p id="discard-title" className="confirm-text">
              You have edits or client answers. Starting a new request will discard them.
            </p>
            <div className="confirm-actions">
              <button type="button" className="btn btn-danger btn-sm" onClick={() => resetAll(true)}>
                Discard and start new
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setConfirmDiscard(false)}
              >
                Keep editing
              </button>
            </div>
          </div>
        )}

        {!analysis ? (
          <RequestInput
            value={draft}
            onChange={setDraft}
            onAnalyse={() => runAnalysis(draft)}
            onTrySample={handleTrySample}
          />
        ) : (
          <>
            <div
              className="mobile-tabs"
              role="tablist"
              aria-label="Switch view"
            >
              {MOBILE_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  className="mobile-tab"
                  aria-selected={mobileTab === tab}
                  tabIndex={mobileTab === tab ? 0 : -1}
                  onClick={() => switchMobileTab(tab)}
                  onKeyDown={(e) =>
                    handleTabKeyDown(e, MOBILE_TABS, mobileTab, switchMobileTab)
                  }
                >
                  {TAB_LABELS[tab]}
                </button>
              ))}
            </div>

            <div className="review-grid">
              <div
                className={`request-sticky${
                  mobileTab !== 'request' ? ' pane-hidden-mobile' : ''
                }`}
              >
                <AnnotatedRequest
                  input={analysis.input}
                  items={highlightItems}
                  selectedId={selectedId}
                  onSelect={handleSelectFromHighlight}
                />
              </div>

              <div className={mobileTab === 'request' ? 'pane-hidden-mobile' : undefined}>
                <section className="paper-sheet" aria-label="Workspace panel">
                  <div
                    className="right-tabs"
                    role="tablist"
                    aria-label="Review, Brief, and Questions"
                  >
                    {DESKTOP_TABS.map((tab) => (
                      <button
                        key={tab}
                        id={`tab-${tab}`}
                        type="button"
                        role="tab"
                        className="right-tab"
                        aria-selected={rightTab === tab}
                        aria-controls={`tabpanel-${tab}`}
                        tabIndex={rightTab === tab ? 0 : -1}
                        onClick={() => switchRightTab(tab)}
                        onKeyDown={(e) =>
                          handleTabKeyDown(e, DESKTOP_TABS, rightTab, switchRightTab)
                        }
                      >
                        {TAB_LABELS[tab]}
                      </button>
                    ))}
                  </div>

                  <div
                    id={`tabpanel-${rightTab}`}
                    role="tabpanel"
                    aria-labelledby={`tab-${rightTab}`}
                  >
                    {rightTab === 'review' && (
                      <ReviewPanel
                        items={items}
                        unsorted={analysis.unsorted}
                        selectedId={selectedId}
                        onSelect={handleSelectFromItem}
                        onAddClientAnswer={handleAddClientAnswer}
                        undoableReplyIds={undoableReplyIds}
                        onUndoReply={handleUndoReply}
                      />
                    )}

                    {rightTab === 'brief' && (
                      <BriefPanel
                        items={items}
                        undoableReplyIds={undoableReplyIds}
                        onEditField={handleEditField}
                        onEditOutOfScope={handleEditOutOfScope}
                        onUndoReply={handleUndoReply}
                        checkedIds={checkedChecklistIds}
                        onToggleCheck={handleToggleChecklist}
                      />
                    )}

                    {rightTab === 'questions' && (
                      <QuestionsPanel
                        items={items}
                        questionOverrides={questionOverrides}
                        removedQuestionIds={removedQuestionIds}
                        onEditQuestion={handleEditQuestion}
                        onRemoveQuestion={handleRemoveQuestion}
                        onAddClientAnswer={handleAddClientAnswer}
                      />
                    )}
                  </div>
                </section>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
