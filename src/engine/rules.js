import {
  BUDGET_APPROX_WORDS,
  BUDGET_CONTEXT_WORDS,
  CONTENT_TERMS,
  DESIGN_TERMS,
  DONE_TERMS,
  EVENT_DEADLINE_PATTERN,
  FEATURE_TERMS,
  GOAL_TERMS,
  HEDGES,
  HOSTING_ON_PATTERN,
  HOSTING_TERMS,
  LANGUAGE_VERSION_PATTERN,
  MIXED_LANGUAGE_WORDS,
  MONTH_NAMES,
  NEGATION_PHRASES,
  NO_RUSH_PHRASE,
  NON_EXCLUSION_PHRASES,
  NUMBER_WORDS,
  NUMERIC_PERFORMANCE_PATTERN,
  PAGE_NAME_TERMS,
  PAGE_SKIP_MODIFIERS,
  PERFORMANCE_FAST_PATTERNS,
  POSITIVE_CLAUSE_OPENERS,
  QUALITY_NO_PHRASES,
  REFERENCE_PATTERN,
  RESPONSIBILITY_PATTERNS,
  REVISION_CUE_PATTERN,
  USER_ACTION_FEATURE_PATTERN,
  VAGUE_WORDS,
  WEEKDAYS,
} from './lexicon.js';

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isWordChar(ch) {
  return ch !== undefined && /[a-z0-9]/i.test(ch);
}

function spansOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

function overlapsAny(start, end, spans) {
  return spans.some((s) => spansOverlap(start, end, s.start, s.end));
}

function dedupeLongest(matches) {
  const sorted = [...matches].sort(
    (a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start
  );
  const kept = [];
  for (const m of sorted) {
    if (!overlapsAny(m.start, m.end, kept)) {
      kept.push(m);
    }
  }
  return kept.sort((a, b) => a.start - b.start);
}

/**
 * Find all whole-word, case-insensitive matches of `phrase` in `clause`.
 * Returns matches with exact `start` and `end` relative to the full input string.
 */
export function findWholeWordMatches(clause, phrase) {
  const matches = [];
  const pattern = new RegExp(escapeRegExp(phrase), 'gi');
  let match;
  while ((match = pattern.exec(clause.text)) !== null) {
    const localStart = match.index;
    const localEnd = localStart + match[0].length;
    const prev = clause.text[localStart - 1];
    const next = clause.text[localEnd];
    // Whole-word check (avoid breaking hyphenated words unless the phrase itself is inside)
    const startsWithWord = isWordChar(phrase[0]);
    const endsWithWord = isWordChar(phrase[phrase.length - 1]);
    if (startsWithWord && (isWordChar(prev) || prev === '-')) continue;
    if (endsWithWord && (isWordChar(next) || next === '-')) continue;
    matches.push({
      text: match[0],
      start: clause.start + localStart,
      end: clause.start + localEnd,
    });
  }
  return matches;
}

function findTermMatches(clause, terms, excludedSpans = []) {
  const all = [];
  for (const term of terms) {
    for (const m of findWholeWordMatches(clause, term)) {
      if (!overlapsAny(m.start, m.end, excludedSpans)) {
        all.push({ ...m, term });
      }
    }
  }
  return dedupeLongest(all);
}

export function findHedges(clause) {
  const ignoreSpans = [];
  for (const phrase of NON_EXCLUSION_PHRASES) {
    for (const m of findWholeWordMatches(clause, phrase)) {
      ignoreSpans.push({ start: m.start, end: m.end });
    }
  }
  const found = [];
  for (const hedge of HEDGES) {
    for (const m of findWholeWordMatches(clause, hedge)) {
      if (overlapsAny(m.start, m.end, ignoreSpans)) continue;
      found.push({ ...m, term: hedge });
    }
  }
  return dedupeLongest(found);
}

export function findFastWords(clause) {
  const items = [];
  const matchedSpans = [];

  // 1. Performance / constraint uses: "fast website", "fast loading", "loads fast", etc.
  for (const regex of PERFORMANCE_FAST_PATTERNS) {
    regex.lastIndex = 0;
    let match;
    while ((match = regex.exec(clause.text)) !== null) {
      const start = clause.start + match.index;
      const end = start + match[0].length;
      if (overlapsAny(start, end, matchedSpans)) continue;
      matchedSpans.push({ start, end });
      const fastMatch = match[0].match(/\bfast\b/i);
      items.push({
        field: 'constraints',
        status: 'unclear',
        value: fastMatch ? fastMatch[0] : match[0],
        quote: match[0],
        start,
        end,
        source: 'request',
        reason: `The client said "${match[0]}" without a target speed`,
        constraintKind: 'performance',
      });
    }
  }

  // 2. All other whole-word uses of "fast" -> unclear deadline
  for (const m of findWholeWordMatches(clause, 'fast')) {
    if (overlapsAny(m.start, m.end, matchedSpans)) continue;
    matchedSpans.push({ start: m.start, end: m.end });
    items.push({
      field: 'deadline',
      status: 'unclear',
      value: m.text,
      quote: m.text,
      start: m.start,
      end: m.end,
      source: 'request',
      reason: `The client said "${m.text}" without a date`,
    });
  }

  return items.sort((a, b) => a.start - b.start);
}

export function findVagueWords(clause) {
  const hedgePhrasesToSkip = [];
  for (const hp of ['would be nice', 'nice to have']) {
    for (const m of findWholeWordMatches(clause, hp)) {
      hedgePhrasesToSkip.push({ start: m.start, end: m.end });
    }
  }
  const matches = [];
  for (const entry of VAGUE_WORDS) {
    for (const m of findWholeWordMatches(clause, entry.term)) {
      if (entry.term === 'nice' && overlapsAny(m.start, m.end, hedgePhrasesToSkip)) {
        continue;
      }
      matches.push({
        field: entry.field,
        status: 'unclear',
        value: m.text,
        quote: m.text,
        start: m.start,
        end: m.end,
        source: 'request',
        reason: `The client said "${m.text}" without specifics`,
      });
    }
  }
  return dedupeLongest([...matches, ...findFastWords(clause)]);
}

export function isPositiveClauseOpener(clauseText) {
  const trimmed = clauseText.trim();
  return POSITIVE_CLAUSE_OPENERS.some((regex) => regex.test(trimmed));
}

const FINITE_VERB_REGEX =
  /\b(?:is|are|was|were|has|have|had|will|shall|should|would|can|could|may|might|must|needs?|wants?|matters?|helps?|works?|looks?|feels?|includes?|requires?|supports?)\b/i;

const NEGATIVE_AUX_BEFORE_WITHOUT =
  /\b(?:can't|cannot|couldn't|won't|wouldn't|shouldn't|mustn't|don't|doesn't|didn't|isn't|aren't|wasn't|weren't|not|never|hardly|impossible)\b/i;

export function isListContinuationClause(clauseText) {
  const trimmed = clauseText.replace(/[.!?;,]+$/, '').trim();
  if (!trimmed) return false;
  if (isPositiveClauseOpener(trimmed)) return false;
  // A clause containing a finite verb (e.g. "the gallery is important") is an independent clause, not a list item
  if (FINITE_VERB_REGEX.test(trimmed)) return false;
  const cleaned = trimmed.replace(/^(?:or|and|nor)\s+/i, '');
  const parts = cleaned.split(/\s+(?:or|and|nor)\s+/i);
  return parts.every((part) => {
    const words = part.trim().split(/\s+/).filter(Boolean);
    return words.length >= 1 && words.length <= 4;
  });
}

export function findNegationContinuations(clause, negationInfo, hedges) {
  const negationPhrase = negationInfo.text;
  const negationSpan = {
    start: negationInfo.start,
    end: negationInfo.end,
    text: negationInfo.text,
  };
  const items = [];
  const excludedSpans = [];
  const hasHedge = hedges.length > 0;
  const hedgeReason = hasHedge
    ? `The client said "${hedges.map((h) => h.text).join('", "')}"`
    : null;

  // Strip trailing sentence punctuation while keeping local offsets accurate
  const raw = clause.text;
  let effectiveEnd = raw.length;
  while (effectiveEnd > 0 && /[.!?;,]/.test(raw[effectiveEnd - 1])) {
    effectiveEnd--;
  }
  const body = raw.slice(0, effectiveEnd);

  // Split into list segments by `or`, `and`, `nor`
  const sepRegex = /\b(?:or|and|nor)\b/gi;
  const segments = [];
  let cursor = 0;
  let sepMatch;
  while ((sepMatch = sepRegex.exec(body)) !== null) {
    if (sepMatch.index > cursor) {
      segments.push({ start: cursor, end: sepMatch.index });
    }
    cursor = sepMatch.index + sepMatch[0].length;
  }
  if (cursor < body.length) {
    segments.push({ start: cursor, end: body.length });
  }

  for (const seg of segments) {
    let segStart = seg.start;
    let segEnd = seg.end;
    while (segStart < segEnd && /\s/.test(body[segStart])) segStart++;
    while (segEnd > segStart && /\s/.test(body[segEnd - 1])) segEnd--;
    if (segStart >= segEnd) continue;

    // Strip leading articles ("a", "an", "the", "any")
    const segText = body.slice(segStart, segEnd);
    const articleMatch = segText.match(/^(?:a|an|the|any)\s+/i);
    let valueStart = segStart;
    if (articleMatch) {
      valueStart += articleMatch[0].length;
    }
    const valueText = body.slice(valueStart, segEnd);
    if (!valueText.trim()) continue;

    const absStart = clause.start + valueStart;
    const absEnd = clause.start + segEnd;
    excludedSpans.push({ start: absStart, end: absEnd });

    if (hasHedge) {
      const targetField = guessFieldForText(valueText);
      items.push({
        field: targetField || 'constraints',
        status: 'unclear',
        value: valueText,
        quote: valueText,
        start: absStart,
        end: absEnd,
        source: 'request',
        reason: `${hedgeReason} (unclear whether excluded)`,
      });
    } else {
      items.push({
        field: 'constraints',
        status: 'confirmed',
        value: valueText,
        quote: valueText,
        start: absStart,
        end: absEnd,
        source: 'request',
        reason: `Excluded by client (continued from "${negationPhrase}")`,
        excluded: true,
        negationSpan,
      });
    }
  }

  return { items, excludedSpans };
}

const TRAILING_NEGATION_REGEX =
  /^(.+?)\s+((?:(?:is|are)\s+not|isn't|aren't|not)\s+(?:required|needed|necessary))(?=[.!?;,]|$)/i;

export function findNegations(clause, hedges) {
  const items = [];
  const excludedSpans = [];
  const explainedNegationSpans = [];
  const ignoreSpans = [];
  let activeNegation = null;

  // Skip non-exclusion phrases ("no later than", "not only", "no problem", etc.)
  for (const phrase of NON_EXCLUSION_PHRASES) {
    for (const m of findWholeWordMatches(clause, phrase)) {
      ignoreSpans.push({ start: m.start, end: m.end });
      explainedNegationSpans.push({ start: m.start, end: m.end });
    }
  }

  // Record "not sure" hedge as an explained negation so safety net doesn't double-flag
  for (const m of findWholeWordMatches(clause, 'not sure')) {
    explainedNegationSpans.push({ start: m.start, end: m.end });
  }

  // Handle "no rush" as unclear deadline (not an exclusion)
  for (const m of findWholeWordMatches(clause, NO_RUSH_PHRASE)) {
    ignoreSpans.push({ start: m.start, end: m.end });
    excludedSpans.push({ start: m.start, end: m.end });
    explainedNegationSpans.push({ start: m.start, end: m.end });
    items.push({
      field: 'deadline',
      status: 'unclear',
      value: m.text,
      quote: m.text,
      start: m.start,
      end: m.end,
      source: 'request',
      reason: 'The client said "no rush"',
    });
  }

  // Handle quality checks like "no broken links" / "no bugs" / "no errors" as done criteria, not exclusions
  for (const qPhrase of QUALITY_NO_PHRASES) {
    for (const m of findWholeWordMatches(clause, `no ${qPhrase}`)) {
      ignoreSpans.push({ start: m.start, end: m.end });
      excludedSpans.push({ start: m.start, end: m.end });
      explainedNegationSpans.push({ start: m.start, end: m.end });
      items.push({
        field: 'done',
        status: 'confirmed',
        value: m.text,
        quote: m.text,
        start: m.start,
        end: m.end,
        source: 'request',
        reason: 'Quality criterion specified',
      });
    }
  }

  const allNegations = [];
  for (const phrase of NEGATION_PHRASES) {
    for (const m of findWholeWordMatches(clause, phrase)) {
      if (overlapsAny(m.start, m.end, ignoreSpans)) continue;
      // Double negation guard: "can't launch without X" requires X, never excludes it
      if (phrase === 'without') {
        const before = clause.text.slice(0, m.start - clause.start);
        const auxMatch = before.match(NEGATIVE_AUX_BEFORE_WITHOUT);
        if (auxMatch) {
          const auxStart = clause.start + auxMatch.index;
          explainedNegationSpans.push({
            start: auxStart,
            end: auxStart + auxMatch[0].length,
          });
          explainedNegationSpans.push({ start: m.start, end: m.end });
          continue;
        }
      }
      allNegations.push({ ...m, phrase });
    }
  }

  const uniqueNegations = dedupeLongest(allNegations);
  const hasHedge = hedges.length > 0;
  const hedgeReason = hasHedge
    ? `The client said "${hedges.map((h) => h.text).join('", "')}"`
    : null;

  for (const neg of uniqueNegations) {
    const localAfter = neg.end - clause.start;
    const afterText = clause.text.slice(localAfter);
    // Extract the negated object up to end of clause or leading connector
    const objMatch = afterText.match(
      /^\s+((?:a|an|the|any)?\s*[^\s.!?;,]+(?:\s+[^\s.!?;,]+){0,3}?)(?=\s+(?:and|or|for|with|because|since|as|if|when|until|before|after|in|on|at|to)\b|[.!?;,]|$)/i
    );

    if (!objMatch) continue;

    // Trim trailing period/punctuation from object
    let objRaw = objMatch[1].replace(/[.!?;,]+$/, '');
    // Skip leading article/whitespace so value starts cleanly
    const leadingTrim = objRaw.match(/^(?:\s*(?:a|an|the|any)\s+)/i);
    let objStartOffset = objMatch[0].indexOf(objMatch[1]);
    if (leadingTrim) {
      objStartOffset += leadingTrim[0].length;
      objRaw = objRaw.slice(leadingTrim[0].length);
    }

    // If the object is empty, skip
    if (!objRaw.trim()) continue;
    const objStart = neg.end + objStartOffset;
    const objEnd = objStart + objRaw.length;
    const fullStart = neg.start;
    const fullEnd = objEnd;
    const fullQuote = clause.text.slice(fullStart - clause.start, fullEnd - clause.start);

    excludedSpans.push({ start: objStart, end: objEnd });
    explainedNegationSpans.push({ start: neg.start, end: neg.end });
    activeNegation = { text: neg.text, start: neg.start, end: neg.end };

    if (hasHedge) {
      // Hedges win over negation: mark unclear instead of confirmed exclusion
      const targetField = guessFieldForText(objRaw);
      items.push({
        field: targetField || 'constraints',
        status: 'unclear',
        value: objRaw,
        quote: fullQuote,
        start: fullStart,
        end: fullEnd,
        source: 'request',
        reason: `${hedgeReason} (unclear whether excluded)`,
      });
    } else {
      items.push({
        field: 'constraints',
        status: 'confirmed',
        value: objRaw,
        quote: fullQuote,
        start: fullStart,
        end: fullEnd,
        source: 'request',
        reason: 'Excluded by client',
        excluded: true,
        negationSpan: { start: neg.start, end: neg.end, text: neg.text },
      });
    }
  }

  // Trailing / after-term negations: "Payment gateway is not required", "Blog not necessary"
  if (items.length === 0) {
    const trailingMatch = clause.text.match(TRAILING_NEGATION_REGEX);
    if (trailingMatch) {
      const subjectRaw = trailingMatch[1].replace(/^\s*(?:a|an|the|any)\s+/i, '').trim();
      const negPhrase = trailingMatch[2];
      const subjectLocalStart = clause.text.indexOf(subjectRaw);
      const negLocalStart = clause.text.indexOf(negPhrase, subjectLocalStart + subjectRaw.length);
      if (subjectRaw && negLocalStart !== -1) {
        const subjectStart = clause.start + subjectLocalStart;
        const subjectEnd = subjectStart + subjectRaw.length;
        const negStart = clause.start + negLocalStart;
        const negEnd = negStart + negPhrase.length;
        const fullQuote = clause.text.slice(subjectLocalStart, negLocalStart + negPhrase.length);

        excludedSpans.push({ start: subjectStart, end: negEnd });
        explainedNegationSpans.push({ start: negStart, end: negEnd });

        if (hasHedge) {
          const targetField = guessFieldForText(subjectRaw);
          items.push({
            field: targetField || 'constraints',
            status: 'unclear',
            value: subjectRaw,
            quote: fullQuote,
            start: subjectStart,
            end: negEnd,
            source: 'request',
            reason: `${hedgeReason} (unclear whether excluded)`,
          });
        } else {
          items.push({
            field: 'constraints',
            status: 'confirmed',
            value: subjectRaw,
            quote: fullQuote,
            start: subjectStart,
            end: negEnd,
            source: 'request',
            reason: 'Excluded by client',
            excluded: true,
            negationSpan: { start: negStart, end: negEnd, text: negPhrase },
          });
        }
      }
    }
  }

  return { items, excludedSpans, explainedNegationSpans, activeNegation };
}

export function findUnexplainedNegations(clause, explainedSpans = []) {
  const found = [];
  const regex = /\b(?:not|no|never|without|[a-z]+n't)\b/gi;
  let match;
  while ((match = regex.exec(clause.text)) !== null) {
    const start = clause.start + match.index;
    const end = start + match[0].length;
    if (overlapsAny(start, end, explainedSpans)) continue;
    found.push({ text: match[0], start, end });
  }
  return found;
}

function guessFieldForText(text) {
  const lower = text.toLowerCase();
  const fakeClause = { text: lower, start: 0, end: lower.length };
  if (findTermMatches(fakeClause, FEATURE_TERMS).length > 0) return 'features';
  if (findTermMatches(fakeClause, CONTENT_TERMS).length > 0) return 'content';
  if (findTermMatches(fakeClause, HOSTING_TERMS).length > 0) return 'hosting';
  if (findTermMatches(fakeClause, DESIGN_TERMS).length > 0) return 'design';
  return null;
}

export function findPages(clause, excludedSpans = [], options = {}) {
  const allowStandalonePageNames = Boolean(options.allowStandalonePageNames);
  const items = [];
  const countRegex =
    /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(\s*-\s*|\s+)pages?\b/gi;
  let match;
  while ((match = countRegex.exec(clause.text)) !== null) {
    const start = clause.start + match.index;
    const end = start + match[0].length;
    if (overlapsAny(start, end, excludedSpans)) continue;
    const rawNum = match[1].toLowerCase();
    const numericValue = NUMBER_WORDS[rawNum] ?? Number(rawNum);
    items.push({
      field: 'pages',
      status: 'confirmed',
      value: match[0],
      quote: match[0],
      start,
      end,
      source: 'request',
      reason: 'Page count specified',
      pageKind: 'count',
      normalizedValue: String(numericValue),
    });
  }

  // Detect explicit named "<topic> page" (e.g. "donation page", "volunteer page")
  const namedPageRegex = /\b([a-z][a-z0-9'-]{2,})\s+pages?\b/gi;
  while ((match = namedPageRegex.exec(clause.text)) !== null) {
    const modifier = match[1].toLowerCase();
    if (PAGE_SKIP_MODIFIERS.has(modifier)) continue;
    const start = clause.start + match.index;
    const end = start + match[0].length;
    if (overlapsAny(start, end, excludedSpans)) continue;
    items.push({
      field: 'pages',
      status: 'confirmed',
      value: match[0],
      quote: match[0],
      start,
      end,
      source: 'request',
      reason: 'Page name specified',
      pageKind: 'name',
    });
  }

  // Detect explicit page names when paired with "page"/"pages" in this clause or comma-group
  const hasPageWord = /\bpages?\b/i.test(clause.text);
  if (hasPageWord || allowStandalonePageNames) {
    for (const term of PAGE_NAME_TERMS) {
      for (const m of findWholeWordMatches(clause, term)) {
        if (overlapsAny(m.start, m.end, excludedSpans)) continue;
        // Avoid treating "contact form" as a page name "contact"
        const after = clause.text.slice(m.end - clause.start);
        if (/^\s+form\b/i.test(after)) continue;
        // Avoid treating preposition "about" (e.g. "not sure about payments") as an About page
        if (term === 'about') {
          const before = clause.text.slice(0, m.start - clause.start);
          if (/\b(?:sure|unsure|talk|think|ask|tell|know|worried|excited|hear)\s+$/i.test(before)) {
            continue;
          }
          if (/^\s+(?:payments?|login|pricing|budget|cost|this|that|it|the|my|our)\b/i.test(after)) {
            continue;
          }
        }
        items.push({
          field: 'pages',
          status: 'confirmed',
          value: m.text,
          quote: m.text,
          start: m.start,
          end: m.end,
          source: 'request',
          reason: 'Page name specified',
          pageKind: 'name',
        });
      }
    }
  }

  return dedupeLongest(items);
}

const MONTH_ALT = MONTH_NAMES.join('|');
const WEEKDAY_ALT = WEEKDAYS.join('|');

const MONTH_INDEX = {
  january: 1, jan: 1,
  february: 2, feb: 2,
  march: 3, mar: 3,
  april: 4, apr: 4,
  may: 5,
  june: 6, jun: 6,
  july: 7, jul: 7,
  august: 8, aug: 8,
  september: 9, sep: 9, sept: 9,
  october: 10, oct: 10,
  november: 11, nov: 11,
  december: 12, dec: 12,
};

function normalizeMonthDay(monthName, day, year) {
  const m = MONTH_INDEX[monthName.toLowerCase()];
  const d = Number(day);
  const y = year ? Number(year) : null;
  const pad = (n) => String(n).padStart(2, '0');
  return {
    key: `${pad(m)}-${pad(d)}`,
    dateParts: { day: d, month: m, year: y },
    status: 'confirmed',
    reason: 'Specific date provided',
  };
}

function parseNumericDate(raw) {
  const pad = (n) => String(n).padStart(2, '0');
  const iso = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) {
    const y = Number(iso[1]);
    const m = Number(iso[2]);
    const d = Number(iso[3]);
    return {
      key: `${pad(m)}-${pad(d)}`,
      dateParts: { day: d, month: m, year: y },
      status: 'confirmed',
      reason: 'Specific date provided',
    };
  }

  const slash = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (slash) {
    const first = Number(slash[1]);
    const second = Number(slash[2]);
    const rawYear = Number(slash[3]);
    const y = slash[3].length === 2 ? 2000 + rawYear : rawYear;

    if (first > 12 && second <= 12) {
      // Unambiguously DD/MM/YYYY
      return {
        key: `${pad(second)}-${pad(first)}`,
        dateParts: { day: first, month: second, year: y },
        status: 'confirmed',
        reason: 'Specific date provided',
      };
    }
    if (second > 12 && first <= 12) {
      // Unambiguously MM/DD/YYYY
      return {
        key: `${pad(first)}-${pad(second)}`,
        dateParts: { day: second, month: first, year: y },
        status: 'confirmed',
        reason: 'Specific date provided',
      };
    }
    if (first <= 12 && second <= 12 && first === second) {
      // Same number for day and month -> unambiguous
      return {
        key: `${pad(first)}-${pad(second)}`,
        dateParts: { day: first, month: second, year: y },
        status: 'confirmed',
        reason: 'Specific date provided',
      };
    }
    // Both <= 12 and different (e.g. 05/06/2027) -> ambiguous!
    return {
      key: raw.toLowerCase(),
      dateParts: null,
      status: 'unclear',
      reason: `Ambiguous date "${raw}" (DD/MM or MM/DD)`,
    };
  }

  return {
    key: raw.toLowerCase().replace(/\s+/g, ' '),
    dateParts: null,
    status: 'confirmed',
    reason: 'Specific date provided',
  };
}

export function findDates(clause, excludedSpans = []) {
  const items = [];
  const fullDatePatterns = [
    // 15 January 2027 / 15th Jan
    {
      regex: new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTH_ALT})(?:\\s+(\\d{4}))?\\b`, 'gi'),
      parse: (m) => normalizeMonthDay(m[2], m[1], m[3]),
    },
    // January 15, 2027 / Jan 15
    {
      regex: new RegExp(`\\b(${MONTH_ALT})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?\\b`, 'gi'),
      parse: (m) => normalizeMonthDay(m[1], m[2], m[3]),
    },
    // 15/01/2027 or 2027-01-15 or 05/06/2027
    {
      regex: /\b(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b/g,
      parse: (m) => parseNumericDate(m[0]),
    },
  ];

  const matchedSpans = [];

  for (const { regex, parse } of fullDatePatterns) {
    let match;
    while ((match = regex.exec(clause.text)) !== null) {
      const start = clause.start + match.index;
      const end = start + match[0].length;
      if (overlapsAny(start, end, excludedSpans)) continue;
      if (overlapsAny(start, end, matchedSpans)) continue;
      matchedSpans.push({ start, end });
      const parsed = parse(match);
      items.push({
        field: 'deadline',
        status: parsed.status,
        value: match[0],
        quote: match[0],
        start,
        end,
        source: 'request',
        reason: parsed.reason,
        normalizedValue: parsed.key,
        dateParts: parsed.dateParts,
      });
    }
  }

  const relativeDatePatterns = [
    new RegExp(`\\b(?:(?:next|this)\\s+)?(${WEEKDAY_ALT})\\b`, 'gi'),
    /\b(?:next|this)\s+(?:week|month|year)\b/gi,
    /\b(?:in|within)\s+(?:\d+|a|one|two|three|four|five|six|several|few)\s+(?:days?|weeks?|months?)\b/gi,
    /\b(?:end of (?:the\s+)?(?:month|week|year)|month[\s-]end|week[\s-]end|year[\s-]end)\b/gi,
    /\b(?:tomorrow|today|tonight)\b/gi,
    /\b(?:early|mid|late)\s+(?:next\s+)?(?:week|month|year)\b/gi,
    EVENT_DEADLINE_PATTERN,
  ];

  for (const regex of relativeDatePatterns) {
    regex.lastIndex = 0;
    let match;
    while ((match = regex.exec(clause.text)) !== null) {
      const start = clause.start + match.index;
      const end = start + match[0].length;
      if (overlapsAny(start, end, excludedSpans)) continue;
      if (overlapsAny(start, end, matchedSpans)) continue;
      matchedSpans.push({ start, end });
      const isEvent = regex === EVENT_DEADLINE_PATTERN;
      items.push({
        field: 'deadline',
        status: 'unclear',
        value: match[0],
        quote: match[0],
        start,
        end,
        source: 'request',
        reason: isEvent
          ? `The client gave a relative deadline: "${match[0]}"`
          : `The client gave a relative date: "${match[0]}"`,
        normalizedValue: match[0].toLowerCase().replace(/\s+/g, ' '),
      });
    }
  }

  return dedupeLongest(items);
}

function normalizeBudgetSingle(rawPart) {
  const cleaned = rawPart.toLowerCase().replace(/[\s,]+/g, '');
  const unitMatch = cleaned.match(
    /(\d+(?:\.\d+)?)(lakhs?|lacs?|crores?|cr|k|m)?/
  );
  if (!unitMatch) return cleaned;
  const num = Number(unitMatch[1]);
  const unit = unitMatch[2] || '';
  let mult = 1;
  if (unit === 'k') mult = 1000;
  else if (unit === 'lakh' || unit === 'lakhs' || unit === 'lac' || unit === 'lacs') mult = 100000;
  else if (unit === 'crore' || unit === 'crores' || unit === 'cr') mult = 10000000;
  else if (unit === 'm') mult = 1000000;
  return String(Math.round(num * mult));
}

function normalizeBudgetAmount(rawText) {
  const rangeSplit = rawText.split(/\s*(?:-|–|to)\s*/i);
  if (rangeSplit.length === 2) {
    return `${normalizeBudgetSingle(rangeSplit[0])}-${normalizeBudgetSingle(rangeSplit[1])}`;
  }
  return normalizeBudgetSingle(rawText);
}

function findApproxWordBefore(clauseText, localStart) {
  const prefix = clauseText.slice(0, localStart);
  for (const word of BUDGET_APPROX_WORDS) {
    const pattern = new RegExp(`(${escapeRegExp(word)})\\s*$`, 'i');
    const match = prefix.match(pattern);
    if (match) {
      return {
        text: match[1],
        offsetFromStart: match[0].length,
      };
    }
  }
  return null;
}

export function findBudgets(clause, excludedSpans = [], options = {}) {
  const allowPlainNumber = Boolean(options.allowPlainNumber);
  const hasBudgetContext =
    allowPlainNumber ||
    BUDGET_CONTEXT_WORDS.some((w) => findWholeWordMatches(clause, w).length > 0) ||
    BUDGET_APPROX_WORDS.some((w) => findWholeWordMatches(clause, w).length > 0);

  const items = [];
  const matchedSpans = [];

  const patterns = [
    // Explicit currency symbol or code + amount (ranges supported)
    /(?:(?:₹|\$|€|£|¥)\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:k|lakhs?|lacs?|crores?|cr|m))?|\b(?:Rs\.?|INR|USD|EUR|GBP|AUD|CAD)\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:k|lakhs?|lacs?|crores?|cr|m))?|\d[\d,]*(?:\.\d+)?(?:\s*(?:k|lakhs?|lacs?|crores?|cr|m))?\s*(?:rupees?|dollars?|euros?|pounds?|INR|USD|EUR|GBP)\b)(?:\s*(?:-|–|to)\s*(?:(?:₹|\$|€|£|¥)\s*)?\d[\d,]*(?:\.\d+)?(?:\s*(?:k|lakhs?|lacs?|crores?|cr|m))?)?/gi,
    // Indian units without currency symbol (ranges supported): "1 lakh", "1 lakh to 2 lakhs"
    /\b\d+(?:\.\d+)?\s*(?:lakhs?|lacs?|crores?|cr)(?:\s*(?:-|–|to)\s*\d+(?:\.\d+)?\s*(?:lakhs?|lacs?|crores?|cr))?\b/gi,
    // Shorthand "10k", "25k to 30k" (avoid "4k" video resolution unless in budget context)
    /\b\d+(?:\.\d+)?\s*k(?:\s*(?:-|–|to)\s*\d+(?:\.\d+)?\s*k)?\b/gi,
  ];

  if (hasBudgetContext) {
    // Plain number amounts & ranges in budget context: "Budget is 40,000", "40,000 to 50,000"
    patterns.push(
      /(?:\b\d{1,3}(?:,\d{2,3})+(?:\.\d+)?|\b\d{3,}(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(?:\d{1,3}(?:,\d{2,3})+(?:\.\d+)?|\d{3,}(?:\.\d+)?))?\b/gi
    );
  }

  for (let pIdx = 0; pIdx < patterns.length; pIdx++) {
    const regex = patterns[pIdx];
    regex.lastIndex = 0;
    let match;
    while ((match = regex.exec(clause.text)) !== null) {
      const localStart = match.index;
      const raw = match[0].trim();
      // Guard against "4k" resolution when there is no budget context
      if (pIdx === 2 && !hasBudgetContext && /^4\s*k$/i.test(raw)) continue;

      const start = clause.start + localStart;
      const end = start + raw.length;
      if (overlapsAny(start, end, excludedSpans)) continue;
      if (overlapsAny(start, end, matchedSpans)) continue;

      const approx = findApproxWordBefore(clause.text, localStart);
      const quoteStart = approx ? start - approx.offsetFromStart : start;
      const quoteText = clause.text.slice(
        quoteStart - clause.start,
        end - clause.start
      );

      matchedSpans.push({ start: quoteStart, end });
      items.push({
        field: 'budget',
        status: approx ? 'unclear' : 'confirmed',
        value: quoteText,
        quote: quoteText,
        start: quoteStart,
        end,
        source: 'request',
        reason: approx
          ? `The client said "${approx.text}"`
          : 'Budget specified',
        normalizedValue: normalizeBudgetAmount(raw),
      });
    }
  }

  return dedupeLongest(items);
}

export function findUserActionFeatures(clause, excludedSpans = []) {
  const items = [];
  USER_ACTION_FEATURE_PATTERN.lastIndex = 0;
  let match;
  while ((match = USER_ACTION_FEATURE_PATTERN.exec(clause.text)) !== null) {
    const raw = match[0].replace(/[.!?;,]+$/, '').trim();
    const start = clause.start + match.index;
    const end = start + raw.length;
    if (overlapsAny(start, end, excludedSpans)) continue;
    items.push({
      field: 'features',
      status: 'confirmed',
      value: raw,
      quote: raw,
      start,
      end,
      source: 'request',
      reason: 'Feature described as user action',
    });
  }
  return items;
}

export function findReferences(clause, excludedSpans = []) {
  const items = [];
  REFERENCE_PATTERN.lastIndex = 0;
  let match;
  while ((match = REFERENCE_PATTERN.exec(clause.text)) !== null) {
    const raw = match[0].trim();
    const start = clause.start + match.index;
    const end = start + raw.length;
    if (overlapsAny(start, end, excludedSpans)) continue;
    items.push({
      field: 'design',
      status: 'unclear',
      value: raw,
      quote: raw,
      start,
      end,
      source: 'request',
      reason: `The client gave a reference ("${raw}") without specifics`,
    });
  }
  return items;
}

export function findMixedLanguageWords(text) {
  const fakeClause = { text, start: 0, end: text.length };
  const found = [];
  for (const word of MIXED_LANGUAGE_WORDS) {
    for (const m of findWholeWordMatches(fakeClause, word)) {
      found.push(m);
    }
  }
  return found;
}

export function hasRevisionCue(clauseText) {
  return REVISION_CUE_PATTERN.test(clauseText);
}

export function findStandalonePageCount(clause, excludedSpans = []) {
  const match = clause.text.match(
    /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/i
  );
  if (!match) return [];
  const start = clause.start + match.index;
  const end = start + match[0].length;
  if (overlapsAny(start, end, excludedSpans)) return [];
  const rawNum = match[1].toLowerCase();
  const numericValue = NUMBER_WORDS[rawNum] ?? Number(rawNum);
  return [
    {
      field: 'pages',
      status: 'confirmed',
      value: match[0],
      quote: match[0],
      start,
      end,
      source: 'request',
      reason: 'Page count updated',
      pageKind: 'count',
      normalizedValue: String(numericValue),
    },
  ];
}

export function findLanguageVersionFeatures(clause, excludedSpans = []) {
  const items = [];
  LANGUAGE_VERSION_PATTERN.lastIndex = 0;
  let match;
  while ((match = LANGUAGE_VERSION_PATTERN.exec(clause.text)) !== null) {
    const start = clause.start + match.index;
    const end = start + match[0].length;
    if (overlapsAny(start, end, excludedSpans)) continue;
    items.push({
      field: 'features',
      status: 'confirmed',
      value: match[0],
      quote: match[0],
      start,
      end,
      source: 'request',
      reason: 'Localization feature requested',
    });
  }
  return items;
}

export function findFeatures(clause, excludedSpans = []) {
  const actionItems = findUserActionFeatures(clause, excludedSpans);
  const langItems = findLanguageVersionFeatures(clause, excludedSpans);
  const termItems = findTermMatches(clause, FEATURE_TERMS, excludedSpans).map((m) => ({
    field: 'features',
    status: 'confirmed',
    value: m.text,
    quote: m.text,
    start: m.start,
    end: m.end,
    source: 'request',
    reason: 'Feature requested',
  }));
  return dedupeLongest([...actionItems, ...langItems, ...termItems]);
}

export function findContent(clause, excludedSpans = []) {
  return findTermMatches(clause, CONTENT_TERMS, excludedSpans).map((m) => ({
    field: 'content',
    status: 'confirmed',
    value: m.text,
    quote: m.text,
    start: m.start,
    end: m.end,
    source: 'request',
    reason: 'Content detail mentioned',
  }));
}

export function findResponsibilities(clause, excludedSpans = []) {
  const items = [];
  for (const regex of RESPONSIBILITY_PATTERNS) {
    const match = clause.text.match(regex);
    if (!match) continue;
    // Strip trailing sentence punctuation from quote
    const cleanText = clause.text.replace(/[.!?;,]+$/, '').trim();
    const localStart = clause.text.indexOf(cleanText);
    const start = clause.start + localStart;
    const end = start + cleanText.length;
    if (overlapsAny(start, end, excludedSpans)) continue;
    items.push({
      field: 'responsibilities',
      status: 'confirmed',
      value: cleanText,
      quote: cleanText,
      start,
      end,
      source: 'request',
      reason: 'Responsibility stated',
    });
    break;
  }
  return items;
}

export function findPerformanceTargets(clause, excludedSpans = []) {
  const items = [];
  NUMERIC_PERFORMANCE_PATTERN.lastIndex = 0;
  let match;
  while ((match = NUMERIC_PERFORMANCE_PATTERN.exec(clause.text)) !== null) {
    const start = clause.start + match.index;
    const end = start + match[0].length;
    if (overlapsAny(start, end, excludedSpans)) continue;
    items.push({
      field: 'constraints',
      status: 'confirmed',
      value: match[0],
      quote: match[0],
      start,
      end,
      source: 'request',
      reason: 'Performance target specified',
      constraintKind: 'performance',
    });
  }
  return items;
}

export function findHosting(clause, excludedSpans = []) {
  const phraseItems = [];
  HOSTING_ON_PATTERN.lastIndex = 0;
  let match;
  while ((match = HOSTING_ON_PATTERN.exec(clause.text)) !== null) {
    const start = clause.start + match.index;
    const end = start + match[0].length;
    if (overlapsAny(start, end, excludedSpans)) continue;
    phraseItems.push({
      field: 'hosting',
      status: 'confirmed',
      value: match[0],
      quote: match[0],
      start,
      end,
      source: 'request',
      reason: 'Hosting detail mentioned',
    });
  }
  const termItems = findTermMatches(clause, HOSTING_TERMS, excludedSpans).map((m) => ({
    field: 'hosting',
    status: 'confirmed',
    value: m.text,
    quote: m.text,
    start: m.start,
    end: m.end,
    source: 'request',
    reason: 'Hosting detail mentioned',
  }));
  return dedupeLongest([...phraseItems, ...termItems]);
}

export function findDone(clause, excludedSpans = []) {
  return findTermMatches(clause, DONE_TERMS, excludedSpans).map((m) => ({
    field: 'done',
    status: 'confirmed',
    value: m.text,
    quote: m.text,
    start: m.start,
    end: m.end,
    source: 'request',
    reason: 'Completion criterion mentioned',
  }));
}

export function findDesign(clause, excludedSpans = []) {
  return findTermMatches(clause, DESIGN_TERMS, excludedSpans).map((m) => ({
    field: 'design',
    status: 'confirmed',
    value: m.text,
    quote: m.text,
    start: m.start,
    end: m.end,
    source: 'request',
    reason: 'Design requirement mentioned',
  }));
}

export function findGoal(clause, excludedSpans = []) {
  const matches = findTermMatches(clause, GOAL_TERMS, excludedSpans);
  if (matches.length === 0) return [];
  const first = matches[0];
  let end = first.end;

  // Merge immediately adjacent GOAL_TERMS matches (e.g. "Portfolio site" -> one goal)
  for (let i = 1; i < matches.length; i++) {
    const next = matches[i];
    const between = clause.text.slice(end - clause.start, next.start - clause.start);
    if (/^\s+$/.test(between)) {
      end = next.end;
    } else {
      break;
    }
  }

  const localAfter = end - clause.start;
  const afterText = clause.text.slice(localAfter);

  // "Redesign our shop site" -> capture the whole redesign target phrase as one goal item
  if (first.term.toLowerCase() === 'redesign' || first.term.toLowerCase() === 'rebuild') {
    const targetMatch = afterText.match(
      /^\s+(?:my|our|the|a|an)\s+([a-z0-9'-]+(?:\s+[a-z0-9'-]+){0,2})/i
    );
    if (targetMatch) {
      end = end + targetMatch[0].length;
    }
  } else {
    // If followed by "for <noun phrase>", extend quote up to any vague word / punctuation / connector
    const forMatch = afterText.match(
      /^\s+for\s+(?:my|our|a|an|the)?\s*([a-z0-9'-]+(?:\s+[a-z0-9'-]+){0,2})/i
    );

    if (forMatch) {
      let phrase = forMatch[0];
      const vagueSet = new Set(VAGUE_WORDS.map((v) => v.term.toLowerCase()));
      const words = phrase.trimStart().split(/\s+/);
      while (words.length > 0 && vagueSet.has(words[words.length - 1].toLowerCase())) {
        words.pop();
      }
      if (words.length > 1) {
        const leadingSpaces = phrase.length - phrase.trimStart().length;
        const trimmedPhrase = ' '.repeat(leadingSpaces) + words.join(' ');
        end = end + trimmedPhrase.length;
      }
    }
  }

  const text = clause.text.slice(first.start - clause.start, end - clause.start);
  return [
    {
      field: 'goal',
      status: 'confirmed',
      value: text,
      quote: text,
      start: first.start,
      end,
      source: 'request',
      reason: 'Project goal identified',
    },
  ];
}
