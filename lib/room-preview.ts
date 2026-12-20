// The game is client-only. Never persist a preview music override to the profile.
// Explicit room=0 keeps Classic accessible even if the renderer cannot start.
function defaultOffice() {
  return process.env.NEXT_PUBLIC_OFFICE_DEFAULT === '1' &&
    !new URLSearchParams(window.location.search).has('room');
}

export function roomRequested() {
  return process.env.NEXT_PUBLIC_ROOM_PREVIEW === '1' &&
    typeof window !== 'undefined' && window.location.pathname === '/play' &&
    (defaultOffice() || new URLSearchParams(window.location.search).get('room') === '1');
}

export function officeRequested() {
  return roomRequested() && (defaultOffice() || new URLSearchParams(window.location.search).get('office') === '1');
}
