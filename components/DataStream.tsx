'use client';

/** Decorative only. Render the same hex texture on the server and client. */
const lines = Array.from({ length: 80 }, (_, index) => {
  const word = (Math.imul(index + 1, 0x9e3779b1) >>> 0).toString(16).padStart(8, '0').toUpperCase();
  return `0x${word.slice(0, 4)} ${word.slice(4)}`;
});
const text = [...lines, ...lines].join('\n');

export function DataStream() {
  return (
    <div className="hidden md:block fixed inset-0 pointer-events-none z-[-1] overflow-hidden select-none" aria-hidden="true">
      <div className="absolute left-3 top-0 data-stream whitespace-pre">
        {text}
      </div>
      <div className="absolute right-3 top-0 data-stream whitespace-pre" style={{ animationDelay: '-15s' }}>
        {text}
      </div>
    </div>
  );
}
