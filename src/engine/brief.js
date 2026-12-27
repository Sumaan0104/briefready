import { FIELD_LABELS, REQUIRED_FIELDS } from './lexicon.js';

export const TBC_TEXT = 'To be confirmed';

export function getSourceLabel(source) {
  if (source === 'user-edit') return 'Edited by you';
  if (source === 'client-reply') return 'From client reply';
  return null;
}

/**
 * Build the brief from confirmed items only.
 * Every unconfirmed/missing field reads "To be confirmed".
 * Exclusions appear under "Out of scope".
 */
export function buildBrief(items) {
  const safeItems = Array.isArray(items) ? items : [];

  const fields = REQUIRED_FIELDS.map((field) => {
    const confirmed = safeItems.filter(
      (item) => item.field === field && item.status === 'confirmed'
    );

    if (confirmed.length === 0) {
      return {
        field,
        label: FIELD_LABELS[field],
        status: 'tbc',
        text: TBC_TEXT,
        items: [],
        sourceLabel: null,
      };
    }

    const userEdits = confirmed.filter((i) => i.source === 'user-edit');
    const clientReplies = confirmed.filter((i) => i.source === 'client-reply');
    let sourceLabel = null;
    if (userEdits.length > 0) sourceLabel = getSourceLabel('user-edit');
    else if (clientReplies.length > 0) sourceLabel = getSourceLabel('client-reply');

    return {
      field,
      label: FIELD_LABELS[field],
      status: 'confirmed',
      text: confirmed.map((i) => i.value).join(', '),
      items: confirmed,
      sourceLabel,
    };
  });

  const outOfScope = safeItems.filter(
    (item) => item.field === 'constraints' && item.status === 'confirmed'
  );

  return {
    fields,
    outOfScope,
  };
}

/**
 * Build deliverables checklist strictly from confirmed items.
 */
export function buildChecklist(items) {
  const safeItems = Array.isArray(items) ? items : [];
  return safeItems
    .filter((item) => item.status === 'confirmed' && item.field !== 'constraints')
    .map((item) => ({
      id: item.id,
      field: item.field,
      label: FIELD_LABELS[item.field],
      value: item.value,
      source: item.source,
      sourceLabel: getSourceLabel(item.source),
    }));
}

/**
 * Format the brief, out of scope, and deliverables checklist as clean plain text.
 */
export function formatBriefText(brief, checklist = []) {
  const lines = ['Project Brief', ''];

  for (const section of brief.fields) {
    const suffix = section.sourceLabel ? ` (${section.sourceLabel})` : '';
    lines.push(`${section.label}: ${section.text}${suffix}`);
  }

  lines.push('');
  lines.push('Out of scope');
  if (brief.outOfScope.length === 0) {
    lines.push(`- ${TBC_TEXT}`);
  } else {
    for (const item of brief.outOfScope) {
      const suffix = getSourceLabel(item.source) ? ` (${getSourceLabel(item.source)})` : '';
      lines.push(`- ${item.value}${suffix}`);
    }
  }

  if (checklist.length > 0) {
    lines.push('');
    lines.push('Deliverables checklist');
    for (const entry of checklist) {
      lines.push(`[ ] ${entry.label}: ${entry.value}`);
    }
  }

  return lines.join('\n');
}

/**
 * Apply a manual user edit to a field.
 * Replaces existing items for that field with a single confirmed user-edit item.
 */
export function applyUserEdit(items, field, value, nextId = `edit-${Date.now()}`) {
  const trimmed = String(value ?? '').trim();
  const kept = items.filter((item) => item.field !== field);
  if (!trimmed) {
    if (field === 'constraints') return kept;
    return [
      ...kept,
      {
        id: nextId,
        field,
        status: 'missing',
        value: null,
        quote: null,
        start: null,
        end: null,
        source: 'user-edit',
        reason: 'Edited by you',
      },
    ];
  }

  return [
    ...kept,
    {
      id: nextId,
      field,
      status: 'confirmed',
      value: trimmed,
      quote: null,
      start: null,
      end: null,
      source: 'user-edit',
      reason: 'Edited by you',
    },
  ];
}

/**
 * Record a client reply answer for a field.
 * Marks the field as confirmed with source "client-reply".
 */
export function applyClientReply(items, field, value, nextId = `reply-${Date.now()}`) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return items;

  // Replace missing/unclear items for the field; keep existing user edits or confirmed items unless missing
  const kept = items.filter((item) => {
    if (item.field !== field) return true;
    if (item.source === 'user-edit') return true;
    return item.status === 'confirmed';
  });

  return [
    ...kept,
    {
      id: nextId,
      field,
      status: 'confirmed',
      value: trimmed,
      quote: trimmed,
      start: null,
      end: null,
      source: 'client-reply',
      reason: 'From client reply',
    },
  ];
}
