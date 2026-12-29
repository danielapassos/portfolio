/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      { source: '/p/:slug', destination: '/writing/:slug', permanent: true },
      { source: '/archive', destination: '/writing', permanent: true },
    ]
  },
}

export default nextConfig
