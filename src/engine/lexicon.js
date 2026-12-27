export const FIELDS = [
  'goal',
  'pages',
  'features',
  'content',
  'design',
  'deadline',
  'budget',
  'responsibilities',
  'hosting',
  'done',
  'constraints',
];

export const REQUIRED_FIELDS = FIELDS.filter((field) => field !== 'constraints');

export const FIELD_LABELS = {
  goal: 'Goal',
  pages: 'Pages',
  features: 'Features',
  content: 'Content',
  design: 'Design',
  deadline: 'Deadline',
  budget: 'Budget',
  responsibilities: 'Responsibilities',
  hosting: 'Hosting',
  done: 'Definition of done',
  constraints: 'Out of scope',
};

export const STATUSES = ['confirmed', 'unclear', 'missing'];

export const SOURCES = ['request', 'client-reply', 'user-edit'];

export const QUESTION_ORDER = [
  'conflicts',
  'pages',
  'features',
  'constraints',
  'deadline',
  'content',
  'done',
  'responsibilities',
  'design',
  'budget',
  'hosting',
];

export const HEDGES = [
  'if budget allows',
  'if we have time',
  'if time allows',
  'would be nice',
  'nice to have',
  'or something',
  'if possible',
  'as a bonus',
  'optionally',
  'not sure',
  'optional',
  'possibly',
  'probably',
  'maybe',
  'might',
  'could',
  'later',
];

export const VAGUE_WORDS = [
  { term: 'user-friendly', field: 'design' },
  { term: 'professional', field: 'design' },
  { term: 'modern', field: 'design' },
  { term: 'simple', field: 'design' },
  { term: 'clean', field: 'design' },
  { term: 'nice', field: 'design' },
  { term: 'quickly', field: 'deadline' },
  { term: 'soon', field: 'deadline' },
  { term: 'ASAP', field: 'deadline' },
  { term: 'affordable', field: 'budget' },
  { term: 'cheap', field: 'budget' },
];

export const PERFORMANCE_FAST_PATTERNS = [
  /\bfast\s+(?:website|site|web\s+app|webapp|app|loading|load(?:\s+time)?|page\s+loads?|pages?|performance)\b/gi,
  /\b(?:loads?|loading|runs?|running)\s+fast\b/gi,
];

export const NEGATION_PHRASES = [
  "don't include",
  'do not include',
  "don't need",
  'do not need',
  "don't want",
  'do not want',
  "don't add",
  'do not add',
  "don't use",
  'do not use',
  'without',
  'no',
];

export const LANGUAGE_VERSION_PATTERN =
  /\b(?:english|hindi|gujarati|marathi|tamil|telugu|bengali|kannada|malayalam|punjabi|urdu|spanish|french|german|arabic|chinese|japanese|korean|portuguese|italian|russian|dutch|turkish|vietnamese|thai|indonesian|malay|local|regional|multilingual|bilingual)\s+(?:version|language|edition|translation|support)\b/gi;

export const PAGE_SKIP_MODIFIERS = new Set([
  'a', 'an', 'the', 'my', 'our', 'your', 'their', 'this', 'that', 'these', 'those',
  'each', 'every', 'any', 'some', 'more', 'many', 'most', 'few', 'several', 'other',
  'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'new', 'old', 'main', 'next', 'last', 'first', 'single', 'full',
  'blank', 'separate', 'custom', 'extra', 'additional', 'web', 'landing', 'fast',
  'slow', 'simple', 'clean', 'modern', 'nice', 'good', 'great', 'need', 'needs',
  'want', 'wants', 'have', 'has', 'with', 'for', 'and', 'but', 'add', 'build', 'make',
]);

export const NON_EXCLUSION_PHRASES = [
  'no later than',
  'not only',
  'no problem',
  'no worries',
  'no issue',
  'no issues',
  'no doubt',
];

export const POSITIVE_CLAUSE_OPENERS = [
  /^(?:we|i|they)\s+(?:need|want|would like|like|prefer|require|have|already have)\b/i,
  /^(?:we'll|i'll|we will|i will|we're|i'm|we are|i am)\b/i,
  /^(?:please\s+)?(?:include|add|build|create|keep|show|use|make|set up|launch|deliver|host|deploy)\b/i,
  /^(?:also\s+)?(?:include|add|need|want)\b/i,
  /^(?:my|our|the)\s+(?:budget|deadline|goal|site|website|target|launch|content|hosting)\b/i,
  /^(?:budget|deadline|launch|hosting|design)\s+(?:is|should|will|must|by)\b/i,
];

export const NO_RUSH_PHRASE = 'no rush';

export const NUMBER_WORDS = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
};

export const MONTH_NAMES = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
  'jan',
  'feb',
  'mar',
  'apr',
  'jun',
  'jul',
  'aug',
  'sep',
  'sept',
  'oct',
  'nov',
  'dec',
];

export const WEEKDAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
  'mon',
  'tue',
  'tues',
  'wed',
  'thu',
  'thur',
  'thurs',
  'fri',
  'sat',
  'sun',
];

export const MIXED_LANGUAGE_WORDS = [
  'nahi',
  'nathi',
  'chahiye',
  'hai',
  'joiye',
  'joitu',
];

export const BUDGET_APPROX_WORDS = [
  'approximately',
  'approx.',
  'approx',
  'around',
  'about',
  'roughly',
  'nearly',
  'or so',
];

export const BUDGET_CONTEXT_WORDS = [
  'budget',
  'cost',
  'price',
  'pricing',
  'spend',
  'spending',
  'fee',
  'fees',
  'pay',
  'paying',
  'rate',
  'quote',
  'estimate',
];

export const USER_ACTION_FEATURE_PATTERN =
  /\b(?:students?|users?|customers?|clients?|members?|visitors?|guests?|admins?|staff|teachers?|parents?|patients?|buyers?|sellers?|employees?|readers?|people)\s+(?:can|should|must|could|need to|needs to|will be able to|should be able to|must be able to)\s+[^.!?;,]+/gi;

export const EVENT_DEADLINE_PATTERN =
  /\b(?:before|after|by|around|until)\s+(?:the\s+|my\s+|our\s+)?(?:exams?|finals?|diwali|christmas|easter|eid|holi|navratri|dussehra|new\s+year(?:'s)?|valentine(?:'s)?(?:\s+day)?|black\s+friday|cyber\s+monday|pongal|onam|fest(?:ival)?|event|conference|summit|wedding|expo|trade\s+show|season|holidays?|opening|grand\s+opening|semester|term|q[1-4]|summer|winter|spring|autumn|fall)\b/gi;

export const REFERENCE_PATTERN =
  /\b(?:similar\s+to|inspired\s+by|like)\s+(?:the\s+)?[A-Z][A-Za-z0-9.+-]*(?:\s+app|\s+site|\s+website)?\b/g;

export const REVISION_CUE_PATTERN =
  /\b(?:actually|sorry|correction|instead|make\s+it|change\s+(?:it\s+)?to|update\s+(?:it\s+)?to)\b/i;

export const QUALITY_NO_PHRASES = [
  'broken links',
  'broken link',
  'dead links',
  'dead link',
  'console errors',
  'console error',
  'errors',
  'error',
  'bugs',
  'bug',
  'typos',
  'typo',
];

export const NUMERIC_PERFORMANCE_PATTERN =
  /\b(?:load(?:ing)?\s+time|page\s+load|response\s+time|loads?)\s+(?:under|below|within|less\s+than|<)\s+\d+(?:\.\d+)?\s*(?:ms|milliseconds?|s|secs?|seconds?)\b/gi;

export const HOSTING_ON_PATTERN =
  /\bhosting\s+(?:on|with|via|at)\s+[A-Za-z][A-Za-z0-9._-]*(?:\s+cloud|\s+pages)?\b/gi;

export const FEATURE_TERMS = [
  'whatsapp chat',
  'whatsapp integration',
  'whatsapp',
  'online payment',
  'online payments',
  'contact form',
  'signup form',
  'sign up form',
  'sign-up form',
  'booking system',
  'cross-platform',
  'live chat',
  'admin panel',
  'social media',
  'mobile app',
  'dark mode',
  'e-commerce',
  'ecommerce',
  'payments',
  'payment',
  'gallery',
  'blog',
  'login',
  'sign up',
  'signup',
  'booking',
  'calendar',
  'newsletter',
  'search',
  'dashboard',
  'chat',
  'map',
  'cart',
  'checkout',
  'cms',
  'testimonials',
  'reviews',
  'faq',
  'analytics',
  'seo',
  'api',
  'integration',
  'integrations',
  'multilingual',
  'mobile-friendly',
  'mobile friendly',
  'responsive',
  'android',
  'ios',
  'forms',
  'form',
  'menu',
];

export const CONTENT_TERMS = [
  'brand guidelines',
  'photos',
  'photo',
  'images',
  'image',
  'pictures',
  'picture',
  'videos',
  'video',
  'illustrations',
  'illustration',
  'icons',
  'icon',
  'assets',
  'asset',
  'documents',
  'document',
  'brochure',
  'catalog',
  'catalogue',
  'articles',
  'article',
  'posts',
  'copy',
  'copywriting',
  'text',
  'content',
  'logo',
  'branding',
  'brand',
  'pdf',
];

export const HOSTING_TERMS = [
  'hosting',
  'host',
  'domain name',
  'domain',
  'server',
  'deployment',
  'deploy',
  'dns',
  'ssl',
  'cloud',
  'vercel',
  'netlify',
  'aws',
  'cpanel',
  'wordpress',
  'webflow',
  'shopify',
  'squarespace',
  'wix',
  'godaddy',
  'namecheap',
];

export const DONE_TERMS = [
  'definition of done',
  'acceptance criteria',
  'success criteria',
  'ready for launch',
  'launch ready',
  'sign-off',
  'sign off',
  'hand over',
  'handover',
  'handoff',
  'approval',
  'approved',
  'approve',
  'tested',
  'qa',
  'finished',
  'complete',
  'completed',
  'done',
];

export const DESIGN_TERMS = [
  'style guide',
  'color scheme',
  'colour scheme',
  'color palette',
  'colour palette',
  'look and feel',
  'wireframes',
  'wireframe',
  'mockups',
  'mockup',
  'prototypes',
  'prototype',
  'typography',
  'layout',
  'figma',
  'fonts',
  'font',
  'theme',
  'aesthetic',
  'minimalist',
  'minimal',
  'vintage',
  'retro',
  'bold',
  'playful',
  'corporate',
  'luxury',
];

export const RESPONSIBILITY_PATTERNS = [
  /\b(?:i'll|i will|we'll|we will|i am going to|we are going to|i'm going to|we're going to)\s+(?:send|provide|share|give|supply|write|handle|manage|do|upload)\b/i,
  /\b(?:you'll|you will|you can|you should|you)\s+(?:handle|manage|write|create|provide|do|deploy|host|design|build)\b/i,
  /\b(?:client|our team|my team)\s+(?:will|to)\s+(?:send|provide|share|give|supply|write|handle|manage|upload)\b/i,
];

export const GOAL_TERMS = [
  'landing page',
  'web app',
  'webapp',
  'web store',
  'webstore',
  'online store',
  'online shop',
  'microsite',
  'storefront',
  'website',
  'site',
  'portfolio',
  'platform',
  'portal',
  'store',
  'shop',
  'redesign',
  'rebuild',
  'app',
];

export const PAGE_NAME_TERMS = [
  'homepage',
  'home',
  'about us',
  'about',
  'contact us',
  'contact',
  'services',
  'pricing',
  'portfolio',
  'gallery',
  'blog',
  'shop',
  'store',
  'cart',
  'checkout',
  'login',
  'register',
  'privacy policy',
  'privacy',
  'terms',
  'team',
  'careers',
  'testimonials',
  'faq',
  'menu',
  'booking',
  'events',
  'news',
  'case studies',
];

export const QUESTION_TEMPLATES = {
  conflict: (fieldLabel, quotes) =>
    `You mentioned conflicting details for ${fieldLabel.toLowerCase()} (${quotes}). Which one should we follow?`,
  pages: {
    missing: () => 'Which pages do you need on the site?',
    unclear: (quote) => `You mentioned "${quote}". Can you confirm the exact pages you need?`,
    countWithoutNames: (countText) =>
      `You mentioned "${countText}". Which pages should be included?`,
  },
  features: {
    missing: () => 'Which features or functionality must be included (for example, forms, login, or payments)?',
    unclear: (quote) => `You mentioned "${quote}". Should this be included in scope, and what should it do?`,
  },
  constraints: {
    missing: () => 'Are there any specific technical constraints or exclusions we should agree on?',
    unclear: (quote) =>
      `You mentioned "${quote}". What specific speed or performance target do you expect (for example, load time under 2 seconds)?`,
  },
  deadline: {
    missing: () => 'What is your target launch date or deadline?',
    unclear: (quote) => `You mentioned "${quote}". What specific date do you need this live?`,
  },
  content: {
    missing: () => 'Who will provide the text, photos, logo, and other content?',
    unclear: (quote) => `You mentioned "${quote}". Which content will be ready and when?`,
  },
  done: {
    missing: () => 'How will we know the project is complete and ready for sign-off?',
    unclear: (quote) => `You mentioned "${quote}". What specific criteria should mark this as done?`,
  },
  responsibilities: {
    missing: () => 'Which tasks will you handle, and which should I take care of?',
    unclear: (quote) => `You mentioned "${quote}". Can you confirm who owns each part of the work?`,
  },
  design: {
    missing: () => 'Do you have brand guidelines, reference sites, or a visual direction in mind?',
    unclear: (quote) => `You mentioned "${quote}". Can you share 1–2 examples of what that looks like to you?`,
  },
  budget: {
    missing: () => 'What is your budget or budget range for this project?',
    unclear: (quote) => `You mentioned "${quote}". Can you share a concrete budget or range?`,
  },
  hosting: {
    missing: () => 'Where will this be hosted, and do you already have a domain?',
    unclear: (quote) => `You mentioned "${quote}". Can you confirm the domain and hosting setup?`,
  },
};
