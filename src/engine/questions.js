import { FIELD_LABELS, QUESTION_ORDER, QUESTION_TEMPLATES } from './lexicon.js';

export const DEFAULT_VISIBLE_QUESTIONS = 7;

/**
 * Generate prioritised client questions from analysis items using fixed templates.
 * Order: conflicts, pages, features, deadline, content, done, responsibilities, design, budget, hosting.
 */
export function generateQuestions(items) {
  const safeItems = Array.isArray(items) ? items : [];
  const questions = [];

  const pushQuestion = (key, category, field, text, itemIds = [], quote = null) => {
    questions.push({
      id: key,
      category,
      field,
      text,
      itemIds,
      quote,
    });
  };

  // 1. Conflicts first (group feature exclusion/inclusion conflicts together via conflictGroupId)
  const conflictGroups = new Map();
  for (const item of safeItems) {
    if (
      item.conflict ||
      item.reason === 'Conflicting values' ||
      item.reason === 'Conflicting instructions'
    ) {
      const groupKey = item.conflictGroupId || `field:${item.field}`;
      if (!conflictGroups.has(groupKey)) conflictGroups.set(groupKey, []);
      conflictGroups.get(groupKey).push(item);
    }
  }
  for (const [groupKey, group] of conflictGroups.entries()) {
    const primaryField = groupKey.startsWith('feature-conflict:')
      ? 'features'
      : group[0].field;
    const label = FIELD_LABELS[primaryField] || primaryField;
    const quotes = group
      .map((i) => `"${i.quote || i.value}"`)
      .join(' vs ');
    pushQuestion(
      `conflict:${groupKey}`,
      'conflicts',
      primaryField,
      QUESTION_TEMPLATES.conflict(label, quotes),
      group.map((i) => i.id),
      group.map((i) => i.quote || i.value).join(' / ')
    );
  }

  // 2. Remaining categories in specified priority order
  for (const category of QUESTION_ORDER) {
    if (category === 'conflicts') continue;

    const fieldItems = safeItems.filter((item) => item.field === category);
    const nonConflictUnclear = fieldItems.filter(
      (item) =>
        item.status === 'unclear' &&
        !item.conflict &&
        item.reason !== 'Conflicting values' &&
        item.reason !== 'Conflicting instructions'
    );
    const missingItems = fieldItems.filter((item) => item.status === 'missing');
    const hasConfirmed = fieldItems.some((item) => item.status === 'confirmed');
    const hasFieldConflict = [...conflictGroups.values()].some((group) =>
      group.some((i) => i.field === category)
    );
    const template = QUESTION_TEMPLATES[category];
    if (!template) continue;

    // Special rule: if a page count is given without page names, ask which pages they are
    if (category === 'pages') {
      const hasCount = fieldItems.some((i) => i.pageKind === 'count' && i.status !== 'missing');
      const hasNames = fieldItems.some((i) => i.pageKind === 'name' && i.status === 'confirmed');
      const hasClientReplyOrEdit = fieldItems.some(
        (i) => (i.source === 'client-reply' || i.source === 'user-edit') && i.status === 'confirmed'
      );
      if (hasCount && !hasNames && !hasFieldConflict && !hasClientReplyOrEdit) {
        const countItem = fieldItems.find((i) => i.pageKind === 'count');
        pushQuestion(
          `pages:count-names:${countItem.id}`,
          'pages',
          'pages',
          template.countWithoutNames(countItem.value),
          [countItem.id],
          countItem.quote
        );
      }
    }

    // Quote the client for unclear items
    for (const item of nonConflictUnclear) {
      const quote = item.quote || item.value;
      const questionText =
        category === 'constraints' && item.constraintKind !== 'performance'
          ? `You mentioned "${quote}". Should this be out of scope or included?`
          : template.unclear(quote);
      pushQuestion(`unclear:${item.id}`, category, category, questionText, [item.id], quote);
    }

    // Ask about missing fields (skip if already covered by conflict question, unclear items, or confirmed answer)
    if (
      missingItems.length > 0 &&
      nonConflictUnclear.length === 0 &&
      !hasFieldConflict &&
      !hasConfirmed
    ) {
      pushQuestion(
        `missing:${category}`,
        category,
        category,
        template.missing(),
        missingItems.map((i) => i.id),
        null
      );
    }
  }

  return {
    all: questions,
    top: questions.slice(0, DEFAULT_VISIBLE_QUESTIONS),
    hasMore: questions.length > DEFAULT_VISIBLE_QUESTIONS,
  };
}

/**
 * Format questions as clean plain text for copying.
 */
export function formatQuestionsText(questions) {
  const list = Array.isArray(questions) ? questions : questions?.all || [];
  if (list.length === 0) return 'No open questions.';
  const lines = ['Questions to confirm', ''];
  list.forEach((q, idx) => {
    lines.push(`${idx + 1}. ${q.text}`);
  });
  return lines.join('\n');
}
