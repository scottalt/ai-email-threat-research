import { NextResponse } from 'next/server';
import { randomInt } from 'node:crypto';
import { getSupabaseAdminClient } from '@/lib/supabase';
import { requireAdmin } from '@/lib/adminAuth';
import { SAMPLE_SIZE } from '@/lib/blindCoding';

// Fixes the presentation order. Unlike the draw, this shuffle is deliberately
// NOT seeded: the order should not be predictable from the sample design.
// It is written once, in a single insert, and can never be changed after.

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function POST() {
  const denied = await requireAdmin();
  if (denied) return denied;

  const supabase = getSupabaseAdminClient();

  const { count: started, error: startedErr } = await supabase
    .from('blind_coding_order')
    .select('present_position', { count: 'exact', head: true });
  if (startedErr) {
    return NextResponse.json({ error: 'Failed to check the current state' }, { status: 500, headers: NO_STORE });
  }
  if ((started ?? 0) > 0) {
    return NextResponse.json({ error: 'Coding has already been started. The order is fixed.' }, { status: 409, headers: NO_STORE });
  }

  const { data, error } = await supabase.from('blind_coding_items').select('card_id');
  if (error) {
    return NextResponse.json({ error: 'Failed to read the sample' }, { status: 500, headers: NO_STORE });
  }
  const ids = (data ?? []).map((r) => r.card_id as string);
  if (ids.length !== SAMPLE_SIZE) {
    return NextResponse.json({ error: 'Draw the sample before starting.' }, { status: 409, headers: NO_STORE });
  }

  for (let i = ids.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }

  const { error: insertErr } = await supabase
    .from('blind_coding_order')
    .insert(ids.map((card_id, i) => ({ present_position: i + 1, card_id })));
  if (insertErr) {
    if (insertErr.code === '23505') {
      return NextResponse.json({ error: 'Coding has already been started. The order is fixed.' }, { status: 409, headers: NO_STORE });
    }
    console.error('[blind-coding] start insert failed:', insertErr.message);
    return NextResponse.json({ error: 'Failed to save the order' }, { status: 500, headers: NO_STORE });
  }

  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
