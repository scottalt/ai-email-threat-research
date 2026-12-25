import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

// Cosmetic case progress only. Never use these player-editable flags for
// authorization, scores, unlocks, study participation or rewards.
const prefix = 'tt_case06_';
const bits = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048];
function checkpoint(data: Record<string, unknown>) {
  const token = data[prefix + 'run'];
  const run = typeof token === 'string' && /^[0-9a-f-]{36}$/.test(token) ? token : 'initial';
  const flags = bits.reduce((mask, bit) => data[prefix + bit] === run ? mask | bit : mask, 0);
  return { run, flags };
}

async function handle(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_ROOM_PREVIEW !== '1') return new NextResponse(null, { status: 404 });
  const jar = await cookies();
  const client = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { cookies: { getAll: () => jar.getAll(), setAll: items => {
      for (const { name, value, options } of items) jar.set(name, value, options);
    } } }
  );
  const { data: { user } } = await client.auth.getUser();
  if (!user || request.headers.get('x-office-owner') !== user.id)
    return new NextResponse(null, { status: 401 });

  const current = checkpoint(user.user_metadata);
  const headers = { 'Cache-Control': 'private, no-store' };
  if (request.method === 'GET') return NextResponse.json(current, { headers });
  if (request.headers.get('content-type') !== 'application/json')
    return new NextResponse(null, { status: 415 });
  const body = await request.json().catch(() => null);
  if (!body || !Number.isInteger(body.flags) || body.flags < 0 || body.flags > 4095 ||
      typeof body.reset !== 'boolean') return new NextResponse(null, { status: 400 });
  if (body.run !== current.run) return NextResponse.json(current, { status: 409, headers });

  // Each discovery has its own key so simultaneous clues can merge. A new
  // case changes the run, invalidating older checkpoints on other devices.
  const run = body.reset ? crypto.randomUUID() : current.run;
  const updates: Record<string, string> = {};
  if (body.reset) updates[prefix + 'run'] = run;
  for (const bit of bits) {
    if (body.flags & bit && (body.reset || !(current.flags & bit))) updates[prefix + bit] = run;
  }
  if (!Object.keys(updates).length) return NextResponse.json(current, { headers });
  const { data, error } = await client.auth.updateUser({ data: updates });
  if (error || !data.user) return new NextResponse(null, { status: 503 });
  return NextResponse.json(checkpoint(data.user.user_metadata), { headers });
}

export { handle as GET, handle as POST };
