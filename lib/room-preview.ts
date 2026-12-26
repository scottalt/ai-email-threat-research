// The game is client-only. Never persist a preview music override to the profile.
// Explicit room=0 keeps Classic accessible even if the renderer cannot start.
// One stable bucket per browser. Never change views in the middle of a round.
const decisions = new WeakMap<Element, boolean>();
export function officeEligible() {
  if (typeof document === 'undefined') return false;
  const page = document.querySelector('main[data-office-percent]');
  if (!page) return false;
  if (!decisions.has(page)) decisions.set(page, eligible(Number(page.getAttribute('data-office-percent'))));
  return decisions.get(page)!;
}

function eligible(percent: number) {
  if (percent === 100) return true;
  if (!Number.isInteger(percent) || percent <= 0 || percent > 100) return false;
  try {
    const key = 'tt.office.bucket';
    const saved = localStorage.getItem(key);
    if (saved !== null && /^\d{1,2}$/.test(saved)) return Number(saved) < percent;
    const bucket = Math.floor(Math.random() * 100);
    localStorage.setItem(key, String(bucket));
    return bucket < percent;
  } catch { return false; }
}

function defaultOffice() {
  return process.env.NEXT_PUBLIC_OFFICE_DEFAULT === '1' &&
    !new URLSearchParams(window.location.search).has('room');
}

export const betaOnly = process.env.NEXT_PUBLIC_OFFICE_BETA_ONLY === '1';

export function roomRequested() {
  if (betaOnly) {
    if (process.env.NEXT_PUBLIC_ROOM_PREVIEW !== '1' || typeof window === 'undefined' ||
        window.location.pathname !== '/play') return false;
    const query = new URLSearchParams(window.location.search);
    return !query.has('room') && query.getAll('beta').length === 1 &&
      query.get('beta') === 'office' && officeEligible();
  }
  return process.env.NEXT_PUBLIC_ROOM_PREVIEW === '1' &&
    typeof window !== 'undefined' && window.location.pathname === '/play' && officeEligible() &&
    (defaultOffice() || new URLSearchParams(window.location.search).get('room') === '1');
}

export function officeRequested() {
  return roomRequested() && (betaOnly || defaultOffice() || new URLSearchParams(window.location.search).get('office') === '1');
}
