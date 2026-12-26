import type { NextConfig } from "next";

import { roomBuild } from './scripts/room-build.mjs';

const isProd = process.env.NODE_ENV === 'production';
const { enabled, officeDefault } = roomBuild(process.env);
const roomPreview = enabled ? '1' : '0';

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_ROOM_PREVIEW: roomPreview,
    NEXT_PUBLIC_OFFICE_BETA_ONLY: process.env.VERCEL_ENV === 'production' ? '1' : '0',
    OFFICE_REQUIRE_COHORT: process.env.VERCEL_ENV === 'production' ? '1' : '0',
    NEXT_PUBLIC_OFFICE_DEFAULT: officeDefault ? '1' : '0',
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
