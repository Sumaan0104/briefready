import { useEffect, useRef, useState } from 'react';
import { analyzeRequest } from './engine/analyze.js';
import { RequestInput, SAMPLE_REQUEST } from './components/RequestInput.jsx';
import { AnnotatedRequest } from './components/AnnotatedRequest.jsx';
import { ReviewPanel } from './components/ReviewPanel.jsx';

const LOADING_DELAY_MS = 1200;

export default function App() {
  const [draft, setDraft] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [mobileTab, setMobileTab] = useState('review');
  const [isLoading, setIsLoading] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const runAnalysis = (text) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    setIsLoading(true);
    timerRef.current = setTimeout(() => {
      const result = analyzeRequest(text);
      setAnalysis(result);
      setSelectedId(null);
      setMobileTab('review');
      setIsLoading(false);
      timerRef.current = null;
    }, LOADING_DELAY_MS);
  };

  const handleTrySample = () => {
    if (isLoading) return;
    setDraft(SAMPLE_REQUEST);
    runAnalysis(SAMPLE_REQUEST);
  };

  const handleBackToInput = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsLoading(false);
    setAnalysis(null);
    setSelectedId(null);
  };

  const handleSelectFromHighlight = (id) => {
    setSelectedId(id);
    setMobileTab('review');
  };

  const handleSelectFromItem = (id) => {
    setSelectedId(id);
    setMobileTab('request');
  };

  return (
    <div className="app-shell">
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
                onClick={handleBackToInput}
              >
                New request
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="workspace">
        {!analysis ? (
          <RequestInput
            value={draft}
            onChange={setDraft}
            onAnalyse={() => runAnalysis(draft)}
            onTrySample={handleTrySample}
            isLoading={isLoading}
          />
        ) : (
          <div className="result-enter">
            <div
              className="mobile-tabs"
              role="tablist"
              aria-label="Switch between request and review"
            >
              <button
                type="button"
                role="tab"
                className="mobile-tab"
                aria-selected={mobileTab === 'request'}
                onClick={() => setMobileTab('request')}
              >
                Request
              </button>
              <button
                type="button"
                role="tab"
                className="mobile-tab"
                aria-selected={mobileTab === 'review'}
                onClick={() => setMobileTab('review')}
              >
                Review
              </button>
            </div>

            <div className="review-grid">
              <div className={mobileTab !== 'request' ? 'pane-hidden-mobile' : undefined}>
                <AnnotatedRequest
                  input={analysis.input}
                  items={analysis.items}
                  selectedId={selectedId}
                  onSelect={handleSelectFromHighlight}
                />
              </div>

              <div className={mobileTab !== 'review' ? 'pane-hidden-mobile' : undefined}>
                <ReviewPanel
                  items={analysis.items}
                  unsorted={analysis.unsorted}
                  selectedId={selectedId}
                  onSelect={handleSelectFromItem}
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
