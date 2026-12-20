// The game is client-only. Never persist a preview music override to the profile.
export function roomRequested() {
  return process.env.NEXT_PUBLIC_ROOM_PREVIEW === '1' &&
    typeof window !== 'undefined' && window.location.pathname === '/play' &&
    new URLSearchParams(window.location.search).get('room') === '1';
}

export function officeRequested() {
  return roomRequested() && new URLSearchParams(window.location.search).get('office') === '1';
}
