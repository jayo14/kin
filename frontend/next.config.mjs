/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  // The SDK is TypeScript source, so Next.js has to compile it too.
  transpilePackages: ["@kin/sdk"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    resolveAlias: {
      fs: { browser: "./src/lib/empty-module.js" },
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
