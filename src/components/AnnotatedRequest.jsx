import { useEffect, useMemo, useRef } from 'react';
import { FIELD_LABELS } from '../engine/lexicon.js';
import { StatusBadge } from './StatusMark.jsx';

function getItemVariant(item) {
  if (item.field === 'constraints' && item.status === 'confirmed' && item.excluded) {
    return 'excluded';
  }
  return item.status;
}

function buildSegments(input, items) {
  const annotated = items.filter(
    (item) =>
      item.source === 'request' &&
      item.status !== 'missing' &&
      typeof item.start === 'number' &&
      typeof item.end === 'number'
  );

  const boundaries = new Set([0, input.length]);
  for (const item of annotated) {
    boundaries.add(Math.max(0, Math.min(input.length, item.start)));
    boundaries.add(Math.max(0, Math.min(input.length, item.end)));
    if (item.negationSpan) {
      boundaries.add(Math.max(0, Math.min(input.length, item.negationSpan.start)));
      boundaries.add(Math.max(0, Math.min(input.length, item.negationSpan.end)));
    }
  }

  const points = [...boundaries].sort((a, b) => a - b);
  const segments = [];

  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i];
    const end = points[i + 1];
    if (start >= end) continue;

    const directItems = annotated.filter(
      (item) => item.start <= start && item.end >= end
    );
    const negatorItems = annotated.filter(
      (item) =>
        item.excluded &&
        item.negationSpan &&
        item.negationSpan.start <= start &&
        item.negationSpan.end >= end
    );

    segments.push({
      start,
      end,
      text: input.slice(start, end),
      directItems,
      negatorItems,
    });
  }

  return segments;
}

export function AnnotatedRequest({ input, items, selectedId, onSelect }) {
  const markRefs = useRef(new Map());

  const segments = useMemo(() => buildSegments(input, items), [input, items]);

  const hasHighlights = useMemo(
    () =>
      segments.some(
        (seg) => seg.directItems.length > 0 || seg.negatorItems.length > 0
      ),
    [segments]
  );

  // Map each item id to its first direct segment index for scroll targeting
  const firstDirectSegmentById = useMemo(() => {
    const map = new Map();
    segments.forEach((seg, idx) => {
      for (const item of seg.directItems) {
        if (!map.has(item.id)) {
          map.set(item.id, idx);
        }
      }
    });
    return map;
  }, [segments]);

  useEffect(() => {
    if (!selectedId) return;
    const node = markRefs.current.get(selectedId);
    if (node) {
      node.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedId]);

  const setItemRef = (itemIds, node) => {
    for (const id of itemIds) {
      if (node) {
        markRefs.current.set(id, node);
      }
    }
  };

  return (
    <section className="paper-sheet" aria-label="Original request">
      <div
        className={`sheet-header${!hasHighlights ? ' sheet-header--hide-mobile' : ''}`}
      >
        <h2 className="sheet-title">Request</h2>
        {hasHighlights && (
          <span className="sheet-meta">Click a highlight to see its item</span>
        )}
      </div>
      {hasHighlights && (
        <div className="legend" aria-label="Highlight key">
          <StatusBadge variant="confirmed" />
          <StatusBadge variant="unclear" />
          <StatusBadge variant="excluded" />
        </div>
      )}
      <div className="annotated-body">
        {segments.map((seg, idx) => {
          const isPlain =
            seg.directItems.length === 0 && seg.negatorItems.length === 0;
          if (isPlain) {
            return <span key={`${seg.start}-${seg.end}`}>{seg.text}</span>;
          }

          const allDirectIds = seg.directItems.map((i) => i.id);
          const selectedDirect = seg.directItems.find((i) => i.id === selectedId);
          const selectedNegator = seg.negatorItems.find((i) => i.id === selectedId);
          const isNegatorForSelected = Boolean(selectedNegator && !selectedDirect);

          // Choose primary item for click & styling (shortest direct span when none selected)
          const sortedDirect = [...seg.directItems].sort(
            (a, b) => a.end - a.start - (b.end - b.start)
          );
          const primary = selectedDirect || sortedDirect[0] || seg.negatorItems[0];
          const variant = getItemVariant(primary);
          const isActive = Boolean(selectedDirect);

          const refIds = allDirectIds.filter(
            (id) => firstDirectSegmentById.get(id) === idx
          );

          const classNames = ['mark', `mark--${variant}`];
          if (isActive) {
            classNames.push('mark--active');
            // Join adjacent active segments belonging to the same item to avoid a double seam
            const prevSeg = segments[idx - 1];
            const nextSeg = segments[idx + 1];
            if (prevSeg?.directItems.some((i) => i.id === primary.id)) {
              classNames.push('mark--join-left');
            }
            if (nextSeg?.directItems.some((i) => i.id === primary.id)) {
              classNames.push('mark--join-right');
            }
          }
          if (isNegatorForSelected) classNames.push('mark--negator-active');

          const ariaLabel = `${FIELD_LABELS[primary.field] || primary.field}: ${seg.text}`;

          return (
            <mark
              key={`${seg.start}-${seg.end}`}
              ref={refIds.length > 0 ? (el) => setItemRef(refIds, el) : undefined}
              className={classNames.join(' ')}
              role="button"
              tabIndex={0}
              aria-pressed={isActive || isNegatorForSelected}
              aria-label={ariaLabel}
              onClick={() => onSelect(primary.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(primary.id);
                }
              }}
            >
              {seg.text}
            </mark>
          );
        })}
      </div>
    </section>
  );
}
