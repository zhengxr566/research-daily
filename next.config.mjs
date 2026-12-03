/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",       // fully static: deploy to Vercel, Cloudflare Pages, GitHub Pages…
  trailingSlash: true,
  images: { unoptimized: true },
};
export default nextConfig;
