import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === 'production';

const roomPreview = process.env.VERCEL_ENV
      ? (process.env.VERCEL_ENV === 'preview' && ['dev', 'feat/room-cutover', 'feat/dev-office-default', 'feat/office-warmup', 'feat/signin-performance', 'feat/monitor-performance'].includes(process.env.VERCEL_GIT_COMMIT_REF ?? '') ? '1' : '0')
      : process.env.NEXT_PUBLIC_ROOM_PREVIEW ?? '0';

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_ROOM_PREVIEW: roomPreview,
    NEXT_PUBLIC_OFFICE_DEFAULT: process.env.VERCEL_ENV === 'preview' &&
      ['dev', 'feat/dev-office-default', 'feat/office-warmup', 'feat/signin-performance', 'feat/monitor-performance'].includes(process.env.VERCEL_GIT_COMMIT_REF ?? '') ? '1' : '0',
  },
  async headers() {
    const paths = roomPreview === '1' ? ['/(.*)', '/office/index.html'] : ['/(.*)'];
    const immutable = roomPreview === '1' ? [{
      source: '/office/assets/:path*',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
    }] : [];
    return [...immutable, ...paths.map(source => ({
        source,
        headers: [
          { key: 'X-Frame-Options', value: source === '/office/index.html' ? 'SAMEORIGIN' : 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              // unsafe-eval only in dev (Next.js hot reload requires it)
              `script-src 'self' 'unsafe-inline'${isProd ? '' : " 'unsafe-eval'"}`,
              "style-src 'self' 'unsafe-inline'",
              source === '/office/index.html' ? "img-src 'self' data: blob:" : "img-src 'self' data:",
              "font-src 'self'",
              "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.upstash.io",
              "worker-src 'self'",
              "manifest-src 'self'",
              source === '/office/index.html' ? "frame-ancestors 'self'" : "frame-ancestors 'none'",
            ].join('; '),
          },
        ],
    }))];
  },
};

export default nextConfig;
