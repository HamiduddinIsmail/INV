import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  // Disable source maps in development to avoid parsing errors
  productionBrowserSourceMaps: false,
  // Turbopack config (Next.js 16 uses Turbopack by default)
  turbopack: {},
  // Webpack config (for --webpack flag)
  webpack: (config, { dev }) => {
    if (dev) {
      config.devtool = false;
    }
    return config;
  },
};

export default nextConfig;
