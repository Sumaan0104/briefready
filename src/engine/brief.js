import { FIELD_LABELS, REQUIRED_FIELDS } from './lexicon.js';

export const TBC_TEXT = 'To be confirmed';

export function getSourceLabel(source) {
  if (source === 'user-edit') return 'Edited by you';
  if (source === 'client-reply') return 'From client reply';
  return null;
}

function dedupeByValue(items) {
  const seen = new Set();
  const unique = [];
  for (const item of items) {
    const key = String(item.value ?? '').trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(item);
  }
  return unique;
}

/**
 * Build the brief from confirmed items only.
 * Every unconfirmed/missing field reads "To be confirmed".
 * Exclusions appear under "Out of scope".
 */
export function buildBrief(items) {
  const safeItems = Array.isArray(items) ? items : [];

  const fields = REQUIRED_FIELDS.map((field) => {
    const confirmedRaw = safeItems.filter(
      (item) => item.field === field && item.status === 'confirmed'
    );
    const confirmed = dedupeByValue(confirmedRaw);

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

  const outOfScope = dedupeByValue(
    safeItems.filter(
      (item) => item.field === 'constraints' && item.status === 'confirmed' && item.excluded
    )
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
  const seen = new Set();
  const list = [];
  for (const item of safeItems) {
    if (item.status !== 'confirmed' || item.field === 'constraints' || item.excluded) {
      continue;
    }
    const key = `${item.field}:${String(item.value ?? '').trim().toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    list.push({
      id: item.id,
      field: item.field,
      label: FIELD_LABELS[item.field],
      value: item.value,
      source: item.source,
      sourceLabel: getSourceLabel(item.source),
    });
  }
  return list;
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
 * Edit the Out of scope list manually.
 * Accepts newline- or comma-separated text entries and replaces excluded constraints items.
 */
export function applyOutOfScopeEdit(items, rawText, idPrefix = `edit-oos-${Date.now()}`) {
  const existingExcluded = items.filter(
    (item) => item.field === 'constraints' && item.status === 'confirmed' && item.excluded
  );
  const existingByKey = new Map(
    existingExcluded.map((item) => [item.value.trim().toLowerCase(), item])
  );
  const kept = items.filter(
    (item) => !(item.field === 'constraints' && item.status === 'confirmed' && item.excluded)
  );
  const entries = String(rawText ?? '')
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*]\s*/, '').trim())
    .filter(Boolean);

  const edited = entries.map((entry, idx) => {
    const existing = existingByKey.get(entry.toLowerCase());
    if (existing) {
      return existing;
    }
    return {
      id: `${idPrefix}-${idx + 1}`,
      field: 'constraints',
      status: 'confirmed',
      value: entry,
      quote: null,
      start: null,
      end: null,
      source: 'user-edit',
      reason: 'Edited by you',
      excluded: true,
    };
  });

  return [...kept, ...edited];
}

/**
 * Record a client reply answer for a field.
 * - Supports passing `nextId` string (backwards compat) or `{ nextId, scope, targetItemId, targetItemIds }`.
 * - Resolves all conflicting items in the field with one answer.
 * - Never overwrites or removes existing user-edit items.
 * - When scope is "out-of-scope", records a confirmed exclusion under constraints (never enters checklist).
 */
export function applyClientReply(items, field, value, optionsOrNextId = `reply-${Date.now()}`) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return items;

  const opts =
    typeof optionsOrNextId === 'string'
      ? { nextId: optionsOrNextId }
      : optionsOrNextId || {};
  const nextId = opts.nextId || `reply-${Date.now()}`;
  const scope = opts.scope === 'out-of-scope' ? 'out-of-scope' : 'in-scope';
  const targetIds = new Set(
    opts.targetItemIds
      ? opts.targetItemIds
      : opts.targetItemId
        ? [opts.targetItemId]
        : []
  );

  const targetGroupIds = new Set(
    items
      .filter((item) => targetIds.has(item.id) && item.conflictGroupId)
      .map((item) => item.conflictGroupId)
  );

  const targetHasConflict =
    items.some(
      (item) =>
        item.field === field &&
        (item.conflict ||
          item.reason === 'Conflicting values' ||
          item.reason === 'Conflicting instructions') &&
        (targetIds.size === 0 || targetIds.has(item.id))
    );

  // Remove resolved unclear/missing/conflicting items (NEVER remove user edits!)
  const kept = items.filter((item) => {
    if (item.source === 'user-edit') return true;
    // Remove paired conflicting item across constraints <-> features when answering one conflict question
    if (item.conflictGroupId && targetGroupIds.has(item.conflictGroupId)) {
      return false;
    }
    if (item.field !== field) return true;
    if (item.status === 'confirmed' && !targetHasConflict) return true;

    // One answer resolves ALL conflicting values in the field
    if (
      targetHasConflict &&
      (item.conflict ||
        item.reason === 'Conflicting values' ||
        item.reason === 'Conflicting instructions')
    ) {
      return false;
    }

    // If specific target ID(s) were provided, remove only those (plus any missing placeholders for this field)
    if (targetIds.size > 0) {
      if (targetIds.has(item.id)) return false;
      if (item.status === 'missing') return false;
      return true;
    }

    // Field-level reply replaces missing/unclear items in this field
    return item.status === 'confirmed';
  });

  if (scope === 'out-of-scope') {
    const newExclusion = {
      id: nextId,
      field: 'constraints',
      status: 'confirmed',
      value: trimmed,
      quote: trimmed,
      start: null,
      end: null,
      source: 'client-reply',
      reason: 'From client reply',
      excluded: true,
    };

    const nextItems = [...kept, newExclusion];
    // Preserve invariant 4: if removing the only item in a required field left it empty, add missing placeholder
    if (
      field !== 'constraints' &&
      !nextItems.some((item) => item.field === field)
    ) {
      nextItems.push({
        id: `${nextId}-missing`,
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
    return nextItems;
  }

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
