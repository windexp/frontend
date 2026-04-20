import type { NextConfig } from 'next';

const BACKEND_INTERNAL =
  process.env.BACKEND_INTERNAL_URL || 'http://nas-system-guard-backend:8901';

const nextConfig: NextConfig = {
  output: 'standalone',
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${BACKEND_INTERNAL}/api/:path*`,
      },
      {
        source: '/ws',
        destination: `${BACKEND_INTERNAL}/ws`,
      },
      {
        source: '/health',
        destination: `${BACKEND_INTERNAL}/health`,
      },
    ];
  },
};

export default nextConfig;
