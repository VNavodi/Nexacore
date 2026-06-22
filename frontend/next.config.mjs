import process from "node:process"

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keeps the development badge off the sidebar.
  devIndicators: { position: 'bottom-right' },
  // Set to "standalone" by the Dockerfile for a small image. "next start" does not work with it.
  output: process.env.NEXT_OUTPUT || undefined,
  images: {
    unoptimized: true,
  },
}

export default nextConfig
