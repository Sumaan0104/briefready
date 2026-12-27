const ABBREVIATIONS = [
  'e.g.',
  'i.e.',
  'etc.',
  'vs.',
  'mr.',
  'mrs.',
  'ms.',
  'dr.',
  'prof.',
  'approx.',
  'rs.',
];

function isAbbreviationEnd(input, dotIndex) {
  const before = input.slice(Math.max(0, dotIndex - 10), dotIndex + 1).toLowerCase();
  return ABBREVIATIONS.some((abbr) => {
    if (!before.endsWith(abbr)) return false;
    const prevIdx = dotIndex - abbr.length;
    if (prevIdx < 0) return true;
    return !/[a-z0-9]/i.test(input[prevIdx]);
  });
}

function isWordBoundary(char) {
  return char === undefined || !/[a-z0-9_]/i.test(char);
}

function pushClause(clauses, input, rawStart, rawEnd) {
  let start = rawStart;
  let end = rawEnd;
  while (start < end && /\s/.test(input[start])) start++;
  while (end > start && /\s/.test(input[end - 1])) end--;
  if (start >= end) return;
  clauses.push({
    text: input.slice(start, end),
    start,
    end,
  });
}

/**
 * Split raw client text into clauses while preserving exact character positions.
 * Splits at:
 * - `.`, `!`, `?` only before whitespace or end of string (ignoring abbreviations like `e.g.`, decimals, domains)
 * - `;`
 * - `,` (ignoring commas between digits like `15,000`)
 * - newlines (`\r\n`, `\n`, `\r`)
 * - whole word `but` (case-insensitive)
 */
export function splitIntoClauses(input) {
  if (typeof input !== 'string' || input.length === 0) return [];

  const clauses = [];
  let start = 0;
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    // Newlines
    if (ch === '\r' || ch === '\n') {
      pushClause(clauses, input, start, i);
      if (ch === '\r' && input[i + 1] === '\n') i++;
      i++;
      start = i;
      continue;
    }

    // Semicolon
    if (ch === ';') {
      pushClause(clauses, input, start, i);
      i++;
      start = i;
      continue;
    }

    // Comma (skip numeric separators like 15,000)
    if (ch === ',') {
      const prevIsDigit = i > 0 && /\d/.test(input[i - 1]);
      const nextIsDigit = i + 1 < input.length && /\d/.test(input[i + 1]);
      if (!(prevIsDigit && nextIsDigit)) {
        pushClause(clauses, input, start, i);
        i++;
        start = i;
        continue;
      }
    }

    // Sentence terminators: . ! ? only before whitespace or end of string
    if (ch === '.' || ch === '!' || ch === '?') {
      const nextChar = input[i + 1];
      const beforeSpaceOrEnd = nextChar === undefined || /\s/.test(nextChar);
      if (beforeSpaceOrEnd && !(ch === '.' && isAbbreviationEnd(input, i))) {
        pushClause(clauses, input, start, i + 1);
        i++;
        start = i;
        continue;
      }
    }

    // Whole word "but" (case-insensitive)
    if (
      (ch === 'b' || ch === 'B') &&
      input.slice(i, i + 3).toLowerCase() === 'but' &&
      isWordBoundary(input[i - 1]) &&
      isWordBoundary(input[i + 3])
    ) {
      pushClause(clauses, input, start, i);
      i += 3;
      start = i;
      continue;
    }

    i++;
  }

  pushClause(clauses, input, start, input.length);
  return clauses;
}
