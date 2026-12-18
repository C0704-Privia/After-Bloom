import type { NextConfig } from "next";
const nextConfig: NextConfig = {
 images: { qualities: [75, 90], imageSizes: [32, 48, 64, 96, 128, 256, 384, 640, 960], deviceSizes: [640, 750, 828, 1080, 1200, 1672, 1920] },
 async redirects() {
  return ["focus-blend", "balance-blend", "strong-focus", "after-bloom-signature"].map(id => ({ source: `/shop/${id}`, destination: "/shop", permanent: true }));
 }
};
export default nextConfig;
