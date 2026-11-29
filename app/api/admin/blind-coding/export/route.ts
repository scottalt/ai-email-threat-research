import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase';
import { requireAdmin } from '@/lib/adminAuth';
import { SAMPLE_SIZE, csvCell } from '@/lib/blindCoding';

// The only place card_id and the intended labels leave the server, and only
// once every item has a locked answer. No agreement is calculated here.
//
//   ?file=codings  item order, card_id, the coder's answers, timestamps
//   ?file=key      card_id, intended technique, intended difficulty

const NO_STORE = { 'Cache-Control': 'no-store' };

function csvResponse(columns: readonly string[], rows: Record<string, unknown>[], name: string) {
  const lines = rows.map((row) => columns.map((c) => csvCell(row[c])).join(','));
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse([columns.join(','), ...lines].join('\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="blind-coding-${name}-${date}.csv"`,
      ...NO_STORE,
    },
  });
}

export async function GET(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const file = req.nextUrl.searchParams.get('file');
  if (file !== 'codings' && file !== 'key') {
    return NextResponse.json({ error: 'file must be "codings" or "key"' }, { status: 400, headers: NO_STORE });
  }

  const supabase = getSupabaseAdminClient();

  const { data: answers, error: answersErr } = await supabase
    .from('blind_coding_answers')
    .select('present_position, coded_technique, second_choice_technique, coded_difficulty, confidence, note, time_on_item_ms, definitions_version, submitted_at')
    .order('present_position', { ascending: true });
  if (answersErr) {
    return NextResponse.json({ error: 'Failed to read answers' }, { status: 500, headers: NO_STORE });
  }
  if ((answers?.length ?? 0) < SAMPLE_SIZE) {
    return NextResponse.json(
      { error: `Export unlocks when all ${SAMPLE_SIZE} items are coded.` },
      { status: 409, headers: NO_STORE },
    );
  }

  if (file === 'key') {
    const { data: items, error } = await supabase
      .from('blind_coding_items')
      .select('card_id, intended_technique, intended_difficulty')
      .order('card_id', { ascending: true });
    if (error || !items) {
      return NextResponse.json({ error: 'Failed to read the sample' }, { status: 500, headers: NO_STORE });
    }
    return csvResponse(['card_id', 'intended_technique', 'intended_difficulty'], items, 'key');
  }

  const { data: order, error: orderErr } = await supabase
    .from('blind_coding_order')
    .select('present_position, card_id, first_shown_at');
  if (orderErr || !order) {
    return NextResponse.json({ error: 'Failed to read the order' }, { status: 500, headers: NO_STORE });
  }
  const slots = new Map(order.map((o) => [o.present_position as number, o]));

  const rows = answers!.map((a) => {
    const slot = slots.get(a.present_position as number);
    return {
      item_order: a.present_position,
      card_id: slot?.card_id,
      coded_technique: a.coded_technique,
      second_choice_technique: a.second_choice_technique,
      coded_difficulty: a.coded_difficulty,
      confidence: a.confidence,
      note: a.note,
      first_shown_at: slot?.first_shown_at,
      submitted_at: a.submitted_at,
      time_on_item_ms: a.time_on_item_ms,
      definitions_version: a.definitions_version,
    };
  });

  return csvResponse(
    [
      'item_order', 'card_id', 'coded_technique', 'second_choice_technique',
      'coded_difficulty', 'confidence', 'note', 'first_shown_at', 'submitted_at',
      'time_on_item_ms', 'definitions_version',
    ],
    rows,
    'codings',
  );
}
