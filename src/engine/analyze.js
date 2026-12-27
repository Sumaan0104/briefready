import { splitIntoClauses } from './split.js';
import { REQUIRED_FIELDS } from './lexicon.js';
import {
  findBudgets,
  findContent,
  findDates,
  findDesign,
  findDone,
  findFeatures,
  findGoal,
  findHedges,
  findHosting,
  findNegationContinuations,
  findNegations,
  findPages,
  findResponsibilities,
  findVagueWords,
  isListContinuationClause,
  isPositiveClauseOpener,
} from './rules.js';

const CONFLICT_FIELDS = ['pages', 'deadline', 'budget'];

export const MAX_REQUEST_LENGTH = 10000;

const COMMON_ENGLISH_WORDS = new Set([
  'the', 'and', 'for', 'need', 'want', 'with', 'we', 'i', 'my', 'our',
  'is', 'are', 'a', 'an', 'to', 'of', 'in', 'on', 'by', 'not', 'no',
  'this', 'that', 'it', 'have', 'has', 'will', 'can', 'from', 'include',
  'make', 'build', 'site', 'website', 'page', 'pages', 'budget', 'launch',
  'send', 'about', 'like', 'maybe', 'later', 'fast', 'modern', 'please',
]);

const NON_ENGLISH_LATIN_STOPWORDS = new Set([
  // Spanish
  'el', 'la', 'los', 'las', 'una', 'para', 'con', 'por', 'necesito', 'necesitamos', 'sitio', 'página', 'pagina', 'hola', 'quiero', 'pero',
  // French
  'le', 'les', 'une', 'des', 'pour', 'avec', 'nous', 'je', 'besoin', 'veux', 'maison', 'bonjour', 'sur', 'pas', 'mais',
  // German
  'der', 'die', 'das', 'und', 'für', 'mit', 'ich', 'wir', 'eine', 'einen', 'brauche', 'brauchen', 'nicht', 'seite', 'hallo',
  // Portuguese
  'uma', 'com', 'preciso', 'precisamos', 'não', 'nao', 'olá', 'ola', 'obrigado',
  // Italian
  'della', 'gli', 'per', 'con', 'vorrei', 'abbiamo', 'bisogno', 'ciao', 'sono',
]);

/**
 * Check whether input text appears to be mostly non-English.
 * Pure JS heuristic (no network calls). Never flags symbols like ₹ or short English phrases.
 */
export function isMostlyNonEnglish(input) {
  if (typeof input !== 'string') return false;
  const trimmed = input.trim();
  if (!trimmed) return false;

  const allLetters = trimmed.match(/\p{L}/gu) || [];
  if (allLetters.length === 0) return false;

  const nonLatinLetters = trimmed.match(/(?!\p{Script=Latin})\p{L}/gu) || [];
  if (nonLatinLetters.length / allLetters.length >= 0.4) {
    return true;
  }

  const words = trimmed.toLowerCase().match(/\p{L}+/gu) || [];
  if (words.length >= 4) {
    let englishHits = 0;
    let foreignHits = 0;
    for (const w of words) {
      if (COMMON_ENGLISH_WORDS.has(w)) englishHits++;
      if (NON_ENGLISH_LATIN_STOPWORDS.has(w)) foreignHits++;
    }
    if (foreignHits >= 2 && englishHits === 0) {
      return true;
    }
    const hasDiacritics = /[àáâãäåæçèéêëìíîïðñòóôõöøùúûüýþÿœšžłńśźżćąęįųāēīōū]/i.test(trimmed);
    if (hasDiacritics && words.length >= 6 && englishHits === 0) {
      return true;
    }
  }

  return false;
}

function groupCommaClauses(text, clauses) {
  if (clauses.length === 0) return [];
  const groups = [[clauses[0]]];
  for (let i = 1; i < clauses.length; i++) {
    const prev = clauses[i - 1];
    const curr = clauses[i];
    const gap = text.slice(prev.end, curr.start);
    const isCommaOnly =
      gap.includes(',') &&
      !/[.!?;]/.test(gap) &&
      !/[\r\n]/.test(gap) &&
      !/\bbut\b/i.test(gap);
    if (isCommaOnly) {
      groups[groups.length - 1].push(curr);
    } else {
      groups.push([curr]);
    }
  }
  return groups;
}

function applyUnclearReason(items, reason) {
  return items.map((item) => {
    if (item.status === 'unclear') return item;
    return {
      ...item,
      status: 'unclear',
      reason,
    };
  });
}

function applyHedges(items, hedges) {
  if (hedges.length === 0) return items;
  const hedgeText = hedges.map((h) => h.text).join('", "');
  return items.map((item) => {
    if (item.status === 'unclear') return item;
    return {
      ...item,
      status: 'unclear',
      reason: `The client said "${hedgeText}"`,
    };
  });
}

function datesConflict(a, b) {
  if (a.dateParts && b.dateParts) {
    if (a.dateParts.month !== b.dateParts.month || a.dateParts.day !== b.dateParts.day) {
      return true;
    }
    if (
      a.dateParts.year !== null &&
      b.dateParts.year !== null &&
      a.dateParts.year !== b.dateParts.year
    ) {
      return true;
    }
    return false;
  }
  return a.normalizedValue !== b.normalizedValue;
}

function detectConflicts(items) {
  const conflictSet = new Set();

  for (const field of CONFLICT_FIELDS) {
    const candidates = items.filter((item) => {
      if (item.field !== field) return false;
      if (item.status === 'missing') return false;
      if (!item.normalizedValue) return false;
      return true;
    });

    if (field === 'deadline') {
      for (let i = 0; i < candidates.length; i++) {
        for (let j = i + 1; j < candidates.length; j++) {
          if (datesConflict(candidates[i], candidates[j])) {
            conflictSet.add(candidates[i]);
            conflictSet.add(candidates[j]);
          }
        }
      }
    } else {
      const distinctValues = new Set(candidates.map((c) => c.normalizedValue));
      if (distinctValues.size > 1) {
        for (const c of candidates) {
          conflictSet.add(c);
        }
      }
    }
  }

  return items.map((item) => {
    if (!conflictSet.has(item)) return item;
    return {
      ...item,
      status: 'unclear',
      reason: 'Conflicting values',
      conflict: true,
    };
  });
}

function stripInternalMeta(item, id) {
  const clean = {
    id,
    field: item.field,
    status: item.status,
    value: item.value,
    quote: item.quote,
    start: item.start,
    end: item.end,
    source: item.source,
    reason: item.reason,
  };
  if (item.excluded) clean.excluded = true;
  if (item.conflict) clean.conflict = true;
  if (item.pageKind) clean.pageKind = item.pageKind;
  if (item.constraintKind) clean.constraintKind = item.constraintKind;
  if (item.negationSpan) clean.negationSpan = item.negationSpan;
  return clean;
}

/**
 * Analyze a raw client request string.
 * Pure JS, deterministic, no side effects, no React imports.
 */
export function analyzeRequest(input) {
  const text = typeof input === 'string' ? input : '';
  const clauses = splitIntoClauses(text);
  const commaGroups = groupCommaClauses(text, clauses);
  const rawItems = [];
  const unsorted = [];

  for (const group of commaGroups) {
    let activeHedges = [];
    let activeNegation = null;

    for (const clause of group) {
      const localHedges = findHedges(clause);
      const effectiveHedges = localHedges.length > 0 ? localHedges : activeHedges;
      const vagueItems = findVagueWords(clause);
      const negationResult = findNegations(clause, effectiveHedges);
      const negationItems = [...negationResult.items];
      const excludedSpans = [...negationResult.excludedSpans];
      let uncertainNegationScopeReason = null;

      if (negationResult.activeNegation) {
        activeNegation = negationResult.activeNegation;
      } else if (activeNegation && negationResult.items.length === 0) {
        if (isPositiveClauseOpener(clause.text)) {
          activeNegation = null;
        } else if (isListContinuationClause(clause.text)) {
          const cont = findNegationContinuations(
            clause,
            activeNegation,
            effectiveHedges
          );
          negationItems.push(...cont.items);
          excludedSpans.push(...cont.excludedSpans);
        } else {
          uncertainNegationScopeReason = `Unclear whether "${activeNegation.text}" applies here`;
        }
      }

      const fieldMatches = [
        ...findPages(clause, excludedSpans),
        ...findDates(clause, excludedSpans),
        ...findBudgets(clause, excludedSpans),
        ...findFeatures(clause, excludedSpans),
        ...findContent(clause, excludedSpans),
        ...findResponsibilities(clause, excludedSpans),
        ...findHosting(clause, excludedSpans),
        ...findDone(clause, excludedSpans),
        ...findDesign(clause, excludedSpans),
        ...findGoal(clause, excludedSpans),
      ];

      let processedFieldItems = applyHedges(
        fieldMatches,
        effectiveHedges
      );
      if (uncertainNegationScopeReason) {
        processedFieldItems = applyUnclearReason(
          processedFieldItems,
          uncertainNegationScopeReason
        );
      }

      const clauseItems = [...vagueItems, ...negationItems, ...processedFieldItems];

      if (localHedges.length > 0) {
        activeHedges = localHedges;
      }

      if (clauseItems.length === 0) {
        // Don't treat a standalone introductory hedge clause (e.g. "If possible,") as unsorted
        if (localHedges.length === 0) {
          unsorted.push({
            text: clause.text,
            start: clause.start,
            end: clause.end,
          });
        }
      } else {
        rawItems.push(...clauseItems);
      }
    }
  }

  // Detect conflicting values for pages, deadline, and budget
  const resolvedItems = detectConflicts(rawItems);

  // Ensure every field except constraints has at least one item
  const presentFields = new Set(resolvedItems.map((item) => item.field));
  for (const field of REQUIRED_FIELDS) {
    if (!presentFields.has(field)) {
      resolvedItems.push({
        field,
        status: 'missing',
        value: null,
        quote: null,
        start: null,
        end: null,
        source: 'request',
        reason: 'Not mentioned in request',
      });
    }
  }

  // Assign deterministic sequential ids
  const items = resolvedItems.map((item, idx) =>
    stripInternalMeta(item, `item-${idx + 1}`)
  );

  return {
    input: text,
    clauses,
    items,
    unsorted,
  };
}
