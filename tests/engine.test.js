import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { splitIntoClauses } from '../src/engine/split.js';
import { analyzeRequest } from '../src/engine/analyze.js';
import {
  DEFAULT_VISIBLE_QUESTIONS,
  formatQuestionsText,
  generateQuestions,
} from '../src/engine/questions.js';
import {
  TBC_TEXT,
  applyClientReply,
  applyUserEdit,
  buildBrief,
  buildChecklist,
  formatBriefText,
} from '../src/engine/brief.js';
import { FIELDS, QUESTION_ORDER, REQUIRED_FIELDS } from '../src/engine/lexicon.js';

function assertInvariants(result) {
  const { input, items } = result;

  // Invariant 4: Every field except constraints has at least one item.
  for (const field of REQUIRED_FIELDS) {
    const fieldItems = items.filter((item) => item.field === field);
    expect(fieldItems.length, `Field "${field}" should have at least one item`).toBeGreaterThanOrEqual(1);
  }

  for (const item of items) {
    expect(FIELDS).toContain(item.field);
    expect(['confirmed', 'unclear', 'missing']).toContain(item.status);
    expect(['request', 'client-reply', 'user-edit']).toContain(item.source);
    expect(typeof item.id).toBe('string');
    expect(item.id.length).toBeGreaterThan(0);

    if (item.status === 'missing') {
      // Invariant 3: missing -> value, quote, start and end are null.
      expect(item.value).toBeNull();
      expect(item.quote).toBeNull();
      expect(item.start).toBeNull();
      expect(item.end).toBeNull();
    } else if (item.source === 'request') {
      // Invariant 1: source "request" and not missing -> input.slice(start, end) === quote.
      expect(typeof item.start).toBe('number');
      expect(typeof item.end).toBe('number');
      expect(input.slice(item.start, item.end)).toBe(item.quote);

      // Invariant 2: value from the request is copied from the quote, never paraphrased.
      expect(typeof item.value).toBe('string');
      expect(item.quote.includes(item.value)).toBe(true);
    }
  }
}

describe('Engine purity', () => {
  it('contains no React imports in src/engine/', () => {
    const engineDir = join(process.cwd(), 'src', 'engine');
    const files = readdirSync(engineDir).filter((f) => f.endsWith('.js'));
    expect(files.sort()).toEqual([
      'analyze.js',
      'brief.js',
      'lexicon.js',
      'questions.js',
      'rules.js',
      'split.js',
    ]);
    for (const file of files) {
      const content = readFileSync(join(engineDir, file), 'utf8');
      expect(content).not.toMatch(/\bfrom\s+['"]react['"]/);
      expect(content).not.toMatch(/\brequire\(['"]react['"]\)/);
    }
  });
});

describe('splitIntoClauses', () => {
  it('preserves exact character positions for every clause', () => {
    const input = 'Need a site! Include forms? Yes; add blog, photos\nbut no login.';
    const clauses = splitIntoClauses(input);
    expect(clauses.map((c) => c.text)).toEqual([
      'Need a site!',
      'Include forms?',
      'Yes',
      'add blog',
      'photos',
      'no login.',
    ]);
    for (const clause of clauses) {
      expect(input.slice(clause.start, clause.end)).toBe(clause.text);
    }
  });

  it('does not break e.g., decimals, domains, or comma-formatted numbers', () => {
    const input =
      'Use e.g. bakery.co.in for the site. Load time under 2.5s. Budget is ₹15,000.';
    const clauses = splitIntoClauses(input);
    expect(clauses.map((c) => c.text)).toEqual([
      'Use e.g. bakery.co.in for the site.',
      'Load time under 2.5s.',
      'Budget is ₹15,000.',
    ]);
    for (const clause of clauses) {
      expect(input.slice(clause.start, clause.end)).toBe(clause.text);
    }
  });
});

describe('Required spec test cases (A–E)', () => {
  it('Test A: bakery request', () => {
    const input =
      "Need a modern 5-page site for my bakery ASAP. Include a contact form and gallery. I'll send photos. No online payment. Maybe a blog later.";
    const result = analyzeRequest(input);
    assertInvariants(result);

    const confirmed = result.items.filter((i) => i.status === 'confirmed');
    const unclear = result.items.filter((i) => i.status === 'unclear');
    const missingFields = result.items
      .filter((i) => i.status === 'missing')
      .map((i) => i.field);

    // confirmed: goal, 5-page, contact form, gallery, photos from client
    expect(confirmed.some((i) => i.field === 'goal')).toBe(true);
    expect(confirmed.some((i) => i.field === 'pages' && i.value === '5-page')).toBe(true);
    expect(confirmed.some((i) => i.field === 'features' && i.value === 'contact form')).toBe(true);
    expect(confirmed.some((i) => i.field === 'features' && i.value === 'gallery')).toBe(true);
    expect(confirmed.some((i) => i.field === 'content' && i.value === 'photos')).toBe(true);

    // unclear: modern, ASAP, blog
    expect(unclear.some((i) => i.value === 'modern')).toBe(true);
    expect(unclear.some((i) => i.value === 'ASAP')).toBe(true);
    expect(unclear.some((i) => i.value === 'blog')).toBe(true);

    // out of scope: online payment
    expect(
      confirmed.some(
        (i) => i.field === 'constraints' && i.value === 'online payment' && i.excluded
      )
    ).toBe(true);
    // negated item must not also appear as confirmed feature
    expect(
      confirmed.some((i) => i.field === 'features' && i.value === 'online payment')
    ).toBe(false);

    // missing: budget, hosting, done
    expect(missingFields).toContain('budget');
    expect(missingFields).toContain('hosting');
    expect(missingFields).toContain('done');
  });

  it('Test B: "Build a modern website quickly"', () => {
    const result = analyzeRequest('Build a modern website quickly');
    assertInvariants(result);

    const confirmed = result.items.filter((i) => i.status === 'confirmed');
    const unclear = result.items.filter((i) => i.status === 'unclear');
    const missing = result.items.filter((i) => i.status === 'missing');

    expect(confirmed).toHaveLength(1);
    expect(confirmed[0].field).toBe('goal');
    expect(confirmed[0].value).toBe('website');

    expect(unclear.map((i) => i.value).sort()).toEqual(['modern', 'quickly']);

    const missingFields = missing.map((i) => i.field).sort();
    expect(missingFields).toEqual([
      'budget',
      'content',
      'done',
      'features',
      'hosting',
      'pages',
      'responsibilities',
    ]);
  });

  it('Test C: conflicting page counts and confirmed full date', () => {
    const result = analyzeRequest(
      'We need 5 pages. Actually make it 8 pages. Launch by 15 January.'
    );
    assertInvariants(result);

    const pages = result.items.filter((i) => i.field === 'pages');
    expect(pages).toHaveLength(2);
    for (const p of pages) {
      expect(p.status).toBe('unclear');
      expect(p.reason).toBe('Conflicting values');
    }

    const deadline = result.items.filter((i) => i.field === 'deadline');
    expect(deadline).toHaveLength(1);
    expect(deadline[0].status).toBe('confirmed');
    expect(deadline[0].value).toBe('15 January');
  });

  it('Test D: negation, hedge, and INR budget', () => {
    const result = analyzeRequest(
      "We don't need login. Not sure about payments. Budget is ₹15,000."
    );
    assertInvariants(result);

    const constraints = result.items.filter((i) => i.field === 'constraints');
    expect(constraints.some((i) => i.status === 'confirmed' && i.value === 'login')).toBe(true);
    expect(
      result.items.some(
        (i) => i.field === 'features' && i.value === 'login' && i.status === 'confirmed'
      )
    ).toBe(false);

    const payments = result.items.find(
      (i) => i.field === 'features' && i.value === 'payments'
    );
    expect(payments).toBeDefined();
    expect(payments.status).toBe('unclear');

    const budget = result.items.find((i) => i.field === 'budget');
    expect(budget).toBeDefined();
    expect(budget.status).toBe('confirmed');
    expect(budget.value).toBe('₹15,000');
  });

  it('Test E: unsorted sentence with nothing confirmed', () => {
    const result = analyzeRequest('Make it like the last one.');
    assertInvariants(result);

    expect(result.unsorted).toHaveLength(1);
    expect(result.unsorted[0].text).toBe('Make it like the last one.');
    expect(result.items.filter((i) => i.status === 'confirmed')).toHaveLength(0);
    expect(result.items.filter((i) => i.status === 'unclear')).toHaveLength(0);
    expect(result.items.filter((i) => i.status === 'missing')).toHaveLength(
      REQUIRED_FIELDS.length
    );
  });
});

describe('Hedges, vague words, negations, dates, and conflicts', () => {
  it('handles all hedge words by marking the clause items unclear', () => {
    const hedges = [
      'maybe',
      'might',
      'possibly',
      'not sure',
      'if possible',
      'or something',
      'probably',
      'could',
      'later',
    ];
    for (const hedge of hedges) {
      const result = analyzeRequest(`${hedge} a gallery`);
      assertInvariants(result);
      const gallery = result.items.find((i) => i.value === 'gallery');
      expect(gallery, `Hedge "${hedge}" should mark gallery unclear`).toBeDefined();
      expect(gallery.status).toBe('unclear');
    }
  });

  it('handles all vague words without changing sibling facts', () => {
    const vagueWords = [
      'modern',
      'simple',
      'clean',
      'nice',
      'professional',
      'fast',
      'quickly',
      'soon',
      'ASAP',
      'user-friendly',
      'cheap',
      'affordable',
    ];
    for (const word of vagueWords) {
      const result = analyzeRequest(`Need a ${word} website`);
      assertInvariants(result);
      const vague = result.items.find(
        (i) => i.value.toLowerCase() === word.toLowerCase()
      );
      expect(vague, `Vague word "${word}" should be unclear`).toBeDefined();
      expect(vague.status).toBe('unclear');
      const goal = result.items.find((i) => i.field === 'goal');
      expect(goal.status).toBe('confirmed');
    }
  });

  it('handles negation rules, exceptions, "no rush", and hedges winning over negation', () => {
    const exceptions = analyzeRequest(
      'Deliver no later than 15 January. We want not only a blog. No rush on the website.'
    );
    assertInvariants(exceptions);
    expect(exceptions.items.filter((i) => i.field === 'constraints')).toHaveLength(0);
    expect(
      exceptions.items.some((i) => i.field === 'deadline' && i.value === '15 January' && i.status === 'confirmed')
    ).toBe(true);
    expect(
      exceptions.items.some((i) => i.field === 'deadline' && i.value.toLowerCase() === 'no rush' && i.status === 'unclear')
    ).toBe(true);

    const others = analyzeRequest('Do not want a blog. Without a chat.');
    assertInvariants(others);
    const excluded = others.items.filter(
      (i) => i.field === 'constraints' && i.status === 'confirmed'
    );
    expect(excluded.map((i) => i.value)).toEqual(['blog', 'chat']);

    const hedgedNegation = analyzeRequest('Maybe no login.');
    assertInvariants(hedgedNegation);
    expect(
      hedgedNegation.items.filter(
        (i) => i.field === 'constraints' && i.status === 'confirmed'
      )
    ).toHaveLength(0);
    const unclearLogin = hedgedNegation.items.find((i) => i.value === 'login');
    expect(unclearLogin).toBeDefined();
    expect(unclearLogin.status).toBe('unclear');
  });

  it('distinguishes full dates (confirmed) from relative dates (unclear)', () => {
    for (const [text, expected] of [
      ['Launch 15 January.', '15 January'],
      ['Draft Jan 15.', 'Jan 15'],
      ['Final 15/01/2027.', '15/01/2027'],
    ]) {
      const full = analyzeRequest(text);
      assertInvariants(full);
      const deadline = full.items.filter((i) => i.field === 'deadline');
      expect(deadline).toHaveLength(1);
      expect(deadline[0].status).toBe('confirmed');
      expect(deadline[0].value).toBe(expected);
    }

    const sameDateTwice = analyzeRequest('Launch 15 January. Confirming Jan 15.');
    assertInvariants(sameDateTwice);
    const sameDeadlines = sameDateTwice.items.filter((i) => i.field === 'deadline');
    expect(sameDeadlines).toHaveLength(2);
    expect(sameDeadlines.every((d) => d.status === 'confirmed')).toBe(true);

    const rel = analyzeRequest('By Friday. Next week. In 2 weeks. Month end.');
    assertInvariants(rel);
    const relDeadlines = rel.items.filter((i) => i.field === 'deadline');
    expect(relDeadlines).toHaveLength(4);
    for (const d of relDeadlines) {
      expect(d.status).toBe('unclear');
    }
  });

  it('detects conflicts for deadline and budget as well as pages', () => {
    const deadlineConflict = analyzeRequest('Launch 15 January. Actually 20 February.');
    assertInvariants(deadlineConflict);
    const dItems = deadlineConflict.items.filter((i) => i.field === 'deadline');
    expect(dItems).toHaveLength(2);
    expect(dItems.every((i) => i.status === 'unclear' && i.reason === 'Conflicting values')).toBe(
      true
    );

    const budgetConflict = analyzeRequest('Budget is $500. Budget is $900.');
    assertInvariants(budgetConflict);
    const bItems = budgetConflict.items.filter((i) => i.field === 'budget');
    expect(bItems).toHaveLength(2);
    expect(bItems.every((i) => i.status === 'unclear' && i.reason === 'Conflicting values')).toBe(
      true
    );
  });

  it('does not mark repeated identical values as a conflict', () => {
    const result = analyzeRequest('Budget is $500. Confirming $500 total.');
    assertInvariants(result);
    const bItems = result.items.filter((i) => i.field === 'budget');
    expect(bItems.every((i) => i.status === 'confirmed')).toBe(true);
  });
});

describe('Phase 1 fix cases: comma scope, fast, and numeric dates', () => {
  it('"We don\'t need login, payments or a blog." -> all three excluded', () => {
    const result = analyzeRequest("We don't need login, payments or a blog.");
    assertInvariants(result);
    const excluded = result.items.filter(
      (i) => i.field === 'constraints' && i.status === 'confirmed' && i.excluded
    );
    expect(excluded.map((i) => i.value)).toEqual(['login', 'payments', 'blog']);
    expect(
      result.items.filter((i) => i.field === 'features' && i.status !== 'missing')
    ).toHaveLength(0);
  });

  it('"If possible, add online payment." -> payment unclear', () => {
    const result = analyzeRequest('If possible, add online payment.');
    assertInvariants(result);
    const payment = result.items.find(
      (i) => i.field === 'features' && i.value === 'online payment'
    );
    expect(payment).toBeDefined();
    expect(payment.status).toBe('unclear');
  });

  it('"Include a gallery, maybe a blog." -> gallery confirmed, blog unclear', () => {
    const result = analyzeRequest('Include a gallery, maybe a blog.');
    assertInvariants(result);
    const gallery = result.items.find(
      (i) => i.field === 'features' && i.value === 'gallery'
    );
    const blog = result.items.find(
      (i) => i.field === 'features' && i.value === 'blog'
    );
    expect(gallery).toBeDefined();
    expect(gallery.status).toBe('confirmed');
    expect(blog).toBeDefined();
    expect(blog.status).toBe('unclear');
  });

  it('"No login, we need a gallery." -> login excluded, gallery confirmed', () => {
    const result = analyzeRequest('No login, we need a gallery.');
    assertInvariants(result);
    const login = result.items.find(
      (i) => i.field === 'constraints' && i.value === 'login'
    );
    const gallery = result.items.find(
      (i) => i.field === 'features' && i.value === 'gallery'
    );
    expect(login).toBeDefined();
    expect(login.status).toBe('confirmed');
    expect(login.excluded).toBe(true);
    expect(gallery).toBeDefined();
    expect(gallery.status).toBe('confirmed');
  });

  it('"No problem, we need a blog." -> blog confirmed, no exclusion', () => {
    const result = analyzeRequest('No problem, we need a blog.');
    assertInvariants(result);
    const blog = result.items.find(
      (i) => i.field === 'features' && i.value === 'blog'
    );
    expect(blog).toBeDefined();
    expect(blog.status).toBe('confirmed');
    expect(result.items.filter((i) => i.field === 'constraints')).toHaveLength(0);
  });

  it('"I want a fast website." -> constraint unclear, features missing, own question', () => {
    const result = analyzeRequest('I want a fast website.');
    assertInvariants(result);
    const constraint = result.items.find((i) => i.field === 'constraints');
    expect(constraint).toBeDefined();
    expect(constraint.status).toBe('unclear');
    const features = result.items.filter((i) => i.field === 'features');
    expect(features).toHaveLength(1);
    expect(features[0].status).toBe('missing');

    const questions = generateQuestions(result.items);
    const speedQ = questions.all.find((q) => q.field === 'constraints');
    expect(speedQ).toBeDefined();
    expect(speedQ.text).toContain(constraint.quote);
    expect(questions.top.some((q) => q.field === 'constraints')).toBe(true);
  });

  it('"I need it fast." -> deadline unclear', () => {
    const result = analyzeRequest('I need it fast.');
    assertInvariants(result);
    const deadline = result.items.find((i) => i.field === 'deadline');
    expect(deadline).toBeDefined();
    expect(deadline.status).toBe('unclear');
    const features = result.items.filter((i) => i.field === 'features');
    expect(features).toHaveLength(1);
    expect(features[0].status).toBe('missing');
  });

  it('"Launch on 05/06/2027." -> date unclear', () => {
    const result = analyzeRequest('Launch on 05/06/2027.');
    assertInvariants(result);
    const deadline = result.items.find((i) => i.field === 'deadline');
    expect(deadline).toBeDefined();
    expect(deadline.status).toBe('unclear');
    expect(deadline.value).toBe('05/06/2027');
  });

  it('"Launch on 15 January. Final date is 15/01/2027." -> no conflict', () => {
    const result = analyzeRequest('Launch on 15 January. Final date is 15/01/2027.');
    assertInvariants(result);
    const deadlines = result.items.filter((i) => i.field === 'deadline');
    expect(deadlines).toHaveLength(2);
    for (const d of deadlines) {
      expect(d.status).toBe('confirmed');
      expect(d.reason).not.toBe('Conflicting values');
    }
  });

  it('"We can\'t launch without a contact form." -> contact form is never excluded', () => {
    const result = analyzeRequest("We can't launch without a contact form.");
    assertInvariants(result);
    const excluded = result.items.filter(
      (i) => i.field === 'constraints' && i.excluded
    );
    expect(excluded).toHaveLength(0);
    const contactForm = result.items.find(
      (i) => i.field === 'features' && i.value === 'contact form'
    );
    expect(contactForm).toBeDefined();
    expect(contactForm.status).toBe('confirmed');
  });

  it('"We don\'t need login, the gallery is important." -> login excluded, gallery never excluded', () => {
    const result = analyzeRequest("We don't need login, the gallery is important.");
    assertInvariants(result);
    const login = result.items.find(
      (i) => i.field === 'constraints' && i.value === 'login' && i.excluded
    );
    expect(login).toBeDefined();
    expect(login.status).toBe('confirmed');
    const excludedGallery = result.items.find(
      (i) => i.field === 'constraints' && i.value.includes('gallery')
    );
    expect(excludedGallery).toBeUndefined();
    const gallery = result.items.find(
      (i) => i.field === 'features' && i.value === 'gallery'
    );
    expect(gallery).toBeDefined();
  });

  it('excluded items always carry negation highlight spans covering the negating words', () => {
    const input = "We don't need login, payments or a blog. No online payment.";
    const result = analyzeRequest(input);
    assertInvariants(result);
    const excluded = result.items.filter((i) => i.excluded);
    expect(excluded.map((i) => i.value)).toEqual([
      'login',
      'payments',
      'blog',
      'online payment',
    ]);
    for (const item of excluded) {
      expect(item.negationSpan).toBeDefined();
      expect(input.slice(item.negationSpan.start, item.negationSpan.end)).toBe(
        item.negationSpan.text
      );
    }
    const payments = excluded.find((i) => i.value === 'payments');
    expect(payments.negationSpan.text.toLowerCase()).toBe("don't need");
  });
});

describe('Questions, brief, checklist, and edits', () => {
  it('orders questions properly, caps top 7, quotes client, and asks which pages for count without names', () => {
    const result = analyzeRequest(
      'Need 5 pages. Actually make it 8 pages. Maybe a blog.'
    );
    const q = generateQuestions(result.items);
    expect(q.top.length).toBeLessThanOrEqual(DEFAULT_VISIBLE_QUESTIONS);
    expect(q.all.length).toBeGreaterThan(DEFAULT_VISIBLE_QUESTIONS);
    expect(q.hasMore).toBe(true);

    // First question must be conflict
    expect(q.all[0].category).toBe('conflicts');
    expect(q.all[0].text).toContain('5 pages');
    expect(q.all[0].text).toContain('8 pages');

    // Category order must be non-decreasing according to QUESTION_ORDER
    const indices = q.all.map((item) => QUESTION_ORDER.indexOf(item.category));
    for (let i = 1; i < indices.length; i++) {
      expect(indices[i]).toBeGreaterThanOrEqual(indices[i - 1]);
    }

    // Unclear feature quotes client
    const blogQ = q.all.find((item) => item.field === 'features');
    expect(blogQ.text).toContain('"blog"');

    // Page count without page names asks which pages
    const countOnly = analyzeRequest('Need a 5-page website.');
    const countQ = generateQuestions(countOnly.items);
    const pageQ = countQ.all.find((item) => item.field === 'pages');
    expect(pageQ.text).toBe('You mentioned "5-page". Which pages should be included?');

    // Plain text formatter
    const text = formatQuestionsText(q);
    expect(text).toContain('1. ');
  });

  it('builds brief and checklist from confirmed items only, with Out of scope and TBC', () => {
    const result = analyzeRequest(
      "Need a modern 5-page site for my bakery ASAP. No online payment."
    );
    const brief = buildBrief(result.items);
    const checklist = buildChecklist(result.items);

    const budgetField = brief.fields.find((f) => f.field === 'budget');
    expect(budgetField.text).toBe(TBC_TEXT);

    const designField = brief.fields.find((f) => f.field === 'design');
    // "modern" is unclear, so brief must say "To be confirmed"
    expect(designField.text).toBe(TBC_TEXT);

    const deadlineField = brief.fields.find((f) => f.field === 'deadline');
    // "ASAP" is unclear, so brief must say "To be confirmed"
    expect(deadlineField.text).toBe(TBC_TEXT);

    expect(brief.outOfScope).toHaveLength(1);
    expect(brief.outOfScope[0].value).toBe('online payment');

    expect(checklist.some((c) => c.value === 'modern')).toBe(false);
    expect(checklist.some((c) => c.value === 'ASAP')).toBe(false);
    expect(checklist.some((c) => c.value === '5-page')).toBe(true);

    const text = formatBriefText(brief, checklist);
    expect(text).toContain('Out of scope');
    expect(text).toContain('online payment');
    expect(text).toContain(TBC_TEXT);
  });

  it('labels user edits and client replies correctly', () => {
    const result = analyzeRequest('Build a website.');
    const withEdit = applyUserEdit(result.items, 'budget', '$2,000', 'edit-1');
    const withReply = applyClientReply(withEdit, 'deadline', '10 February', 'reply-1');

    const brief = buildBrief(withReply);
    expect(brief.fields.find((f) => f.field === 'budget').sourceLabel).toBe(
      'Edited by you'
    );
    expect(brief.fields.find((f) => f.field === 'deadline').sourceLabel).toBe(
      'From client reply'
    );

    const replyItem = withReply.find((i) => i.id === 'reply-1');
    expect(replyItem.status).toBe('confirmed');
    expect(replyItem.source).toBe('client-reply');
  });

  it('sample (Test A) gives 7 questions with page names first', () => {
    const sample =
      "Need a modern 5-page site for my bakery ASAP. Include a contact form and gallery. I'll send photos. No online payment. Maybe a blog later.";
    const result = analyzeRequest(sample);
    const q = generateQuestions(result.items);

    expect(q.all).toHaveLength(7);
    expect(q.all[0].field).toBe('pages');
    expect(q.all[0].text).toBe('You mentioned "5-page". Which pages should be included?');
  });

  it('"No blog" marked out of scope never enters the checklist', () => {
    const sample =
      "Need a modern 5-page site for my bakery ASAP. Include a contact form and gallery. I'll send photos. No online payment. Maybe a blog later.";
    const result = analyzeRequest(sample);
    const blogItem = result.items.find((i) => i.value === 'blog');
    const updated = applyClientReply(result.items, 'features', 'No blog', {
      scope: 'out-of-scope',
      targetItemId: blogItem.id,
      nextId: 'reply-blog-oos',
    });

    const checklist = buildChecklist(updated);
    expect(checklist.some((c) => c.value.toLowerCase().includes('blog'))).toBe(false);

    const brief = buildBrief(updated);
    expect(brief.outOfScope.some((i) => i.value === 'No blog')).toBe(true);
    expect(generateQuestions(updated).all.some((q) => q.quote === 'blog')).toBe(false);
  });

  it('edits survive a client answer (same field and other fields)', () => {
    const result = analyzeRequest('We need 5 pages. Actually make it 8 pages. Maybe a blog.');
    const withBudgetEdit = applyUserEdit(result.items, 'budget', '$3,000', 'edit-budget');
    const withFeatureEdit = applyUserEdit(withBudgetEdit, 'features', 'Contact form', 'edit-features');

    const withDeadlineReply = applyClientReply(withFeatureEdit, 'deadline', '20 March', {
      scope: 'in-scope',
      nextId: 'reply-deadline',
    });
    const withFeatureReply = applyClientReply(withDeadlineReply, 'features', 'Gallery', {
      scope: 'in-scope',
      nextId: 'reply-gallery',
    });

    expect(
      withFeatureReply.some((i) => i.id === 'edit-budget' && i.value === '$3,000' && i.source === 'user-edit')
    ).toBe(true);
    expect(
      withFeatureReply.some((i) => i.id === 'edit-features' && i.value === 'Contact form' && i.source === 'user-edit')
    ).toBe(true);

    const brief = buildBrief(withFeatureReply);
    expect(brief.fields.find((f) => f.field === 'budget').sourceLabel).toBe('Edited by you');
    expect(brief.fields.find((f) => f.field === 'features').sourceLabel).toBe('Edited by you');
  });

  it('one client answer resolves all conflicting values in a field', () => {
    const result = analyzeRequest('We need 5 pages. Actually make it 8 pages.');
    const updated = applyClientReply(result.items, 'pages', '6 pages: Home, About, Services, Menu, Gallery, Contact', {
      scope: 'in-scope',
      nextId: 'reply-pages',
    });
    const pageItems = updated.filter((i) => i.field === 'pages');
    expect(pageItems).toHaveLength(1);
    expect(pageItems[0].status).toBe('confirmed');
    expect(pageItems[0].source).toBe('client-reply');
    expect(generateQuestions(updated).all.some((q) => q.category === 'conflicts')).toBe(false);
  });

  it('"modern" and "ASAP" never appear as confirmed in the brief or checklist', () => {
    const sample =
      "Need a modern 5-page site for my bakery ASAP. Include a contact form and gallery. I'll send photos. No online payment. Maybe a blog later.";
    const result = analyzeRequest(sample);
    const brief = buildBrief(result.items);
    const checklist = buildChecklist(result.items);

    const design = brief.fields.find((f) => f.field === 'design');
    const deadline = brief.fields.find((f) => f.field === 'deadline');
    expect(design.text).toBe(TBC_TEXT);
    expect(deadline.text).toBe(TBC_TEXT);

    const allConfirmedText = [
      ...brief.fields.filter((f) => f.status === 'confirmed').map((f) => f.text),
      ...checklist.map((c) => c.value),
    ].join(' ');
    expect(allConfirmedText.toLowerCase()).not.toContain('modern');
    expect(allConfirmedText.toLowerCase()).not.toContain('asap');
  });

  it('writes unclear reasons plainly', () => {
    const hedged = analyzeRequest('Maybe a blog.');
    const blog = hedged.items.find((i) => i.value === 'blog');
    expect(blog.reason).toBe('The client said "Maybe"');

    const lower = analyzeRequest('Include maybe a blog.');
    const lowerBlog = lower.items.find((i) => i.value === 'blog');
    expect(lowerBlog.reason).toBe('The client said "maybe"');
  });
});

describe('Input state checks', () => {
  it('flags mostly non-English scripts while allowing English with currency symbols', async () => {
    const { MAX_REQUEST_LENGTH, isMostlyNonEnglish } = await import(
      '../src/engine/analyze.js'
    );
    expect(MAX_REQUEST_LENGTH).toBe(10000);

    // English inputs (including ₹ and accents) must NOT be flagged
    expect(isMostlyNonEnglish('Budget is ₹15,000. Need a website.')).toBe(false);
    expect(isMostlyNonEnglish('Build a modern website quickly')).toBe(false);
    expect(isMostlyNonEnglish('Need a café site with a menu.')).toBe(false);
    expect(isMostlyNonEnglish('Make it like the last one.')).toBe(false);
    expect(isMostlyNonEnglish('')).toBe(false);

    // Mostly non-English inputs must be flagged
    expect(isMostlyNonEnglish('मुझे अपनी बेकरी के लिए एक वेबसाइट चाहिए')).toBe(true);
    expect(isMostlyNonEnglish('パン屋のためのモダンなウェブサイトが必要です')).toBe(true);
    expect(isMostlyNonEnglish('Necesitamos una página web moderna para mi panadería')).toBe(true);
    expect(isMostlyNonEnglish('Мне нужен сайт для пекарни')).toBe(true);
  });
});

describe('Stress-test messages and general rules (Rules 1–8)', () => {
  it('Stress 1: coaching classes request', () => {
    const result = analyzeRequest(
      'I need a website for my coaching classes. Students should see the timetable and pay fees online. Budget around 10k. Need it before exams.'
    );
    assertInvariants(result);
    expect(
      result.items.some(
        (i) => i.field === 'goal' && i.status === 'confirmed' && i.quote.includes('website')
      )
    ).toBe(true);
    expect(
      result.items.some(
        (i) =>
          i.field === 'features' &&
          i.status === 'confirmed' &&
          i.quote === 'Students should see the timetable and pay fees online'
      )
    ).toBe(true);
    expect(
      result.items.some(
        (i) => i.field === 'budget' && i.status === 'unclear' && i.quote === 'around 10k'
      )
    ).toBe(true);
    expect(
      result.items.some(
        (i) => i.field === 'deadline' && i.status === 'unclear' && i.quote === 'before exams'
      )
    ).toBe(true);
    expect(result.unsorted).toHaveLength(0);
  });

  it('Stress 2: redesign shop site request', () => {
    const result = analyzeRequest(
      "Redesign our shop site. Keep it simple. We can't do without WhatsApp chat. Not sure who will write the text."
    );
    assertInvariants(result);
    expect(
      result.items.some(
        (i) => i.field === 'goal' && i.status === 'confirmed' && i.quote === 'Redesign our shop site'
      )
    ).toBe(true);
    expect(
      result.items.some((i) => i.field === 'design' && i.status === 'confirmed')
    ).toBe(false);
    expect(
      result.items.some((i) => i.field === 'design' && i.status === 'unclear' && i.quote === 'simple')
    ).toBe(true);
    const whatsapp = result.items.filter(
      (i) => i.field === 'features' && i.status === 'confirmed'
    );
    expect(whatsapp).toHaveLength(1);
    expect(whatsapp[0].quote).toBe('WhatsApp chat');
    expect(
      result.items.some((i) => i.field === 'constraints' && i.excluded)
    ).toBe(false);
    expect(
      result.items.some((i) => i.field === 'content' && i.status === 'unclear' && i.quote === 'text')
    ).toBe(true);
    expect(result.unsorted).toHaveLength(0);
  });

  it('Stress 3: app like Zomato with revised budget', () => {
    const result = analyzeRequest(
      'Need an app like Zomato, cheap, maybe iOS too. Budget is 40,000. Actually make it 50,000.'
    );
    assertInvariants(result);
    expect(
      result.items.some((i) => i.field === 'goal' && i.status === 'confirmed' && i.quote === 'app')
    ).toBe(true);
    expect(
      result.items.some((i) => i.field === 'design' && i.status === 'unclear' && i.quote === 'like Zomato')
    ).toBe(true);
    expect(
      result.items.some((i) => i.field === 'budget' && i.status === 'unclear' && i.quote === 'cheap')
    ).toBe(true);
    expect(
      result.items.some((i) => i.field === 'features' && i.status === 'unclear' && i.quote === 'iOS')
    ).toBe(true);
    const b40 = result.items.find((i) => i.field === 'budget' && i.quote === '40,000');
    const b50 = result.items.find((i) => i.field === 'budget' && i.quote === '50,000');
    expect(b40).toBeDefined();
    expect(b50).toBeDefined();
    expect(b40.status).toBe('unclear');
    expect(b50.status).toBe('unclear');
    expect(b40.reason).toBe('Conflicting values');
    expect(b50.reason).toBe('Conflicting values');
    expect(result.unsorted).toHaveLength(0);
  });

  it('Stress 4: mixed English/Hindi hotel request', () => {
    const result = analyzeRequest(
      'I want a website for my hotel. Online booking nahi chahiye. Jaldi banana hai.'
    );
    assertInvariants(result);
    expect(
      result.items.some(
        (i) => i.field === 'goal' && i.status === 'confirmed' && i.quote === 'website for my hotel'
      )
    ).toBe(true);
    const booking = result.items.find((i) => i.field === 'features' && i.quote === 'booking');
    expect(booking).toBeDefined();
    expect(booking.status).toBe('unclear');
    expect(booking.reason).toBe('Mixed language, please confirm');
    expect(booking.excluded).toBeUndefined();
    expect(result.unsorted.map((u) => u.text)).toContain('Jaldi banana hai.');
  });

  it('Rule 1 (reworded): mixed language words mark every item in sentence unclear', () => {
    const gu = analyzeRequest('Need a gallery nathi joiye.');
    assertInvariants(gu);
    const gallery = gu.items.find((i) => i.quote === 'gallery');
    expect(gallery.status).toBe('unclear');
    expect(gallery.reason).toBe('Mixed language, please confirm');

    const hi = analyzeRequest('Payment option joitu hai.');
    assertInvariants(hi);
    const payment = hi.items.find((i) => i.quote.toLowerCase() === 'payment');
    expect(payment.status).toBe('unclear');
    expect(payment.reason).toBe('Mixed language, please confirm');
  });

  it('Rule 2 (reworded): nothing is silently dropped even with hedges', () => {
    const r1 = analyzeRequest('Maybe something quirky.');
    assertInvariants(r1);
    expect(r1.unsorted.map((u) => u.text)).toContain('Maybe something quirky.');

    const r2 = analyzeRequest('Need a site, maybe later.');
    assertInvariants(r2);
    expect(r2.unsorted.map((u) => u.text)).toContain('maybe later.');
  });

  it('Rule 3 (reworded): role + modal verbs describe features', () => {
    const r1 = analyzeRequest('Customers can track orders in real time.');
    assertInvariants(r1);
    expect(
      r1.items.some(
        (i) =>
          i.field === 'features' &&
          i.status === 'confirmed' &&
          i.quote === 'Customers can track orders in real time'
      )
    ).toBe(true);

    const r2 = analyzeRequest('Admin must approve new vendor profiles.');
    assertInvariants(r2);
    expect(
      r2.items.some(
        (i) =>
          i.field === 'features' &&
          i.status === 'confirmed' &&
          i.quote === 'Admin must approve new vendor profiles'
      )
    ).toBe(true);
  });

  it('Rule 4 (reworded): budgets without ₹ including lakh and approx/about', () => {
    const r1 = analyzeRequest('Budget is 1 lakh.');
    assertInvariants(r1);
    expect(
      r1.items.some((i) => i.field === 'budget' && i.status === 'confirmed' && i.quote === '1 lakh')
    ).toBe(true);

    const r2 = analyzeRequest('Cost should be about 25k. Or approx. 30,000.');
    assertInvariants(r2);
    const budgets = r2.items.filter((i) => i.field === 'budget');
    expect(budgets.length).toBeGreaterThanOrEqual(2);
    expect(budgets.every((b) => b.status === 'unclear')).toBe(true);
  });

  it('Rule 5 (reworded): "Actually make it X" inherits previous topic and conflicts', () => {
    const r1 = analyzeRequest('We need 4 pages. Actually make it 7.');
    assertInvariants(r1);
    const pages = r1.items.filter((i) => i.field === 'pages');
    expect(pages).toHaveLength(2);
    expect(pages.every((p) => p.status === 'unclear' && p.reason === 'Conflicting values')).toBe(true);

    const r2 = analyzeRequest('Budget is 20k. Sorry, make it 35k.');
    assertInvariants(r2);
    const budgets = r2.items.filter((i) => i.field === 'budget');
    expect(budgets).toHaveLength(2);
    expect(budgets.every((b) => b.status === 'unclear' && b.reason === 'Conflicting values')).toBe(true);
  });

  it('Rule 6 (reworded): event-relative deadlines are unclear', () => {
    const r1 = analyzeRequest('Launch before Diwali.');
    assertInvariants(r1);
    expect(
      r1.items.some((i) => i.field === 'deadline' && i.status === 'unclear' && i.quote === 'before Diwali')
    ).toBe(true);

    const r2 = analyzeRequest('Need it ready by the conference.');
    assertInvariants(r2);
    expect(
      r2.items.some((i) => i.field === 'deadline' && i.status === 'unclear' && i.quote === 'by the conference')
    ).toBe(true);
  });

  it('Rule 7 (reworded): "Redesign ..." is goal, never design requirement', () => {
    const r1 = analyzeRequest('Redesign my portfolio website.');
    assertInvariants(r1);
    expect(r1.items.some((i) => i.field === 'goal' && i.status === 'confirmed')).toBe(true);
    expect(r1.items.some((i) => i.field === 'design' && i.status === 'confirmed')).toBe(false);

    const r2 = analyzeRequest('Redesign the clinic portal.');
    assertInvariants(r2);
    expect(r2.items.some((i) => i.field === 'goal' && i.status === 'confirmed')).toBe(true);
    expect(r2.items.some((i) => i.field === 'design' && i.status === 'confirmed')).toBe(false);
  });

  it('Rule 8 (reworded): Android/iOS features, references unclear, WhatsApp chat as one feature', () => {
    const r1 = analyzeRequest('Build an Android app similar to Airbnb.');
    assertInvariants(r1);
    expect(
      r1.items.some((i) => i.field === 'features' && i.status === 'confirmed' && i.quote === 'Android')
    ).toBe(true);
    expect(
      r1.items.some((i) => i.field === 'design' && i.status === 'unclear' && i.quote === 'similar to Airbnb')
    ).toBe(true);

    const r2 = analyzeRequest('Add WhatsApp chat and iOS support.');
    assertInvariants(r2);
    const features = r2.items.filter((i) => i.field === 'features' && i.status === 'confirmed');
    expect(features.map((f) => f.quote)).toEqual(['WhatsApp chat', 'iOS']);
  });
});

describe('Second stress test and negation/conflict/range rules', () => {
  it('Stress B1: NGO donation page, no ads, visitors register, logo, Holi', () => {
    const result = analyzeRequest(
      'Our NGO wants a donation page. No ads please. Visitors can register for events. We will provide the logo. Launch before Holi.'
    );
    assertInvariants(result);
    expect(
      result.items.some((i) => i.field === 'pages' && i.status === 'confirmed' && i.quote === 'donation page')
    ).toBe(true);
    expect(
      result.items.some((i) => i.field === 'constraints' && i.status === 'confirmed' && i.excluded)
    ).toBe(true);
    expect(
      result.items.some(
        (i) => i.field === 'features' && i.status === 'confirmed' && i.quote === 'Visitors can register for events'
      )
    ).toBe(true);
    expect(
      result.items.some((i) => i.field === 'content' && i.status === 'confirmed' && i.quote === 'logo')
    ).toBe(true);
    expect(
      result.items.some((i) => i.field === 'responsibilities' && i.status === 'confirmed')
    ).toBe(true);
    expect(
      result.items.some((i) => i.field === 'deadline' && i.status === 'unclear' && i.quote === 'before Holi')
    ).toBe(true);
    expect(result.unsorted).toHaveLength(0);
  });

  it('Stress B2: conflicting login instruction + budget range 25k to 30k', () => {
    const result = analyzeRequest(
      "Don't add login. Actually, add login for admin only. Budget 25k to 30k."
    );
    assertInvariants(result);
    const conflicting = result.items.filter(
      (i) => i.reason === 'Conflicting instructions' && i.status === 'unclear'
    );
    expect(conflicting).toHaveLength(2);
    expect(conflicting.some((i) => i.quote === "Don't add login")).toBe(true);
    expect(conflicting.some((i) => i.quote === 'login')).toBe(true);
    expect(result.items.some((i) => i.excluded)).toBe(false);

    const budgets = result.items.filter((i) => i.field === 'budget');
    expect(budgets).toHaveLength(1);
    expect(budgets[0].status).toBe('confirmed');
    expect(budgets[0].quote).toBe('25k to 30k');

    // One combined conflict question quoting BOTH sides
    const q = generateQuestions(result.items);
    const conflictQs = q.all.filter((item) => item.category === 'conflicts');
    expect(conflictQs).toHaveLength(1);
    expect(conflictQs[0].text).toContain('"Don\'t add login"');
    expect(conflictQs[0].text).toContain('"login"');
    expect(conflictQs[0].text).toContain(' vs ');

    // One answer resolves both conflicting sides together
    const resolved = applyClientReply(result.items, 'features', 'Admin login only', {
      scope: 'in-scope',
      targetItemIds: conflictQs[0].itemIds,
      nextId: 'reply-login-conflict',
    });
    expect(generateQuestions(resolved).all.some((item) => item.category === 'conflicts')).toBe(false);
  });

  it('Stress B3: portfolio site, trailing negation, optional Hindi version, relative date', () => {
    const result = analyzeRequest(
      'Portfolio site for a photographer. Payment gateway is not required. A Hindi version would be nice if budget allows. Deliver in 3 weeks.'
    );
    assertInvariants(result);
    expect(
      result.items.some(
        (i) =>
          i.field === 'goal' &&
          i.status === 'confirmed' &&
          i.quote === 'Portfolio site for a photographer'
      )
    ).toBe(true);
    const paymentExcl = result.items.find(
      (i) => i.field === 'constraints' && i.excluded && i.quote === 'Payment gateway is not required'
    );
    expect(paymentExcl).toBeDefined();
    expect(paymentExcl.status).toBe('confirmed');
    expect(
      result.items.some((i) => i.field === 'features' && i.status === 'confirmed')
    ).toBe(false);
    const hindi = result.items.find((i) => i.field === 'features' && i.quote === 'Hindi version');
    expect(hindi).toBeDefined();
    expect(hindi.status).toBe('unclear');
    expect(
      result.items.some((i) => i.field === 'design' && i.quote === 'nice')
    ).toBe(false);
    expect(
      result.items.some((i) => i.field === 'deadline' && i.status === 'unclear' && i.quote === 'in 3 weeks')
    ).toBe(true);
    expect(result.unsorted).toHaveLength(0);
  });

  it('Rule 1 (reworded): before- and after-term negations', () => {
    const r1 = analyzeRequest("Don't include a blog. Do not use popups.");
    assertInvariants(r1);
    const excl1 = r1.items.filter((i) => i.field === 'constraints' && i.excluded);
    expect(excl1.map((i) => i.value)).toEqual(['blog', 'popups']);

    const r2 = analyzeRequest('User login is not needed. Live chat not necessary.');
    assertInvariants(r2);
    const excl2 = r2.items.filter((i) => i.field === 'constraints' && i.excluded);
    expect(excl2.map((i) => i.value)).toEqual(['User login', 'Live chat']);
  });

  it('Rule 2 (reworded): negation safety net marks unexplained negatives unclear', () => {
    const r1 = analyzeRequest('We never want a gallery on the site.');
    assertInvariants(r1);
    const gallery = r1.items.find((i) => i.quote === 'gallery');
    expect(gallery).toBeDefined();
    expect(gallery.status).toBe('unclear');

    const r2 = analyzeRequest("We can't support a booking calendar.");
    assertInvariants(r2);
    const booking = r2.items.find((i) => i.quote === 'booking');
    expect(booking).toBeDefined();
    expect(booking.status).toBe('unclear');
  });

  it('Rule 3 (reworded): excluded and requested feature creates "Conflicting instructions"', () => {
    const r1 = analyzeRequest('Without a blog. Add a blog for updates.');
    assertInvariants(r1);
    const c1 = r1.items.filter((i) => i.reason === 'Conflicting instructions');
    expect(c1).toHaveLength(2);
    expect(c1.every((i) => i.status === 'unclear')).toBe(true);

    const r2 = analyzeRequest('Online payment is not required. Include online payment.');
    assertInvariants(r2);
    const c2 = r2.items.filter((i) => i.reason === 'Conflicting instructions');
    expect(c2).toHaveLength(2);
    expect(c2.every((i) => i.status === 'unclear')).toBe(true);
  });
});

describe('End-to-end audit regression fixes', () => {
  it('does not split on Rs. and detects Rs. budgets (including with approx words)', () => {
    const clauses = splitIntoClauses('Budget is around Rs. 20,000. Launch next week.');
    expect(clauses.map((c) => c.text)).toEqual([
      'Budget is around Rs. 20,000.',
      'Launch next week.',
    ]);

    const res = analyzeRequest('Budget is around Rs. 20,000.');
    assertInvariants(res);
    const budget = res.items.find((i) => i.field === 'budget');
    expect(budget).toBeDefined();
    expect(budget.status).toBe('unclear');
    expect(budget.quote).toBe('around Rs. 20,000');
  });

  it('extracts all comma-separated page names within a page-list comma-group', () => {
    const res1 = analyzeRequest('Pages: Home, Services, About, Contact.');
    assertInvariants(res1);
    const names1 = res1.items
      .filter((i) => i.field === 'pages' && i.pageKind === 'name')
      .map((i) => i.quote.toLowerCase());
    expect(names1).toEqual(['home', 'services', 'about', 'contact']);
    expect(res1.unsorted).toHaveLength(0);

    const res2 = analyzeRequest('Need 3 pages: Home, About and Contact.');
    assertInvariants(res2);
    const names2 = res2.items
      .filter((i) => i.field === 'pages' && i.pageKind === 'name')
      .map((i) => i.quote.toLowerCase());
    expect(names2).toEqual(['home', 'about', 'contact']);
  });

  it('treats "no broken links" as a done quality criterion, not an out-of-scope exclusion', () => {
    const res = analyzeRequest('Make sure there are no broken links.');
    assertInvariants(res);
    expect(res.items.some((i) => i.excluded)).toBe(false);
    expect(
      res.items.some((i) => i.field === 'done' && i.status === 'confirmed' && i.quote === 'no broken links')
    ).toBe(true);
  });

  it('deduplicates repeated confirmed items in brief and checklist', () => {
    const res = analyzeRequest(
      'Need a contact form and gallery. Please make sure the contact form works well.'
    );
    assertInvariants(res);
    const brief = buildBrief(res.items);
    const checklist = buildChecklist(res.items);
    const features = brief.fields.find((f) => f.field === 'features');
    expect(features.text).toBe('contact form, gallery');
    expect(
      checklist.filter((c) => c.value.toLowerCase() === 'contact form')
    ).toHaveLength(1);
  });

  it('detects mobile-friendly, numeric load targets, and keeps "Hosting on Vercel" together', async () => {
    const { applyOutOfScopeEdit } = await import('../src/engine/brief.js');

    const res = analyzeRequest(
      'Please keep it mobile-friendly. Load time under 1.5 seconds. Hosting on Vercel.'
    );
    assertInvariants(res);
    expect(
      res.items.some((i) => i.field === 'features' && i.status === 'confirmed' && i.quote === 'mobile-friendly')
    ).toBe(true);
    expect(
      res.items.some((i) => i.field === 'constraints' && i.status === 'confirmed' && i.quote === 'Load time under 1.5 seconds')
    ).toBe(true);
    const hosting = res.items.filter((i) => i.field === 'hosting' && i.status === 'confirmed');
    expect(hosting).toHaveLength(1);
    expect(hosting[0].quote).toBe('Hosting on Vercel');

    // Editing Out of scope preserves untouched original item source/spans
    const sample = analyzeRequest('No online payment.');
    const edited = applyOutOfScopeEdit(sample.items, 'online payment\nmobile app', 'edit-oos');
    const orig = edited.find((i) => i.value === 'online payment');
    const added = edited.find((i) => i.value === 'mobile app');
    expect(orig.source).toBe('request');
    expect(orig.start).not.toBeNull();
    expect(added.source).toBe('user-edit');
  });

  it('does not emit duplicate features:blog for "blog pages" and keeps "home" page', () => {
    const res = analyzeRequest('Rebuild example.com (e.g. home, pricing and blog pages) by 30/09/2027.');
    assertInvariants(res);
    const pages = res.items
      .filter((i) => i.field === 'pages' && i.pageKind === 'name')
      .map((i) => i.quote.toLowerCase());
    expect(pages).toEqual(['home', 'pricing', 'blog pages']);
    expect(
      res.items.some((i) => i.field === 'features' && i.value?.toLowerCase() === 'blog')
    ).toBe(false);
  });
});
