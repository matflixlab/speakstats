import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  // Ensure uploads directory is not served publicly
  async rewrites() {
    return [];
  },
};

export default nextConfig;
