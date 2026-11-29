// Blind coding tool: shared constants, definitions and the seeded sample draw.
// Safe to import from the client. Nothing here touches the database.

export const TECHNIQUES = [
  'urgency',
  'authority-impersonation',
  'credential-harvest',
  'hyper-personalization',
  'pretexting',
  'fluent-prose',
] as const;
export type Technique = (typeof TECHNIQUES)[number];

export const DIFFICULTIES = ['easy', 'medium', 'hard', 'extreme'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const CONFIDENCES = ['low', 'medium', 'high'] as const;
export type CodingConfidence = (typeof CONFIDENCES)[number];

// Definitions are verbatim from docs/research/methodology.md (the "Technique
// definitions" table and the "Difficulty calibration" list). Do not reword
// them. If the methodology text changes, bump DEFINITIONS_VERSION so answers
// coded under each wording stay distinguishable.
export const DEFINITIONS_VERSION = 'methodology-1.7';

export const TECHNIQUE_DEFINITIONS: Record<Technique, string> = {
  'urgency': 'False time pressure or threat of account loss — the most traditional and recognisable phishing vector',
  'authority-impersonation': 'Impersonates IT, management, government entity, or known brand with authority framing',
  'credential-harvest': 'Explicit credential request or redirect to a login page — direct ask for passwords or access',
  'hyper-personalization': 'Uses recipient name, role, company, or context convincingly — a primary GenAI differentiator',
  'pretexting': 'Builds a false scenario before the ask — invoice dispute, ongoing thread, project context',
  'fluent-prose': 'Polished natural language with no traditional tells — phish is embedded in entirely plausible correspondence',
};

export const DIFFICULTY_DEFINITIONS: Record<Difficulty, string> = {
  easy: 'One or more traditional tells present (urgency language, suspicious sender domain, implausible pretext, direct ask for credentials)',
  medium: 'Surface quality is good; technique is present but subtle; one careful read should reveal it',
  hard: 'High-quality phishing with technique well-concealed; requires close reading to detect',
  extreme: 'Near-indistinguishable from legitimate correspondence; technique fully embedded; a security-aware reader may miss it on the first and second pass. Expert Mode cards.',
};

// ── Sample design ──────────────────────────────────────────────────────────

export const SAMPLE_SEED = 20261129;
export const SAMPLE_SIZE = 120;
export const SAMPLE_DATASET_VERSION = 'v1';

export const PER_DIFFICULTY: Record<Difficulty, number> = {
  easy: 6,
  medium: 6,
  hard: 6,
  extreme: 2,
};

export const EXCLUDED_CARD_IDS: readonly string[] = [
  'real-l-1772678902764',
  'real-l-1772681596179',
  'real-l-1772822920634',
  'real-p-1772678926019',
];

export const NOTE_MAX_LENGTH = 2000;

export interface PoolCard {
  card_id: string;
  technique: string | null;
  difficulty: string | null;
}

// mulberry32: a small, well-known 32-bit PRNG. Chosen because it is trivial to
// reimplement elsewhere, so the draw can be reproduced outside this app.
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function byCodePoint(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Deterministic stratified draw. Same pool and seed always give the same
 * sample, regardless of the order rows come back from the database.
 *
 * Procedure:
 *   1. Drop excluded card_ids.
 *   2. For each technique in TECHNIQUES order, then each difficulty in
 *      DIFFICULTIES order: take that cell's cards sorted by card_id (plain
 *      code point order), Fisher-Yates shuffle them with one shared
 *      mulberry32(seed) stream, and keep the first PER_DIFFICULTY[difficulty].
 *   3. Number the kept cards 1..120 in the order they were taken.
 *
 * Throws if any cell has too few cards. It never tops a cell up from another.
 */
export function drawSample<T extends PoolCard>(
  pool: T[],
  seed: number = SAMPLE_SEED,
): { card: T; drawPosition: number }[] {
  const excluded = new Set(EXCLUDED_CARD_IDS);
  const rand = mulberry32(seed);
  const out: { card: T; drawPosition: number }[] = [];
  const short: string[] = [];

  for (const technique of TECHNIQUES) {
    for (const difficulty of DIFFICULTIES) {
      const need = PER_DIFFICULTY[difficulty];
      const cell = pool
        .filter((c) => c.technique === technique && c.difficulty === difficulty && !excluded.has(c.card_id))
        .sort((a, b) => byCodePoint(a.card_id, b.card_id));

      if (cell.length < need) {
        short.push(`${technique}/${difficulty}: need ${need}, found ${cell.length}`);
        continue;
      }
      for (let i = cell.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [cell[i], cell[j]] = [cell[j], cell[i]];
      }
      for (const card of cell.slice(0, need)) {
        out.push({ card, drawPosition: out.length + 1 });
      }
    }
  }

  if (short.length) throw new Error(`Not enough eligible cards. ${short.join('; ')}`);
  if (out.length !== SAMPLE_SIZE) throw new Error(`Draw produced ${out.length} cards, expected ${SAMPLE_SIZE}`);
  return out;
}

// CSV cell with formula neutralisation (a leading = + - @ would execute when
// the file is opened in Excel or Sheets). Notes are free text.
export function csvCell(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v !== 'string') return String(v);
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
}
