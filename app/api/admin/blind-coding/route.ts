import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase';
import { requireAdmin } from '@/lib/adminAuth';
import {
  TECHNIQUES, DIFFICULTIES, CONFIDENCES, SAMPLE_SIZE,
  DEFINITIONS_VERSION, NOTE_MAX_LENGTH,
} from '@/lib/blindCoding';

// BLINDNESS: nothing in this file may return card_id, the intended technique
// or difficulty, or any other label. Items are identified to the browser only
// by their presentation position, and the server alone decides which item is
// next. Keep every select below limited to the display columns.

const NO_STORE = { 'Cache-Control': 'no-store' };

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

type Admin = ReturnType<typeof getSupabaseAdminClient>;

async function counts(supabase: Admin) {
  const [items, order, answers] = await Promise.all([
    supabase.from('blind_coding_items').select('draw_position', { count: 'exact', head: true }),
    supabase.from('blind_coding_order').select('present_position', { count: 'exact', head: true }),
    supabase.from('blind_coding_answers').select('present_position', { count: 'exact', head: true }),
  ]);
  const error = items.error ?? order.error ?? answers.error;
  if (error) throw new Error(error.message);
  return {
    drawn: (items.count ?? 0) === SAMPLE_SIZE,
    started: (order.count ?? 0) === SAMPLE_SIZE,
    coded: answers.count ?? 0,
  };
}

// GET            progress only
// GET ?item=1    progress plus the next uncoded email (display fields only)
export async function GET(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const supabase = getSupabaseAdminClient();
    const state = await counts(supabase);
    const base = { ...state, total: SAMPLE_SIZE, definitionsVersion: DEFINITIONS_VERSION };

    const wantItem = req.nextUrl.searchParams.get('item') === '1';
    if (!wantItem || !state.started || state.coded >= SAMPLE_SIZE) {
      return json({ ...base, item: null });
    }

    // Answers are strictly sequential, so the next item is always coded + 1.
    const position = state.coded + 1;
    const { data: slot, error: slotErr } = await supabase
      .from('blind_coding_order')
      .select('card_id, first_shown_at')
      .eq('present_position', position)
      .single();
    if (slotErr || !slot) throw new Error(slotErr?.message ?? 'Order row missing');

    const { data: card, error: cardErr } = await supabase
      .from('blind_coding_items')
      .select('from_address, subject, body, attachment_name')
      .eq('card_id', slot.card_id)
      .single();
    if (cardErr || !card) throw new Error(cardErr?.message ?? 'Sample row missing');

    if (!slot.first_shown_at) {
      const { error: stampErr } = await supabase
        .from('blind_coding_order')
        .update({ first_shown_at: new Date().toISOString() })
        .eq('present_position', position)
        .is('first_shown_at', null);
      if (stampErr) console.error('[blind-coding] first_shown_at stamp failed:', stampErr.message);
    }

    return json({
      ...base,
      item: {
        position,
        from: card.from_address,
        subject: card.subject ?? null,
        body: card.body,
        attachmentName: card.attachment_name ?? null,
      },
    });
  } catch (err) {
    console.error('[blind-coding] state error:', err);
    return json({ error: 'Failed to load blind coding state' }, 500);
  }
}

function oneOf<T extends string>(list: readonly T[], v: unknown): v is T {
  return typeof v === 'string' && (list as readonly string[]).includes(v);
}

// POST  submit the answer for the current item. Final once stored.
// The response carries no feedback of any kind.
export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  const { position, technique, difficulty } = body;
  const secondTechnique = body.secondTechnique || null;
  const confidence = body.confidence || null;
  const note = typeof body.note === 'string' && body.note.trim() ? body.note.trim() : null;
  const timeOnItemMs =
    typeof body.timeOnItemMs === 'number' && Number.isFinite(body.timeOnItemMs) && body.timeOnItemMs >= 0
      ? Math.min(Math.round(body.timeOnItemMs), 2_000_000_000)
      : null;

  if (!oneOf(TECHNIQUES, technique)) return json({ error: 'Primary technique is required' }, 400);
  if (!oneOf(DIFFICULTIES, difficulty)) return json({ error: 'Difficulty is required' }, 400);
  if (secondTechnique !== null && !oneOf(TECHNIQUES, secondTechnique)) return json({ error: 'Invalid second-choice technique' }, 400);
  if (secondTechnique === technique) return json({ error: 'Second choice must differ from the primary technique' }, 400);
  if (confidence !== null && !oneOf(CONFIDENCES, confidence)) return json({ error: 'Invalid confidence' }, 400);
  if (note && note.length > NOTE_MAX_LENGTH) return json({ error: `Note is limited to ${NOTE_MAX_LENGTH} characters` }, 400);

  try {
    const supabase = getSupabaseAdminClient();
    const state = await counts(supabase);
    if (!state.started) return json({ error: 'Coding has not been started' }, 409);
    if (state.coded >= SAMPLE_SIZE) return json({ error: 'All items are already coded' }, 409);
    if (position !== state.coded + 1) {
      return json({ error: 'That item is not the current one. Reload to continue.' }, 409);
    }

    const { error } = await supabase.from('blind_coding_answers').insert({
      present_position: position,
      coded_technique: technique,
      second_choice_technique: secondTechnique,
      coded_difficulty: difficulty,
      confidence,
      note,
      time_on_item_ms: timeOnItemMs,
      definitions_version: DEFINITIONS_VERSION,
    });
    if (error) {
      // 23505 = primary key conflict: this item already has a locked answer.
      if (error.code === '23505') return json({ error: 'This item is already coded and locked.' }, 409);
      throw new Error(error.message);
    }
    return json({ ok: true });
  } catch (err) {
    console.error('[blind-coding] answer error:', err);
    return json({ error: 'Failed to save answer' }, 500);
  }
}
