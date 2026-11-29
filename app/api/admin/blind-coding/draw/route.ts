import { NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase';
import { requireAdmin } from '@/lib/adminAuth';
import { drawSample, SAMPLE_SEED, SAMPLE_DATASET_VERSION } from '@/lib/blindCoding';

// One-time sample draw. Reads cards_real (read only) and writes the 120-card
// sample to blind_coding_items in a single insert. A second call is refused
// here, and by the unique draw_position constraint if this check is raced.
// The response never includes which cards were drawn.

const NO_STORE = { 'Cache-Control': 'no-store' };
const PAGE_SIZE = 1000;

type PoolRow = {
  card_id: string;
  technique: string | null;
  difficulty: string | null;
  from_address: string;
  subject: string | null;
  body: string;
  attachment_name: string | null;
};

export async function POST() {
  const denied = await requireAdmin();
  if (denied) return denied;

  const supabase = getSupabaseAdminClient();

  const { count, error: countErr } = await supabase
    .from('blind_coding_items')
    .select('draw_position', { count: 'exact', head: true });
  if (countErr) {
    return NextResponse.json({ error: 'Failed to check for an existing sample' }, { status: 500, headers: NO_STORE });
  }
  if ((count ?? 0) > 0) {
    return NextResponse.json({ error: 'The sample has already been drawn. It cannot be redrawn.' }, { status: 409, headers: NO_STORE });
  }

  const pool: PoolRow[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('cards_real')
      .select('card_id, technique, difficulty, from_address, subject, body, attachment_name')
      .eq('dataset_version', SAMPLE_DATASET_VERSION)
      .eq('is_phishing', true)
      .eq('type', 'email')
      .order('card_id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) {
      return NextResponse.json({ error: 'Failed to read the card pool' }, { status: 500, headers: NO_STORE });
    }
    const rows = (data as PoolRow[] | null) ?? [];
    pool.push(...rows);
    if (rows.length < PAGE_SIZE) break;
  }

  let sample;
  try {
    sample = drawSample(pool, SAMPLE_SEED);
  } catch (err) {
    // Cell shortfalls name only technique/difficulty counts, never cards.
    return NextResponse.json({ error: (err as Error).message }, { status: 422, headers: NO_STORE });
  }

  const { error: insertErr } = await supabase.from('blind_coding_items').insert(
    sample.map(({ card, drawPosition }) => ({
      card_id: card.card_id,
      draw_position: drawPosition,
      seed: SAMPLE_SEED,
      intended_technique: card.technique,
      intended_difficulty: card.difficulty,
      from_address: card.from_address,
      subject: card.subject,
      body: card.body,
      attachment_name: card.attachment_name,
    })),
  );
  if (insertErr) {
    if (insertErr.code === '23505') {
      return NextResponse.json({ error: 'The sample has already been drawn. It cannot be redrawn.' }, { status: 409, headers: NO_STORE });
    }
    console.error('[blind-coding] draw insert failed:', insertErr.message);
    return NextResponse.json({ error: 'Failed to save the sample' }, { status: 500, headers: NO_STORE });
  }

  return NextResponse.json({ ok: true, poolSize: pool.length, sampled: sample.length }, { headers: NO_STORE });
}
