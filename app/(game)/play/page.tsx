import { ClientGame } from '@/components/ClientGame';

import { connection } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase';

async function officePercent() {
  if (process.env.NEXT_PUBLIC_ROOM_PREVIEW !== '1') return 0;
  if (process.env.OFFICE_REMOTE_ROLLOUT !== '1') return process.env.OFFICE_REQUIRE_COHORT === '1' ? 0 : 100;
  await connection();
  try {
    const { data, error } = await getSupabaseAdminClient().from('app_settings')
      .select('value').eq('key', 'office_percent').abortSignal(AbortSignal.timeout(800)).maybeSingle();
    const value = data?.value;
    if (!error && Number.isInteger(value) && value >= 0 && value <= 100) return value;
  } catch { /* An unavailable rollout control falls back to Classic. */ }
  return 0;
}

export default async function Home() {
  const percent = await officePercent();
  return (
    <main data-office-percent={percent} className="min-h-screen flex flex-col items-center justify-center py-8 lg:pt-16 pb-20 lg:pb-8 crt">
      <ClientGame />
    </main>
  );
}
